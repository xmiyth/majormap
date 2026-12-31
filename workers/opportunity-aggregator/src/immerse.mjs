import {robotsAllowed} from './policy.mjs';
import provider from '../../../pb_hooks/immerse.js';

const root='https://www.immerse.education/',listing=root+'summer-schools',portal='https://my.immerse.education/';
const closed=/\b(?:sold out|fully booked|no places (?:left|available)|closed|withdrawn|wait(?:ing )?list|postponed|cancell?ed|deadline|(?:residents|citizens|international students) only|not (?:eligible|open to|available)|invitation only)\b/i;
const slug=name=>name.toLowerCase().replaceAll(' ','-');
const months='January February March April May June July August September October November December'.split(' ');
function plain(s){
 return (s||'').replace(/<(script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]*>/g,' ')
  .replace(/&amp;/g,'&').replace(/&#x27;|&#39;/g,"'").replace(/\u200b|\u200d/g,'').replace(/\s+/g,' ').trim();
}
function schema(html,type){
 const records=[];
 for(const tag of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){
  const doc=JSON.parse(tag[1]);
  if(doc['@context']==='https://schema.org'&&doc['@type']===type)records.push(doc);
 }
 return records.length===1?records[0]:null;
}
function main(html){
 const start=html.indexOf('<main'),end=html.indexOf('</main>',start);
 return start>=0&&end>start?html.slice(start,end):'';
}
function venue(body,country){
 const venues=[...body.matchAll(/<p class="text-weight-bold">([^<]+)<\/p>/g)].map(m=>plain(m[1])).filter(s=>s.endsWith(', '+country));
 return venues.length===1?venues[0]:'';
}
function schools(html){
 const site=schema(html,'WebPage'),programs=new Map(),content=main(html);
 if(site?.url!=='/summer-schools'||site.about?.name!=='Immerse Education'||!/\bhigh school students\b/i.test(site.description))throw Error('invalid-catalog');
 for(const anchor of html.matchAll(/<a href="(\/summer-schools\/[a-z-]+)" class="navbar-dropdown-link location [^"]+"><div class="z-index-2">([^<]+)<\/div>/g)){
  if(anchor[1]==='/summer-schools/'+slug(anchor[2]))programs.set(anchor[2],root+anchor[1].slice(1));
 }
 const fees=content.match(/Course fees for (\d{4}) depend on the course, location and format\.<\/p><ul><li>Residential places range from £[\d,]+ \/ \$[\d,]+ to £([\d,]+) \/ \$[\d,]+\.<\/li><li>Commuter places range from £([\d,]+) \/ \$[\d,]+ to £[\d,]+ \/ \$[\d,]+\.<\/li><\/ul><p>A deposit of £([\d,]+) \/ \$[\d,]+ secures your place and is deducted from your total course fee\./);
 if(!programs.size||!fees)throw Error('invalid-catalog');
 return {programs,fees:{year:fees[1],maximum:fees[2],minimum:fees[3],deposit:fees[4]}};
}
function schoolData(html,school,p,year){
 const web=schema(html,'WebPage'),s=web?.about,body=main(html),text=plain(body);
 if(web?.url!=='/summer-schools/'+slug(p.city)||s?.['@type']!=='EducationalOccupationalProgram'||
    s.provider?.name!=='Immerse Education'||s.programType!=='Summer School'||s.educationalProgramMode!=='In-person'||
    s.location?.['@type']!=='Place'||s.location.name!==p.city+', '+p.country||closed.test(text)||
    !text.includes('welcomes ambitious students aged 15-18 from across the globe')||
    !text.includes('age, academic, and English proficiency requirements')||!text.includes('Pay the course deposit to secure your place'))return;
 const address=venue(body,p.country),subjects=text.match(/Academic Insights courses in ([A-Za-z ]+) for students aged 15-18: ([A-Za-z ,]+)\./);
 const periods=[...text.matchAll(/runs for two weeks, from (\d\d?) ([A-Za-z]+) to (\d\d?) ([A-Za-z]+) (\d{4})/g)];
 if(!address||subjects?.[1]!==p.city||periods.length!==1||periods[0][5]!==year)return;
 const [,from,a,to,z]=periods[0],month=months.indexOf(a)+1;
 if(!month||a!==z)return;
 const days=year+'-'+String(month).padStart(2,'0')+'-',courses=[];
 for(const subject of subjects[2].split(/, | and /)){
  const key=subject==='Artificial Intelligence'?'ai':slug(subject),path='/programmes/'+key+'-'+slug(p.city);
  if(/^[a-z-]+$/.test(key)&&body.includes('href="'+path+'"'))courses.push({subject,course:root+path.slice(1)});
 }
 return {courses,base:{school,city:p.city,country:p.country,venue:address,start:days+from.padStart(2,'0'),end:days+to.padStart(2,'0'),worldwide:true}};
}
function courseData(html,base,item){
 const doc=schema(html,'Course'),event=doc?.hasCourseInstance,body=main(html),text=plain(body);
 const short=item.subject==='Artificial Intelligence'?'AI':item.subject;
 const season=text.match(/\bSessions available Running in ([A-Za-z, ]+) (\d{4})\. Course duration A 2-week course/);
 const month=months[new Date(base.start).getUTCMonth()];
 if(doc?.provider?.['@type']!=='EducationalOrganization'||doc.provider.name!=='Immerse Education'||
    doc.name!==short+' Summer School '+base.city+' | Immerse Education'||event?.['@type']!=='CourseInstance'||
    event.courseMode!=='onsite'||event.location?.['@type']!=='Place'||event.location.name!==base.city||
    venue(body,base.country)!==base.venue||closed.test(text)||!text.includes('Age group: 15-18')||
    !season||season[2]!==base.start.slice(0,4)||!season[1].split(/[, ]+/).includes(month))return;
 const title=plain(body.match(/<h1\b[^>]*>([^<]+)<\/h1>/)?.[1]);
 if(title.replace(' School in ',' School ')!==short+' Summer School '+base.city)return;
 const action=body.match(/<a\b([^>]*href="(https:\/\/my\.immerse\.education\/enrol[^"]+)"[^>]*)>([\s\S]*?)<\/a>/i);
 if(!action||/\bdisabled\b/i.test(action[1])||!/^Apply now$/i.test(plain(action[3])))return;
 return {...base,...item,minAge:15,maxAge:18,mode:'onsite',apply:action[2].replaceAll('&amp;','&')};
}
export async function summerSchools(places,fetchPage,now){
 let remaining=24;
 const read=(...args)=>{remaining--;return fetchPage(...args);};
 const rules=await read(root+'robots.txt',65536,'robots');
 async function page(url,max=393216){
  if(!robotsAllowed(rules,url))throw Error('unavailable');
  const html=await read(url,max,'organizer');
  if(/<meta\b[^>]*(?:noindex|nosnippet|none["'])/i.test(html))throw Error('unavailable');
  return html;
 }
 const {programs,fees}=schools(await page(listing,655360));
 const result=places.map(()=>({...fees,records:[],matched:0,reviewed:0,scanned:programs.size,complete:false}));
 let portalRules;
 for(const [i,p] of places.entries()){
  const school=programs.get(p.city),b=result[i];
  if(!school||!['Australia','Canada'].includes(p.country)||remaining<4||!robotsAllowed(rules,school))continue;
  const data=schoolData(await page(school),school,p,b.year);
  if(!data||!(Date.parse(data.base.start)>now))continue;
  b.matched=data.courses.length;
  for(const item of data.courses){
   if(remaining<(portalRules===undefined?3:2)||!robotsAllowed(rules,item.course))continue;
   b.reviewed++;
   const course=courseData(await page(item.course),data.base,item);
   // Recheck the exact city, school, subject, dates and enrolment URL
   // before any request to the registration portal. Never submit a form.
   if(!course||!provider.convert({...course,available:true},b,p,now))continue;
   if(portalRules===undefined)portalRules=await read(portal+'robots.txt',65536,'robots');
   if(!robotsAllowed(portalRules,course.apply))continue;
   const entry=await read(course.apply,65536,'organizer');
   if(!/<title>Immerse Education . Enrol in Summer &(?:amp;)? Online Courses<\/title>/i.test(entry)||
      !/<script type="module"[^>]*src="\/assets\/[^"]+\.js"/.test(entry)||closed.test(plain(entry))||
      /<meta\b[^>]*(?:noindex|nosnippet|none["'])/i.test(entry))continue;
   b.records.push({...course,available:true});
  }
 }
 return result;
}
