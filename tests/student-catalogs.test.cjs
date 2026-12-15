const test=require('node:test'),assert=require('node:assert/strict');
const {convert}=require('../pb_hooks/student-catalogs');
const {catalogRecord}=require('../src/lib/opportunityCatalog.ts');
const {filterOpportunities}=require('../src/lib/opportunities.ts');
const now=Date.parse('2026-12-13T00:00:00Z');
const row={id:'fixture',name:'Student science challenge',organizer:'Fixture organizer',description:'Students investigate a scientific question and submit an original project for judging.',age_min:13,age_max:18,verified:{on:'2026-12-01'},valid_till:'2027-03-01',dates:[{type:'deadline',estimated:false,date:'2027-02-01',source_url:'https://example.org/rules'}],official_url:'https://example.org/apply',region:'international',format:'online',participation:'individual',fee:{amount:0,currency:'USD'}};
test('catalog rejects estimated, expired, adult-only and past-winner listings',()=>{
 assert(convert('studymap',row,now));
 for(const change of [{age_min:19},{verified:{on:'2025-01-01'}},{official_url:'https://example.org/2026-winner'},{dates:[{...row.dates[0],estimated:true}]},{dates:[{...row.dates[0],date:'2026-12-01'}]}])assert.equal(convert('studymap',{...row,...change},now),null);
});
test('national competitions stay national; remote jobs do not become Local or Global',()=>{
 const app=catalogRecord({...convert('studymap',{...row,region:'JP'},now),id:'fixture',verifiedAt:new Date(now).toISOString()},now);
 const prefs={country:'Japan',city:'Tokyo',level:'Grade 10',interests:[]};
 const f=(item,p,tab)=>filterOpportunities([item],p,tab,'','All',false,[],'All topics',now);
 assert.equal(f(app,prefs,'Local').length,1);assert.equal(f(app,{...prefs,country:'Germany'},'Local').length,0);assert.equal(f(app,prefs,'Global').length,0);
 const remote={...app,locality:'remote'};assert.equal(f(remote,prefs,'Local').length,0);assert.equal(f(remote,prefs,'For You').length,1);
 const city={...app,locality:'city',city:'Osaka'};assert.equal(f(city,prefs,'Local').length,0);
});
test('science requires explicit teen audience and coherent worldwide geography',()=>{
 const r={id:1,name:row.name,presenter:row.organizer,description:row.description,url:row.official_url,task:'Classify observations',publish:true,status:{value:1},changed:now-86400000,audience:[{value:113}],location_type:{value:'ANY'},entirely_online:true};
 assert(convert('scistarter',r,now));for(const change of [{country:'JP'},{audience:[]},{limited_to:'Members only'},{status:{value:0}}])assert.equal(convert('scistarter',{...r,...change},now),null);
});
