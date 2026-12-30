import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {translateRows} from '../src/presentation.mjs';
import display from '../../../pb_hooks/opportunity-presentation.js';
import series from '../../../pb_hooks/opportunity-series.js';
globalThis.$security={sha256:s=>createHash('sha256').update(s).digest('hex')};
test('country changes reuse reviewed fields only for the same source text and field',async()=>{
 const input={sourceId:'himalayas:listing',title:'Werkstudent',description:'Wir suchen Studierende.',country:'Example',eligibility:'First location',aggregatorMeta:{}};
 const [p]=await translateRows([input],{},{});
 Object.assign(p.fields,{title:'Working student',description:'We are looking for students.',eligibility:input.eligibility});
 const previous=display.apply(structuredClone(input),[p]).aggregatorMeta;
 const existing={getString:()=>JSON.stringify(previous)};
 const next={...input,country:'Elsewhere',eligibility:'Remote role listed for applicants in Elsewhere. Check enrollment, work authorization, language and time-zone requirements in the full description. Himalayas is for ages 18+.'};
 const refreshed=display.apply(structuredClone(next),[],existing);
 assert.equal(refreshed.aggregatorMeta.presentationPending,false);
 assert.equal(refreshed.description,p.fields.description);
 assert.equal(refreshed.eligibility,next.eligibility);
 assert.equal(display.apply({...next,eligibility:next.eligibility+' New restriction.'},[],existing).aggregatorMeta.presentationPending,true);
 assert.equal(display.apply({...next,description:'Wir suchen andere Studierende.'},[],existing).aggregatorMeta.presentationPending,true);
 assert.equal(display.apply({...next,sourceId:'himalayas:other'},[],existing).aggregatorMeta.presentationPending,true);
});

