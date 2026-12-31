import test from 'node:test';
import assert from 'node:assert/strict';
import {schoolHacks} from '../src/school-hacks.mjs';
import schools from '../../../pb_hooks/school-hacks.js';
import series from '../../../pb_hooks/opportunity-series.js';

const now=Date.parse('2026-12-31T12:00:00Z');
const places=[{city:'Calgary',country:'Canada'},{city:'Montréal',country:'Canada'},
 {city:'Philadelphia',country:'United States'},{city:'Hong Kong',country:'Hong Kong'},
 {city:'Nearby',country:'Canada'},{city:'Philadelphia',country:'Canada'}];
const event={'@type':'Event',name:'CalgaryHacks 2027',url:schools.sites.campus.url,
 eventStatus:'https://schema.org/EventScheduled',eventAttendanceMode:'https://schema.org/OfflineEventAttendanceMode',
 location:{name:'University of Calgary',address:{streetAddress:'2500 University Drive NW',addressCountry:'CA',addressRegion:'AB',addressLocality:'Calgary'}},
 organizer:{name:'Computer Science Undergraduate Society'},startDate:'2027-02-13T14:00:00.000Z',endDate:'2027-02-14T22:00:00.000Z'};
const register='<a href="/register">Register</a>';
const until='2027-04-03T23:59:00+08:00',hidden='<p data-after="'+until+'" hidden>Registration is closed.</p>';
const ticket='https://lepointdevente.com/billets/example';
const files={
 [schools.sites.campus.url]:'<script type="application/ld+json">'+JSON.stringify(event)+'</script>'+register+
  'Teams of 1 to 5 Free to enter Registration is open 5 spots left Closes Friday, February 5, 2027 at 11:59 p.m. (Alberta Time)',
 [schools.sites.campus.extra[0]]:register+'CalgaryHacks 2027 runs February 13 to 14, 2027, at the University of Calgary. '+
  'Anyone aged 14 or older can take part. Most are high school, college and university students. '+
  'If you are under 18, we email your parent or guardian and you need their consent to check in. '+
  'Registering is free. Make an account with your email address. Bring a laptop and charger, photo ID. Only people with a spot can check in. '+
  'Registration opens in November and closes Friday, February 5, 2027 at 11:59 p.m. (Alberta Time). '+
  'Confirm by Monday, February 8, 2027 at 11:59 p.m. (Alberta Time). Spots nobody confirms move to the waitlist.',
 [schools.sites.brebeuf.url]:'BrébeufHx 10.0 pre-university hackathon January 8 and 9, 2027 Collège Jean-de-Brébeuf, Montréal 3200, '+
  'In person at Jean-de-Brébeuf College, at the following address: 3200, Chemin de la Côte-Sainte-Catherine Montreal, Quebec, H3T 1C1, Canada. '+
  'Registrations are open! <a href="/register.html">Register</a> open to Quebec high school and CÉGEP students. '+
  'Free, meals and snacks included. Teams up to 2 in Beginner, 3 in Advanced, 4 in Project. Bring your laptop, charger. '+
  'Fri 10 PM High school students head home. Sat 7 AM High school students return.',
 [schools.sites.brebeuf.extra[0]]:'<meta http-equiv="Refresh" content="0; URL='+ticket+'"><a href="'+ticket+'?lang=en">click here</a>',
 [schools.sites.penn.url]:'PennApps XXVII | February 5-7, 2027 University of Pennsylvania · Philadelphia <a href="/login">Apply Now</a> '+
  'Regular applications close: <time dateTime="2027-01-06">January 6, 2027</time> Join us February 5-7, 2027, at the University of Pennsylvania in Philadelphia, Pennsylvania! '+
  'Any high school, undergraduate, or graduate student is eligible to apply. PennApps is fully free to attend. Teams of 2-4, or you can participate solo. Bring a laptop to build.',
 [schools.sites.cis.url]:'HK Hacks 2027 A free hackathon at Chinese International School for students aged 11 to 18 from Hong Kong and the Greater Bay Area. '+
  'Saturday 13 to Saturday 20 March 2027 <a href="https://forms.gle/example">Register</a> Closes Saturday 20 February. '+
  'Place Chinese International School , 1 Hau Yuen Path, Braemar Hill, Hong Kong Who can enter Ages 11 to 18 (Grades 6 to 11). '+
  'Up to five for the hackathon. Free for everyone. Register by Saturday 20 February 2027. Registration opened. Everyone on the team fills in their own form. '+
  'You need a Google account. Use our Tencent form. Ensure at least one teammate comes to CIS on both Saturdays. What does a parent or guardian need to do? Fill in the last two parts. Organised by CIS Computer Science Council.',
 [schools.sites.junior.url]:'Register for HKJIC 2027. Entry is free. <p data-until="'+until+'"><b>Registration is open.</b> It closes on Saturday 3 April 2027.</p>'+hidden+
  '<p data-until="'+until+'"><a class="hm-btn" href="/register/form">Register now</a></p>Date and time Saturday 17 April 2027, 9:00 am to 1:30 pm Venue Chinese International School, 1 Hau Yuen Path, Braemar Hill, Hong Kong Register by Saturday 3 April 2027. '+
  'Bring a charged laptop, photo ID, a pencil and an eraser. Host CIS Competitive Programming Team.',
 [schools.sites.junior.extra[0]]:'Registration is open until Saturday 3 April 2027. The competition is held on Saturday 17 April 2027, from 9:00 am to 1:30 pm, at Chinese International School, 1 Hau Yuen Path, Braemar Hill, Hong Kong. '+
  'Grades 6–12, Secondary 1–6) at any school in Hong Kong. Must still be enrolled at a school on that day. There is no fee. You cannot have seen a problem before the competition. You enter as an individual. A parent or guardian must agree when you register.'
};
async function run(overrides={},at=now){
 const calls=[];
 const groups=await schoolHacks(places,async(url,max,kind)=>{
  calls.push(url);
  if(overrides[url] instanceof Error)throw overrides[url];
  return overrides[url]??(kind==='robots'?'User-agent: *\nAllow: /':files[url]);
 },at);
 const rows=groups.flatMap((b,i)=>b.records.map(r=>schools.convert(r,b,places[i],at)));
 return {groups,calls,rows};
}
test('one country batch keeps distinct school events and never follows ticket, application or account links',async()=>{
 const {groups,rows,calls}=await run();
 assert.deepEqual(groups.map(g=>g.records.length),[1,1,1,2,0,0]);
 assert.equal(calls.length,13);assert.equal(new Set(calls).size,13);
 assert(calls.every(u=>u.endsWith('/robots.txt')||Object.hasOwn(files,u)));assert.equal(series.count(rows),5);
 assert(rows.every(v=>v.cost==='free'));assert.equal(rows[1].deadline,'');assert.match(rows[1].eligibility,/10 PM/);
 assert.equal(rows[0].aggregatorMeta.ageMin,14);assert.match(rows[0].eligibility,/guardian/);
 assert.equal(rows[3].mode,'mixed');assert.equal(rows[3].aggregatorMeta.ageMax,18);
 assert.equal(rows[4].category,'Competitions');assert.equal(rows[4].deadline,'2027-04-03T00:00:00.000Z');
});
test('sold-out, contradictory, ineligible, disabled and expired calls to register fail closed',async()=>{
 for(const [key,from,to] of [
  ['campus','5 spots left','0 spots left'],['campus','is open','is closed'],['campus','addressCountry":"CA','addressCountry":"US'],
  ['brebeuf','Registrations are open!','Waitlist only'],['brebeuf','Montreal, Quebec','Nearby, Quebec'],
  ['penn','high school','industry'],['penn','/login','/other'],['penn','2027-01-06','2027-01-07'],
  ['cis','Grades 6 to 11','Adults only'],['cis','<a href','<a disabled href'],['cis','Free for everyone','Entry fee required'],
  ['junior',' hidden',''],['junior','Registration is open.','Applications have ended.'],['junior',until,'2027-04-04T23:59:00+08:00']]){
  const {url}=schools.sites[key],{rows}=await run({[url]:files[url].replace(from,to)});
  assert.equal(rows.length,4,from);assert(!rows.some(row=>row.officialUrl===url));
 }
 assert.equal((await run({},Date.parse('2027-04-04'))).rows.length,0);
});
test('robots, unavailable organizers, noindex and mismatched ingest facts cannot approve listings',async()=>{
 const {groups,calls,rows}=await run({'https://calgaryhacks.ca/robots.txt':'User-agent: *\nDisallow: /faq',
  [schools.sites.penn.url]:Error('unavailable'),[schools.sites.cis.url]:'<meta name="robots" content="noindex">'+files[schools.sites.cis.url]});
 assert.equal(rows.length,2);assert(!calls.includes(schools.sites.campus.extra[0]));assert(!groups[0].complete);
 const b=groups[1],r=b.records[0];
 for(const bad of [{key:'unknown'},{city:'Nearby'},{venue:'Other'},{url:'https://example.org'},{free:false},{students:false},{open:false},{deadline:'2027-01-01'}]){
  assert.equal(schools.convert({...r,...bad},b,places[1],now),null);
 }
});
