import test from 'node:test';
import assert from 'node:assert/strict';
import {spaceDesign} from '../src/space-design.mjs';
import provider from '../../../pb_hooks/space-design.js';
import display from '../../../pb_hooks/opportunity-presentation.js';

const p={city:'Example',country:'South Africa'},now=Date.parse('2027-01-01');
const header='Registration for 2027 is open. ';
const rules=header+'<a href="/w-c">Region</a> Teams must be school-affiliated. '+
 'One team per school; a team drawn from several schools may enter if at least two schools are represented. '+
 'The minimum age for the international finals (ISSDC) is 15. No prior STEM background is required. '+
 'The regionals are held in person. Work together to design a futuristic space settlement. '+
 'Recruit 4 to 12 learners in Grades 8 to 12, aged 14 to 18, and register with a teacher as your supervising adult. '+
 'Western Cape Regional 13 and 14 February 2027, University of Example Confirmed';
const regional=header+'The Western Cape Regional is held 13 and 14 February 2027, University of Example. '+
 'Teams of 4-12 register from schools across the province. Registration closes: Thursday 21 January 2027 '+
 'Western Cape Regionals, Example, UCT: 13 and 14 February 2027 National Finals, Other, UCT: 24 and 25 March 2027 '+
 'Register your team using our <a href="/register">national registration form</a> by 21 January 2027. Entry is free.';
const signup=header+'Choose the Western Cape Regional and the Digital Qualifier. '+
 'A teacher or supervising adult from the school registers the team. Registration closes on 21 January 2027, and places are allocated in order of registration. '+
 '<a href="https://docs.google.com/forms/d/e/abcdefghijklmnopqrstuvwxy1234567890/viewform">Entry</a>';
const read=(overrides={},t=now)=>spaceDesign([p,{...p,city:'Other'}],async url=>{
 const pages={'robots.txt':'',compete:rules,'w-c':regional,register:signup,...overrides};
 assert.ok(url.startsWith(provider.root));
 return pages[url.slice(provider.root.length)];
},t);
test('publish the school regional once, excluding digital and national rounds',async()=>{
 const [b,other]=await read();
 assert.equal(b.records.length,1);
 assert.deepEqual(other.records,[]);
 const r=b.records[0],d=provider.convert(r,b,p,now);
 assert.equal(d.city,p.city);
 assert.equal(d.cost,'free');
 assert.equal(d.aggregatorMeta.ageMin,14);
 assert.equal(d.aggregatorMeta.ageMax,18);
 const t=display.input(d);
 assert.ok(display.valid({version:display.VERSION,language:'en',fields:JSON.parse(t).fields},t));
 for(const change of [{route:'digital'},{ageMin:12},{open:false},{start:r.end},{host:'Other'}])
  assert.equal(provider.convert({...r,...change},b,p,now),null);
 assert.deepEqual((await read({},Date.parse('2027-01-20T22:00Z')))[0].records,[]);
});
test('require consistent school rules, venue, open registration, deadlines and crawl permission',async()=>{
 for(const pages of [{compete:rules.replace('14 to 18','16 to 18')},{compete:rules.replace('Confirmed','TBC')},
  {'w-c':regional.replace('Example','Other')},{register:signup.replace('21 January','22 January')},
  {register:signup.replace('docs.google.com','example.org')},{register:signup+' Fully booked'}])
  assert.deepEqual((await read(pages))[0].records,[]);
 await assert.rejects(read({'robots.txt':'User-agent: *\nDisallow: /register'}),/unavailable/);
 await assert.rejects(read({compete:'<meta name="robots" content="noindex">'+rules}),/unavailable/);
});
