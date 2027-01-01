import test from 'node:test';
import assert from 'node:assert/strict';
import {studentFest} from '../src/student-fest.mjs';
import f from '../../../pb_hooks/student-fest.js';

const now=Date.parse('2027-01-01T00:00Z');
const city={city:'Example',country:'Bangladesh'};
const name='Math Olympiad',track='math-olympiad-2027',signup='register/?contest='+track;
const slot='Day 2 · 9:00 AM – 10:00 AM ★ Highlight Math Olympiad ';
const campus='Example International University';
const index='Event Dates Jan 23–24, 2027 Campus Venue Satarkul, Example Competition Arenas '+
 name+' ● Open '+name+' Team: 1 Member Fee: ৳100 Onsite Slots: 100 Closes: Jan 05, 2027 · 11:59 PM View Rules '+
 '<a href="/contests/'+track+'/">Details</a><a href="/'+signup+'">Register</a>';
const list='Fest Schedule 2027 '+campus+' Permanent Campus, Satarkul, Example. '+slot+name+' · Laboratory';
const info=name+' ● Registration Open '+name+' First Come, First Serve. '+
 'Entry Fee ৳100 Onsite Slots 100 Registration Closes Jan 05, 2027 · 11:59 PM '+
 'Eligibility: Open to all university students of Bangladesh BECL Building, '+campus+' Format: Onsite, solo (individual participation) '+
 'Every participant must bring a valid university ID card Total Problems: 10 partial marks No Calculators or Devices '+
 'Segment Schedule '+slot+'Lab <a href="/'+signup+'">Register</a>';
async function run({rules='',when=now,schedule=list,details=info,config={},hits=[]}={}){
 const options={title:name,min:1,max:1,fixed_university:false,skip_payment:false,is_hackathon:false,
  is_open:true,fee:100,max_slots:100,registered_count:99,...config};
 const form='Official Entry Form Register Your Team Student ID * University / Institution * Department '+
  '<option value="4" selected>'+name+'</option><button type="submit" class="button">Submit Registration</button>'+
  '<script id="contest-configs" type="application/json">'+JSON.stringify({4:options})+'</script>';
 const pages={'robots.txt':rules,'':index,'schedule/':schedule,['contests/'+track+'/']:details,[signup]:form};
 return studentFest([city,{...city,city:'Elsewhere'}],async url=>{
  hits.push(url);
  assert.ok(url.startsWith(f.root));
  return pages[url.slice(f.root.length)];
 },when);
}
test('student competitions require independent entry, exact campus, capacity and matching schedules',async()=>{
 const [b,other]=await run();
 assert.equal(other.records.length,0);
 assert.equal(b.records.length,1);
 const [r]=b.records,d=f.convert(r,b,city,now);
 assert.deepEqual(d.levels,['University']);
 assert.equal(d.deadline,'2027-01-05T17:59:00.000Z');
 assert.equal(d.startsAt,'2027-01-24T00:00:00.000Z');
 for(const patch of [{city:'Nearby'},{solo:false},{fee:200},{taken:100},{registration:'https://example.org/'}])
  assert.equal(f.convert({...r,...patch},b,city,now),null);
 const hits=[];
 assert.deepEqual((await run({when:r.deadline,hits}))[0].records,[]);
 assert.equal(hits.length,3);
});
test('reject contrary notices, changed criteria and disabled or mismatched registration',async()=>{
 for(const opts of [{details:info+' Closed'},{details:info+' Submission Deadline: December'},
  {details:info.replace('university students','employees')},{schedule:list.replace('Day 2','Day 1')},
  {schedule:list.replace('Satarkul, Example','Satarkul, Elsewhere')},
  ...[{fee:0},{registered_count:100},{is_open:false},{title:'Other'},{max:4}].map(config=>({config}))])
  assert.deepEqual((await run(opts))[0].records,[]);
 const hits=[];
 await assert.rejects(run({rules:'User-agent: *\nDisallow: /register/',hits}),/unavailable/);
 assert.equal(hits.includes(f.root+signup),false);
});
