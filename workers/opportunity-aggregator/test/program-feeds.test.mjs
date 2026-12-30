import test from 'node:test';
import assert from 'node:assert/strict';
import {summerPrograms,mappingEvents,readPrograms} from '../src/program-feeds.mjs';
import {programEvidence} from '../src/direct-feeds.mjs';
import {atlasRows,atlasPrograms,admission} from '../src/atlas-feed.mjs';
import programs from '../../../pb_hooks/program-feeds.js';
const now=Date.parse('2027-01-01T12:00:00Z'),p={country:'Canada',city:'Montréal'};
const row={programme_id:'test-program',cities:['Montreal'],countries:['Canada'],location:'Montreal, Canada',mode:'in-person',
 application_status:'open',directory_tier:'competitive-funding',title:'Test field school',organizer:'Test school',type:'summer school',
 source_url:'https://example.org/school',application_url:'https://example.org/apply',language_urls:{en:'https://summamap.com/en/opportunities/test.html'},
 summary:'This summer school offers students a chance to learn together.',eligibility:'University students are eligible for this program.',
 application_deadline:'2027-04-01',start_date:'2027-06-02',end_date:'2027-06-10',sessions:[]};
const doc={_license:'CC BY 4.0',_license_url:'https://creativecommons.org/licenses/by/4.0/',
 _canonical:'https://summamap.com/',_attribution:'Summa',generated:'2027-01-01',deadline_refresh_date:'2027-01-01',source_scan_date:'2027-01-01',opportunities:[row]};
