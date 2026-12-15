import test from 'node:test';import assert from 'node:assert/strict';import {localEvents} from '../src/local-events.mjs';
test('city feed is dynamic, bounded, country-checked and does not fetch organizer pages',async()=>{
 const original=globalThis.fetch,calls=[];globalThis.fetch=async raw=>{const u=new URL(raw);calls.push(u);assert.equal(u.hostname,'www.hackathonmaxxing.com');return Response.json({city:{name:'Example City',slug:'example-city',country:'Example Country',status:'live'},last_refresh:new Date().toISOString(),events:[]});};
 try{const d=await localEvents({city:'Example City',country:'Example Country'},{},3);assert.equal(d.status,'checked');assert.equal(calls.length,1);assert.equal(calls[0].pathname,'/example-city.json');assert.equal(calls[0].searchParams.get('limit'),'20');}finally{globalThis.fetch=original;}
});
test('unsupported city and pending coverage are not reported as searched empty',async()=>{
 const original=globalThis.fetch;try{globalThis.fetch=async()=>new Response('',{status:404});assert.equal((await localEvents({country:'Japan',city:'Tokyo'},{},3)).status,'unsupported-city');globalThis.fetch=async()=>Response.json({city:{status:'launching_soon'},events:[]});assert.equal((await localEvents({country:'Brazil',city:'Sao Paulo'},{},3)).status,'coverage-pending');}finally{globalThis.fetch=original;}
});
