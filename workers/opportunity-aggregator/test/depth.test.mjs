import test from 'node:test';import assert from 'node:assert/strict';
import {queryFor,braveSearch} from '../src/brave.mjs';import {agendaUrl} from '../src/discovery.mjs';
test('category and page rotation keeps one monthly permit per run',async()=>{
 const plan={country:'Canada',language:'en',terms:['hackathon','competition','scholarship','internship','volunteering','research']},place={country:'Canada',city:'Ottawa'};
 assert.notEqual(queryFor(place,plan,[],new Date(),0),queryFor(place,plan,[],new Date(),1));
 let permits=0,calls=0;const old=globalThis.fetch;
 globalThis.fetch=async url=>{calls++;assert.equal(new URL(url).searchParams.get('count'),'20');assert.equal(new URL(url).searchParams.get('offset'),'1');return Response.json({web:{results:[]}});};
 try{await braveSearch({allowBrave:true,searchCursor:8},place,plan,{ALLOW_BRAVE_DISCOVERY:'true',BRAVE_FREE_PLAN_CONFIRMED:'true',BRAVE_SEARCH_API_KEY:'test'},async action=>action==='brave-permit'?(permits++,{allowed:true,month:'2026-12',permit:'fixture'}):{recorded:true});assert.equal(permits,1);assert.equal(calls,1);}finally{globalThis.fetch=old;}
});
test('nearby API query uses 50 km and remains country-bound; absent coordinates cannot broaden to worldwide',()=>{
 const place={city:'Example',country:'Canada'},plan={countryCode:'CA',terms:['workshop'],city:'Example',nearby:true,origin:{lat:45,lon:-75},searchCursor:1};
 const query=new URL(agendaUrl(place,plan)).searchParams;
 assert.match(query.get('where'),/within_distance.*50 km/);assert.match(query.get('where'),/location_countrycode="CA"/);assert.equal(query.get('limit'),'20');
 assert.match(new URL(agendaUrl(place,{...plan,origin:null})).searchParams.get('where'),/location_city/);
});
