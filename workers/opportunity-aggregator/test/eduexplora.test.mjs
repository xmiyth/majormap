import {test} from 'node:test';
import assert from 'node:assert/strict';
import {honorsAcademies} from '../src/eduexplora.mjs';
import provider from '../../../pb_hooks/eduexplora.js';
import display from '../../../pb_hooks/opportunity-presentation.js';

const root='https://www.eduexplora.com/',index=root+'programs/honors-academies/',application=root+'honorsacademies/';
const newId=root+'ha-new-id/',url=root+'ha-example-2027/',now=Date.parse('2027-01-03');
const place={city:'Example City',country:'Example'};
const fees='Tuition: US $1,150 Tuition for partner institutions: US $950 Tuition with Scholarship: US $800';
const card='<a class="country-card" href="/ha-example-2027/"><div class="name">Example</div>'+
 '<div class="dates">Example City &middot; January 11&ndash;15, 2027</div><span class="status open">Applications open</span></a>';
const hub='Programs during the school holidays. Classes are held in your home country. '+
 'Participants of the Honors Academies must be in 6th to 12th grade at the time of the program. Students choose up to 2 course preferences.'+
 '<a href="'+application+'">Apply</a>'+fees+'<div class="country-grid">'+card+'</div>';
const event='<h1>Honors Academies Example City, Example</h1><p class="dates">January 11 &ndash; 15, 2027 &middot; 9:00 am &ndash; 3:30 pm, Monday to Friday</p>'+
 '<h2>Courses in Example City</h2><a class="course-card" href="/ha-example-a-2027/"><h3>Design</h3></a>'+
 '<a class="course-card" href="/ha-example-b-2027/"><h3>Business &amp; Finance</h3></a>'+
 '<p>Held at a partner university in Example City, in the same classrooms and facilities used by regular college students. Students choose up to two course preferences.</p>'+
 '<p class="status">Applications open</p><a class="btn-gold" href="'+application+'">Apply Now</a>';
const embedded='<script src="https://example.caspio.com/dp/test/emb"></script>';
const applicationBody='Application Form Honors Academies 2027. Please use your Student ID and Google Chrome Browser to apply:'+
 '<a href="'+newId+'">Register</a><a href="'+index+'">Dates</a>'+embedded;
const pages={[index]:hub,[url]:event,[application]:applicationBody,[newId]:'New Student ID '+embedded};
async function run(changes={},places=[place],robots='User-agent: *\nDisallow: /wp-admin/'){
 const calls=[];
 const groups=await honorsAcademies(places,async(u,max,kind)=>{
  calls.push(u);
  if(u===root+'robots.txt'){assert.equal(kind,'robots');return robots;}
  assert.equal(kind,'organizer');assert.ok(max<=262144);
  assert.ok(Object.hasOwn(pages,u),'Unapproved URL '+u);
  return '<link rel="canonical" href="'+u+'"><article class="status-publish">'+(changes[u]??pages[u])+'</article>';
 },now);
 return {calls,groups};
}
test('Honors Academies requires exact physical participation and lists course preferences as one paid program',async()=>{
 const {calls,groups:[b,foreign,near]}=await run({},[place,{...place,country:'Other'},{...place,city:'Other'}]);
 assert.deepEqual(calls,[root+'robots.txt',index,url,application,newId]);
 assert.equal(foreign.records.length+near.records.length,0);
 assert.equal(b.records.length,1);
 const [row]=b.records,data=provider.convert(row,b,place,now);
 assert.deepEqual(row.courses,['Design','Business & Finance']);
 assert.equal(data.officialUrl,url);assert.equal(data.category,'Summer programs');
 assert.deepEqual(data.levels,['Grade 9','Grade 10','Grade 11','Grade 12']);
 assert.equal(data.deadline,'');assert.equal(Date.parse(data.expiresAt),now+86400000);
 assert.equal(data.cost,'paid');assert.match(data.costDetails,/1150.*950.*800/);
 const input=display.input(data);
 assert.ok(display.valid({version:display.VERSION,language:'en',fields:JSON.parse(input).fields},input));
 for(const patch of [{start:'2027-02-29'},{end:'2027-01-30'},{url:'https://example.org/'},{country:'Other'},{city:'Other'},
  {venue:'a partner university in Other'},{mode:'online'},{open:false},{courses:['<invalid>']},{maxGrade:18},{fee:0},{application:url}]){
  assert.equal(provider.convert({...row,...patch},b,place,now),null);
 }
 assert.equal(provider.convert(row,b,place,Date.parse(row.start)),null);
});
test('closed, invitation-only and ambiguous sessions are never counted',async()=>{
 const {calls,groups:[b]}=await run({[index]:hub.replace('Applications open','Applications closed')});
 assert.equal(b.complete,true);assert.equal(b.records.length,0);assert.equal(calls.length,2);
 for(const [key,old,next] of [[index,card,card+card],[index,'January 11','January 10'],[url,'Applications open','Invitation only'],
  [url,'Applications open','Applications closed'],[url,'university in Example City','university near Example City'],
  [url,'Monday to Friday','Monday only'],[url,'January 11','January 12'],[url,'Apply Now','Join a waitlist'],
  [url,'Honors Academies Example City','Honors Academies Example Suburb'],[url,application,'https://other.example/'],
  [application,'2027','2026']]){
  const result=await run({[key]:pages[key].replace(old,next)});
  assert.equal(result.groups[0].records.length,0,old);
 }
});
test('rejects missing fee or grade details, broken application pages and indexing restrictions',async()=>{
 for(const [key,old,next] of [[index,fees,''],[index,'12th grade','8th grade'],[application,embedded,''],
  [newId,embedded,''],[newId,'New Student ID','Closed']]){
  await assert.rejects(run({[key]:pages[key].replace(old,next)}),/invalid-catalog/);
 }
 await assert.rejects(run({[application]:'<meta name="robots" content="noindex">'+applicationBody}),/unavailable/);
 await assert.rejects(run({},[place],'User-agent: *\nDisallow: /honorsacademies/'),/unavailable/);
 assert.ok(!(await run({},[place],'User-agent: *\nDisallow: /ha-example-')).calls.includes(url));
});
