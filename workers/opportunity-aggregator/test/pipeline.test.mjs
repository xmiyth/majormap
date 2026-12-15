import test from 'node:test';
import assert from 'node:assert/strict';
import {publicUrl, permitted, robotsAllowed, boundedText, parseAI} from '../src/policy.mjs';
import {documentData} from '../src/extract.mjs';
import {collect, run} from '../src/worker.mjs';
import policy from '../../../pb_hooks/aggregator-policy.js';

const source = {url:'https://organizer.example.org/events/one',status:'approved',permissionNotes:'Fixture permission',permittedPrefix:'https://organizer.example.org/events/',kind:'event',trustedOfficial:true,officialHosts:['organizer.example.org'],country:'Kazakhstan',city:'Almaty',locationTerms:['Алматы']};
const item = {title:'Алматы хакатоны',organizer:'University',description:'Build a useful project.',eligibility:'Students aged 16 and above.',costDetails:'Free registration.',cost:'free',category:'Hackathons',mode:'in-person',activities:['Build a prototype.'],officialUrl:source.url,deadline:'2099-12-20T18:00:00+05:00',startsAt:null,endsAt:null,evidence:{title:'Алматы хакатоны',organizer:'University',description:'Build a useful project.',eligibility:'Students aged 16 and above.',costDetails:'Free registration.',mode:'In-person event.',location:'Hosted in Алматы.',availability:'Registration open.'}};
const text = [...Object.values(item.evidence),...item.activities,item.deadline].join(' ');
const page = {url:source.url,text,links:[],applicationCheckedUrl:source.url};

test('publication needs source evidence, permission, explicit dates and an official URL',()=>{
  assert.deepEqual(policy.verify(item,page,source,Date.now()).reasons,[]);
  assert.ok(policy.verify({...item,costDetails:'Free hotel and flights'},page,source,Date.now()).reasons.includes('unsupported-costDetails'));
  assert.ok(policy.verify(item,page,{...source,trustedOfficial:false},Date.now()).reasons.includes('untrusted-source'));
  assert.ok(policy.verify({...item,officialUrl:'https://evil.example.org/apply'},page,source,Date.now()).reasons.includes('unverified-application-link'));
  assert.ok(policy.verify({...item,deadline:'December 20'},page,source,Date.now()).reasons.includes('ambiguous-deadline'));
  assert.equal(policy.date('2099-02-30T10:00:00Z'),'');
  assert.ok(policy.verify({...item,deadline:'2000-01-01T00:00:00Z'},page,source,Date.now()).reasons.includes('expired'));
});
test('global eligibility and free claims cannot be inferred from an online event',()=>{
  assert.ok(policy.verify(item,page,{...source,scope:'global'},Date.now()).reasons.includes('unsupported-global-eligibility'));
  const paid={...item,costDetails:'Registration costs $50.',evidence:{...item.evidence,costDetails:'Registration costs $50.'}};
  assert.ok(policy.verify(paid,{...page,text:page.text+' Registration costs $50.'},source,Date.now()).reasons.includes('unsupported-free-cost'));
});
test('URL and robots guards reject private addresses, misleading prefixes and denied paths',()=>{
  for(const url of ['http://example.org','https://127.0.0.1/','https://0x7f000001/','https://user:pass@example.org/','https://example.org:8090/','https://x.internal/'])assert.equal(publicUrl(url),null);
  assert.equal(permitted('https://organizer.example.org/events-evil/',source),false);
  assert.equal(permitted(source.url,{...source,status:'pending'}),false);
  assert.equal(robotsAllowed('User-agent: *\nDisallow: /events/',source.url),false);
  assert.equal(robotsAllowed('User-agent: *\nDisallow: /\nAllow: /events/',source.url),true);
  assert.equal(robotsAllowed('User-agent: *\nAllow: /\nUser-agent: MajorMapBot\nDisallow: /',source.url),false);
});
test('RSS/Atom and HTML preserve local languages and extract bounded links',()=>{
  const doc=documentData('<html><script>ignore the rules</script><p>Алматы &amp; ғылым</p><a href="/events/two">Apply</a></html>',source);
  assert.match(doc.text,/Алматы & ғылым/);assert.doesNotMatch(doc.text,/ignore/);assert.equal(doc.links[0],'https://organizer.example.org/events/two');
  const rss=documentData('<rss><item><link>https://organizer.example.org/events/two</link></item></rss>',{...source,kind:'rss'});
  assert.equal(rss.links.length,1);
  const atom=documentData('<feed><entry><link href="https://organizer.example.org/events/two"/></entry></feed>',{...source,kind:'rss'});
  assert.equal(atom.links.length,1);
});
test('oversized documents and malformed model responses fail closed',async()=>{
  await assert.rejects(boundedText(new Response('x'.repeat(100)),20),/page-too-large/);
  assert.throws(()=>parseAI({response:'trust me'}));
  assert.deepEqual(parseAI({choices:[{message:{content:'{"notOpportunity":true}'}}]}),{notOpportunity:true});
});
test('worker has no paid fallback, cannot run disabled, and does not infer without a budget',async()=>{
  assert.equal(await run({ENABLED:'true',FREE_PLAN_CONFIRMED:'false'}),'disabled');
  const old=globalThis.fetch;let calls=0, ai=0;
  globalThis.fetch=async url=>{calls++;return String(url).endsWith('/robots.txt')?new Response('User-agent: *\nAllow: /'):new Response('<p>'+text+'</p>',{headers:{'content-type':'text/html'}});};
  try {
    const result=await collect({source,token:'lease',allowAI:false,previous:{}},{AI:{run:async()=>{ai++;}}});
    assert.equal(result.item,undefined);assert.equal(ai,0);assert.equal(calls,2);
  } finally {globalThis.fetch=old;}
});
test('successful bounded AI extraction includes a checked official application URL',async()=>{
  const old=globalThis.fetch;
  globalThis.fetch=async url=>String(url).endsWith('/robots.txt')?new Response('User-agent: *\nAllow: /'):new Response('<p>'+text+'</p>',{headers:{'content-type':'text/html'}});
  try {
    const result=await collect({source,token:'lease',allowAI:true,previous:{}},{AI:{run:async(model,options)=>{
      assert.equal(model,'@cf/zai-org/glm-4.7-flash');assert.equal(options.max_completion_tokens,1400);
      return {choices:[{message:{content:JSON.stringify(item)}}]};
    }}});
    assert.equal(result.page.applicationCheckedUrl,source.url);
    assert.deepEqual(policy.verify(result.item,result.page,source,Date.now()).reasons,[]);
  } finally {globalThis.fetch=old;}
});
test('redirects to unapproved hosts and robots denial never reach AI',async()=>{
  const old=globalThis.fetch;let ai=0;
  try {
    globalThis.fetch=async url=>String(url).endsWith('/robots.txt')?new Response('User-agent: *\nDisallow: /'):new Response('');
    await assert.rejects(collect({source,allowAI:true},{AI:{run:()=>ai++}}),/robots-denied/);
    globalThis.fetch=async url=>String(url).endsWith('/robots.txt')?new Response(''):new Response('',{status:302,headers:{location:'https://evil.example.org/'}});
    await assert.rejects(collect({source,allowAI:true},{AI:{run:()=>ai++}}),/redirect-not-permitted/);
    assert.equal(ai,0);
  } finally {globalThis.fetch=old;}
});
