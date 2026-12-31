import {test} from 'node:test';
import assert from 'node:assert/strict';
import {summerSchools} from '../src/immerse.mjs';
import provider from '../../../pb_hooks/immerse.js';
import display from '../../../pb_hooks/opportunity-presentation.js';

const root='https://www.immerse.education/',portal='https://my.immerse.education/';
const listing=root+'summer-schools',school=listing+'/example',course=root+'programmes/engineering-example';
const apply=portal+'enrol?pathway=Academic+Insights&subject=Engineering&location=Example&age=15';
const venue='<p class="text-weight-bold">Example University, Main Campus, Canada</p>';
const place={city:'Example',country:'Canada'},now=Date.parse('2027-01-01');
function schema(type,data){return '<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@type':type,...data})+'</script>';}
const catalog=schema('WebPage',{url:'/summer-schools',about:{name:'Immerse Education'},description:'For high school students'})+
 '<a href="/summer-schools/example" class="navbar-dropdown-link location w-inline-block"><div class="z-index-2">Example</div></a>'+
 '<main><p>Course fees for 2027 depend on the course, location and format.</p><ul><li>Residential places range from £5,000 / $6,000 to £7,000 / $8,000.</li>'+
 '<li>Commuter places range from £3,000 / $4,000 to £5,000 / $6,000.</li></ul><p>A deposit of £1,000 / $1,200 secures your place and is deducted from your total course fee.</p></main>';
const campus=schema('WebPage',{url:'/summer-schools/example',about:{'@type':'EducationalOccupationalProgram',provider:{name:'Immerse Education'},
 programType:'Summer School',educationalProgramMode:'In-person',location:{'@type':'Place',name:'Example, Canada'}}})+
 '<main>Our school welcomes ambitious students aged 15-18 from across the globe. Check age, academic, and English proficiency requirements. '+
 'Pay the course deposit to secure your place. Academic Insights courses in Example for students aged 15-18: Engineering. '+
 'The school runs for two weeks, from 4 July to 17 July 2027. '+venue+'<a href="/programmes/engineering-example">Course</a></main>';
const program=schema('Course',{name:'Engineering Summer School Example | Immerse Education',
 provider:{'@type':'EducationalOrganization',name:'Immerse Education'},
 hasCourseInstance:{'@type':'CourseInstance',courseMode:'onsite',location:{'@type':'Place',name:'Example'}}})+
 '<main><h1>Engineering Summer School in Example</h1><div>Age group: 15-18</div>Sessions available Running in July and August 2027. Course duration A 2-week course. '+
 venue+'<a href="'+apply.replaceAll('&','&amp;')+'"><div>Apply now</div></a></main>';
const entry='<title>Immerse Education — Enrol in Summer & Online Courses</title><script type="module" src="/assets/app.js"></script>';
const pages={[root+'robots.txt']:'User-agent: *',[portal+'robots.txt']:'User-agent: *',
 [listing]:catalog,[school]:campus,[course]:program,[apply]:entry};
async function run(changes={},places=[place]){
 const calls=[];
 const groups=await summerSchools(places,async(u,max,kind)=>{
  calls.push(u);
  assert.ok(Object.hasOwn(pages,u),u);assert.equal(kind,u.endsWith('robots.txt')?'robots':'organizer');
  assert.ok(max<=655360);return changes[u]??pages[u];
 },now);
 return {groups,calls};
}
test('a distinct onsite course has matching worldwide eligibility, dates, campus and enrolment',async()=>{
 const {calls,groups:[b,neighbor,foreign]}=await run({},[place,{...place,city:'Other'},{...place,country:'Australia'}]);
 assert.equal(calls.length,7);assert.equal(b.records.length,1);assert.equal(b.complete,false);
 assert.equal(neighbor.records.length+foreign.records.length,0);
 const [row]=b.records,data=provider.convert(row,b,place,now);
 assert.equal(data.officialUrl,course);assert.equal(data.category,'Summer programs');assert.equal(data.deadline,'');
 assert.equal(data.cost,'paid');assert.match(data.costDetails,/£3,000.*£7,000.*£1,000/);
 assert.equal(data.startsAt,'2027-07-04T00:00:00.000Z');assert.equal(Date.parse(data.expiresAt),now+86400000);
 const input=display.input(data);
 assert.ok(display.valid({version:display.VERSION,language:'en',fields:JSON.parse(input).fields},input));
 for(const patch of [{mode:'online'},{minAge:9},{worldwide:false},{available:false},{city:'Other'},{apply:portal},{apply:apply.replace('Example','Other')},
  {start:'2027-07-06'},{course:school},{venue:'Remote'},{subject:'Science'}]){
  assert.equal(provider.convert({...row,...patch},b,place,now),null);
 }
 assert.ok(provider.convert({...row,apply:portal+'enrol/engineering-example-jul-2027-abcdef?currency=GBP'},b,place,now));
 assert.equal(provider.convert(row,b,place,Date.parse(row.start)),null);
});
test('rejects sale restrictions, cross-city mismatches, untrusted links and ambiguous eligibility',async()=>{
 for(const [key,from,to] of [[school,'across the globe','local schools'],[school,'Example, Canada','Other, Canada'],
  [school,'17 July','18 July'],[school,'15-18','16-17'],[school,'In-person','Online'],
  [course,'onsite','online'],[course,'Apply now','Closed'],[course,'Example University','Other University'],
  [course,'July','June'],[course,'Age group:','Residents only. Age group:'],[course,'my.immerse.education','other.example'],
  [course,'location=Example','location=Other'],[apply,'</title>','</title>Sold out'],[apply,'/assets/','/error/']]){
  const {groups:[b]}=await run({[key]:pages[key].replace(from,to)});
  assert.equal(b.records.length,0,from);
 }
 await assert.rejects(run({[listing]:'<meta name="robots" content="noindex">'+catalog}),/unavailable/);
 assert.ok(!(await run({[portal+'robots.txt']:'User-agent: *\nDisallow: /enrol'})).calls.includes(apply));
 assert.ok(!(await run({[root+'robots.txt']:'User-agent: *\nDisallow: /programmes/'})).calls.includes(course));
 assert.ok((await run({},Array(20).fill(place))).calls.length<=24);
});
