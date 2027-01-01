const test=require('node:test'),assert=require('node:assert/strict');
const {convert}=require('../pb_hooks/student-jobs.js');
const {catalogRecord}=require('../src/lib/opportunityCatalog.ts');
const {isLocal,countryEligible}=require('../src/lib/opportunities.ts');
const now=Date.parse('2026-12-13T00:00:00Z');
test('a mandatory start month can expire before a remote provider listing',()=>{
 const {missedStart}=require('../pb_hooks/student-jobs.js');
 const required='Be available to start the internship program in November 2026.';
 assert.equal(missedStart(required,Date.parse('2026-12-01T11:59:59Z')),false);
 assert.equal(missedStart(required,Date.parse('2026-12-01T12:00:00Z')),true);
 assert.equal(convert({...row,description:row.description+' '+required},{country:'Germany'},now),null);
 for(const text of ['Be available to start the internship program in November 2026 or later.',
   'Must start the internship in February 2027.', 'Past interns began in November 2026.', 'Our team launched in November 2026.']){
  assert.equal(missedStart(text,now),false);
 }
});
const row={title:'Research Intern',companyName:'Example university',employmentType:'Intern',description:'Students will help analyze research data and document experiments. Apply with a CV. Enrollment and work authorization are required.',locationRestrictions:['Germany','Brazil'],timezoneRestrictions:[1],pubDate:now/1000-86400,expiryDate:now/1000+864000,applicationLink:'https://himalayas.app/companies/example/jobs/research-intern?utm_source=api',guid:'https://himalayas.app/companies/example/jobs/research-intern'};
test('student jobs preserve apply attribution, remote geography and unknown dates',()=>{
 const result=convert(row,{country:'Germany'},now);
 assert.equal(result.mode,'online');assert.equal(result.city,'');assert.equal(result.officialUrl,row.applicationLink);assert.equal(result.deadline,'');assert.equal(result.endsAt,'');assert.equal(result.levels.includes('Grade 10'),false);
 const app=catalogRecord({...result,id:'test',verifiedAt:new Date(now).toISOString(),aggregatorMeta:{...result.aggregatorMeta,eligibleCountries:['Germany','Brazil']}},now);
 assert(countryEligible(app,{country:'Brazil'}));assert(!isLocal(app,{country:'Brazil'}));assert(!isLocal(app,{country:'Japan'}));assert.match(app.verificationNote,/Himalayas/);assert.equal(app.officialUrl,row.applicationLink);
});
test('wrong countries, senior roles, expired roles and changed apply hosts are rejected',()=>{
 for(const change of [{title:'Senior engineer'},{employmentType:'Full Time'},{expiryDate:now/1000-1},{locationRestrictions:['Japan']},{applicationLink:'https://evil.example/apply'},{guid:'https://himalayas.app.evil.example/jobs/foo'}])assert.equal(convert({...row,...change},{country:'Germany'},now),null);
});
