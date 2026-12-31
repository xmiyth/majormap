import test from 'node:test';
import assert from 'node:assert/strict';
import {schoolLabs} from '../src/nu-labs.mjs';
import labs from '../../../pb_hooks/nu-labs.js';
import display from '../../../pb_hooks/opportunity-presentation.js';

const now=Date.parse('2026-12-31T14:00Z'),place={city:'Example',country:'Kazakhstan'};
const origin='https://ssh.nu.edu.kz',url=origin+'/tpost/sampleexample-accepting-applications-to-winter-chemist';
const fixtures={
 [origin+'/robots.txt']:'User-agent: *\nDisallow: /login',
 'https://camp.nu.edu.kz/robots.txt':'User-agent: *\nDisallow: /tilda/',
 [labs.department]:'Department of Chemistry, Nazarbayev University 53 Kabanbai batyr ave. Example, Kazakhstan 010000',
 [origin+'/sitemap-feed-290420327881.xml']:'<urlset><loc>'+url+'</loc><loc>https://other.example/page</loc></urlset>',
 [url]:'NU Winter Chemistry School 2027: Applications Open for Grades 9–11 The Department of Chemistry at Nazarbayev University invites high-school students in grades 9–11 to the Winter Chemistry School, held on January 4–8, 2027. '+
   '20 selected students will carry out experiments in a university laboratory. Who can apply: students in grades 9–11 Places: 20 Time: experiments start at 10 am and last 1 to 3 hours '+
   'Location: Nazarbayev University, Room 7.307 First day: meet at 10 am at the entrance of Block 7 How to apply: send your CV to example@nu.edu.kz',
 [labs.camp]:'NU Winter Camp 2027 Dates: 4–9 January 2027 NU campus 53 Kabanbay Batyr Ave, Example Fee 280,000 ₸ standard 270,000 ₸ for applications of 5 or more 260,000 ₸ for children of employees of NU and its subsidiaries '+
   'Six days of classes and hands-on work in NU laboratories. Accommodation and travel to campus are not included. Meals are included, accommodation is not. '+
   'School students aged 14–18 in grades 9–12. Lectures and practice are in English. Recommended level: B1. Come to campus in Example every day. '+
   'The program manager will message you on WhatsApp after you apply. Kaspi or Halyk Bank. Nazarbayev University Research Administration. '+
   '<a data-nwc-go="apply">Apply</a> NU Winter Camp 2027 — Application <form method=\'POST\'>Participant\'s age: 14 15 16 17 18 '+
   ['A','B','C','D','E','Group application'].map(v=>'<input type="radio" name="Track | Select a programme" value="'+v+'">').join('')+
   '<button type="submit"><span>Apply</span></button></form>'
};
async function read(data,at=now){
 const seen=new Set();
 return schoolLabs([{...place,city:'Nearby'},place],async u=>{
  assert.ok(data[u]&&!seen.has(u),u);seen.add(u);return data[u];
 },at);
}
test('school laboratories keep two admission paths, one camp, and no application cutoff assumptions',async()=>{
 const [other,b]=await read(fixtures);
 assert.equal(other.records.length,0);assert.equal(other.scanned,2);assert.equal(b.records.length,2);
 for(const r of b.records){
  const v=labs.convert(r,b,place,now),input=display.input(v);
  assert.equal(v.deadline,'');assert.equal(v.expiresAt,'2027-01-01T14:00:00.000Z');
  assert.equal(v.cost,r.kind==='camp'?'paid':'unknown');
  assert.ok(display.valid({version:display.VERSION,language:'en',fields:JSON.parse(input).fields},input));
  for(const diff of [{onsite:false},{open:false},{maxGrade:10},{url:'https://example.org/'},{start:0}]){
   assert.equal(labs.convert({...r,...diff},b,place,now),null);
  }
 }
});
test('school laboratories recheck registration, place, audience and availability before each refresh',async()=>{
 for(const [key,from,to] of [[labs.camp,'type="submit"','disabled type="submit"'],[labs.camp,'14–18','16–18'],
  [labs.camp,'campus in Example','campus in Elsewhere'],[url,'nu.edu.kz','example.org'],[url,'Grades 9–11','Grades 9–11 CLOSED']]){
  assert.equal((await read({...fixtures,[key]:fixtures[key].replace(from,to)}))[1].records.length,1,to);
 }
 await assert.rejects(read({...fixtures,[origin+'/robots.txt']:'User-agent: *\nDisallow: /tpost/'}),/unavailable/);
 await assert.rejects(read({...fixtures,[labs.camp]:'<meta name="robots" content="noindex">'}),/unavailable/);
 assert.equal((await read(fixtures,Date.parse('2027-01-03T10:00Z')))[1].records.length,0);
});
