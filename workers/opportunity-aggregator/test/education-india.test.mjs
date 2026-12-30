import test from 'node:test';
import assert from 'node:assert/strict';
import {educationIndia} from '../src/education-india.mjs';
import education from '../../../pb_hooks/education-india.js';

const now=Date.parse('2027-01-01T12:00:00Z'),place={city:'Example City',country:'India'};
const root='https://educationusa.in/',archive=root+'eventcenter/example-city/',feed=archive+'feed/';
const event=root+'event/student-workshop/',link='https://example.org/register';
const title='Student Workshop',venue='Example Center, 24 Example Road, Example City';
const body='<p>Date: Wednesday, January 20, 2027<br />Time: 3:00–4:00 p.m. IST<br />Venue: '+venue+' – 123456<br />'+
 'Mode: In-person<br />Audience: High school students, school counselors and educators.<br />Register here: '+link+'</p>'+
 '<p>This is a free in-person session. Prior registration is required.</p>';
const detail='<section><h2>'+title+'</h2>'+body+'<div class="row"><div><span>Location:</span></div><p>'+venue+'</p>'+
 '<a href="'+link+'" class="register_now_link">Register Now</a></div></section>';
const item='<item><title>'+title+'</title><link>'+event+'</link><pubDate>Mon, 21 Dec 2026 08:46:21 +0000</pubDate>'+
 '<content:encoded><![CDATA['+body+']]></content:encoded></item>';
const rss='<rss><channel><title>Example City Archives - EducationUSA India</title><link>'+archive+'</link>'+
 '<lastBuildDate>Tue, 22 Dec 2026 09:36:06 +0000</lastBuildDate><language>en-US</language>'+item+'</channel></rss>';

async function run(replace={},places=[place]){
 const calls=[],docs={
  [root+'robots.txt']:'User-agent: *\nAllow: /',
  [root+'events/']:'<select name="by_center"><option value="1">Example City</option></select>',
  [archive]:'<link rel="alternate" type="application/rss+xml" href="'+feed+'" />',
  [feed]:rss,[event]:detail,...replace
 };
 const groups=await educationIndia(places,async(url,max,kind)=>{
  calls.push(url);
  assert.ok(Object.hasOwn(docs,url),url);
  assert.equal(kind,url===feed?'rss':url.endsWith('robots.txt')?'robots':'organizer');
  return docs[url];
 },now);
 return {calls,groups};
}
test('India checks syndicated session facts against the matching public page without following sign-up links',async()=>{
 const {calls,groups:[b,near,foreign]}=await run({},[place,{...place,city:'Nearby'},{...place,country:'Elsewhere'}]);
 assert.equal(calls.length,5);assert.equal(near.records.length,0);assert.equal(foreign.records.length,0);
 assert.equal(b.records.length,1);assert.equal(b.complete,false);
 const [row]=b.records,data=education.convert(row,b,place,now);
 assert.equal(data.officialUrl,event);assert.equal(data.startsAt,'2027-01-20T09:30:00.000Z');
 assert.equal(data.endsAt,'2027-01-20T10:30:00.000Z');assert.equal(data.deadline,'');
 assert.equal(data.levels.length,4);assert.equal(data.cost,'free');
 assert.equal(data.category,'Workshops');assert.ok(!JSON.stringify(b).includes(link));
 for(const patch of [{venue:'Example Center, Nearby'},{mode:'online'},{registrationOpen:false},{students:false},
  {country:'Elsewhere'},{url:'https://example.org/event/'},{feed:'https://example.org/rss'}]){
  assert.equal(education.convert({...row,...patch},b,place,now),null);
 }
 assert.equal(education.convert(row,b,place,Date.parse(row.start)),null);
});
test('closed, ambiguous, mismatched and non-syndicated program listings stay out',async()=>{
 for(const [from,to] of [['In-person','Virtual'],['High school students','School administrators'],['Wednesday','Tuesday'],
  ['January 20','January 44'],[' IST',''],['Prior registration is required','Registration opens soon'],
  ['High school students','High school students only if selected'],['Example City –','Other City –'],
  ['This is','Students are not eligible. This is']]){
  const bad=body.replace(from,to);
  const {groups:[b]}=await run({[feed]:rss.replace(body,bad),[event]:detail.replace(body,bad)});
  assert.equal(b.records.length,0,from);
 }
 for(const page of [detail.replace('January 20','January 21'),detail.replace('Register Now','Join waitlist'),
   detail.replace('>Register Now',' disabled>Register Now'),detail.replace('>Register Now','>Registration closed'),
   detail.replace('<div class="row">','<div class="row">Sold out'),detail.replace(link,'https://example.org/another'),
   detail.replace(venue,'Nearby'),'<meta name="robots" content="noindex">'+detail]){
  assert.equal((await run({[event]:page})).groups[0].records.length,0);
 }
 assert.ok(!(await run({[archive]:'<html></html>'})).calls.includes(feed));
 assert.ok(!(await run({[root+'robots.txt']:'User-agent: *\nDisallow: /event/'})).calls.includes(event));
 assert.ok(!(await run({[feed]:rss.replace(event,'https://bad.example.com/post')})).calls.includes(event));
 await assert.rejects(run({[feed]:rss.replace('Example City Archives','Other Archives')}),/invalid-catalog/);
});
test('the published eligibility stays within the audience confirmed by both sources',async()=>{
 for(const audience of ['Students','Undergraduate students','Graduate students']){
  const {groups:[b]}=await run({[feed]:rss.replace('High school students',audience),[event]:detail.replace('High school students',audience)});
  const data=education.convert(b.records[0],b,place,now);
  assert.ok(data.eligibility.startsWith(audience+' are '));
  assert.deepEqual(data.levels,audience==='Students'?[]:['University']);
 }
});
test('one directory bounds a 40-place batch and a large archive cannot exhaust the runner',async()=>{
 const places=[place,...Array.from({length:39},(_,i)=>({country:'India',city:'Other '+i}))];
 const {calls,groups}=await run({[feed]:rss.replace(item,item.repeat(20))},places);
 assert.equal(groups.length,40);assert.equal(groups[0].scanned,20);
 assert.equal(calls.length,5);assert.equal(groups[0].records.length,1);
 assert.ok(calls.every(u=>u.startsWith(root)&&!u.includes('other')));
});
