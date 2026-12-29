const test=require('node:test'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {demoOpportunities,filterOpportunities,localSection}=require('../src/lib/opportunities.ts');
const geo=require('../pb_hooks/opportunity-geo.js'),display=require('../pb_hooks/opportunity-presentation.js');
test('Local prioritizes city, verified 50 km radius, then nationwide without mixing remote jobs',()=>{
 const prefs={country:'Canada',city:'Ottawa',level:'University',interests:[]};
 const base={...demoOpportunities[0],country:'Canada',scope:'local',city:'Elsewhere',isDemo:false};
 const rows=[{...base,id:'far',nearbyCities:[{city:'Ottawa',distanceKm:50.1}]},{...base,id:'near',nearbyCities:[{city:'Ottawa',distanceKm:49.9}]},{...base,id:'city',city:'Ottawa'},{...base,id:'remote',mode:'online',locality:'remote'},{...base,id:'foreign',country:'France'},{...base,id:'unknown'}];
 const result=filterOpportunities(rows,prefs,'Local','','All',false,[]);
 assert.deepEqual(result.slice(0,2).map(r=>r.id),['city','near']);assert.equal(result.length,4);
 assert.equal(localSection(rows[0],prefs),'across');assert.equal(localSection(rows[5],prefs),'across');
 assert.equal(localSection({...base,nearbyCities:[{city:'Ottawa',distanceKm:NaN}]},prefs),'across');
});
test('radius requires valid coordinates and independently sourced same-country origin',()=>{
 const origin={city:'Example',countryCode:'CA',lat:0,lon:0,source:'https://www.wikidata.org/wiki/Q123'};
 assert.equal(geo.nearby(origin,{lat:0,lon:0.449},'CA').length,1);
 assert.equal(geo.nearby(origin,{lat:0,lon:0.451},'CA').length,0);
 assert.equal(geo.nearby(origin,{lat:0,lon:0},'FR').length,0);
 assert.equal(geo.nearby(origin,{lat:NaN,lon:0},'CA').length,0);
});
test('presentation preserves original facts and links, rejects invented numbers, reuses only matching source text',()=>{
 global.$security={sha256:s=>createHash('sha256').update(s).digest('hex')};
 const source={sourceId:'fixture',title:'**Student lab** #science',description:'Join [our lab](https://example.org) to build a circuit with other students. #science',eligibility:'Students aged 16 and up.',officialUrl:'https://example.org',startsAt:'2027-02-01',aggregatorMeta:{}};
 const hash=$security.sha256(display.input(source));
 const value={version:2,sourceId:'fixture',hash,language:'en',fields:{...display.fields(source),title:'Student electronics lab',description:'Build a circuit with other students.'}};
 const result=display.apply(structuredClone(source),[value]);
 assert.equal(result.title,value.fields.title);assert.equal(result.officialUrl,source.officialUrl);assert.equal(result.startsAt,source.startsAt);assert.equal(result.eligibility,source.eligibility);assert.equal(result.aggregatorMeta.originalText.description,source.description);
 assert.equal(display.valid({...value,fields:{...value.fields,description:'Receive a guaranteed prize of 500 dollars for joining the lab.'}},display.input(source)),false);
 const stale=display.apply({...structuredClone(source),title:'Different event'},[value]);assert.equal(stale.aggregatorMeta.presentationPending,true);
 const cleaned=display.apply(structuredClone(source),[]);assert(!/[#*\[\]`]/.test(cleaned.title+cleaned.description));
});