test('long descriptions resume under the original hash and never show a partial translation',async()=>{
 const input={sourceId:'test:long',title:'Workshop',description:'学生向けの体験。'.repeat(640),aggregatorMeta:{}};
 const hash=$security.sha256(display.input(input));
 let previous={},calls=0,length=0;
 const env={AI:{run:async(_model,request)=>{
   const fields=JSON.parse(request.messages[1].content);
   const desc=fields.find(r=>r.field==='description');
   assert.ok(desc.source.length<=2400);length+=desc.source.length;
   if(calls>0)assert.equal(fields.length,1);
   calls++;
   return {response:JSON.stringify({items:fields.map(r=>({id:r.id,text:r.field==='description'?'Workshop for students.':r.source}))})};
 }}};
 for(let i=0;i<3;i++){
   const item=display.pendingItem({...input,aggregatorMeta:previous},hash);
   assert.equal(item.partIndex,i);
   const [update]=await translateRows([item],{type:'presentation',allowPresentationAI:true},env);
   assert.equal(update.hash,hash);
   const result=display.apply(structuredClone(input),[update],{getString:()=>JSON.stringify(previous)});
   previous=result.aggregatorMeta;
   if(i<2){
     assert.equal(previous.presentationPending,true);
     assert.equal(result.description,input.description);
     assert.equal(display.pendingItem({...input,aggregatorMeta:previous},'different-hash').partIndex,0);
   }else{
     assert.equal(previous.presentationPending,false);
     assert.equal(result.description,'Workshop for students. Workshop for students. Workshop for students.');
     assert.equal(previous.presentation.parts,undefined);
   }
 }
 assert.equal(calls,3);assert.equal(length,input.description.length);
});
const row={sourceId:'one',title:'Student workshop',organizer:'Organizer',description:'Build a working circuit with students.',eligibility:'Students aged 16 to 18. Enrollment required.',costDetails:'Fees unknown; confirm with the organizer.',officialUrl:'https://example.org/event',country:'Japan',city:'Tokyo',category:'Workshops',aggregatorMeta:{requirements:'Bring a laptop.',activities:['Build a circuit.'],nextStep:'Register with the organizer.',applicationSteps:['Read requirements.','Submit the form.'],verification:'Publisher reports participation; seats are not confirmed.'}};
test('only exact application templates can fill missing English fields without AI',async()=>{
 const {costDetails,verification,nextStep}=display.templates.hackathonmaxxing;
 const input={...row,costDetails,aggregatorMeta:{...row.aggregatorMeta,verification,nextStep}};
 const [partial]=await translateRows([input],{},{});assert.equal(partial.fields.costDetails,costDetails);
 assert.equal(partial.fields.description,undefined);
 const fields=display.fields(input);
 for(const key of ['costDetails','verification','nextStep'])delete fields[key];
 const previous={presentation:{...partial,fields}};
 const filled=display.apply(structuredClone(input),[],{getString:()=>JSON.stringify(previous)});
 assert.equal(filled.aggregatorMeta.presentationPending,false);
 assert.equal(filled.aggregatorMeta.presentation.fields.nextStep,nextStep);
 assert.equal(display.fixedEnglish('costDetails',costDetails+' 500 EUR'),false);
 assert.equal(display.fixedEnglish('description',costDetails),false);
 assert.equal(display.apply({...input,costDetails:'Check the new fees.'},[],{getString:()=>JSON.stringify(previous)}).aggregatorMeta.presentationPending,true);
});
test('eligibility and requirements reuse only text verified in the same English description',async()=>{
 const description='Students build an app. Bring a laptop.';
 const item={...row,description,eligibility:description+display.templates.foundercal.eligibilitySuffix,aggregatorMeta:{catalogProvider:'foundercal',requirements:'Bring a laptop.'}};
 const [cached]=await translateRows([item],{},{});
 cached.fields=display.fields(item);
 delete cached.fields.requirements;delete cached.fields.eligibility;
 const result=display.apply(structuredClone(item),[cached]);
 assert.equal(result.aggregatorMeta.presentationPending,false);
 assert.equal(result.aggregatorMeta.presentation.fields.eligibility,item.eligibility);
 assert.equal(result.aggregatorMeta.presentation.fields.requirements,item.aggregatorMeta.requirements);
 cached.fields.description='Different activity.';
 assert.equal(display.apply(structuredClone(item),[cached]).aggregatorMeta.presentationPending,true);
});
test('one eligibility translation fills two exact copies and preserves each provider disclaimer',async()=>{
 const description='Открыто для студентов от 16 до 18 лет.';
 const english='Open to students aged 16 to 18.';
 const items=['foundercal','hackathonmaxxing'].map(provider=>({
  sourceId:provider+':sample',description,eligibility:description+display.templates[provider].eligibilitySuffix,
  aggregatorMeta:{catalogProvider:provider}
 }));
 const compact=items.map(item=>display.pendingItem(item,$security.sha256(display.input(item))));
 assert.deepEqual(compact.map(item=>item.missing),[{description},{description}]);
 for(const [input,type] of [[items,'discover'],[compact,'presentation']]){
  const prompts=[];
  const run=async text=>translateRows(input,{type,allowPresentationAI:true},{AI:{run:async(_,request)=>{
   prompts.push(JSON.parse(request.messages[1].content));
   return {response:JSON.stringify({items:[{id:0,text}]})};
  }}});
  const result=await run(english);
  assert.deepEqual(prompts,[[{id:0,field:'eligibility',source:description}]]);
  for(const [i,update] of result.entries()){
   const data=items[i],provider=data.aggregatorMeta.catalogProvider;
   const output=display.apply(structuredClone(data),[update]);
   assert.equal(output.description,english);
   assert.equal(output.eligibility,english+display.templates[provider].eligibilitySuffix);
   assert.equal(output.aggregatorMeta.presentationPending,false);
   assert.equal(update.fieldHashes.eligibility,$security.sha256(JSON.stringify(['eligibility',data.eligibility])));
   assert.deepEqual(output.aggregatorMeta.originalText,display.source(data));
  }
  for(const bad of ['Open to students aged 16.',description]){
   const invalid=await run(bad);
   assert.ok(invalid.every(v=>v.fields.eligibility===undefined&&v.fields.description===undefined));
   const partial=display.apply(structuredClone(items[0]),invalid).aggregatorMeta;
   const retry=display.pendingItem({...items[0],aggregatorMeta:partial},invalid[0].hash);
   assert.equal(retry.repeatEligibility,undefined);
   assert.equal(retry.missing.eligibility,items[0].eligibility);
   assert.equal(retry.missing.description,description);
  }
 }
});
test('a different eligibility clause or partial translation requires its own review',async()=>{
 const description='Students from age 16 need to register.';
 const suffix=display.templates.foundercal.eligibilitySuffix;
 const input={sourceId:'sample',description,eligibility:description+suffix,aggregatorMeta:{catalogProvider:'foundercal'}};
 for(const change of [{eligibility:description+' Written permission required.'+suffix},{aggregatorMeta:{catalogProvider:'other'}},
  {description:description+' More information.'}]){
  const item={...input,...change};
  const compact=display.pendingItem(item,$security.sha256(display.input(item)));
  assert.equal(compact.repeatEligibility,undefined);
  assert.equal(compact.missing.eligibility,item.eligibility);
 }
 const [cache]=await translateRows([input],{},{});
 cache.fields.description='Registration required.';
 const guarded=await translateRows([input],{presentations:[cache]},{});
 assert.equal(guarded[0].fields.eligibility,undefined);
 cache.fields.description=description;
 let calls=0;
 const [reused]=await translateRows([input],{presentations:[cache],allowPresentationAI:true},{AI:{run:async()=>{calls++;}}});
 assert.equal(calls,0);
 assert.equal(reused.fields.eligibility,input.eligibility);
 assert.ok(display.valid(reused,display.input(input)));
});
test('compact batches skip empty fields and exact published English templates without accepting added restrictions',async()=>{
 const template=display.templates.scistarter;
 const input={sourceId:'scistarter:example',title:'Research',description:'Research with students.',eligibility:template.eligibility,
  costDetails:template.costDetails,aggregatorMeta:{catalogProvider:'scistarter',nextStep:template.nextStep,verification:template.verification}};
 const hash=$security.sha256(display.input(input));
 const item=display.pendingItem(input,hash);
 assert.deepEqual(item.missing,{title:input.title,description:input.description});
 const [cached]=await translateRows([input],{},{});
 Object.assign(cached.fields,item.missing);
 let calls=0;
 const [update]=await translateRows([item],{type:'presentation',presentations:[cached],allowPresentationAI:true},{AI:{run:async()=>{calls++;}}});
 assert.equal(calls,0);
 const output=display.apply(structuredClone(input),[update]);
 assert.equal(output.aggregatorMeta.presentationPending,false);
 assert.deepEqual(output.aggregatorMeta.presentation.fields,display.fields(input));
 const changed={...input,eligibility:template.eligibility+' Only residents may apply.'};
 assert.equal(display.pendingItem(changed,$security.sha256(display.input(changed))).missing.eligibility,changed.eligibility);
 assert.equal(display.fixedEnglish('costDetails','150 USD entry fee listed; check current conditions.'),true);
 assert.equal(display.fixedEnglish('costDetails','150 USD entry fee listed; check current conditions. Other fees apply.'),false);
 assert.equal(display.fixedEnglish('organizer','Listed by Hack Club Hackathons'),true);
 assert.equal(display.fixedEnglish('description','Listed by Hack Club Hackathons'),false);
});
test('all detail fields use a versioned cache, deduplicate repeated translation input, preserve source data',async()=>{
 let calls=0;
 const env={AI:{run:async(_model,request)=>{calls++;const fields=JSON.parse(request.messages[1].content);assert.equal(fields.filter(r=>r.source===row.eligibility).length,1);return {response:JSON.stringify({items:fields.map(r=>({id:r.id,text:Array.isArray(r.source)?'':r.source,steps:Array.isArray(r.source)?r.source:[]}))})};}}};
 const rows=[row,{...row,sourceId:'two',title:'Another workshop'}];
 const values=await translateRows(rows,{allowPresentationAI:true},env);assert.equal(calls,1);
 assert(values.every((v,i)=>display.valid(v,display.input(rows[i]))));
 const saved=display.apply(structuredClone(row),values);
 assert.equal(saved.officialUrl,row.officialUrl);assert.deepEqual(saved.aggregatorMeta.originalText,display.source(row));
 assert.equal(saved.aggregatorMeta.requirements,row.aggregatorMeta.requirements);assert.equal(saved.aggregatorMeta.presentationPending,false);
 const cached=await translateRows([row],{allowPresentationAI:true,presentations:[saved.aggregatorMeta.presentation]},env);
 assert.equal(calls,1);assert(display.valid(cached[0],display.input(row)));
 const partialRefresh={...cached[0],fields:{title:row.title}};
 const refreshed=display.apply(structuredClone(row),[partialRefresh],{getString:()=>JSON.stringify(saved.aggregatorMeta)});
 assert.equal(refreshed.aggregatorMeta.presentationPending,false);
 assert.equal(refreshed.aggregatorMeta.presentation.fields.requirements,row.aggregatorMeta.requirements);
 const changed={...row,eligibility:'Students aged 18 to 20. Enrollment required.'};
 assert.equal(display.valid(saved.aggregatorMeta.presentation,display.input(changed)),false);
 assert.equal(display.validField('Free admission.',row.costDetails,'costDetails'),false);
 assert.equal(display.validField('Students aged 16.',row.eligibility,'eligibility'),false);
});
test('cleanup retains programming language names and excludes extracted timetable/publicity fragments',()=>{
 assert.equal(display.clean('**Learn C#** #coding [details](https://example.org)'),'Learn C# details');
 const fields=display.fields({...row,eligibility:'~22:00 | 自習タイム ## ■参加資格 * 学生歓迎 * ##### eLVオフィシャルサイト 写真掲載'});
 assert(!fields.eligibility.includes('22:00'));assert(!fields.eligibility.includes('写真'));assert(fields.eligibility.includes('学生'));
});
test('cleanup is idempotent and translation guards preserve employment, numbers and uncertainty',()=>{
 for(const s of ['&amp;gt; **Hello** ##','第６１回 CoderDojo','1\\. **Bring a laptop**','A | --- | B','individual_or_team'])assert.equal(display.clean(display.clean(s)),display.clean(s));
 assert(display.validField('Session 61',display.clean('第６１回'),'title'));
 assert(display.validField('Prize: 60,000 yen','賞金6万円','requirements'));
 assert(!display.validField('Prize: 600 yen','賞金6万円','requirements'));
 assert(!display.validField('Intern','Werkstudent','title'));
 assert(display.validField('Working student or intern','Werkstudent oder Praktikant','title'));
 assert(!display.validField('Du arbeitest bei uns','Du arbeitest bei uns','description'));
 for(const [key,text] of [['title',"Créer sa page avec l'IA"],['requirements','Dans cette formation'],['applicationSteps',['Rejoignez les équipes']]]){
  assert(!display.validField(text,text,key));
 }
 assert(display.validField('Build a site with AI at École des Arts',"Créer un site avec l’IA à École des Arts",'title'));
 assert(display.validField('Pour les jeunes','Pour les jeunes','organizer'));
 const f=display.fields({...row,eligibility:'対象:高校生 定員:約50名 参加費:無料(昼食付き) ## 賞金:6万円'});
 assert(f.requirements.includes('50'));assert(f.costDetails.includes('無料'));assert(!f.eligibility.includes('50'));assert(!f.costDetails.includes('##'));
});
test('recurring sessions count once without collapsing different activities, cities or organizers',()=>{
 const first={...row,title:'毎週火曜にやってる！プログラミング&ITなんでも勉強部屋（12月第4週）'};
 const next={...first,sourceId:'two',title:'毎週火曜にやってる！プログラミング&ITなんでも勉強部屋（1月第1週）'};
 assert.equal(series.count([first,next]),1);
 assert.equal(series.count([first,{...next,city:'Osaka'}]),2);
 assert.equal(series.count([first,{...next,organizer:'Different organizer'}]),2);
 assert.equal(series.count([first,{...next,title:'Monthly robotics project (1st week of January)'}]),2);
 assert.equal(series.count([row,{...row,sourceId:'different'}]),2,'same generic title does not prove a recurring series');
 assert.equal(series.count([{...row,title:'Weekly student coding club',sourceId:'a'},{...row,title:'Weekly student coding club',sourceId:'b'}]),1);
 assert.equal(series.count([{...row,title:'Independent developers meetup Part217',sourceId:'a'},{...row,title:'Independent developers meetup Part218',sourceId:'b'}]),1);
});
