import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {discover,agendaUrl,validPlan,finishDiscovery,prepareLocation} from '../src/discovery.mjs';
import {locationPlan} from '../src/location-plan.mjs';
import {queryFor} from '../src/brave.mjs';
test('upgrade only deterministic English fallbacks without an AI call',async()=>{
 for(const code of ['CZ','DK','BD','PK','NP','GE','UZ','KG','PH','ET']){
  const location={country:new Intl.DisplayNames(['en'],{type:'region'}).of(code)};
  const plan={...locationPlan(location,'US'),countryCode:code,method:'english-vocabulary'};
  let calls=0;
  const result=await prepareLocation({location,plan,allowAI:true},{AI:{run:()=>calls++}});
  assert.equal(calls,0);assert.notEqual(result.plan.language,'en');
  assert.equal(result.cachedPlan.terms.length,6);
  assert.ok(queryFor(location,result.plan,[],undefined,1).includes(result.plan.terms[1]));
  const legacy=await prepareLocation({location,plan:{...plan,method:undefined}},{});
  assert.equal(legacy.cachedPlan.language,result.plan.language);
  const custom=await prepareLocation({location,plan:{...plan,method:undefined,terms:['custom']}},{});
  assert.deepEqual(custom.plan.terms,['custom']);
 }
});
const fixtures=JSON.parse(await readFile(new URL('./discovery.fixtures.json',import.meta.url)));
for(const fixture of fixtures)test('native discovery and geographic filtering: '+fixture.city,async()=>{
  const original=globalThis.fetch,calls=[];
  globalThis.fetch=async raw=>{
    const url=new URL(raw);calls.push(url);
    if(url.hostname==='himalayas.app')return Response.json({jobs:[]});
    if(url.hostname.endsWith('.wikipedia.org'))return Response.json({query:{pages:{1:{pageprops:{wikibase_item:'Q123'}}}}});
    if(url.hostname==='www.wikidata.org'){
      if(url.searchParams.get('list')==='search')return Response.json({query:{search:[{title:'Q999'}]}});
      if(url.searchParams.get('property')==='P297')return Response.json({claims:{P297:[{mainsnak:{datavalue:{value:fixture.plan.countryCode}}}]}});
      return Response.json({claims:{P856:[{mainsnak:{datavalue:{value:'https://university.example.org/'}}}]}});
    }
    if(!url.pathname.endsWith('/records'))return Response.json({metas:{default:{license:'Open License v1.0'}}});
    return Response.json({results:[{canonicalurl:'https://openagenda.com/events/one',location_countrycode:fixture.plan.countryCode,lastdate_end:'2099-01-01T00:00:00Z'},{canonicalurl:'https://openagenda.com/events/expired',location_countrycode:fixture.plan.countryCode,lastdate_end:'2000-01-01T00:00:00Z'},{canonicalurl:'https://openagenda.com/events/wrong-country',location_countrycode:'XX',lastdate_end:'2099-01-01T00:00:00Z'}]});
  };
  try{
    let ai=0;
    const result=await discover({token:'test',location:fixture,allowAI:true},{AI:{run:async(_model,input)=>{assert.equal(input.chat_template_kwargs.enable_thinking,false);assert.equal(input.max_completion_tokens,500);ai++;return {response:JSON.stringify(fixture.plan)};}}});
    assert.equal(ai,1);assert.deepEqual(result.links,['https://university.example.org/','https://openagenda.com/events/one']);
    assert.equal(result.licensed.provider,'openagenda-public');
    const wiki=calls.find(url=>url.hostname.endsWith('.wikipedia.org'));
    assert.equal(wiki.hostname,fixture.plan.language+'.wikipedia.org');
    assert(wiki.searchParams.get('gsrsearch').includes(fixture.plan.city));
    const filter=calls.find(u=>u.pathname.endsWith('/records')).searchParams.get('where');assert(filter.includes(fixture.plan.countryCode));assert(filter.includes(fixture.plan.terms[2]));assert(filter.includes('location_city='));
    calls.length=0;
    await discover({token:'test',location:{country:fixture.country,city:''},plan:result.plan,allowAI:false},{});
    assert(!calls.find(u=>u.pathname.endsWith('/records')).searchParams.get('where').includes('location_city='));
    assert(!calls[0].searchParams.get('gsrsearch').includes(fixture.plan.city));
  }finally{globalThis.fetch=original;}
});
test('Brave is only a reserved, explicitly configured fallback; provider failures do not trigger paid calls',async()=>{
 const original=globalThis.fetch;let brave=0;
 globalThis.fetch=async raw=>{if(new URL(raw).hostname==='api.search.brave.com'){brave++;return Response.json({web:{results:[{url:'https://organizer.example.org/event'},{url:'https://127.0.0.1/'}]}});}return new Response('',{status:429,headers:{'Retry-After':'172800'}});};
 const env={ALLOW_BRAVE_DISCOVERY:'true',BRAVE_FREE_PLAN_CONFIRMED:'true',BRAVE_SEARCH_API_KEY:'fixture'};
 try{
  const job={token:'test',location:fixtures[0],plan:{...fixtures[0].plan,countryCodeVerified:true},allowBrave:false};
  const noFallback=await discover(job,env);assert.equal(brave,0);assert.deepEqual(noFallback.links,[]);assert(noFallback.diagnostics.filter(s=>s.startsWith('openagenda-')||s.startsWith('wikidata-')||s.startsWith('local-events-')).every(s=>s.includes('429')));assert(noFallback.retryAt>Date.now()+170000000);assert.equal(noFallback.error,'discovery-providers-unavailable');
  assert.equal((await discover({...job,allowBrave:true},{...env,BRAVE_FREE_PLAN_CONFIRMED:'false'})).links.length,0);assert.equal(brave,0);
  const searched=await discover({...job,allowBrave:true},env,async action=>action==='brave-permit'?{allowed:true,month:'2026-12',permit:'fixture'}:{recorded:true});
  assert.deepEqual(searched.links,[],'unverified Brave results must not be persisted');assert.equal(searched.braveResult.hits,1);assert.equal(brave,1);
 }finally{globalThis.fetch=original;}
});
test('missing language budget stays explicit and is not cached as a native plan',async()=>{
 const original=globalThis.fetch;globalThis.fetch=async()=>Response.json({});
 try{
  const result=await discover({token:'test',location:{country:'Iceland',city:'Akureyri'},allowAI:false},{});
  assert.equal(result.plan.countryCode,'IS');assert.equal(result.plan.method,'english-vocabulary');
  assert(result.diagnostics.includes('english-fallback-native-plan-unavailable'));
  const unknown=await discover({token:'test',location:{country:'Unresolved example',city:'Example'},allowAI:false},{});
  assert.equal(unknown.plan,null);
 }finally{globalThis.fetch=original;}
 assert.equal(validPlan({language:'../evil',countryCode:'JP'}),null);
 assert(!new URL(agendaUrl({city:''},fixtures[0].plan)).searchParams.get('where').includes('location_city='));
});
test('every picker country has an independent ISO code even during a Wikidata outage',async()=>{
 const countries=JSON.parse(await readFile(new URL('../../../src/data/locations.json',import.meta.url)));
 const codes=JSON.parse(await readFile(new URL('../src/country-codes.json',import.meta.url)));
 assert.deepEqual(codes,Object.fromEntries(countries.map(c=>[c.name,c.code])));
});

