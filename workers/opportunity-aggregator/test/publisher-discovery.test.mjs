import test from 'node:test';
import assert from 'node:assert/strict';
import {verifiedPublishers} from '../src/publisher-discovery.mjs';
test('unreviewed search results are not fetched or retained',async()=>{
 const original=globalThis.fetch;globalThis.fetch=async()=>{throw Error('unexpected fetch');};
 try{assert.deepEqual(await verifiedPublishers(['https://example.org/event'],[]),[]);}finally{globalThis.fetch=original;}
});
test('reviewed publisher canonical URL must be independently obtained and permitted',async()=>{
 const original=globalThis.fetch;
 const source={id:'fixture',status:'approved',permissionNotes:'Fixture permission',trustedOfficial:true,allowChildren:true,permittedPrefix:'https://example.org/'};
 globalThis.fetch=async url=>new Response(String(url).endsWith('robots.txt')?'User-agent: *\nAllow: /':'<link rel="canonical" href="https://example.org/verified-event">');
 try{assert.deepEqual(await verifiedPublishers(['https://example.org/search-hit'],[source]),[{sourceId:'fixture',url:'https://example.org/verified-event'}]);}finally{globalThis.fetch=original;}
});
