import {test} from 'node:test';
import assert from 'node:assert/strict';
import {graduateGrants} from '../src/nuniversity.mjs';
import nu from '../../../pb_hooks/nuniversity.js';
import display from '../../../pb_hooks/opportunity-presentation.js';

const {funding,faq,international,portal}=nu;
const notice=nu.announcement(2027),school=nu.school+'masters',campus=nu.school+'msc-cs';
const place={city:'Example',country:'Kazakhstan'},now=Date.parse('2027-01-02'),deadline=Date.parse('2027-02-12T09:00Z');
const policy=nu.root+'robots.txt',schoolPolicy=nu.school+'robots.txt';
const pages={
 [policy]:'User-agent: *\nDisallow: /wp-admin/',[schoolPolicy]:'User-agent: *\nDisallow: /page*',
 [funding]:'<a href="'+portal+'"><span>Apply now</span></a> <a href="'+notice+'">Latest</a> '+
  "Important dates for those who are applying for the 2027-2028 academic year Online application deadlines for Master&rsquo;s programs: "+
  'for all types of grants: February 12, 2027 (2 PM Example time); sponsored: May 14, 2027 '+
  "Deadlines for submission of IELTS/TOEFL, GRE/GMAT certificates for Master's programs: for all types of grants: February 24, 2027; "+
  '<details class="faq-item seds">School of Computing and Artificial Intelligence - NU SCAI '+
  "undergraduate degree (Bachelor's degree or equivalent) minimum CGPA of 2.5 out of 4.00 final year students may submit the official transcript "+
  'Academic IELTS &ndash; overall 6.0 (writing 6.0, reading 5.5, listening 5.5, speaking 5.5) or the equivalent TOEFL score may be exempted '+
  'Strong reading, analytical, and mathematical skills official GRE/GMAT score is not an essential requirement <a href="'+school+'">Programs</a></details>'+
  'PAY AND SUBMIT APPLICATION Applicants can apply for no more than two&nbsp;master&#8217;s / PhD programs at NU. In case of admission to both programs, the applicant must choose only one. '+
  'The application fee is 15 000 tenge. The application fee is increased 3 times when paid within the last two weeks before the first approved deadline and during the extension period. '+
  'The application fee is non-refundable. IELTS Online, TOEFL iBT Home Edition and TOEFL PDT results are not considered. Send directly to NU via the test administrator. '+
  'Upload a scanned copy of the IELTS/TOEFL certificate. An automatic email notification will be sent to your referees. Interviews are conducted in English. Republic of Kazakhstan, Example city, Campus',
 [school]:'<a href="/msc-cs">Master of Science in Computer Science</a> <a href="/other">Another degree</a>',
 [campus]:'School of Computing and Artificial Intelligence Master of Science in Computer Science Campus : Example, Kazakhstan Language : English Delivery mode : Full-time, on-campus Duration : 2 years',
 [notice]:"The academic year is open! 2026, November 18 We are excited to announce the opening of online applications for the 2027-2028 academic year to Nazarbayev University Master's programs. Register on admissions.nu.edu.kz",
 [faq]:'The state educational grant is awarded to individuals who have not previously obtained a degree of the appropriate level. You cannot receive the same degree under the state scholarship again. Bolashak. '+
  'The citizens of Kazakhstan who have received education at the expense of a state grant are required to work for at least three years. A mandatory refundable guarantee fee in the amount of 100 000.',
 [international]:'Deadlines for international candidates may differ from deadlines for candidates from Kazakhstan.'
};
async function run(changes={},places=[place],time=now){
 const calls=[];
 const groups=await graduateGrants(places,async(u,max,kind)=>{
  assert.ok(Object.hasOwn(pages,u),u);assert.equal(kind,u.endsWith('robots.txt')?'robots':'organizer');
  calls.push(u);assert.ok(max<=1572864);
  return u.endsWith('robots.txt')?changes[u]??pages[u]:'<link rel="canonical" href="'+u+'">'+(changes[u]??pages[u]);
 },time);
 return {groups,calls};
}
test('one onsite graduate state grant with separate application and certificate deadlines',async()=>{
 const {calls,groups:[b,other,foreign]}=await run({},[place,{...place,city:'Other'},{...place,country:'Other'}]);
 assert.equal(calls.length,8);assert.equal(b.records.length,1);assert.equal(other.records.length+foreign.records.length,0);
 assert.equal((await run({},[{...place,country:'Other'}])).calls.length,0);
 const [row]=b.records,data=nu.convert(row,b,place,now);
 assert.equal(data.category,'Scholarships');assert.deepEqual(data.levels,['University']);assert.equal(data.officialUrl,funding);
 assert.ok(data.aggregatorMeta.sources.includes(portal));assert.match(data.eligibility,/Kazakhstan citizens.*Bolashak/);
 assert.match(data.aggregatorMeta.nextStep,/24 February 2027/);assert.match(data.costDetails,/15,000.*45,000.*100,000/);
 assert.equal(Date.parse(data.deadline),deadline);assert.equal(Date.parse(data.expiresAt),now+86400000);
 assert.equal(Date.parse(nu.convert(row,b,place,deadline-1).expiresAt),deadline);assert.equal(nu.convert(row,b,place,deadline),null);
 const input=display.input(data);
 assert.ok(display.valid({version:display.VERSION,language:'en',fields:JSON.parse(input).fields},input));
 for(const patch of [{open:false},{country:'Other'},{city:'Other'},{clock:'Other'},{audience:'high school'},{gpa:1},{mode:'online'},
  {priorFundingExcluded:false},{fee:0},{multiplier:1},{guarantee:0},{tests:deadline},{deadline:deadline+1},{application:funding},{campus:school}]){
  assert.equal(nu.convert({...row,...patch},b,place,now),null);
 }
});
test('rejects changed scope, fees, funding exclusions, dates, links and campus',async()=>{
 for(const [key,from,to] of [[funding,portal,'https://example.org'],[funding,'Apply now','Expired'],[funding,'2 PM','3 PM'],
  [funding,'February 12','February 30'],[funding,'February 24','February 11'],[funding,'for all types','for other types'],
  [funding,'15 000','20 000'],[funding,'3 times','2 times'],[funding,'2.5','3.5'],[funding,'6.0','7.0'],[funding,'Example city','Other city'],
  [school,'/msc-cs','/other'],[campus,'Example','Other'],[campus,'Full-time, on-campus','Online'],
  [notice,'2027-2028','2026-2027'],[notice,'2026, November','2027, November'],[faq,'100 000','500 000'],
  [faq,'Bolashak','Other'],[faq,'three years','four years'],[international,'may differ','are the same']]){
  assert.equal((await run({[key]:pages[key].replace(from,to)})).groups[0].records.length,0,from);
 }
 assert.equal((await run({},[place],deadline)).groups[0].records.length,0);
 await assert.rejects(run({[notice]:pages[notice]+' Applications are <b>closed</b>'}),/invalid-catalog/);
});
test('honors both host policies and indexing restrictions without accessing the account portal',async()=>{
 for(const url of [policy,schoolPolicy])await assert.rejects(run({[url]:'User-agent: *\nDisallow: /'}),/unavailable/);
 await assert.rejects(run({[campus]:'<meta name="robots" content="noindex">'+pages[campus]}),/unavailable/);
});
