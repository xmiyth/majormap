import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lekksideFairs} from '../src/lekkside.mjs';
import fair from '../../../pb_hooks/lekkside.js';

const root='https://educationfair.com.ng/',portal='https://www.lekksideexpo.com/';
const calendar=root+'students-parents-education-fair-registration/',url=root+'events/example-fair/';
const now=Date.parse('2030-01-01'),place={city:'Test City',country:'Ghana'};
const title='Test City International Education Fair February 2030',venue='Example Hotel Test City, Main Street, Test City';
function schema(type,data){return '<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@type':type,...data})+'</script>';}
const org='Lekkside Education Fair';
const entry=schema('Organization',{name:org,url:portal,description:'Connecting African students with universities'})+
 '<script type="module" src="/assets/app.js"></script><noscript>Meet in person at Lekkside education fairs in Test City and Other. Registration and attendance are free.</noscript>';
const card='<div data-elementor-type="loop-item" class="status-publish event-location-ghana event-type-physical">'+
 '<span>FEB 20</span><span>2030</span><span>TST</span><h3><a href="'+url+'">'+title+'</a></h3><div>'+venue+'</div><span>Filling Fast</span></div>';
const index='For students and parents. Registration required. Free Entry. Register online Pick your city. QR code by email. Bring your certificates and transcripts. You can attend while studying.'+card;
const detail=schema('EducationEvent',{name:title,organizer:{url:root,name:org},eventStatus:'https://schema.org/EventScheduled',
 eventAttendanceMode:'https://schema.org/OfflineEventAttendanceMode',location:{'@type':'Place',name:venue,address:{'@type':'PostalAddress',streetAddress:venue}},
 offers:{'@type':'Offer',url,price:'0',availability:'https://schema.org/InStock'},
 startDate:'2030-02-20T10:00:00+01:00',endDate:'2030-02-20T17:00:00+01:00',description:'Date: Wednesday, February 20, 2030'})+
 'In-person. Register to Attend. Venue '+venue+' Institutions 10 Student entry Free';
async function run(changes={},places=[place]){
 const pages={[root+'robots.txt']:'User-agent: *\nDisallow: /wp-admin/',[portal+'robots.txt']:'User-agent: *\nDisallow: /student-dashboard',
  [portal]:entry,[calendar]:index,[url]:detail,...changes},calls=[];
 const groups=await lekksideFairs(places,async(u,max,kind)=>{
  assert.ok(Object.hasOwn(pages,u));assert.ok(max<=524288);
  assert.equal(kind,u.endsWith('robots.txt')?'robots':'organizer');
  calls.push(u);return pages[u];
 },now);
 return {calls,groups};
}
test('Lekkside requires a matching student calendar, public registration portal and event offer',async()=>{
 const {calls,groups:[b,nearby,other]}=await run({[calendar]:index+card},[place,{...place,city:'Other'},{...place,country:'Kenya'}]);
 assert.equal(calls.length,5);assert.equal(b.records.length,1);assert.equal(b.complete,false);
 assert.equal(nearby.records.length+other.records.length,0);
 const [row]=b.records,data=fair.convert(row,b,place,now);
 assert.equal(data.officialUrl,portal);assert.deepEqual(data.aggregatorMeta.sources,[portal,url,calendar]);
 assert.equal(data.cost,'free');assert.equal(data.mode,'in-person');assert.deepEqual(data.levels,[]);
 assert.equal(data.startsAt,'2030-02-20T00:00:00.000Z');assert.equal(data.endsAt,data.startsAt);
 assert.equal(Date.parse(data.expiresAt),now+86400000);assert.equal(data.deadline,'');
 assert.match(data.aggregatorMeta.nextStep,/Test City/);
 for(const patch of [{country:'Rwanda'},{city:'Other'},{url:'https://example.com/other/'},{venue:'Hotel Other'},
  {title:title.replace('February','March')},{day:'2030-02-30'},{portal:'https://example.org/'},{students:false},{available:false},{mode:'online'},{free:false}]){
  assert.equal(fair.convert({...row,...patch},b,place,now),null);
 }
 assert.equal(fair.convert(row,b,place,Date.parse(row.day)-12*3600000),null);
});
test('Lekkside rejects restricted sources, stale events, nearby venues and missing admission evidence',async()=>{
 for(const [target,old,value] of [[calendar,'student','exhibitor'],[calendar,'Free Entry','Paid'],[portal,'Test City','Suburb'],
  [portal,'Registration and attendance are free','Registration opens later'],[portal,'/assets/app.js',''],
  [calendar,'event-location-ghana','event-location-kenya'],[calendar,'physical','virtual'],[calendar,'Filling Fast','Sold out'],
  [calendar,'FEB 20','FEB 31'],[calendar,venue,'Test City, Ghana'],[calendar,url,'https://other.example/'],[calendar,title,'Other'],
  [url,'EventScheduled','EventCancelled'],[url,'OfflineEventAttendanceMode','OnlineEventAttendanceMode'],[url,'InStock','SoldOut'],
  [url,'Student entry Free','Student entry paid'],[url,'Register to Attend','Register as an Exhibitor'],[url,'February 20, 2030','February 20, 2029'],
  [url,venue,'Example Hotel Suburb'],[url,title,'Wrong event'],[url,'2030-02-20','2030-02-21'],[url,'In-person','Waitlist']]){
  const body={[portal]:entry,[calendar]:index,[url]:detail}[target].replace(old,value);
  try{assert.equal((await run({[target]:body})).groups[0].records.length,0,old);}
  catch(e){if(e.message!=='invalid-catalog')throw e;}
 }
 await assert.rejects(run({[portal+'robots.txt']:'User-agent: *\nDisallow: /'}),/unavailable/);
 await assert.rejects(run({[calendar]:'<meta name="robots" content="noindex">'+index}),/unavailable/);
 assert.ok(!(await run({[root+'robots.txt']:'User-agent: *\nDisallow: /events/'})).calls.includes(url));
});
