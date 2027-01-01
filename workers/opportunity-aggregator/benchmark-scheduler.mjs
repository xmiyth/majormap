// Local Windows workerd benchmark. All outbound requests go to a fixture Worker.
// Times include that Worker and the runtime itself, not just the scheduled code.
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {prepareBraveQuery} from './src/brave.mjs';

function processes(){
  const cmd='Get-Process -Name workerd -ErrorAction SilentlyContinue | ForEach-Object { Write-Output ($_.Id.ToString()+" "+$_.TotalProcessorTime.TotalMilliseconds.ToString([System.Globalization.CultureInfo]::InvariantCulture)) }; exit 0';
  const data=execFileSync('powershell.exe',['-NoProfile','-Command',cmd],{windowsHide:true,encoding:'utf8'});
  return new Map(data.trim().split(/\r?\n/).filter(Boolean).map(line=>line.split(' ').map(Number)));
}

const before=processes();
const repeats=8;
const fixture=JSON.stringify({web:{results:Array.from({length:20},(_,i)=>({
  url:'https://www.example.org/public/event/'+i+'?utm_campaign=test&id='+i,description:'x'.repeat(10000)
}))}});
// Compare the same catalog search, reservation and relay with and without
// the full publisher metadata in the claim.
const catalog={place:{city:'Example'},plan:{country:'Example',terms:['hackathon'],countryCode:'ZZ',language:'en'},
  allowBrave:true,token:'t'.repeat(40),publisherSources:Array.from({length:24},(_,i)=>({
    id:String(i),permittedPrefix:'https://source'+i+'.example.org/',permissionNotes:'Approved public calendar',
    status:'approved',trustedOfficial:true,allowChildren:true
  }))};
const compact={allowBrave:true,preparedQuery:prepareBraveQuery(catalog,catalog.place,catalog.plan)};
const queryRepeats=1000;
const entry="import {dispatch} from './scheduler.mjs'; import {prepareBraveQuery} from './brave.mjs'; export default {async fetch(r,env){"+
  "const phase=new URL(r.url).pathname.slice(1);"+
  // Measure just the changed JSON + query path apart from network and
  // mock service costs. Each iteration must produce the same search.
  "if(phase.startsWith('query-')){const data=await r.text();let total=0;"+
  "for(let i=0;i<"+queryRepeats+";i++){const j=JSON.parse(data);const query=j.preparedQuery||prepareBraveQuery(j,j.place,j.plan);total+=query.q.length;}"+
  "return Response.json({result:total});}"+
  "await fetch('https://fixture.example.org/phase/'+phase);"+
  "let result; for(let i=0;i<"+repeats+";i++)result=await dispatch(env); return Response.json(result);}}";
const mock="let phase;const fixture="+JSON.stringify(fixture)+";"+`
  const catalog=${JSON.stringify(catalog)},compact=${JSON.stringify(compact)};
  const search={place:{city:'Example'},plan:{country:'Example',terms:['hackathon'],countryCode:'ZZ',language:'en'},allowBrave:true,token:'t'.repeat(40)};
  const nonce='a'.repeat(40),permit='b'.repeat(32);
  export default {async fetch(req){
    const path=new URL(req.url).pathname;
    const action=path.split('/').pop();
    if(path.startsWith('/phase/')){phase=action;return new Response(null);}
    if(action==='search'){
      if((phase==='catalog'||phase==='prepared')&&new URL(req.url).searchParams.get('q')!==compact.preparedQuery.q)throw Error('changed-query');
      return new Response(fixture);
    }
    if(action==='search-result'){
      if(req.headers.has('X-Subscription-Token')||JSON.parse(req.headers.get('X-Discovery-Receipt')).permit!==permit||
         (await req.arrayBuffer()).byteLength!==fixture.length)throw Error('invalid-relay');
      return Response.json({done:true,stages:1,status:'recorded'});
    }
    const data=await req.json();
    if(action==='claim'){
      if(phase==='idle')return Response.json({job:null,reason:'nothing-due'});
      const split=phase!=='previous';
      const next=phase==='collect'?{paused:true,stages:4}:split?{nonce,stages:1,search}:{nonce,stages:2};
      if(['inline','catalog','prepared'].includes(phase)&&data.inlinePermit)next.reservation={allowed:true,month:'2026-12',permit};
      if(phase==='catalog')next.search=catalog;
      if(phase==='prepared'&&data.preparedQuery)next.search=compact;
      return Response.json({job:{type:'discover',split,nonce,resumed:split},next});
    }
    if(action==='step'){
      if(!data.answer)return Response.json({nonce,stages:2,search});
      if(data.answer.urls.length!==20)throw Error('invalid-result');
      return Response.json({done:true,stages:1,status:'recorded'});
    }
    if(action==='brave-permit'&&phase!=='inline')return Response.json({allowed:true,month:'2026-12',permit});
    if(action==='brave-report')return Response.json({recorded:true});
    throw Error(action);
  }};
`;
const compatibility={compatibilityDate:'2026-12-01',compatibilityFlags:['fetch_redirect_error']};
const modules=[{type:'ESModule',path:'entry.mjs',contents:entry}];
for(const path of ['scheduler.mjs','brave.mjs','policy.mjs']){
  modules.push({type:'ESModule',path,contents:readFileSync(new URL('./src/'+path,import.meta.url),'utf8')});
}
const mf=new Miniflare(convertV4MiniflareOptions({cf:false,workers:[
  {name:'scheduler',...compatibility,modules,outboundService:'mock',bindings:{
    ENABLED:'true',FREE_PLAN_CONFIRMED:'true',PB_URL:'https://example.org',AGGREGATOR_SECRET:'x'.repeat(32),
    ALLOW_BRAVE_DISCOVERY:'true',BRAVE_FREE_PLAN_CONFIRMED:'true',BRAVE_SEARCH_API_KEY:'fixture'}},
  {name:'mock',...compatibility,modules:true,script:mock}
]}));
try{
  await mf.ready;
  const pids=[...processes().keys()].filter(id=>!before.has(id));
  assert.equal(pids.length,1,'Expected one new workerd process');
  const [pid]=pids;
  const batches=100;
  const iterations=repeats*batches;
  const result={responseBytes:fixture.length,catalogBytes:JSON.stringify(catalog).length,preparedBytes:JSON.stringify(compact).length,iterations,workerd:{}};
  const phases={idle:'nothing-due',previous:'recorded',collect:'checkpointed',relay:'recorded',inline:'recorded',catalog:'recorded',prepared:'recorded'};
  const total=compact.preparedQuery.q.length*queryRepeats;
  for(const [phase,expected] of Object.entries({...phases,'query-catalog':total,'query-prepared':total})){
    const query=phase.startsWith('query-');
    const options=query?{method:'POST',body:JSON.stringify(phase==='query-catalog'?catalog:compact)}:undefined;
    const once=async()=>{
      const r=await mf.dispatchFetch('https://fixture.example.org/'+phase,options);
      if(!r.ok)throw Error((await r.text()).slice(0,800));
      assert.equal((await r.json()).result,expected);
    };
    for(let i=0;i<5;i++)await once();
    const start=processes().get(pid);
    for(let i=0;i<batches;i++)await once();
    const processMs=processes().get(pid)-start;
    const runs=query?queryRepeats*batches:iterations;
    result.workerd[phase]={iterations:runs,processMs,meanMs:processMs/runs};
  }
  console.log(JSON.stringify(result));
}finally{await mf.dispose();}
