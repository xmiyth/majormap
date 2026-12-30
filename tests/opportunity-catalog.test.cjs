const test=require('node:test'),assert=require('node:assert/strict');
const {catalogRecord,mergeCatalog}=require('../src/lib/opportunityCatalog.ts');
const {verifiedOpportunities}=require('../src/data/verifiedOpportunities.ts');
test('a shared fair ticket keeps one verified stop per city',()=>{
 const stop=city=>catalogRecord({...good,id:city,city,country:'Kenya',officialUrl:'https://uniserveducation.com/events/test',
  aggregatorMeta:{seriesKey:'series:uniserv|test|kenya|'+city}});
 const first=stop('First'),second=stop('Second');
 assert.deepEqual(mergeCatalog([],[first,second,{...first,id:'repeat'}]).map(row=>row.city),['First','Second']);
 assert.equal(mergeCatalog([{...first,source:'curated',seriesKey:undefined}],[second]).length,1);
 const portal=[first,second].map(x=>({...x,seriesKey:'series:lekkside|2027|kenya|'+x.city,officialUrl:'https://www.lekksideexpo.com/'}));
 assert.equal(mergeCatalog([],[...portal,portal[0]]).length,2);
 assert.equal(mergeCatalog([],portal.map(x=>({...x,officialUrl:good.officialUrl}))).length,1);
});
test('a bullet before English text is punctuation, Japanese prose still requires translation',()=>{
 const display=require('../pb_hooks/opportunity-presentation.js');
 const original='The project offers support. ・AI support is available.';
 assert.equal(display.clean(original),'The project offers support. • AI support is available.');
 assert.ok(display.validField(display.clean(original),original,'description'));
 assert.ok(!display.validField('・日本語の説明','・日本語の説明','description'));
});
test('independent verified schools can share a portal without duplicating an edition or replacing curated entries',()=>{
 const school=(id,edition)=>catalogRecord({...good,id,title:'Field school '+id,aggregatorMeta:{catalogProvider:'summa',
  seriesKey:'series:summa|programme:'+id+'|country|city',sources:[good.officialUrl,'https://summamap.com/en/opportunities/'+edition+'.html']}});
 const a=school('one','first'),b=school('two','second'),repeat=school('other','first');
 assert.equal(mergeCatalog([],[a,b,repeat]).length,2);
 assert.equal(mergeCatalog([],[a,{...b,seriesKey:'series:summa|field-school|country|city'}]).length,2);
 assert.equal(mergeCatalog([],[a,{...b,seriesKey:'series:summa||country|city'}]).length,1);
 assert.equal(mergeCatalog([],[a,{...b,seriesKey:undefined}]).length,1);
 assert.equal(mergeCatalog([],[a,{...b,sources:[]}]).length,1);
 assert.equal(mergeCatalog([catalogRecord(good)],[a,b]).length,1);
 assert.equal(mergeCatalog([],[a,b])[1].officialUrl,good.officialUrl);
});
const good={id:'abcdefghijklmno',source:'majormap-aggregator',sourceId:'hash',status:'published',title:'Workshop',organizer:'University',description:'Build a prototype',eligibility:'Students',officialUrl:'https://example.org/apply',verifiedAt:new Date().toISOString(),expiresAt:'2099-12-31T00:00:00Z',deadline:'2099-12-31T00:00:00Z',category:'Workshops',scope:'local',country:'Nepal',city:'Kathmandu',mode:'in-person',cost:'free',aggregatorMeta:{activities:['Build a prototype'],sourceUrl:'https://example.org/workshop'}};
test('catalog ignores drafts, expired/unverified records and preserves curated IDs when merging',()=>{
  assert.ok(catalogRecord(good));
  assert.equal(catalogRecord({...good,status:'draft'}),null);
  assert.equal(catalogRecord({...good,expiresAt:'2000-01-01'}),null);
  assert.equal(catalogRecord({...good,verifiedAt:'2000-01-01'}),null);
  const curated=verifiedOpportunities[0];
  const merged=mergeCatalog([curated],[{...curated,id:'duplicate',source:'majormap-aggregator'}]);
  assert.equal(merged.length,1);assert.equal(merged[0].id,curated.id);
});
test('syndicated city listings preserve aliases and organizer verification in Local',()=>{
 const {filterOpportunities}=require('../src/lib/opportunities.ts');
 const record={...good,country:'Japan',city:'Tokyo',aggregatorMeta:{provider:'connpass-calendar',locality:'city',cityAliases:['東京'],sources:['https://connpass.com/event/123.ics'],verification:'Organizer-published calendar; check remaining places.',nextStep:'Open the organizer page.'}};
 const item=catalogRecord(record);
 assert.equal(item.verificationNote,record.aggregatorMeta.verification);
 assert.deepEqual(item.sources,record.aggregatorMeta.sources);
 assert.equal(filterOpportunities([item],{country:'Japan',city:'東京',interests:[],level:'Grade 10'},'Local','','All',false,[]).length,1);
 assert.equal(filterOpportunities([item],{country:'Japan',city:'Osaka',interests:[],level:'Grade 10'},'Local','','All',false,[]).length,1);
});
test('recurring cards retain all session dates and links using existing detail fields',()=>{
 const first=catalogRecord({...good,startsAt:'2099-01-01T10:00:00Z',aggregatorMeta:{seriesKey:'recurring:fixture',nextStep:'Register with the organizer.',requirements:'Bring a laptop.',applicationSteps:['Read the requirements.']}});
 const second={...first,id:'second',title:'Workshop next session',sourceId:'second',startsAt:'2099-02-01T10:00:00Z',officialUrl:'https://example.org/second'};
 const merged=mergeCatalog([],[second,first]);assert.equal(merged.length,1);assert.equal(merged[0].id,first.id);
 assert.equal(merged[0].sessions.length,2);assert(merged[0].sources.includes(second.officialUrl));assert(merged[0].sources.includes(first.officialUrl));
 assert(merged[0].applicationSteps.some(s=>s.includes('Jan 2099')&&s.includes('Feb 2099')));assert(first.eligibility.includes('Bring a laptop.'));
});
