import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{dispatch} from '../src/scheduler.mjs';
import {advance} from '../src/stages.mjs';
import {present} from '../src/presentation.mjs';
import {createHash} from 'node:crypto';

test('split turns isolate search, stream large responses once and yield before translation',async()=>{
 const original=globalThis.fetch,events=[];
 const env={ENABLED:'true',FREE_PLAN_CONFIRMED:'true',PB_URL:'https://example.org',AGGREGATOR_SECRET:'x'.repeat(32),
   ALLOW_BRAVE_DISCOVERY:'true',BRAVE_FREE_PLAN_CONFIRMED:'true',BRAVE_SEARCH_API_KEY:'secret',
   AI:{run:async()=>{events.push('ai');return {response:'{}'};}}};
 const search={place:{city:'Fixture'},plan:{country:'Example',terms:['workshop']},allowBrave:true,token:'lease'};
 let claim=0,stream;
 globalThis.fetch=async(url,options)=>{
   const action=new URL(url).pathname.split('/').at(-1);
   events.push(action);
   if(action==='claim'){
     assert.equal(JSON.parse(options.body).split,true);
     assert.equal(JSON.parse(options.body).inlinePermit,true);
     const next=[{paused:true,stages:4},{nonce:'search-only',search,stages:1,reservation:{allowed:true,permit:'receipt',month:'2026-12'}},{nonce:'english',ai:{max_completion_tokens:4000}}][claim++];
     return Response.json({job:{type:'discover',resumed:claim>1,nonce:'first',split:true},next});
   }
   if(action==='brave-permit'){
     assert.equal(JSON.parse(options.body).nonce,'search-only');
     return Response.json({allowed:true,permit:'receipt',month:'2026-12'});
   }
   if(action==='search'){
     const result=Response.json({web:{results:[{description:'x'.repeat(200000)}]}});
     stream=result.body;return result;
   }
   if(action==='search-result'){
     assert.equal(options.body,stream);
     assert.equal(stream.locked,false);
     assert.equal(options.headers['X-Subscription-Token'],undefined);
     assert.equal(JSON.parse(options.headers['X-Discovery-Receipt']).permit,'receipt');
     await stream.cancel();
     return Response.json({paused:true,stages:1});
   }
   assert.equal(action,'step');
   assert.equal(JSON.parse(options.body).answer,'{}');
   return Response.json({done:true,status:'recorded'});
 };
 try{
   assert.equal((await dispatch(env)).result,'checkpointed');
   assert.deepEqual(events.splice(0),['claim']);
   const hit=await dispatch(env,true);
   assert.equal(hit.result,'checkpointed');assert.equal(hit.brave,1);assert.equal(hit.ai,0);
   assert.deepEqual(events.splice(0),['claim','search','search-result']);
   assert.equal((await dispatch(env,true)).result,'recorded');
   assert.deepEqual(events,['claim','ai','step']);
 }finally{globalThis.fetch=original;}
});

test('intermediate ticks only check urgent city work and cannot fall through to a provider',async()=>{
 const original=globalThis.fetch, claims=[];
 globalThis.fetch=async(url,options)=>{
  assert.equal(new URL(url).pathname,'/api/majormap/aggregator/claim');
  claims.push(JSON.parse(options.body));
  return Response.json({job:null,reason:'nothing-due'});
 };
 try{
  const env={ENABLED:'true',FREE_PLAN_CONFIRMED:'true',PB_URL:'https://example.org',AGGREGATOR_SECRET:'x'.repeat(32)};
  for(const minute of [0,5,10,15,20,25])await worker.scheduled({scheduledTime:Date.UTC(2026,11,22,12,minute)},env);
  assert.deepEqual(claims.map(c=>c.urgentOnly),[false,true,true,false,true,true]);
  assert(claims.every(c=>c.discoveryEnabled&&c.staged));
 }finally{globalThis.fetch=original;}
});

test('the edge schedules bounded steps, uses the reserved model and discards extra AI output',async()=>{
 const original=globalThis.fetch,requests=[];
 const env={ENABLED:'true',FREE_PLAN_CONFIRMED:'true',PB_URL:'https://example.org',AGGREGATOR_SECRET:'x'.repeat(32),
   AI:{run:async(model,request)=>{
     assert.equal(model,'@cf/zai-org/glm-4.7-flash');
     assert.equal(request.max_completion_tokens,500);
     return {response:'{}',metadata:'ignored'};
   }}};
 globalThis.fetch=async(url,options)=>{
   requests.push(JSON.parse(options.body));
   return Response.json([{job:{type:'discover',nonce:'first'}},{nonce:'next',ai:{max_completion_tokens:500}},
     {done:true,status:'published'}][requests.length-1]);
 };
 try{
   assert.equal((await dispatch({...env,FREE_PLAN_CONFIRMED:'false'})).result,'disabled');
   const result=await dispatch(env,true);
   assert.deepEqual(requests.slice(1),[{nonce:'first',answer:null},{nonce:'next',answer:'{}'}]);
   assert.equal(result.ai,1);assert.equal(result.result,'published');
   let count=0;
   globalThis.fetch=async()=>Response.json(++count===1?{job:{type:'discover',nonce:'1'}}:{nonce:String(count)});
   assert.equal((await dispatch(env)).result,'checkpointed');
   assert.equal(count,11);
 }finally{globalThis.fetch=original;}
});

