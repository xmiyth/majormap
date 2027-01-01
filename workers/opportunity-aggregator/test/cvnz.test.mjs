import test from 'node:test';
import assert from 'node:assert/strict';
import {cvnz} from '../src/cvnz.mjs';
import publication from '../../../pb_hooks/cvnz.js';
import display from '../../../pb_hooks/opportunity-presentation.js';
const now=Date.parse('2027-01-01T13:00:00Z'),place={city:'Test City',country:'New Zealand'};
const root='https://cvnz.volunteerportal.co.nz/';
const intro='Volunteer with CVNZ! We regularly work with students, professionals, international visitors, retirees, schools and corporate groups. You don’t need any special skills or experience, just a reasonable level of health and fitness.';
const title='Tree Rescue Test Station, Test City';
const path='/Web/Events/Event_Display.aspx?EventKey=TEST1';
const card='<div class="eventList"><a href="'+path+'" class="title">'+title+'</a><span class="date showMDY">08/01/27</span><span class="city">Test City</span><a href="'+path+'" class="TextButton PrimaryButton">Register now</a></div></td>';
const detail='<span id="ciEventDisplay_TitleText">'+title+'</span><span id="ciEventDisplay_DescriptionData">Rescue native trees from weeds. Contact us at organizer@example.test.</span>'+
 '<div id="ciEventDisplay_ContactLocationAreaDiv"><span id="ciEventDisplay_WhenData">8/01/2027 9:30 AM - 1:30 PM<br>New Zealand Daylight Time</span>'+
 '<span id="ciEventDisplay_AddressData">TEST CITY NEW ZEALAND</span><span id="ciEventDisplay_SingleAvailabilityValue">10 spots left</span></div>'+
 '<a id="ciEventDisplay_AddToGoogleCalendar" href="https://www.google.com/calendar/render?action=TEMPLATE&amp;dates=20270107T203000Z/20270108T003000Z&amp;location=TEST CITY">Calendar</a>Create a new account';
const guardian='Volunteers aged 14 and under must be accompanied by a parent or legal guardian, who is responsible for their direct supervision throughout the event.';
async function run(page=detail,cards=card,rules='',head=intro){
 const calls=[];
 const [b,other]=await cvnz([place,{...place,city:'Other'}],async(u,max,kind)=>{
  calls.push(u);
  if(u===root+'robots.txt'){assert.equal(kind,'robots');return rules;}
  assert.equal(kind,'organizer');
  if(u===root)return head+cards;
  assert.ok(u.startsWith(root+'Web/Events/Event_Display.aspx?EventKey=TEST'));
  return page;
 },now);
 assert.deepEqual(other.records,[]);
 return {b,calls};
}
test('CVNZ groups rotating sites, confirms NZDT against UTC, drops contacts and caps freshness',async()=>{
 const {b,calls}=await run(detail,card+card.replaceAll('TEST1','TEST2').replace('Test Station','Other Park'));
 assert.equal(calls.length,3);
 assert.equal(b.records.length,1);
 const [r]=b.records,row=publication.convert(r,b,place,now);
 assert.equal(row.startsAt,'2027-01-07T20:30:00.000Z');
 assert.equal(row.expiresAt,new Date(now+86400000).toISOString());
 assert.equal(row.officialUrl,root.slice(0,-1)+path);
 assert.deepEqual(row.levels,['University']);
 const input=display.input(row);
 assert.ok(display.valid({version:display.VERSION,language:'en',fields:JSON.parse(input).fields},input));
 assert.doesNotMatch(JSON.stringify([r,row]),/@example/);
 for(const patch of [{remaining:0},{register:false},{detailCity:'ELSEWHERE'},{url:root},{listDate:'07/01/27'}])
  assert.equal(publication.convert({...r,...patch},b,place,now),null);
 assert.equal(publication.convert(r,b,place,now+3600000),null);
});
test('CVNZ requires a real place after a nursery cancellation courtesy reminder',async()=>{
 const note='if you are unable to make it, please contact us as there may be people on the waiting list.';
 const nursery='CVNZ Community Nursery, Test City';
 const page=detail.replace(title,nursery).replace('TEST CITY NEW','Education Campus 42 Test Rd TEST CITY NEW')
  .replace('Rescue native trees from weeds.','Try repotting seedlings, weeding pots. If you have your own gloves please bring them along, as well as a water bottle and sunhat. '+note);
 const listing=card.replace(title,nursery);
 const {b}=await run(page,listing);
 const row=publication.convert(b.records[0],b,place,now);
 assert.match(row.description,/Education Campus 42 Test Rd, Test City/);
 assert.equal((await run(page.replace('10 spots left','0 spots left'),listing)).b.records.length,0);
 assert.equal((await run(page.replace(note,'Join the waiting list.'),listing)).b.records.length,0);
});
test('CVNZ requires age evidence for secondary students and keeps supervision conditions',async()=>{
 const {b}=await run(detail.replace('Contact us',guardian+' Contact us'));
 const row=publication.convert(b.records[0],b,place,now);
 assert.ok(row.levels.includes('Grade 10'));
 assert.match(row.eligibility,/14 and younger/);
 await assert.rejects(run(detail,card,'',intro.replace('students','groups')),/invalid-catalog/);
});
test('CVNZ rejects regional matches, missing registration, capacity, conflicts and closures',async()=>{
 for(const bad of ['No spots','0 spots left','','Waitlist only'])
  assert.deepEqual((await run(detail.replace('10 spots left',bad))).b.records,[]);
 for(const bad of [detail.replace('TEST CITY NEW','NEARBY TEST CITY NEW'),detail.replace('203000Z','213000Z'),
   detail.replace('Contact us','Adults only'),detail.replace('Contact us','Registration closed'),detail.replace('8/01/2027','9/01/2027')])
  assert.deepEqual((await run(bad)).b.records,[]);
 for(const bad of [card.replace('Test Station','Test Regional Park'),card.replace('Register now','Full'),card.replace('Test City</a>','Nearby</a>')])
  assert.equal((await run(detail,bad)).calls.length,2);
});
test('CVNZ obeys permissions and bounds the reader even with many full listings',async()=>{
 await assert.rejects(run(detail,card,'User-agent: *\nDisallow: /'),/invalid-catalog/);
 assert.equal((await run(detail,card,'User-agent: *\nDisallow: /Web/')).calls.length,2);
 await assert.rejects(run('<meta name="robots" content="noindex">'+detail),/invalid-catalog/);
 const cards=Array.from({length:30},(_,i)=>card.replaceAll('TEST1','TEST'+i)).join('');
 assert.equal((await run(detail.replace('10 spots left',''),cards)).calls.length,22);
});
