import {test} from 'node:test';
import assert from 'node:assert/strict';
import {campusWorkshops} from '../src/campus-workshops.mjs';
import provider from '../../../pb_hooks/campus-workshops.js';
import display from '../../../pb_hooks/opportunity-presentation.js';

const now=Date.parse('2027-01-01');
const {academy,college,catalog,terms,events,courses}=provider;
const places=[{city:'Example',country:'Austria'},{city:'Sample',country:'Portugal'}];
const venue='Schloss Miller Aichholz Linzerstrasse, 429 1140 Example';
const index=college+'international/',contact=college+'contact/',office=academy+'contact-us';
const open=events+'dia-aberto-2027/',summer=events+'academia-de-verao-2027/';
function link(url,label){return '<a href="'+url+'">'+label+'</a>';}
function page(url,body){return '<link rel="canonical" href="'+url+'">'+body;}
const dates='10–26 July 2027',name='Junior Summer School Camp',junior=provider.courseUrl('junior','Example');
const apply=academy+'registration-for-'+courses.junior.signup;
function card(title,range,url,enroll){
 return '<article>On-Ground '+range+' '+link(url,title+' On-Ground')+' '+link(enroll,'Register Now')+'</article>';
}
function course(title,range,url,enroll,audience,fees){
 return page(url,title+' (On-Ground) Dates '+range+' Arrival '+link(enroll,'Register Now')+' Overview Study Academy Example '+audience+
  ' Residential Fee (Shared Room) Non-Residential Fee 1 Subject €1,325 (approx. 3 nights) '+fees+
  ' Payment Information A €500 non-refundable deposit is required after the application has been accepted. The remaining balance is due 60 days before the course begins. For registrations made within 60 days, the full fee is due. Campus Address '+venue+' Phone');
}
function healthCard(title,url,time){
 return '<div class="event-caption">'+title.slice(0,7)+link(url,title.slice(7))+'<div class="event-time">'+time+'</div></div>';
}
const subjects=' Cardiopneumologia, Ciências Biomédicas Laboratoriais, Enfermagem, Fisioterapia, Imagem Médica e Radioterapia e Podologia. ';
const priority='daremos prioridade a estudantes que estejam a frequentar o 12.º ano';
const form='https://forms.gle/ExampleSignupLink';
const pages={
 [academy+'robots.txt']:'User-agent: *\nDisallow: /registration-for-',
 [college+'robots.txt']:'User-agent: *\nDisallow: /wp-admin/',
 [catalog]:page(catalog,'Classes on our Example campus. '+card(name,dates,junior,apply)+' Campus Address '+venue+' Phone'),
 [office]:page(office,'Study Academy Courses '+venue.replace('429 ','429, ')),
 [terms]:page(terms,'Students may register for courses at any time before the course begins. After confirmation the €500 registration deposit becomes non-refundable. '+
  'Students must provide proof of appropriate medical insurance upon arrival. Students from Austria may use their E-card. Students from other EU countries may use their European Health Insurance Card. Students from outside the EU must have appropriate private medical and dental insurance.'),
 [junior]:course(name,dates,junior,apply,'designed for students aged 12–15, welcomes local and international students, German, English, Spanish, Mathematics, Science or Visual Art',
  '€995 2 Subjects ... 6 Subjects €7,730 (approx. 16 nights) €5,970'),
 [index]:page(index,'International &#8211; ESS CVP Local Home International and Mobility Office (IMO) of ESS CVP Sample is responsible for partnerships with Schools of Health of the Portuguese Red Cross in Portugal.'),
 [contact]:page(contact,'Contactos – ESS CVP Local Morada Avenida de Ceuta, 1 1300-125 Local'),
 [events]:'Events – ESS CVP Local '+healthCard('Jun 29 Academia de Verão 2027',summer,'10:00 - 17:00')+healthCard('Mai 08 Dia Aberto 2027',open,'9:00 - 18:00'),
 [open]:page(open,'Dia Aberto 2027 – ESS CVP Local '+link(form,'INSCRIÇÃO')+' O Dia Aberto da Escola Superior de Saúde da Cruz Vermelha Portuguesa – Local está agendado para o dia 8 de maio de 2027. '+
  'abrimos portas aos estudantes'+subjects+'visita guiada e participar em atividades práticas. 09h00 às 13h00 ou 14h00 às 18h00. O programa é o mesmo nos dois turnos. '+priority+', enviaremos um e-mail de confirmação.'),
 [summer]:page(summer,'Academia de Verão 2027 – ESS CVP Local '+link(form+'B','INSCRIÇÕES ABERTAS')+' De 29 de junho a 1 de julho de 2027. Estás no ensino secundário? '+
  'A Escola Superior de Saúde da Cruz Vermelha Portuguesa de Local convida-te: workshops práticos'+subjects+'usar os laboratórios e ginásios. Investimento –&nbsp;50€ Participação em todos os workshops, almoço e kit ESS CVP. '+
  'limitada a apenas 60 participantes. '+priority+'. Deverás aguardar pela confirmação.')
};
async function run(changes={},cities=places,time=now){
 const calls=[];
 const groups=await campusWorkshops(cities,async(u,max,kind)=>{
  calls.push(u);assert.ok(calls.length<=24);assert.ok(max<=327680);
  assert.ok(Object.hasOwn(pages,u)||Object.hasOwn(changes,u),u);
  assert.equal(kind,u.endsWith('robots.txt')?'robots':'organizer');
  return changes[u]??pages[u];
 },time);
 return {calls,groups};
}
test('official calendars, named campuses and active links yield clean English without querying forms',async()=>{
 const {calls,groups}=await run({},[...places,{...places[1],city:'Neighbor'},{...places[0],country:'Portugal'}]);
 assert.equal(calls.length,11);assert.equal(calls.length,new Set(calls).size);
 assert.deepEqual(groups.map(b=>b.records.length),[1,2,0,0]);
 const rows=groups.flatMap((b,i)=>b.records.map(r=>provider.convert(r,b,places[i],now)));
 assert.equal(rows[0].aggregatorMeta.ageMax,15);assert.match(rows[0].costDetails,/€995.*€7,730.*€500/);
 assert.equal(rows[1].category,'Summer programs');assert.match(rows[1].costDetails,/€50/);
 assert.equal(rows[2].category,'Events');assert.equal(rows[2].cost,'unknown');
 assert.match(rows[2].aggregatorMeta.nextStep,/9 am to 1 pm or 2 pm to 6 pm/);
 assert.equal(rows[2].startsAt,rows[2].endsAt);
 for(const row of rows){
  const input=display.input(row);
  assert.ok(display.valid({version:display.VERSION,language:'en',fields:JSON.parse(input).fields},input));
  assert.equal(Date.parse(row.expiresAt),now+86400000);
 }
});
test('IB cohorts must have independent eligibility and matching registration links, not copies of another course',async()=>{
 const url=provider.courseUrl('mid','Example'),cta=academy+'registration-for-'+courses.mid.signup,title=courses.mid.name;
 const extra=card(title,dates,url,cta);
 const changes={[catalog]:pages[catalog]+extra,[url]:course(title,dates,url,cta,
  'The summer between the first and second year of the International Baccalaureate (IB) Diploma Programme builds on first-year IB knowledge.',
  '€995 2 Subjects ... 6 Subjects €7,730 (approx. 16 nights) €5,970')};
 const {groups:[b]}=await run(changes);
 assert.deepEqual(b.records.map(r=>r.id),['junior','mid']);
 for(const replacement of [changes[url].replace(cta,apply),changes[url].replace('first-year','second-year')]){
  assert.equal((await run({...changes,[url]:replacement})).groups[0].records.length,1);
 }
});
test('reject ambiguous locations, changed prices, dates, closed sessions, altered links and blocked paths',async()=>{
 for(const [key,from,to] of [[catalog,'On-Ground','Online'],[catalog,dates,'1–16 July 2027'],[office,'429','700'],
  [junior,'12–15','18–21'],[junior,'€995','€1,180'],[junior,'€500','€800'],[junior,apply,apply+'-online'],
  [junior,'Overview','Overview. Fully booked'],[terms,'may register','cannot register'],[index,'Sample','Other'],[contact,'1300-125 Local','1300-125 Other'],
  [events,'Jun 29','Jun 30'],[summer,'INSCRIÇÕES ABERTAS','ENCERRADAS'],[summer,'50€','60€'],[summer,'1 de julho','6 de julho'],
  [open,'09h00','08h00'],[open,form,'https://example.org'],[open,'visita guiada','visita guiada. Sem vagas.']]){
  const {groups:[a,b]}=await run({[key]:pages[key].replace(from,to)});
  if(key.startsWith(academy))assert.equal(a.records.length,0,from);
  else assert.equal(b.records.length,key===index||key===contact?0:1,from);
 }
 await assert.rejects(run({[academy+'robots.txt']:'User-agent: *\nDisallow: /courses/'}),/unavailable/);
 await assert.rejects(run({[open]:'<meta name="robots" content="noindex">'+pages[open]}),/unavailable/);
 assert.deepEqual((await run({},places,Date.parse('2027-07-10'))).groups.map(b=>b.records.length),[0,0]);
});
test('publisher rechecks the course, enrollment, campus, cost and validity period',async()=>{
 const {groups}=await run();
 for(const [i,b] of groups.entries())for(const r of b.records){
  for(const patch of [{open:false},{confirmedByCatalog:false},{apply:'https://example.org'},{url:catalog},{venue:'Other'},{mode:'remote'},
   {country:'Other'},{city:'Elsewhere'},{day:31,endDay:1},i?{fee:100}:{minAge:18}]){
   assert.equal(provider.convert({...r,...patch},b,places[i],now),null);
  }
  assert.equal(provider.convert(r,b,places[i],Date.parse('2027-08-01')),null);
 }
});
