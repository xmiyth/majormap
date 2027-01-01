import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {prepareBraveQuery,publisherQuery} from '../src/brave.mjs';
import {advance} from '../src/stages.mjs';
import {dispatch} from '../src/scheduler.mjs';

const env={ENABLED:'true',FREE_PLAN_CONFIRMED:'true',PB_URL:'https://example.org/base?unused=1',AGGREGATOR_SECRET:'x'.repeat(32),
  ALLOW_BRAVE_DISCOVERY:'true',BRAVE_FREE_PLAN_CONFIRMED:'true',BRAVE_SEARCH_API_KEY:'fixture'};
const permit={allowed:true,permit:'receipt',month:'2027-01'};
const place={city:'Café &count=1',country:'Canada'};
const plan={...place,countryCode:'CA',countryCodeVerified:true,language:'en',terms:['hackathon'],university:'university',alternateNames:[]};
const job={type:'discover',location:place,plan,allowBrave:true,validationKey:'fixture',token:'token',searchCursor:16,
  publisherSources:[{permittedPrefix:'https://group.connpass.com/'},{permittedPrefix:'expired-prefix'},
    ...Array.from({length:12},(_,i)=>({permittedPrefix:'https://source'+i+'.example.org/'}))]};

test('prepared searches preserve rotation and require a verified country and city for publisher queries',()=>{
  const explore={...job,findPublishers:true};
  assert.deepEqual(prepareBraveQuery(explore,place,plan),{q:publisherQuery(place,plan,16),offset:0});
  for(const [location,settings] of [[place,{...plan,countryCodeVerified:false}],[place,{...plan,countryCode:'UNK'}],[{city:''},plan]]){
    const prepared=prepareBraveQuery(explore,location,settings);
    assert.equal(prepared.offset,2);
    assert.match(prepared.q,/site:foundercal\.com/);
    assert.match(prepared.q,/site:source5\.example\.org/);
    assert.doesNotMatch(prepared.q,/site:source6|connpass/);
  }
});

test('the claim route sends compact searches only after reserving the original lease and negotiating support',async()=>{
  const {search}=await advance({job});
  assert.deepEqual(search.preparedQuery,prepareBraveQuery(job,place,plan));
  const hook=readFileSync(new URL('../../../pb_hooks/opportunity-aggregator.pb.js',import.meta.url),'utf8');
  let claim;
  const services={
    '/aggregator-service.js':{claim:()=>({job:{split:true,nonce:'first'}})},
    '/discovery-runner.js':{batch:()=>({nonce:'next',search})},
    '/brave-budget.js':{permit:(_,input)=>{
      assert.equal(input.token,'token');
      assert.equal(input.nonce,'next');
      return permit;
    }}
  };
  const noop=()=>{};
  runInNewContext(hook,{
    routerAdd:(_,path,handler)=>{if(path.endsWith('{action}'))claim=handler;},
    cronAdd:noop,onRecordAfterCreateSuccess:noop,onRecordAfterUpdateSuccess:noop,
    __hooks:'',require:path=>services[path],$apis:{bodyLimit:noop},$os:{getenv:()=>env.AGGREGATOR_SECRET},$security:{equal:(a,b)=>a===b}
  });
  const call=preparedQuery=>claim({
    request:{header:{get:()=>env.AGGREGATOR_SECRET},pathValue:()=>'claim'},
    requestInfo:()=>({body:{staged:true,batch:true,braveEnabled:true,inlinePermit:true,preparedQuery}}),
    json:(_,data)=>JSON.parse(JSON.stringify(data.next))
  });
  assert.deepEqual(call(false).search.publisherSources,job.publisherSources);
  assert.deepEqual(call(true),{nonce:'next',reservation:permit,search:{allowBrave:true,preparedQuery:search.preparedQuery}});
  delete search.preparedQuery;
  assert.deepEqual(call(true).search.plan,JSON.parse(JSON.stringify(search.plan)));
});

test('compact relay preserves web count, request limits and secret isolation, including a lost acknowledgement',async()=>{
  const original=globalThis.fetch,events=[];
  const preparedQuery=prepareBraveQuery(job,place,plan);
  let reservation=permit;
  globalThis.fetch=async(raw,options)=>{
    const url=new URL(raw),action=url.pathname.split('/').at(-1);
    events.push(action);
    assert.equal(options.redirect,'error');
    if(action==='search'){
      assert.equal(url.origin+url.pathname,'https://api.search.brave.com/res/v1/web/search');
      assert.equal(options.headers['X-Aggregator-Key'],undefined);
      assert.equal(url.searchParams.get('q'),preparedQuery.q);
      assert.deepEqual(url.searchParams.getAll('count'),['20']);
      assert.equal(url.searchParams.get('offset'),'2');
      assert.equal(url.searchParams.get('safesearch'),'strict');
      assert.equal(url.searchParams.get('result_filter'),'web');
      return Response.json({web:{results:[]}});
    }
    assert.equal(url.href,'https://example.org/api/majormap/aggregator/'+action);
    assert.equal(options.headers['X-Subscription-Token'],undefined);
    if(action==='claim'){
      assert.equal(JSON.parse(options.body).preparedQuery,true);
      return Response.json({job:{type:'discover',split:true,nonce:'first'},
        next:{nonce:'next',reservation,search:{allowBrave:true,preparedQuery}}});
    }
    if(action==='step'){
      assert.equal(JSON.parse(options.body).answer.status,'monthly-cap');
      return Response.json({done:true,status:'deferred'});
    }
    assert.equal(action,'search-result');
    assert.equal(JSON.parse(options.headers['X-Discovery-Receipt']).permit,'receipt');
    await options.body.cancel();
    throw Error('lost-ack');
  };
  try{
    await assert.rejects(dispatch(env),/lost-ack/);
    assert.deepEqual(events.splice(0),['claim','search','search-result']);
    reservation={allowed:false,reason:'monthly-cap'};
    assert.equal((await dispatch(env)).result,'deferred');
    assert.deepEqual(events.splice(0),['claim','step']);
    await assert.rejects(dispatch({...env,PB_URL:'https://localhost/'}),/configuration/);
    assert.deepEqual(events,[]);
  }finally{globalThis.fetch=original;}
});