test('a previously known connpass event cannot trigger an automated calendar refresh',async()=>{
 const original=globalThis.fetch,calls=[];
 globalThis.fetch=async raw=>{const u=new URL(raw);calls.push(u);if(u.hostname==='www.hackathonmaxxing.com')return new Response('',{status:404});return Response.json({});};
 try{
  await discover({location:{country:'Japan',city:'Tokyo'},plan:{...fixtures[0].plan,countryCodeVerified:true},discoveryPass:1,knownEvents:['https://hfs.connpass.com/event/123/'],allowBrave:false},{});
  assert(calls.some(u=>u.hostname==='foundercal.com'));
  assert(!calls.some(u=>u.hostname.includes('connpass')||u.hostname==='api.search.brave.com'));
 }finally{globalThis.fetch=original;}
 const url=new URL(agendaUrl({city:'Paris'},{countryCode:'FR',city:'Paris',terms:['atelier']}));assert(!url.searchParams.get('where').includes('location_address'));
});
test('only independently declared same-host public sitemaps reach pending review',async()=>{
 const old=globalThis.fetch,calls=[];
 globalThis.fetch=async (url,options)=>{
  calls.push(url);assert.equal(options.redirect,'error');
  if(url.startsWith('https://blocked.org/'))return new Response('User-agent: *\nDisallow: /\nSitemap: https://blocked.org/sitemap.xml');
  if(url.startsWith('https://other.edu/'))return new Response('Sitemap: https://unrelated.edu/sitemap.xml');
  return new Response('User-agent: *\nAllow: /\nSitemap: https://school.edu/sitemap.xml');
 };
 try{
  const urls=['https://school.edu/private-term','https://school.edu/again','https://blocked.org/apply','https://other.edu/secret','https://unused.edu/event'];
  const state={place:fixtures[0],plan:{...fixtures[0].plan,countryCodeVerified:true},diagnostics:[],links:[],freshCount:0,retryAt:0};
  const payload=await finishDiscovery({allowBrave:true,findPublishers:true},state,{status:'ok',urls});
  assert.deepEqual(calls,['https://school.edu/robots.txt','https://blocked.org/robots.txt','https://other.edu/robots.txt']);
  assert.deepEqual(payload.links,['https://school.edu/sitemap.xml']);
  assert.equal(payload.braveResult.sitemaps,1);
  assert.deepEqual(payload.publisherCandidates,[]);
  assert.ok(!JSON.stringify(payload).includes('private-term'));
  calls.length=0;
  await finishDiscovery({allowBrave:true,findPublishers:true,mappedHosts:['school.edu']},
    {...state,diagnostics:[],links:[]},{status:'ok',urls});
  assert.deepEqual(calls,['https://blocked.org/robots.txt','https://other.edu/robots.txt','https://unused.edu/robots.txt']);
 }finally{globalThis.fetch=old;}
});
test('relayed search hits cannot reach connpass through previously approved publishers',async()=>{
 const original=globalThis.fetch,calls=[];
 globalThis.fetch=async raw=>{calls.push(new URL(raw).hostname);return new Response('');};
 try{
  const publisherSources=['group.connpass.com','connpass.com','publisher.example.org'].map(host=>({permittedPrefix:'https://'+host+'/',status:'approved',permissionNotes:'fixture',trustedOfficial:true,allowChildren:true}));
  const urls=publisherSources.map(source=>source.permittedPrefix+'event/123/');
  const state={place:fixtures[0],plan:{...fixtures[0].plan,countryCodeVerified:true},diagnostics:[],freshCount:0,retryAt:0};
  const payload=await finishDiscovery({allowBrave:true,publisherSources},state,{status:'ok',urls});
  assert.deepEqual(calls,['publisher.example.org','publisher.example.org']);
  assert.equal(payload.braveResult.hits,1);
 }finally{globalThis.fetch=original;}
});
