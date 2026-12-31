import test from 'node:test';
import assert from 'node:assert/strict';
import {proCup} from '../src/procup.mjs';
import procup from '../../../pb_hooks/procup.js';
import series from '../../../pb_hooks/opportunity-series.js';

const now=Date.parse('2026-12-31T12:00:00Z');
const city={city:'Karachi',country:'Pakistan'},root='https://procup.maju.edu.pk';
const event={'@type':'Event',url:root,name:'ProCUP 2027',eventStatus:'https://schema.org/EventScheduled',
 eventAttendanceMode:'https://schema.org/OfflineEventAttendanceMode',organizer:{name:'MAJU CodeCraft',url:root},
 location:{name:'Mohammad Ali Jinnah University (MAJU), Karachi',address:{addressLocality:'Karachi',addressCountry:'PK',
 streetAddress:'Mohammad Ali Jinnah University, 22-E, Block 6, PECHS, Karachi'}},
 startDate:'2027-01-08T09:00:00+05:00',endDate:'2027-01-09T18:00:00+05:00'};
const ld=data=>'<script type="application/ld+json">'+JSON.stringify(data)+'</script>';
const dates='Fri 8 – Sat 9 January 2027',deadline='Registrations close 7 January 2027';
const audience='Open to all students and learners across Pakistan, colleges first';
function pages(){
 const files={'/robots.txt':'User-agent: *\nAllow: /\nDisallow: /api/','/register':audience+' '+deadline};
 const subEvent=[];
 for(const [slug,name,kind,count,early,regular,task] of [
  ['build-karo','Build Karo','AI Hackathon',70,'3,000','3,500','Project showcase on Day 2 The product must run live in the demo'],
  ['logic-lagao','Logic Lagao','Competitive Programming',65,'2,500','3,000','DAY 1 · MIDDAY Logic Lagao contest Internet access limited to the contest judge']]){
  const url=root+'/'+slug,fee='PKR '+early+' per team early bird (till 27 Dec) · PKR '+regular+' after';
  subEvent.push({'@type':'Event',url,name:name+' ('+kind+')',startDate:event.startDate,location:event.location});
  files['/register']+=' '+kind+' · '+count+' teams';
  files['/'+slug]=ld({...event,url,name:name+' · '+event.name,superEvent:event})+
   dates+' '+name+' · '+kind+' '+task+' TEAMS '+count+' TEAM SIZE 2–3 members FEE '+fee+' '+deadline.replace('Registrations close','REGISTRATIONS CLOSE')+' '+
   audience+' Teams of 2–3 members CNIC or B-Form plus a student ID on the day Under-18s need guardian consent. '+
   'Under-18s leave by 6 PM unless a guardian attends. Bring student ID, your laptop and charger. '+
   '<a href="#register">Register your team</a><section id="register">Register for '+name+' '+count+' team slots. '+audience+
   '<div aria-label="Time left to register for '+name+'"></div>One form per team · 2–3 members · '+fee+' '+deadline+' Loading the registration form…</section>';
 }
 files['/']=ld({...event,subEvent})+dates+' MAJU Campus, Karachi · '+deadline+
  ' Intermediate, A-Level and equivalent students from any city. University students Any programme, any year, from any university in Pakistan. '+
  'Each competition page has its own registration form. <a href="/build-karo">Build Karo</a><a href="/logic-lagao">Logic Lagao</a>';
 return files;
}
async function run(files,at=now,calls=[]){
 return proCup([city,{...city,city:'Lahore'},{...city,country:'India'}],async(url,max,kind)=>{
  const u=new URL(url);
  assert.equal(u.origin,root);assert(!u.search);assert(!u.pathname.startsWith('/api/'));
  calls.push(u.pathname);
  assert.equal(kind,u.pathname==='/robots.txt'?'robots':'organizer');
  assert(Buffer.byteLength(files[u.pathname])<=max);return files[u.pathname];
 },at);
}
test('ProCUP verifies separate forms, tasks, school eligibility, fees and a single shared city check',async()=>{
 const calls=[],[b,other,wrongCountry]=await run(pages(),now,calls);
 assert.equal(calls.length,5);assert.equal(b.matched,2);assert.equal(b.reviewed,2);assert.equal(b.records.length,2);
 assert.equal(other.records.length+wrongCountry.records.length,0);
 const rows=b.records.map(r=>procup.convert(r,b,city,now));assert.equal(series.count(rows),2);
 assert.deepEqual(rows.map(r=>r.category),['Hackathons','Competitions']);
 assert.match(rows[0].costDetails,/3,500 per team/);assert.match(rows[1].costDetails,/3,000 per team/);
 for(const r of rows){
  assert.equal(r.deadline,'2027-01-07T00:00:00.000Z');assert.equal(r.aggregatorMeta.datePrecision,'date');
  assert.match(r.eligibility,/A-Level/);assert.match(r.aggregatorMeta.requirements,/guardian consent/);
 }
 assert.equal((await run(pages(),Date.parse('2027-01-06T19:00:00Z')))[0].records.length,0);
});
test('missing registration, contradicted dates, changed rules and mismatched fees fail closed',async()=>{
 for(const [key,from,to,count] of [
  ['/','A-Level','Graduates',0],['/register',deadline,'Closed',0],['/register',deadline,'Registrations close 9 January 2027',0],
  ['/build-karo','3,500','4,500',1],['/build-karo','Loading the registration form','Waitlist',1],
  ['/build-karo','Time left to register','No timer',1],['/build-karo','Under-18s need guardian consent','Adults only',1],
  ['/logic-lagao','MAJU), Karachi','MAJU), Another City',1],['/logic-lagao','Fri 8','Fri 1',1],
  ['/logic-lagao','href="#register"','href="https://other.example/"',1],['/logic-lagao',dates,'<meta name="robots" content="noindex">'+dates,1]]){
  const f=pages();f[key]=f[key].replace(from,to);assert.equal((await run(f))[0].records.length,count,from);
 }
 const denied=pages();denied['/robots.txt']+='\nDisallow: /register';const calls=[];
 await assert.rejects(run(denied,now,calls),/unavailable/);assert(!calls.includes('/register'));
});
test('ProCUP keeps duplicate activities together and rechecks location, organizer URL and deadline at ingestion',async()=>{
 const files=pages();
 files['/']=files['/'].replace('Logic Lagao (Competitive Programming)','Build Karo (AI Hackathon)').replace('/logic-lagao','/build-karo');
 const [b]=await run(files);assert.equal(b.records.length,1);
 for(const bad of [{countryCode:'IN'},{address:'Mohammad Ali Jinnah University, Greater Karachi'},{registration:false},{students:false},
  {url:'https://example.org/build-karo'},{deadline:'31 February 2027'},{deadline:'6 January 2026'},{mode:'remote'},{regular:'0'}]){
  assert.equal(procup.convert({...b.records[0],...bad},b,city,now),null);
 }
});