test('candidate and English stages survive serialization, reuse verified fields and never refetch',async()=>{
 const original=globalThis.fetch;
 let reads=0;
 globalThis.fetch=async()=>{reads++;throw Error('unexpected-provider-request');};
 try{
   const job={type:'presentation',token:'test',allowPresentationAI:true,items:[{sourceId:'example',title:'Student project'}]};
   const first=await advance({job});
   assert.equal(first.next,'translated');
   const answer=JSON.stringify({items:[{id:0,unchanged:true}]});
   const done=await advance({job,stage:first.next,state:JSON.parse(JSON.stringify(first.state)),answer});
   assert.equal(done.payload.displayUpdates[0].fields.title,'Student project');
   const p=done.payload.displayUpdates[0];
   p.fieldHashes={title:createHash('sha256').update(JSON.stringify(['title','Student project'])).digest('hex')};
   const cached=await advance({job:{...job,presentations:[p]}});
   assert.equal(cached.ai,undefined);
   assert.equal(cached.payload.displayUpdates[0].fields.title,'Student project');
   assert.equal(reads,0);
 }finally{globalThis.fetch=original;}
});

test('large exact English caches skip inference only for the identical source and text',async()=>{
 const job={type:'discover',location:{country:'Germany',city:'Berlin'},allowPresentationAI:true};
 const make=()=>({localListings:{provider:'hackathonmaxxing',status:'checked',
   city:{name:'Berlin',slug:'berlin',country:'Germany'},updatedAt:new Date().toISOString(),
   records:[{id:'fixture:1',title:'Student practical coding workshop',summary:'Students build practical projects together and get feedback in a hands-on workshop.',organizer:'Fixture',city:'berlin',country:'Germany',mode:'in-person',status:'upcoming',venue:'Fixture campus',start:'2099-01-01T10:00:00Z',end:'2099-01-01T12:00:00Z',page_url:'https://www.hackathonmaxxing.com/event/fixture-local'}]}});
 let attempts=0;
 const env={AI:{run:async()=>{attempts++;return null;}}};
 const original=await present(make(),job,env);
 const {sourceId,hash}=original.localListings.presentations[0];
 job.cached=[createHash('sha256').update(JSON.stringify([sourceId,hash])).digest('hex')];
 assert.equal(attempts,1);
 assert.ok((await present(make(),job,env)).diagnostics.includes('presentation-cached-1'));
 assert.equal(attempts,1);
 const changed=make();changed.localListings.records[0].title+=' advanced';
 await present(changed,job,env);assert.equal(attempts,2);
 const other=make();other.localListings.records[0].id='fixture:2';
 await present(other,job,env);assert.equal(attempts,3);
});

test('batched search reaches the fixed Brave endpoint once with an atomic permit and no persisted snippets',async()=>{
 const original=globalThis.fetch,events=[];
 const env={ENABLED:'true',FREE_PLAN_CONFIRMED:'true',PB_URL:'https://example.org',AGGREGATOR_SECRET:'x'.repeat(32),
   ALLOW_BRAVE_DISCOVERY:'true',BRAVE_FREE_PLAN_CONFIRMED:'true',BRAVE_SEARCH_API_KEY:'test-key'};
 const search={place:{city:'Test'},plan:{country:'Example',terms:['competition']},allowBrave:true,token:'lease'};
 globalThis.fetch=async(raw,options)=>{
   const url=new URL(raw);
   if(url.hostname==='api.search.brave.com'){
     events.push('provider');
     assert.equal(options.headers['X-Subscription-Token'],env.BRAVE_SEARCH_API_KEY);
     return Response.json({web:{results:[{url:'https://example.org/item',description:'ignored'},{url:'http://localhost/'}]}});
   }
   assert.equal(url.hostname,'example.org');
   assert.ok(!options.body.includes('test-key'));
   const action=url.pathname.split('/').at(-1),body=JSON.parse(options.body);
   events.push(action);
   if(action==='claim'){
     assert.equal(body.batch,true);
     return Response.json({job:{nonce:'old',type:'discover'},next:{nonce:'next',stages:4,search}});
   }
   if(action==='brave-permit')return Response.json({allowed:true,permit:'single',month:'2026-12'});
   if(action==='brave-report'){
     assert.equal(body.permit,'single');assert.equal(body.status,'ok');
     return Response.json({recorded:true});
   }
   assert.equal(body.nonce,'next');
   assert.deepEqual(body.answer.urls,['https://example.org/item']);
   assert.ok(!options.body.includes('ignored'));
   return Response.json({stages:1,done:true,status:'recorded'});
 };
 try{
   const result=await dispatch(env,true);
   assert.equal(result.stages,5);assert.equal(result.brave,1);
   assert.deepEqual(events,['claim','brave-permit','provider','brave-report','step']);
 }finally{globalThis.fetch=original;}
});
