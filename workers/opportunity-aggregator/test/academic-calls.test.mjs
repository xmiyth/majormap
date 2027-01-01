import test from 'node:test';
import assert from 'node:assert/strict';
import {academicCalls} from '../src/academic-calls.mjs';
import {summerPrograms} from '../src/program-feeds.mjs';
import programs from '../../../pb_hooks/program-feeds.js';
import display from '../../../pb_hooks/opportunity-presentation.js';

const place={city:'Example',country:'The Netherlands'},now=Date.parse('2027-01-01T12:00Z');
const source='https://meetings.embo.org/event/27-example',apply='https://coms.app/pc27-10/welcome.html';
const call={source_url:source,application_url:source,application_status:'open',application_deadline:'2027-02-10',
 start_date:'2027-05-10',end_date:'2027-05-14',mode:'in-person',directory_tier:'competitive-funding',
 cities:['Example'],countries:['Netherlands'],sessions:[],location:'Example, Netherlands',programme_id:'test',fee_eur:320,
 language_urls:{en:'https://summamap.com/en/opportunities/test.html'}};
const stamp='2027-01-01';
const catalog={generated:stamp,source_scan_date:stamp,deadline_refresh_date:stamp,_license:'CC BY 4.0',
 _license_url:'https://creativecommons.org/licenses/by/4.0/',_canonical:'https://summamap.com/',_attribution:'Summa'};
const details='<title>Example Course</title> EMBO Practical Course Example Course 10 – 14 May 2027 | Example, Netherlands '+
 'Venue Example Hall Example Netherlands Show on map Registration Deadline 10 February 2027 '+
 'STUDENTS/POSTDOCS EUR 320 ACADEMIC Travel grants and registration fee waivers are available for participants '+
 'Accommodation motivation letter Selection criteria intended for PhD students, early-career postdocs, core facility staff members, and scientists Research Need: '+
 '<a id="register-now-link" href="https://coms.app/pc27-10"><span id="apply1">Online application</span><span id="apply2">Apply now!</span></a>';
const form='Example Course Example, Netherlands • 10 – 14 May 2027 Begin registration / application here';
async function run({calls=[call],doc={},page=details,welcome=form,rules='',hits=[]}={}){
 const [batch]=await academicCalls([place],async url=>{
  hits.push(url);
  if(url==='summa')return JSON.stringify({...catalog,opportunities:calls,...doc});
  if(url.endsWith('/robots.txt'))return rules;
  if(url===source)return page;
  if(url===apply)return welcome;
  throw Error('unrecognized URL');
 },now,d=>summerPrograms(d,[],now));
 return batch;
}
test('a shared catalog ID and application page count once with the same city and venue',async()=>{
 const hits=[],b=await run({calls:[call,call],hits});
 assert.equal(b.records.length,1);
 assert.equal(hits.length,5);
 const r=b.records[0],convert=(patch,p=place)=>programs.convert('academiccalls',{...r,...patch},b,p,now);
 const d=convert({});
 assert.equal(d.officialUrl,source);
 assert.equal(d.city,place.city);
 assert.deepEqual(d.levels,['University']);
 assert.equal(Date.parse(d.expiresAt),now+86400000);
 assert.ok(d.aggregatorMeta.sources.includes(apply));
 const input=display.input(d);
 assert.ok(display.valid({version:display.VERSION,language:'en',fields:JSON.parse(input).fields},input));
 for(const patch of [{deadline:Date.parse('2027-01-02')},{venueCity:'Different'},{open:false},{students:false},
  {apply:'https://coms.app.invalid/pc27-10/welcome.html'},{fee:0},{url:'https://meetings.embo.org/event/27-example?redirect=1'}])
  assert.equal(convert(patch),null);
 assert.equal(convert({},{...place,country:'Other'}),null);
});
test('do not use partial, moved, closed, unlicensed or stale admissions evidence',async()=>{
 for(const opts of [{page:details.replace('Hall Example','Hall Elsewhere')},{page:details.replace('320','350')},
  {page:details.replace('PhD students','staff')},{page:details.replace('February','March')},{page:'<meta name="robots" content="noindex">'+details},
  {page:details+' Applications are now closed'},{welcome:form+' Waitlist only'},{welcome:''},
  {calls:[{...call,sessions:[{}]}]},{calls:[{...call,application_opens:'2027-01-05'}]},
  {calls:[{...call,countries:['Other']}]},{calls:[{...call,application_deadline:'2027-02-30'}]}])
  assert.deepEqual((await run(opts)).records,[]);
 for(const doc of [{source_scan_date:'2026-12-30'},{_license_url:''},{deadline_refresh_date:'2026-12-31'}])
  await assert.rejects(run({doc}),/invalid-catalog/);
});
test('obey crawl restrictions and never request a landing page from a lookalike host',async()=>{
 const hits=[];
 const b=await run({rules:'User-agent: *\nDisallow: /event/',hits});
 assert.ok(!hits.includes(source));
 assert.equal(b.complete,false);
 assert.deepEqual(b.records,[]);
 const urls=[];
 assert.deepEqual((await run({hits:urls,page:details.replace('coms.app','coms.app.invalid')})).records,[]);
 assert.ok(!urls.some(u=>u.includes('coms.app')));
});
