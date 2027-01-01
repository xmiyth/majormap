import test from 'node:test';
import assert from 'node:assert/strict';
import {kulighthouse} from '../src/kulighthouse.mjs';
import publication from '../../../pb_hooks/kulighthouse.js';
import display from '../../../pb_hooks/opportunity-presentation.js';
const site='https://lighthouse.ku.dk/',platform='https://platform.lighthouse.ku.dk/';
const index=site+'en/events/',campus=site+'en/find-lighthouse/';
const feed=platform+'api/program/00000000-0000-0000-0000-000000000000/events',url=platform+'event/test';
const now=Date.parse('2027-01-01T13:00:00Z'),place={city:'Test Town',country:'Denmark'};
const title='Community Breakfast at KU Lighthouse @Campus';
const description='Join our Community Breakfast and meet Lighthouse staff and fellow entrepreneurs on Wednesdays 9-10. '+
 'No need to sign-up, simply join us. Get help with innovation for UCPH students and researchers. '+
 'NOTE: No community breakfast on March 24th (Easter Break)';
const event={url,title,headline:title,description,venueType:'offline',venueName:'KU Lighthouse',program:'',
 address:'Test Street 8a, 1234 Test Town N',addressCoordinates:'55.1,12.1',externalLink:null,link:null,
 startDate:'2026-09-30 09:00:00',endDate:'2027-04-01 10:00:00',timezone:'Europe/Paris',
 registrationDeadline:null,registrationLimit:null,registrations:null};
const listing={name:title,headline:title,description,venue:'KU Lighthouse',venue_type:'offline',is_draft:false,dateTbd:false,
 address:event.address,address_coordinates:event.addressCoordinates,program:null,startDate:event.startDate,endDate:event.endDate,
 timezone:event.timezone,registration_deadline:null,signups_disabled:true,registration_closed:true,capacity_reached:false,link:null,external_link:null};
function detail(row){
 const data=JSON.stringify({component:'Events/PublicShow',props:{event:row}}).replaceAll('"','&quot;');
 return '<div id="app" data-page="'+data+'"></div>';
}
async function run(config={},time=now){
 const docs={[site+'robots.txt']:'',[platform+'robots.txt']:'',[index]:'<script>getFeed("'+feed+'")</script>',
  [campus]:'<h4>Test Street 8A</h4><h4>1234 Test Town N</h4>',[feed]:JSON.stringify([event]),[url]:detail(listing),...config};
 const calls=[];
 const groups=await kulighthouse([place,{...place,city:'Other'},{...place,country:'Other'}],async(u,max,kind)=>{
  calls.push(u);
  assert.ok(Object.hasOwn(docs,u));assert.ok(docs[u].length<max);
  assert.equal(kind,u===feed?'json':u.endsWith('robots.txt')?'robots':'organizer');
  return docs[u];
 },time);
 return {calls,groups};
}
test('published campus directory and public event confirm a weekly student drop-in',async()=>{
 const {calls,groups:[b,near,foreign]}=await run();
 assert.equal(calls.length,6);assert.equal(b.records.length,1);assert.equal(near.records.length+foreign.records.length,0);
 const [row]=b.records,data=publication.convert(row,b,place,now);
 assert.equal(data.officialUrl,url);assert.equal(data.startsAt,'2027-01-06T08:00:00.000Z');
 assert.equal(data.endsAt,'2027-01-06T09:00:00.000Z');
 assert.equal(data.cost,'unknown');assert.match(data.eligibility,/students/);assert.equal(data.deadline,'');
 const input=display.input(data);
 assert.ok(display.valid({version:display.VERSION,language:'en',fields:JSON.parse(input).fields},input));
 for(const patch of [{dropIn:false},{students:false},{full:true},{offline:false},{address:'Test Street 8A, 1234 Other N'},
   {campusAddress:'Other 8A, 1234 Test Town N'},{url:'https://example.org/'},{exceptions:['2027-01-06']}]){
  assert.equal(publication.convert({...row,...patch},b,place,now),null);
 }
});
test('March exception, daylight saving and the end of the published series are respected',async()=>{
 const time=Date.parse('2027-03-17T12:00:00Z');
 const {groups:[a]}=await run(),{groups:[b]}=await run({},time);
 const first=publication.convert(a.records[0],a,place,now),next=publication.convert(b.records[0],b,place,time);
 assert.equal(next.sourceId,first.sourceId);
 assert.equal(next.startsAt,'2027-03-31T07:00:00.000Z');
 assert.equal((await run({},Date.parse('2027-03-31T08:00:00Z'))).groups[0].records.length,0);
 const extra=platform+'event/test-again';
 assert.equal((await run({[feed]:JSON.stringify([event,{...event,url:extra}]),[extra]:detail(listing)})).groups[0].records.length,1);
});
test('ordinary closed registration, unconfirmed days and conflicting details are not drop-ins',async()=>{
 for(const patch of [{venueType:'online'},{registrationDeadline:'2026-12-01'},{externalLink:'https://example.org/register'},
   {description:description.replace('No need to sign-up','Registration closed')},
   {description:description.replace('UCPH students','visitors')},{description:description.replace('24th','23rd')},
   {description:description+' NOTE: Other breaks possible.'},{startDate:'2026-09-30 10:00:00'}]){
  assert.equal((await run({[feed]:JSON.stringify([{...event,...patch}])})).groups[0].records.length,0);
 }
 for(const patch of [{is_draft:true},{dateTbd:true},{capacity_reached:true},{venue_type:'online'},
   {address:'Another place'},{description:'Sold out'},{signups_disabled:false},{external_link:'https://example.org/'}]){
  assert.equal((await run({[url]:detail({...listing,...patch})})).groups[0].records.length,0);
 }
 const result=await run({[campus]:'<h4>Test Street 8A</h4><h4>1234 West Test Town N</h4>'});
 assert.equal(result.groups[0].records.length,0);assert.ok(!result.calls.includes(url));
});
test('only advertised public calendar data and permitted visible event pages qualify',async()=>{
 await assert.rejects(run({[index]:'getFeed("https://example.org/events")'}),/invalid-catalog/);
 await assert.rejects(run({[platform+'robots.txt']:'User-agent: *\nDisallow: /api/'}),/invalid-catalog/);
 assert.ok(!(await run({[platform+'robots.txt']:'User-agent: *\nDisallow: /event/'})).calls.includes(url));
 assert.equal((await run({[url]:'<meta name="robots" content="noindex">'+detail(listing)})).groups[0].records.length,0);
});
