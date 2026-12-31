import test from 'node:test';
import assert from 'node:assert/strict';
import {scholarsCup} from '../src/scholars-cup.mjs';
import cup from '../../../pb_hooks/scholars-cup.js';
import display from '../../../pb_hooks/opportunity-presentation.js';

const start=Date.parse('2027-01-01T09:00:00Z'),place={country:'Test Republic',city:'Example City'};
const calendar='https://calendar.scholarscup.org/',faq='https://scholarscup.org/faq/';
const url='https://registration.scholarscup.org/onlineregistration.html?round=';
const terms='Schools can field unlimited teams at regional rounds. Any given team can only participate at one regional round per season. '+
 'Students may also register individually and ask to be joined with others. Rules throughout the 2027 season. '+
 'Senior Division : any student who is 14 by July 1, 2027 (i.e. born on or before June 30, 2013) '+
 'pre-university level of schooling, including high school. Students must be enrolled in such an institution on January 1 of the calendar year.';
const sample={
 v:2,id:'2027-test-round',season:2027,kind:'regional',final:false,name:'Example Round',...place,status:'open',externalForm:null,
 dates:{start:'2027-02-07',end:'2027-02-09',estimated:false,byDivision:{SR:{start:'2027-02-08',end:'2027-02-09',days:['2027-02-08','2027-02-09']}}},
 venue:{name:'Example School',address:'3 Main Road, Example City 12345, Test Republic'},
 fees:{currency:'USD',basis:'scholar',display:{},scholar:{early:null,regular:80,late:95}},
 divisions:{seniorBornOnOrBefore:'2013-06-30',offered:['JR','SR']},
 policies:{eligibilityText:'',repeatScholarsWelcome:false},public:{blurb:''},audience:'',updatedAt:'2027-01-01T08:00:00Z',
 registration:{earlyUntil:null,regularUntil:'2027-02-04',closes:null,waitlist:true,full:false,placesLeft:24}
};
export function fixture(rounds=[structuredClone(sample)],changes={}){
 const calls=[],docs={
  [calendar+'robots.txt']:'User-agent: *\nAllow: /',
  'https://scholarscup.org/robots.txt':'User-agent: *\nDisallow: /admin/',
  [faq]:terms,
  [calendar]:'<meta http-equiv="Content-Security-Policy" content="object-src \'none\'"><script>\nvar DATA = '+JSON.stringify({rounds})+';\n'+
   "if (r.status === 'open' && !begun(r)) act = '<a href=\""+url+"' + encodeURIComponent(r.id) + '\">Register</a>';\n</script>",
  ...changes
 };
 const read=async(u,max,kind)=>{
  calls.push(u);
  assert.ok(Object.hasOwn(docs,u));
  assert.equal(kind,u.endsWith('robots.txt')?'robots':'organizer');
  assert.ok(max>=docs[u].length);
  return docs[u];
 };
 return {place,now:start,docs,read,calls};
}
async function run(rounds,changes){
 const f=fixture(rounds,changes);
 return (await scholarsCup([f.place],f.read,f.now))[0];
}
test('one shared official calendar, one city-season, independent Senior Division dates and fee schedule',async()=>{
 const other={...sample,id:'2027-second',dates:{start:'2027-03-09',end:'2027-03-10',estimated:false,byDivision:{SR:null}}};
 const f=fixture([other,sample]),places=[f.place,...Array.from({length:99},(_,i)=>({...place,city:'Other '+i}))];
 const [b,...rest]=await scholarsCup(places,f.read,f.now);
 assert.equal(f.calls.length,4);
 assert.equal(b.matched,2);
 assert.equal(b.records.length,1);
 assert.ok(rest.every(x=>x.records.length===0));
 const data=cup.convert(b.records[0],b,place,f.now);
 assert.equal(data.officialUrl,url+sample.id);
 assert.equal(data.category,'Competitions');
 assert.equal(data.startsAt,'2027-02-08T00:00:00.000Z');
 assert.equal(data.deadline,'');
 assert.match(data.costDetails,/USD 80 through 2027-02-04/);
 assert.match(data.eligibility,/2013-06-30/);
 assert.ok(data.aggregatorMeta.sources.includes(faq));
 const input=display.input(data);
 assert.ok(display.valid({version:display.VERSION,language:'en',fields:JSON.parse(input).fields},input));
 const replacement=await run([{...sample,status:'closed'},other]);
 assert.equal(cup.convert(replacement.records[0],replacement,place,f.now).sourceId,data.sourceId);
});
test('no metro substitutions, missed deadlines, tentative dates, restricted audiences, full rounds or waitlists',async()=>{
 for(const patch of [
  {kind:'global'},{status:'closed'},{status:'waitlist'},{status:'tentative'},{externalForm:'https://example.org/'},
  {public:{blurb:'By invitation only'}},{audience:'Employees'},{policies:{...sample.policies,eligibilityText:'Host school only'}},
  {dates:{...sample.dates,estimated:true}},{dates:{...sample.dates,start:'2027-02-30'}},
  {divisions:{...sample.divisions,offered:['JR']}},{divisions:{...sample.divisions,seniorBornOnOrBefore:'2014-01-01'}},
  {registration:{...sample.registration,closes:'2026-12-31'}},{registration:{...sample.registration,full:true}},
  {registration:{...sample.registration,placesLeft:0}},{city:'Other'},{country:'Foreign'},
  ...['Example School, Metro Example City, Test Republic','Example School, West Example City, Test Republic',
    '3 Main Road, Example City, Elsewhere',''].map(address=>({venue:{...sample.venue,address}}))
 ])assert.equal((await run([{...sample,...patch}])).records.length,0,JSON.stringify(patch));
});
test('date of actual closure is enforced again on publication, and the link and evidence cannot be substituted',async()=>{
 const b=await run([{...sample,registration:{...sample.registration,closes:'2027-01-02'}}]),[row]=b.records;
 const data=cup.convert(row,b,place,start);
 assert.equal(data.deadline,'2027-01-02T00:00:00.000Z');
 assert.equal(Date.parse(data.expiresAt),Date.parse(data.deadline)-14*3600000);
 assert.equal(cup.convert(row,b,place,Date.parse(data.deadline)),null);
 for(const patch of [{senior:false},{full:true},{url:'https://example.org/'},{address:'Nearby, Test Republic'},{remaining:0}]){
  assert.equal(cup.convert({...row,...patch},b,place,start),null);
 }
});
test('calendar and FAQ access, dated student rules, fresh organizer data and matching registration link are mandatory',async()=>{
 const f=fixture();
 for(const changes of [
  {[calendar+'robots.txt']:'User-agent: *\nDisallow: /'},
  {'https://scholarscup.org/robots.txt':'User-agent: *\nDisallow: /faq/'},
  {[faq]:terms.replace('high school','college')},{[faq]:terms.replace('2027','2028')},
  {[calendar]:'<meta name="robots" content="noindex">'+f.docs[calendar]},
  {[calendar]:f.docs[calendar].replace(url,'https://example.org/')},
  {[calendar]:f.docs[calendar].replace('2027-01-01T08','2026-12-31T08')},
  {[calendar]:f.docs[calendar].replace('2027-01-01T08','2027-01-02T08')}
 ])await assert.rejects(run([sample],changes),/invalid-catalog/);
});
test('only a verified exact school branch can fill missing venue evidence and split days stay together',async()=>{
 const name='Lahore Grammar School 1A1 Senior';
 const [branch,contact]=cup.venueSource(name),robots=new URL('/robots.txt',branch).href;
 const round={...sample,venue:{name,address:'',mapUrl:''},host:{school:name},
  policies:{...sample.policies,repeatScholarsWelcome:true},
  dates:{...sample.dates,byDivision:{SR:{start:'2027-02-07',end:'2027-02-09',days:['2027-02-07','2027-02-09']}}}};
 const docs={[robots]:'User-agent: *\nAllow: /',
  [branch]:'<title>School--1A1</title><h3>'+name.replace('1A1','1-A-1')+' offers classes.</h3>',
  [contact]:'<title>School--1A1</title><h1>Contact Us</h1><h3>1A1 Example Road, District, Example City Test Republic</h3>'};
 const f=fixture([round,{...round,id:'2027-repeat'}],docs);
 const [b]=await scholarsCup([place],f.read,start);
 assert.equal(f.calls.length,7);assert.equal(b.records.length,1);
 const [row]=b.records,data=cup.convert(row,b,place,start);
 assert.ok(data.aggregatorMeta.sources.includes(contact));
 assert.match(data.description,/2027-02-07, 2027-02-09/);
 assert.doesNotMatch(data.description,/2027-02-08/);
 assert.match(data.eligibility,/one regional round per season/);
 assert.equal(cup.convert({...row,school:{...row.school,contact:'https://example.org/'}},b,place,start),null);
 assert.equal(cup.convert({...row,days:['2027-02-07','2027-02-31','2027-02-09']},b,place,start),null);
 for(const patch of [
  {[robots]:'User-agent: *\nDisallow: /'},
  {[contact]:docs[contact].replace('Example City','West Example City')},
  {[contact]:docs[contact].replace('Test Republic','Another Republic')},
  {[contact]:docs[contact].replace('School--1A1','School--2B2')},
  {[branch]:docs[branch].replace('Senior','Junior')},
  {[contact]:docs[contact]+'<h3>1A1 School Road, Other City, Test Republic</h3>'},
  {[branch]:'<meta name="robots" content="noindex">'+docs[branch]}
 ])assert.equal((await run([round],{...docs,...patch})).records.length,0);
 for(const patch of [{host:{school:'Other'}},{venue:{...round.venue,address:'Example School, Other City, Test Republic'}},
  {venue:{...round.venue,mapUrl:'https://example.org/map'}}]){
  const other=fixture([{...round,...patch}],docs);
  assert.equal((await scholarsCup([place],other.read,start))[0].records.length,0);
  assert.equal(other.calls.length,4);
 }
});
