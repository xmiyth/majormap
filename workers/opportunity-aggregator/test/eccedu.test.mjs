import test from 'node:test';
import assert from 'node:assert/strict';
import {eccedu} from '../src/eccedu.mjs';
import admissions from '../../../pb_hooks/eccedu.js';
import display from '../../../pb_hooks/opportunity-presentation.js';

const now=Date.parse('2027-01-01T12:00:00Z'),place={country:'Czechia',city:'Example'};
function pages(){
 const catalog={},index=[];
 for(const slug of ['pre-university','engineering']){
  const name=admissions.programs[slug],school=slug==='pre-university';
  index.push('<a href="/programs/'+slug+'">'+name+'</a> Example 2027 5 July – 13 August 2027 Apply by 31 March 2027 Price from €1,290');
  catalog['programs/'+slug]='<h1>'+name+'</h1> Location Example, Czech Republic Dates 5 July – 13 August 2027 '+
   'Apply by 31 March 2027 Format 2 weeks of lectures · '+(school?0:4)+' weeks internship Tuition from €1,290 '+
   'Full program €2,290 Lectures only €1,290 field trips and company visits rolling basis until 31 March 2027 '+
   'A non-refundable €300 deposit 30-minute online entry interview B2-level English one full scholarship up to 50% of tuition '+
   (school?'High-school students, aged 16 and above supervised accommodation in Example does not include an internship placement optional job shadowing':
     'guaranteed four-week internship')+' <a href="/apply?program='+slug+'">Apply</a>';
  catalog['apply?program='+slug]='Scholarships available <form action="/api/form/apply"><option>'+name+'</option>'+
   '<option>Lectures</option>CV in English PDF or Word Letter of motivation<button type="submit">Submit application</button></form>';
 }
 return {...catalog,programs:index.join(' '),'robots.txt':'User-agent: *\nDisallow: /api/',
  faq:'Who can apply? University students and recent graduates. Pre-University program is open to high-school students aged 16 and over B2-level English',
  scholarships:'one full scholarship per program motivation, goals and need Up to 50% of tuition covered In your motivation letter, say you are applying for a scholarship'};
}
async function run(data,at=now){
 const seen=new Set();
 return eccedu([place,{...place,city:'Other'}],async url=>{
  assert.ok(url.startsWith(admissions.root));
  const key=url.slice(admissions.root.length);
  assert.ok(data[key]&&!seen.has(key),key);seen.add(key);
  return data[key];
 },at);
}
test('ECCEDU checks each admission choice once and keeps scholarships attached to their program',async()=>{
 const [b,other]=await run(pages());
 assert.equal(b.records.length,2);assert.equal(other.records.length,0);
 const rows=b.records.map(r=>admissions.convert(r,b,place,now));
 assert.deepEqual(rows.map(x=>x.levels),[['Grade 11','Grade 12'],['University']]);
 assert.notEqual(rows[0].sourceId,rows[1].sourceId);
 assert.match(rows[0].eligibility,/16 or older/);assert.match(rows[0].costDetails,/not guaranteed/);
 assert.equal(rows[0].expiresAt,'2027-01-02T12:00:00.000Z');
 for(const row of rows){
  const input=display.input(row);
  assert.ok(display.valid({version:display.VERSION,language:'en',fields:JSON.parse(input).fields},input));
 }
 for(const patch of [{city:'Nearby'},{country:'Other'},{audience:'university'},{application:'https://example.org'},
  {open:false},{english:'A2'},{scholarships:false},{end:0},{fee:0}]){
  assert.equal(admissions.convert({...b.records[0],...patch},b,place,now),null);
 }
});
test('ECCEDU withholds mismatched, closed, disabled and expired choices independently',async()=>{
 for(const [key,from,to] of [
  ['programs/pre-university','above','above. Applications are closed'],
  ['programs/pre-university','16 and above','18 and above'],
  ['programs/pre-university','Location Example','Location Nearby'],
  ['programs/pre-university','31 March','31 April'],
  ['programs/pre-university','Lectures only €1,290','Lectures only €2,000'],
  ['apply?program=pre-university','Pre-University Program','Other program'],
  ['apply?program=pre-university','<option>','<option disabled>'],
  ['apply?program=pre-university','type="submit"','type="submit" disabled']
 ]){
  const data=pages();data[key]=data[key].replace(from,to);
  assert.deepEqual((await run(data))[0].records.map(r=>r.slug),['engineering'],to);
 }
 assert.equal((await run(pages(),Date.parse('2027-03-30T10:00:00Z')))[0].records.length,0);
 for(const patch of [{'robots.txt':'User-agent: *\nDisallow: /apply'}, {faq:'Unknown audience'},
   {scholarships:'Funding pending'}, {programs:'<meta name="robots" content="noindex">'}]){
  await assert.rejects(run({...pages(),...patch}),/unavailable|invalid-catalog/);
 }
});
