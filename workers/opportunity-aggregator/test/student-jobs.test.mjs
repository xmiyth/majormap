import test from 'node:test';
import assert from 'node:assert/strict';
import {jobPrefix} from '../src/student-jobs.mjs';
test('job API cancels after three complete objects, handles nested and escaped JSON',async()=>{
 const jobs=[{title:'Intern "one"',nested:{array:[1,2]}},{title:'Praktikum',description:'braces { }'}, {title:'Estágio'}, {description:'x'.repeat(100000)}];
 let cancelled=false,position=0;const encoded=new TextEncoder().encode(JSON.stringify({comments:'API',jobs}));
 const stream=new ReadableStream({pull(c){if(position>=encoded.length){c.close();return;}c.enqueue(encoded.slice(position,position+=11));},cancel(){cancelled=true;}});
 assert.deepEqual(await jobPrefix(new Response(stream)),jobs.slice(0,3));assert(cancelled);assert(position<65536);
});
test('oversized first record fails closed without unbounded reads; retry-after preserved',async()=>{
 assert.deepEqual(await jobPrefix(Response.json({jobs:[{description:'x'.repeat(70000)}]})),[]);
 await assert.rejects(()=>jobPrefix(new Response('',{status:429,headers:{'Retry-After':'3600'}})),e=>e.message==='provider-http-429'&&e.retryAt>Date.now());
});
