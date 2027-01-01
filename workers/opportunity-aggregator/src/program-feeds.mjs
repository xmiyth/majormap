// Shared, read-only indexes. No location, account or search terms leave the server.
import {boundedText,publicUrl} from './policy.mjs';
import programs from '../../../pb_hooks/program-feeds.js';
import {atlasPrograms} from './atlas-feed.mjs';
import {educationIndia} from './education-india.mjs';
import {honorsAcademies} from './eduexplora.mjs';
import {proCup} from './procup.mjs';
import {ylaa} from './ylaa.mjs';
import {eccedu} from './eccedu.mjs';
import {schoolHacks} from './school-hacks.mjs';
import {summerSchools} from './immerse.mjs';
import {cleanups} from './cleanups.mjs';
import {graduateGrants} from './nuniversity.mjs';
import {schoolLabs} from './nu-labs.mjs';
import {academicCalls} from './academic-calls.mjs';
import {campusWorkshops} from './campus-workshops.mjs';
import {physicsSchools} from './physics-schools.mjs';
import {kulighthouse} from './kulighthouse.mjs';
import {cityArts} from './city-arts.mjs';
import {cvnz} from './cvnz.mjs';
import {scholasticChess} from './scholastic-chess.mjs';
import {studentFest} from './student-fest.mjs';
import {spaceDesign} from './space-design.mjs';
import {scholarsCup} from './scholars-cup.mjs';
import {lekksideFairs} from './lekkside.mjs';
import {volunteers,studentEvents,educationFairs} from './community-feeds.mjs';
const hour=3600000;
const endpoints={summa:'https://summamap.com/api/opportunities.json',osmcal:'https://osmcal.org/api/v2/events/',calendar:'https://osmcal.org/events.ics'};
const headers={'User-Agent':'MajorMapBot/1.0 (https://majormap.duckdns.org)','Client-App':'MajorMap/1.0'};
function select(provider,places,rows,meta,now){
 const results=places.map(()=>({...meta,records:[],matched:0,complete:true}));
 for(const row of rows){
  if(!row)continue;
  for(const [i,p] of places.entries()){
   if(!programs.samePlace(row.city,row.country,p))continue;
   const b=results[i];b.matched++;
   const item=programs.convert(provider,row,b,p,now);
   if(!item)continue;
   if(b.records.length>=20){b.complete=false;continue;}
   b.records.push(row);
  }
 }
 return results;
}
function validateCatalog(doc,now){
 const generated=programs.day(doc.generated);
 if(doc._license!=='CC BY 4.0'||doc._license_url!=='https://creativecommons.org/licenses/by/4.0/'||
   doc._canonical!=='https://summamap.com/'||doc._attribution!=='Summa'||!generated||generated>now||generated<=now-48*hour||
   doc.deadline_refresh_date!==doc.generated||!(programs.day(doc.source_scan_date)>now-48*hour&&programs.day(doc.source_scan_date)<=generated)||
   !Array.isArray(doc.opportunities)||!doc.opportunities.length||!doc.opportunities.every(r=>r&&typeof r.application_status==='string'&&Array.isArray(r.cities)&&Array.isArray(r.countries)))throw Error('invalid-catalog');
}
export function summerPrograms(doc,places,now){
 validateCatalog(doc,now);
 const shared=new Map();
 for(const r of doc.opportunities){
  if(!shared.has(r.source_url))shared.set(r.source_url,new Set());
  shared.get(r.source_url).add(r.programme_id);
 }
 const rows=doc.opportunities.map(r=>{
  if(r.cities.length!==1||r.countries.length!==1||!publicUrl(r.application_url)||!publicUrl(r.source_url))return;
  const {programme_id,title,organizer,location,mode,application_url,source_url,application_status,application_opens,application_deadline,
   start_date,end_date,directory_tier,type,summary,eligibility,financial_summary,fee,fee_eur,funding_available}=r;
  return {programme_id,title,organizer,location,mode,application_url,source_url,application_status,application_opens,application_deadline,
   start_date,end_date,directory_tier,type,summary,eligibility,financial_summary,fee,fee_eur,funding_available,
   city:r.cities[0],country:r.countries[0],edition:r.language_urls?.en,cost_status:r.financial_terms?.cost_status,
   sharedPortal:shared.get(source_url).size>1,locationBasis:r.location_basis,
   venue:Array.isArray(r.venues)&&r.venues.length===1?r.venues[0]:'',
   sessions:Array.isArray(r.sessions)?r.sessions.length:null};
 });
 return select('summa',places,rows,{generated:doc.generated,license:doc._license_url,scanned:rows.length},now);
}
export function mappingEvents(list,ics,places,now){
 if(!Array.isArray(list)||!list.length||!ics.startsWith('BEGIN:VCALENDAR')||!ics.trim().endsWith('END:VCALENDAR'))throw Error('invalid-calendar');
 // The JSON API has machine-readable times and addresses. Use the calendar
 // only for participation evidence. Do not retain descriptions or contacts.
 const entries=new Map();
 for(const part of ics.replace(/\r?\n[ \t]/g,'').split('BEGIN:VEVENT').slice(1)){
  const body=part.split('END:VEVENT')[0],id=body.match(/^UID:OSMCAL-(\d+)\s*$/m)?.[1];
  if(id)entries.set(id,body.replace(/\\n/g,' ').replace(/\\,/g,','));
 }
 if(!entries.size)throw Error('invalid-calendar');
 const rows=list.map(r=>{
  const id=r.url?.match(/^https:\/\/osmcal\.org\/event\/(\d+)\/$/)?.[1];
  const body=entries.get(id),loc=r.location;
  if(!body||!loc?.venue||!loc.short||!loc.detailed||!Array.isArray(loc.coords)||loc.coords.length!==2||
     !loc.coords.every(Number.isFinite)||r.cancelled||r.canceled||r.online||r.date?.whole_day||
     !body.includes('SUMMARY:'+r.name)||!body.includes('LOCATION:')||
     /\b(?:cancelled|canceled|postponed|online|virtual|remote|hybrid|zoom|closed|full capacity|waitlist|sold out|invitation only|members only|adults only|registration required|deadline|advanced only)\b|18\+/i.test(body))return;
  const parts=loc.short.split(',').map(x=>x.trim());
  if(parts.length<2||!loc.detailed.includes(parts[0])||!loc.detailed.endsWith(parts.at(-1)))return;
  const school=/\ball ages (?:are )?welcome\b/i.test(body);
  const open=school||/\b(?:students|newcomers|beginners) (?:are )?(?:very )?welcome\b|\b(?:invites?|welcome to) (?:everyone|students)\b|\beveryone is welcome\b/i.test(body);
  if(!open||!/\b(?:mapathon|mapping party|map editing|mapping workshop)\b/i.test(r.name))return;
  return {city:parts[0],country:parts.at(-1),id,url:r.url,venue:loc.venue,title:r.name,start:r.date.start,end:r.date.end,
   school,open,activity:/\bmapping workshop\b/i.test(r.name)?'training':'volunteer'};
 }).filter(Boolean).sort((a,b)=>Date.parse(a.start)-Date.parse(b.start));
 return select('osmcal',places,rows,{scanned:list.length},now);
}
export async function readPrograms(places){
 const totals={requests:0,bytes:0},stats={},groups={};
 const read=async(key,max,kind)=>{
  totals.requests++;
  const response=await fetch(endpoints[key]||key,{redirect:'error',headers,signal:AbortSignal.timeout(10000)});
  if(kind==='robots'&&(response.status===404||response.status===410)){await response.body?.cancel();return '';}
  if(!response.ok){
   await response.body?.cancel();
   const retry=response.headers.get('retry-after');
   const until=retry&&(/^\d+$/.test(retry)?Date.now()+Number(retry)*1000:Date.parse(retry));
   throw Object.assign(Error('http-'+response.status),{retryAt:until||0});
  }
  const contentType=response.headers.get('content-type')||'';
  if((kind==='organizer'&&!/^text\/html\b/i.test(contentType))||
     (kind==='rss'&&!/^(?:application\/(?:rss\+xml|xml)|text\/xml)\b/i.test(contentType))||
     (kind==='calendar'&&!/^text\/calendar\b/i.test(contentType))||
     (kind==='json'&&!/^application\/json\b/i.test(contentType))||
     ['organizer','rss','calendar','json'].includes(kind)&&/\b(?:noindex|nosnippet|none)\b/i.test(response.headers.get('x-robots-tag')||'')){
   await response.body?.cancel();throw Error('unavailable');
  }
  const text=await boundedText(response,max);totals.bytes+=Buffer.byteLength(text);return text;
 };
 async function attempt(provider,fetchList){
  const due=places.filter(p=>p.providers.includes(provider));if(!due.length)return;
  try{
   const result=await fetchList(due);
   stats[provider]={status:'checked',scanned:result[0].scanned};
   let index=0;groups[provider]=places.map(p=>p.providers.includes(provider)?result[index++]:null);
  }catch(e){
   stats[provider]={status:/^(?:http-\d+|invalid-catalog|invalid-calendar)$/.test(e.message)?e.message:'unavailable',retryAt:e.retryAt||0};
  }
 }
 await Promise.all([
  attempt('scholarscup',due=>scholarsCup(due,read,Date.now())),
  attempt('lekkside',due=>lekksideFairs(due,read,Date.now())),
  attempt('educationindia',due=>educationIndia(due,read,Date.now())),
  attempt('eduexplora',due=>honorsAcademies(due,read,Date.now())),
  attempt('procup',due=>proCup(due,read,Date.now())),
  attempt('ylaa',due=>ylaa(due,read,Date.now())),
  attempt('eccedu',due=>eccedu(due,read,Date.now())),
  attempt('schoolhacks',due=>schoolHacks(due,read,Date.now())),
  attempt('immerse',due=>summerSchools(due,read,Date.now())),
  attempt('cleanups',due=>cleanups(due,read,Date.now())),
  attempt('nuniversity',due=>graduateGrants(due,read,Date.now())),
  attempt('nulabs',due=>schoolLabs(due,read,Date.now())),
  attempt('academiccalls',due=>academicCalls(due,read,Date.now(),validateCatalog)),
  attempt('campusworkshops',due=>campusWorkshops(due,read,Date.now())),
  attempt('physicsschools',due=>physicsSchools(due,read,Date.now())),
  attempt('kulighthouse',due=>kulighthouse(due,read,Date.now())),
  attempt('cityarts',due=>cityArts(due,read,Date.now())),
  attempt('cvnz',due=>cvnz(due,read,Date.now())),
  attempt('scholasticchess',due=>scholasticChess(due,read,Date.now())),
  attempt('studentfest',due=>studentFest(due,read,Date.now())),
  attempt('spacedesign',due=>spaceDesign(due,read,Date.now())),
  attempt('uniserv',due=>educationFairs(due,read,Date.now())),
  attempt('volunteerconnector',due=>volunteers(due,read,Date.now())),
  attempt('linkedevents',due=>studentEvents(due,read,Date.now())),
  attempt('atlas',due=>atlasPrograms(due,read,Date.now())),
  attempt('summa',async due=>summerPrograms(JSON.parse(await read('summa',3145728)),due,Date.now())),
  attempt('osmcal',async due=>{
   const [list,ics]=await Promise.all([read('osmcal',524288),read('calendar',1048576)]);
   return mappingEvents(JSON.parse(list),ics,due,Date.now());
  })
 ]);
 return {programs:{groups,totals,stats}};
}
