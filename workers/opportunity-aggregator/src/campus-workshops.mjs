import {robotsAllowed} from './policy.mjs';
import provider from '../../../pb_hooks/campus-workshops.js';

const {academy,college,catalog,terms,events,courses}=provider;
const months='January February March April May June July August September October November December'.split(' ');
function text(html){
 return html.replace(/<(script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]*>/g,' ')
  .replace(/&nbsp;|\u00a0/g,' ').replace(/&amp;|&#038;/g,'&').replace(/&#8211;|&ndash;/g,'–')
  .replace(/&#8217;|&rsquo;/g,'’').replace(/\s+/g,' ').trim();
}
function has(s,...parts){return parts.every(part=>s.includes(part));}
function action(html,url,label){
 return [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].some(m=>
  m[1].includes(' href="'+url+'"')&&!/disabled|aria-disabled|hidden/i.test(m[1])&&text(m[2])===label);
}
async function reader(root,read){
 const rules=await read(root+'robots.txt',65536,'robots');
 return async url=>{
  if(!url.startsWith(root)||!robotsAllowed(rules,url))throw Error('unavailable');
  const html=await read(url,327680,'organizer');
  if(/<meta\b[^>]*(?:noindex|nosnippet|none["'])/i.test(html)||
    (url!==events||html.includes('rel="canonical"'))&&!html.includes('rel="canonical" href="'+url+'"'))throw Error('unavailable');
  return {html,page:text(html)};
 };
}
function open(page){
 return !/\b(?:closed|full[y]? booked|sold out|cancelled|canceled|postponed|waiting list|waitlist|no (?:more )?(?:places|spaces)|members only|by invitation only|online only|residents only|applications? (?:suspended|paused)|esgotad[oa]s?|encerrad[oa]s?|cancelad[oa]s?|adiados?|lista de espera|sem vagas|inscrições fechadas)\b/i.test(page);
}
function schedule(label){
 const m=label.match(/^(\d{1,2})(?: ([A-Za-z]+))?\s*–\s*(\d{1,2}) ([A-Za-z]+) (\d{4})$/);
 if(!m)return;
 const year=Number(m[5]),day=Number(m[1]),endDay=Number(m[3]),month=months.indexOf(m[2]||m[4]),endMonth=months.indexOf(m[4]);
 if(!provider.date(year,month,day)||!provider.date(year,endMonth,endDay))return;
 return {year,day,month,endDay,endMonth};
}
const audience={
 junior:['designed for students aged 12–15','welcomes local and international students','German, English, Spanish, Mathematics, Science or Visual Art'],
 pre:['students preparing to start the IB Diploma Programme','first year of the IB Diploma Programme','exam-style questions'],
 mid:['between the first and second year of the International Baccalaureate (IB) Diploma Programme','first-year IB knowledge'],
 revision:['final International Baccalaureate (IB) examinations','IB syllabus revision','IB past-paper practice'],
 practice:['final International Baccalaureate (IB) examinations','realistic timed IB exam practice','personalised feedback']
};
async function schoolCourses(places,read,now){
 const get=await reader(academy,read);
 const index=await get(catalog);
 const address=index.page.match(/Campus Address (Schloss Miller Aichholz Linzerstrasse, 429 1140 ([A-Z][a-z]+)) /);
 if(!address||!places.some(p=>p.city===address[2])||!index.page.includes('on our '+address[2]+' campus'))return [];
 const [,venue,city]=address;
 const contact=await get(academy+'contact-us');
 if(!contact.page.includes('Study Academy Courses '+venue.replace('429 ','429, ')))return [];
 const policy=await get(terms);
 if(!has(policy.page,'Students may register for courses at any time before the course begins',
   'the €500 registration deposit becomes non-refundable','Students must provide proof of appropriate medical insurance upon arrival',
   'Students from Austria may use their E-card','Students from other EU countries may use their European Health Insurance Card',
   'Students from outside the EU must have appropriate private medical and dental insurance'))return [];
 const articles=[...index.html.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/gi)].map(m=>m[1]);
 const records=[];
 for(const [id,c] of Object.entries(courses)){
  const url=provider.courseUrl(id,city),apply=academy+'registration-for-'+c.signup;
  const cards=articles.filter(block=>action(block,url,c.name+' On-Ground')&&action(block,apply,'Register Now'));
  if(cards.length!==1)continue;
  const label=text(cards[0]).replace(/^New /,'').replace(/^On-Ground /,'').replace(' '+c.name+' On-Ground Register Now','');
  const dates=schedule(label);
  if(!dates||provider.date(dates.year,dates.month,dates.day)<=now)continue;
  const {html,page}=await get(url);
  // Only public course and catalog pages are indexed. Both must show a
  // current registration link to exactly the same onsite programme.
  if(!open(page)||!action(html,apply,'Register Now')||!has(page,c.name+' (On-Ground)','Dates '+label+' Arrival',
    'Register Now Overview','Study Academy '+city,'Campus Address '+venue,...audience[id],
    'Residential Fee (Shared Room) Non-Residential Fee 1 Subject €1,325 (approx. 3 nights)',
    'A €500 non-refundable deposit is required after the application has been accepted',
    'The remaining balance is due 60 days before','For registrations made within 60 days, the full'))continue;
  const practice=id==='practice';
  if(practice?!page.includes('€795 2 Subjects €2,650 (approx. 6 nights) €1,490 Payment Information'):
    !has(page,'€995 2 Subjects','6 Subjects €7,730 (approx. 16 nights) €5,970'))continue;
  records.push({id,name:c.name,city,country:'Austria',venue,url,apply,...dates,mode:'in-person',open:true,confirmedByCatalog:true,
   deposit:500,dayFee:practice?795:995,residentialFee:1325,insurance:true,...(id==='junior'?{minAge:12,maxAge:15}:{ib:true})});
 }
 return records;
}
async function healthSchool(places,read,now){
 const get=await reader(college,read);
 const info=await get(college+'international/');
 // The school's bilingual site supplies both names for the same campus.
 const names=info.page.match(/^International – ESS CVP ([A-Z][a-z]+) .*?International and Mobility Office \(IMO\) of ESS CVP ([A-Z][a-z]+) is responsible/);
 if(!names||!info.page.includes('Schools of Health of the Portuguese Red Cross in Portugal')||!places.some(p=>p.city===names[2]))return [];
 const [,localCity,city]=names;
 const contact=await get(college+'contact/'),venue='Avenida de Ceuta, 1 1300-125 '+localCity;
 if(!has(contact.page,'Contactos – ESS CVP '+localCity,'Morada '+venue))return [];
 const index=await get(events);
 if(!index.page.startsWith('Events – ESS CVP '+localCity+' '))return [];
 const records=[],seen=new Set();
 for(const m of index.html.matchAll(/<div class="event-caption">([\s\S]*?)<div\s+class="event-time">([^<]*)<\/div>/gi)){
  const row=text(m[1]).match(/^(Jun|Mai) (\d{1,2}) (Academia de Verão|Dia Aberto) (\d{4})$/);
  if(!row)continue;
  const summer=row[3]==='Academia de Verão',year=Number(row[4]),month=summer?5:4,day=Number(row[2]);
  const url=events+(summer?'academia-de-verao-':'dia-aberto-')+year+'/';
  if(row[1]!== (summer?'Jun':'Mai')||!action(m[1],url,row[3]+' '+year)||seen.has(url)||
     provider.date(year,month,day)<=now||seen.size>=2)continue;
  seen.add(url);
  const {html,page}=await get(url);
  const apply=html.match(/<a\b[^>]*\bhref="(https:\/\/forms\.gle\/[a-zA-Z0-9]{15,24})"/)?.[1];
  if(!apply||!open(page)||!action(html,apply,summer?'INSCRIÇÕES ABERTAS':'INSCRIÇÃO')||
     !page.startsWith(row[3]+' '+year+' – ESS CVP '+localCity+' ')||
     !has(page,'Cardiopneumologia, Ciências Biomédicas Laboratoriais, Enfermagem, Fisioterapia, Imagem Médica e Radioterapia e Podologia',
      'daremos prioridade a estudantes que estejam a frequentar o 12.º ano'))continue;
  const r={year,month,day,city,localCity,venue,country:'Portugal',url,apply,gradePriority:12,mode:'in-person',open:true,confirmedByCatalog:true};
  if(summer){
   if(!has(page,'INSCRIÇÕES ABERTAS De '+day+' de junho a 1 de julho de '+year,'Estás no ensino secundário',
     'Escola Superior de Saúde da Cruz Vermelha Portuguesa de '+localCity+' convida-te','workshops práticos',
     'usar os laboratórios e ginásios','Investimento – 50€','Participação em todos os workshops, almoço e kit ESS CVP',
     'limitada a apenas 60 participantes','Deverás aguardar pela confirmação'))continue;
   records.push({...r,id:'health-summer',endMonth:6,endDay:1,secondary:true,capacity:60,fee:50});
  }else{
   if(!has(page,'O Dia Aberto da Escola Superior de Saúde da Cruz Vermelha Portuguesa – '+localCity+' está agendado para o dia '+day+' de maio de '+year,
     'abrimos portas aos estudantes','visita guiada','participar em atividades práticas','09h00 às 13h00','14h00 às 18h00',
     'O programa é o mesmo nos dois turnos','enviaremos um e-mail de confirmação')||/€|gratuito|custo/i.test(page))continue;
   records.push({...r,id:'health-open-day',endMonth:month,endDay:day,shifts:2,fee:null});
  }
 }
 return records;
}
export async function campusWorkshops(places,read,now){
 const rows=[];
 for(const [country,source] of [['Austria',schoolCourses],['Portugal',healthSchool]]){
  const due=places.filter(p=>p.country===country);
  if(due.length)rows.push(...await source(due,read,now));
 }
 return places.map(p=>{
  const b={records:[],matched:0,reviewed:0,scanned:rows.length,complete:false};
  for(const row of rows){
   if(row.country!==p.country||row.city!==p.city)continue;
   b.matched++;b.reviewed++;
   if(provider.convert(row,b,p,now))b.records.push(row);
  }
  return b;
 });
}