const catalog='$R[1]={id:"sample",uuid:"ab-cd",name:"Student science competition",org:"College",format:"in-person",location:"Montreal, Canada",states:$R[2]=["INTL"],grades:$R[3]=[10,11],cost:"free",deadlineDate:"2027-03-31",description:"A competition for high school students to present their research.",url:"https://example.org/entry",category:"Competition",sourceLabel:"Registration closes March 15, 2027 for this science competition."},$R[4]={}';
const confirmed='Student science competition. High school students. Registration is open! Registration closes March 15, 2027.';
test('licensed French abstracts still require affirmative student eligibility and a current application',()=>{
 const school={...row,title:'École de recherche',summary:'Cet atelier de recherche pour les doctorants présente des applications.'};
 const group=changes=>summerPrograms({...doc,opportunities:[{...school,...changes}]},[p],now)[0];
 const b=group({});
 assert.equal(b.records.length,1);
 const item=programs.convert('summa',b.records[0],b,p,now);
 assert.deepEqual(item.aggregatorMeta.translationFields,['title','description']);
 assert.deepEqual(item.levels,['University']);
 for(const extra of ['Inscriptions fermées','Candidatures closes','Annulé','Sur invitation','Les étudiants ne sont pas éligibles.']){
  assert.equal(group({summary:school.summary+' '+extra}).records.length,0,extra);
 }
 for(const eligibility of ['University staff only','University students are excluded','Étudiants seulement']){
  assert.equal(group({eligibility}).records.length,0);
 }
 assert.equal(group({application_status:'closed'}).records.length,0);
});
test('Atlas requires independent precise deadlines, current admission, approved paths and exact location',async()=>{
 const [row]=atlasRows(catalog);
 assert.equal(admission(confirmed,row,now),'2027-03-15');
 for(const text of [confirmed.replace('15','31'),confirmed.replace('is open','is closed'),confirmed.replace('15','1'),
   confirmed+' Registration closes February 1, 2027.',confirmed+' Sold out',confirmed.replace('is open','opens in June')]){
  assert.equal(admission(text,row,now),null);
 }
 assert.equal(atlasRows(catalog.replace('name:"Student science competition"','name:run()')).length,0);
 assert.equal(programs.atlasPlace({...row,location:'Montreal area, Canada'},p),false);
 assert.equal(programs.atlasPlace({...row,location:'Montreal, US'},p),false);
 const calls=[];
 const read=async (url,max,kind)=>{
  calls.push(url);
  if(kind==='organizer')return confirmed;
  if(url.endsWith('robots.txt'))return 'User-agent: *\nAllow: /';
  if(url.includes('finder'))return catalog;
  return 'The whole catalog is downloadable as CSV/JSON under CC-BY.';
 };
 const [group]=await atlasPrograms([p],read,now);
 assert.equal(group.records.length,1);assert.equal(calls.length,5);
 const data=programs.convert('atlas',group.records[0],group,p,now);
 assert.equal(data.category,'Competitions');
 assert.deepEqual(data.levels,['Grade 10','Grade 11']);
 assert.equal(data.deadline,'2027-03-15T00:00:00.000Z');
 const [denied]=await atlasPrograms([p],(url,max,kind)=>kind==='robots'?'User-agent: *\nDisallow: /entry':read(url,max,kind),now);
 assert.equal(denied.records.length,0);
});
test('licensed research index requires exact physical attendance, a fresh scan and an open edition',()=>{
 const [b]=summerPrograms(doc,[p],now);
 const item=programs.convert('summa',b.records[0],b,p,now);
 assert.equal(item.category,'Summer programs');
 assert.deepEqual(item.levels,['University']);
 assert.ok(item.aggregatorMeta.sources.includes(row.language_urls.en));
 assert.equal(item.officialUrl,row.source_url);
 assert.equal(Date.parse(item.expiresAt),now+36*3600000);
 for(const change of [{_license:'closed'},{generated:'2026-12-10'},{source_scan_date:'2026-12-10'},{opportunities:[]}]){
  assert.throws(()=>summerPrograms({...doc,...change},[p],now));
 }
 for(const change of [{application_status:'not_open'},{application_opens:'2027-03-01'},{application_deadline:'2026-12-30'},
  {directory_tier:'archived'},{start_date:'2027-02-31'},{sessions:[{}]},{mode:'online'},{cities:['Montreal','Toronto']},
  {countries:['France']},{location:'Canada'},{location:'North of Montreal'},{eligibility:'No students admitted.'},{source_url:'http://example.org'},
  {application_url:'https://localhost/'},{eligibility:'High school students are not eligible.'}]){
  assert.equal(summerPrograms({...doc,opportunities:[{...row,...change}]},[p],now)[0].records.length,0,JSON.stringify(change));
 }
});
test('mapping calendar matches the API event, physical venue, dates, participation and recurring series',()=>{
 const entry={name:'Student Mapping Party #2',url:'https://osmcal.org/event/123/',location:{venue:'Library',short:'Montreal, Canada',detailed:'Library, Montreal, Canada',coords:[-73,45]},date:{start:'2027-01-12T10:00:00-05:00',end:'2027-01-12T15:00:00-05:00'}};
 const ics='BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:Student Mapping Party #2\nUID:OSMCAL-123\nLOCATION:Library\nDESCRIPTION:All ages welcome\nEND:VEVENT\nEND:VCALENDAR';
 const [b]=mappingEvents([entry],ics,[p],now);
 const item=programs.convert('osmcal',b.records[0],b,p,now);
 assert.ok(item.levels.includes('Grade 11'));
 assert.equal(item.category,'Volunteering');
 assert.equal(item.aggregatorMeta.seriesId,programs.convert('osmcal',{...b.records[0],title:'Student Mapping Party #3'},b,p,now).aggregatorMeta.seriesId);
 for(const change of ['Online','Sold out','Closed','Cancelled','Waitlist only','Postponed','Adults only']){
  assert.equal(mappingEvents([entry],ics.replace('welcome','welcome. '+change),[p],now)[0].records.length,0);
 }
 assert.equal(mappingEvents([entry],ics.replace('123','234'),[p],now)[0].records.length,0);
});
test('one failure does not invalidate other groups, and one request per feed is shared',async t=>{
 const calls=[];
 t.mock.method(globalThis,'fetch',async url=>{
  calls.push(url);
  if(url.includes('summamap.com'))return new Response('',{status:429,headers:{'Retry-After':'86400'}});
  return url.endsWith('.ics')?new Response('BEGIN:VCALENDAR\nBEGIN:VEVENT\nUID:OSMCAL-1\nEND:VEVENT\nEND:VCALENDAR'):Response.json([{url:'https://osmcal.org/event/1/'}]);
 });
 const {programs:out}=await readPrograms(Array.from({length:40},()=>({...p,providers:['summa','osmcal']})));
 assert.equal(calls.length,3);
 assert.equal(out.stats.summa.status,'http-429');
 assert.ok(out.stats.summa.retryAt>Date.now()+80000000);
 assert.equal(out.groups.osmcal.length,40);
 assert.equal(out.groups.summa,undefined);
});
test('a project-based invitation requires agreement with an active program, event and signup form',()=>{
 const website='https://example.hackclub.com/',row={website,city:p.city,countryCode:'CA',name:'Example',start:'2027-02-05',end:'2027-02-07'};
 const program={Name:row.name,'Website URL':website,'Start Date':'2026-12-01','End Date':'2027-03-01'};
 const event={'@type':'Event',url:website,startDate:row.start,endDate:row.end,eventStatus:'https://schema.org/EventScheduled',
  eventAttendanceMode:'https://schema.org/OfflineEventAttendanceMode',location:{address:{addressCountry:'CA',addressLocality:p.city}},
  audience:{audienceType:'High school students',suggestedMinAge:13,suggestedMaxAge:18},isAccessibleForFree:true,
  offers:{price:0,availability:'https://schema.org/InStock',url:website,description:'Earned by building projects for 12 hours.'},description:'Build for 12 hours to earn your invite.'};
 const html='<script type="application/ld+json">'+JSON.stringify(event)+'</script><form action="/signup"><button type="submit">Sign up</button></form>';
 assert.equal(programEvidence(html,row,program,now).hours,12);
 for(const bad of [html.replace('InStock','SoldOut'),html.replace(p.city,'Elsewhere'),html.replace('submit','button'),html.replace('2027-02-05','2028-02-05')]){
  assert.equal(programEvidence(bad,row,program,now),null);
 }
 assert.equal(programEvidence(html,row,{...program,'End Date':'2026-12-15'},now),null);
});
