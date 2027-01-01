import test from 'node:test';
import assert from 'node:assert/strict';
import nbi from '../../../pb_hooks/physics-schools.js';
import {physicsSchools} from '../src/physics-schools.mjs';

const place={city:'Copenhagen',country:'Denmark'},now=Date.parse('2027-01-01');
const event={'@type':'Event',url:nbi.url,name:nbi.title,
 startDate:'2027-07-05T09:00:00+02:00',endDate:'2027-07-09T17:00:00+02:00',
 location:{'@type':'Place',address:'Blegdamsvej 17\nDK-2100 Copenhagen',name:'NBI, Blegdamsvej 17'}};
const common='<script type="application/ld+json">'+JSON.stringify(event)+'</script>'+
 'For in-person participants, there is a participation fee of 130 EUR to cover catering during coffee and lunch breaks, the school reception, and the school dinner. Students are expected to cover their travel and local expenses. ';
const overview=common+
 'The Niels Bohr Institute invites PhD students and advanced Master students to the International PhD Summer School on Neutrinos. '+
 'The deadline for in-person registration is March 31, 2027. In-person participation is limited to 50 students. '+
 'Registering is solely an expression of interest. Pay via credit card, debit card, or bank transfer. Ask for an invitation letter to apply for a visa. '+
 'Registration for this event is currently open. <div class="room">Auditorium A</div>'+
 '<a href="https://www.google.com/maps?hl=en&amp;q=Blegdamsvej+17,+Copenhagen,+Denmark">Map</a>'+
 '<a href="'+new URL(nbi.registration).pathname+'">Register</a><a href="'+new URL(nbi.dates).pathname+'">Dates</a>';
function registration(change=()=>{}){
 const fields=['First Name','Last Name','Email Address','Country','Affiliation','Participation Mode',
  'Academic Level','Student Talk (in person only)','Dietary Requirements','Respect','Open Science',
  'Photos, Videos & Social Media','GDPR Notice'];
 const items=Object.fromEntries(fields.map(title=>[title,{title,isEnabled:true,isRequired:true,isPurged:false,sectionId:1}]));
 function choices(key,captions){
  items[key].inputType='single_choice';
  items[key].choices=captions.map(caption=>({caption,isEnabled:true,placesLimit:0,price:0}));
 }
 choices('Participation Mode',['In Person','Online']);
 choices('Academic Level',['PhD Student','MSc Student','BSc Student']);
 change(items);
 const data=JSON.stringify({items,sections:{1:{enabled:true,isManagerOnly:false}}}).replaceAll('"','&#34;');
 return common+'After March 31, 2027: only registration for online participation is allowed. '+
  'The organizers will assess your application and determine your eligibility. '+
  'For privacy, instead of filling the form below, please write to the organizer.'+
  '<div id="registration-form-submission-container" data-submit-url="'+nbi.registration+'" data-form-data="'+data+'"></div>';
}
async function run({page=overview,form=registration(),robots='User-agent: *',at=now,calls=[]}={}){
 const read=async(url,max,kind)=>{
  calls.push(url);
  if(kind==='robots')return robots;
  assert.equal(kind,'organizer');
  assert.ok(max<=196608);
  assert.ok([nbi.url,nbi.registration].includes(url));
  return url===nbi.url?page:form;
 };
 return physicsSchools([place,{...place,city:'Nearby'},{...place,country:'Other'}],read,at);
}
test('only the in-person school and invited graduate students qualify, with verified fees and local times',async()=>{
 const calls=[],[group,nearby,other]=await run({calls});
 assert.deepEqual(calls,['https://indico.nbi.ku.dk/robots.txt',nbi.url,nbi.registration]);
 assert.equal(group.records.length,1);
 assert.equal(nearby.records.length+other.records.length,0);
 const row=group.records[0],item=nbi.convert(row,group,place,now);
 assert.deepEqual(item.levels,['University']);
 assert.equal(item.mode,'in-person');assert.equal(item.cost,'paid');
 assert.match(item.eligibility,/advanced master/);assert.match(item.costDetails,/EUR 130/);
 assert.deepEqual(item.aggregatorMeta.sources,[nbi.url,nbi.registration,nbi.dates]);
 assert.equal(item.startsAt,'2027-07-05T07:00:00.000Z');assert.equal(item.endsAt,'2027-07-09T15:00:00.000Z');
 assert.equal(item.deadline,'2027-03-31T00:00:00.000Z');
 const cutoff=Date.parse('2027-03-30T22:00:00Z');
 assert.equal(Date.parse(nbi.convert(row,group,place,cutoff-1).expiresAt),cutoff);
 assert.equal(nbi.convert(row,group,place,cutoff),null);
 for(const change of [{fee:0},{audience:'all students'},{map:'elsewhere'},{mode:'Online'},{registration:'https://example.org/'},{inPersonCutoff:row.cutoff+86400000}]){
  assert.equal(nbi.convert({...row,...change},group,place,now),null);
 }
});
test('online availability, disabled options and contradictory fees, places or dates cannot satisfy the local target',async()=>{
 for(const opts of [
  {at:Date.parse('2027-04-01')},{page:overview.replace('invites','excludes')},{page:overview.replace('open.','closed.')},
  {page:overview.replace('DK-2100 Copenhagen','DK-2100 Nearby')},{page:overview.replace('130 EUR','30 EUR')},
  {form:registration().replace('March 31','July 2')},{form:registration()+' In-person participation is full.'},
  {form:registration().replace(nbi.registration,'https://example.org/')},
  {form:registration(items=>items['Participation Mode'].choices[0].isEnabled=false)},
  {form:registration(items=>items['Academic Level'].choices[1].isEnabled=false)},
  {form:registration(items=>items['Participation Mode'].lockedReason='closed')},
  {form:registration(items=>delete items['GDPR Notice'])}
 ])assert.equal((await run(opts))[0].records.length,0);
});
test('permission changes stop before blocked pages and long delays defer the whole batch',async()=>{
 const calls=[];
 await assert.rejects(run({calls,robots:'User-agent: *\nDisallow: /event/*/registrations/'}),/unavailable/);
 assert.equal(calls.length,2);
 await assert.rejects(run({calls,robots:'User-agent: *\nCrawl-delay: 30'}),/unavailable/);
 assert.equal(calls.length,3);
 await assert.rejects(run({page:'<meta name="robots" content="noindex">'+overview}),/unavailable/);
});
