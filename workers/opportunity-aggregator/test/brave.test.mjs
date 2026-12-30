import test from 'node:test';import assert from 'node:assert/strict';import {braveSearch,responseStatus,queryFor} from '../src/brave.mjs';
test('attempt is persistently reserved before fetch, failures report without retry',async()=>{
 const old=globalThis.fetch,events=[];globalThis.fetch=async()=>{events.push('fetch');throw Error('network');};
 try{const d=await braveSearch({token:'fixture',allowBrave:true},{city:'Tokyo'},{city:'native city',country:'native country',terms:['student']},{ALLOW_BRAVE_DISCOVERY:'true',BRAVE_FREE_PLAN_CONFIRMED:'true',BRAVE_SEARCH_API_KEY:'fixture'},async(action,data)=>{events.push(action);if(action==='brave-report')assert.equal(data.status,'request-failed');return action==='brave-permit'?{allowed:true,permit:'fixture',month:'2026-12'}:{recorded:true};});assert.deepEqual(events,['brave-permit','fetch','brave-report']);assert.equal(d.status,'request-failed');}finally{globalThis.fetch=old;}
});
test('cap or unavailable budget prevents provider access',async()=>{
 const old=globalThis.fetch;globalThis.fetch=async()=>{throw Error('must not fetch');};
 try{const env={ALLOW_BRAVE_DISCOVERY:'true',BRAVE_FREE_PLAN_CONFIRMED:'true',BRAVE_SEARCH_API_KEY:'fixture'};assert.equal((await braveSearch({allowBrave:true},{},{},env,async()=>({allowed:false,reason:'monthly-cap'}))).status,'monthly-cap');assert.equal((await braveSearch({allowBrave:true},{},{},env)).status,'budget-unavailable');}finally{globalThis.fetch=old;}
});
test('credit exhaustion differs from transient rate limiting and unlimited quota headers',()=>{
 assert.equal(responseStatus(new Response('',{status:402}),{}),'credits-exhausted');
 assert.equal(responseStatus(new Response('',{status:429}),{error:{code:'QUOTA_LIMITED'}}),'credits-exhausted');
 assert.equal(responseStatus(new Response('',{status:429}),{error:{code:'RATE_LIMITED'}}),'rate-limited');
 assert.equal(responseStatus(new Response('',{headers:{'x-ratelimit-limit':'50, 0','x-ratelimit-remaining':'49, 0'}}),{}),'ok');
 assert.equal(responseStatus(new Response('',{headers:{'x-ratelimit-limit':'50, 1000','x-ratelimit-remaining':'49, 0'}}),{}),'credits-exhausted');
});
test('city query precedes the shared country fallback and uses native terms',()=>{
 const p={city:'Native City',country:'Native Country',terms:['native scholarship','native hackathon']};assert(queryFor({city:'City'},p).startsWith('Native City Native Country'));assert(queryFor({city:''},p).startsWith('Native Country'));assert(!queryFor({city:''},p).includes('Native City'));
});
test('Japanese searches rotate student topics on collectable sources and keep country searches separate',()=>{
 const plan={city:'東京',country:'日本',countryCode:'JP',language:'ja',terms:['ハッカソン','コンテスト','奨学金']};
 const hosts=['foundercal.com','openagenda.com','connpass.com','group.connpass.com','university.example.org'];
 const queries=Array.from({length:8},(_,i)=>queryFor({city:'Tokyo'},plan,hosts,undefined,i));
 assert.equal(new Set(queries).size,8);
 for(const q of queries){
  assert(q.includes('東京 OR Tokyo'));assert(q.includes('高校生'));assert(!q.includes('connpass'));
  for(const host of ['foundercal.com','openagenda.com','university.example.org'])assert(q.includes('site:'+host));
 }
 assert(queries[2].includes('奨学金 OR scholarship'));assert(queries[6].includes('ワークショップ OR workshop'));
 const country=queryFor({city:''},plan,hosts);
 assert(country.startsWith('日本 '));assert(!/東京|Tokyo|connpass/.test(country));
});
test('a stale approved prefix cannot add connpass to search targets or direct search results',async()=>{
 const old=globalThis.fetch,queries=[];
 globalThis.fetch=async url=>{
  queries.push(new URL(url).searchParams.get('q'));
  return Response.json({web:{results:[{url:'https://connpass.com/event/123.ics'},{url:'https://GROUP.connpass.com/event/123/'},{url:'https://foundercal.com/events/example'}]}});
 };
 try{
  const env={ALLOW_BRAVE_DISCOVERY:'true',BRAVE_FREE_PLAN_CONFIRMED:'true',BRAVE_SEARCH_API_KEY:'fixture'};
  const job={allowBrave:true,publisherSources:[{permittedPrefix:'https://group.connpass.com/'}]};
  const result=await braveSearch(job,{city:'Tokyo'},{language:'ja',countryCode:'JP',city:'東京'},env,async action=>action==='brave-permit'?{allowed:true,month:'2026-12',permit:'fixture'}:{recorded:true});
  assert.equal(queries.length,1);assert(!queries[0].includes('connpass'));assert(queries[0].includes('site:foundercal.com'));
  assert.deepEqual(result.urls,['https://foundercal.com/events/example']);
 }finally{globalThis.fetch=old;}
});

test('twenty-result search envelopes above 64 KB remain bounded and usable',async()=>{
 const old=globalThis.fetch;globalThis.fetch=async()=>Response.json({web:{results:[{url:'https://publisher.example/event',description:'x'.repeat(70000)}]}});
 try{const result=await braveSearch({allowBrave:true},{city:'Example'},{country:'Example',terms:['workshop']},{ALLOW_BRAVE_DISCOVERY:'true',BRAVE_FREE_PLAN_CONFIRMED:'true',BRAVE_SEARCH_API_KEY:'fixture'},async action=>action==='brave-permit'?{allowed:true,month:'2026-12',permit:'fixture'}:{recorded:true});assert.equal(result.status,'ok');assert.deepEqual(result.urls,['https://publisher.example/event']);}finally{globalThis.fetch=old;}
});
