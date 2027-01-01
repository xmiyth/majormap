import {robotsAllowed} from './policy.mjs';
import provider from '../../../pb_hooks/academic-calls.js';

const closed=/\b(?:applications? (?:are |is |have )?(?:now )?(?:been )?(?:closed|suspended|cancelled)|registration (?:is )?(?:closed|paused)|sold out|fully booked|waitlist only|postponed|no longer accepting|online only|invitation only|virtual only)\b/i;
function text(html){
 return html.replace(/<!--[\s\S]*?-->|<(script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/ig,' ')
  .replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/&euro;/g,'€').replace(/\s+/g,' ').trim();
}
function date(t,locale='en-US',month='long'){
 return new Date(t).toLocaleDateString(locale,{month,year:'numeric',day:'2-digit',timeZone:'UTC'});
}
function eventDate(s){
 if(!/^\d{4}-\d\d-\d\d$/.test(s))return 0;
 const t=Date.parse(s);return t&&new Date(t).toISOString().slice(0,10)===s?t:0;
}
async function fellowship(r,html,page){
 const t=text(html),year=new Date(r.start).getUTCFullYear(),apply=r.url+'apply/';
 const weekday=d=>new Date(d).toLocaleDateString('en-US',{month:'long',day:'numeric',weekday:'long',year:'numeric',timeZone:'UTC'});
 if(r.application!==apply||r.venue!=='UIC’s West Campus'||!t.includes('University of Illinois '+r.city+' Search')||
    !t.includes('The SURF program is located on '+r.venue)||!t.includes('minutes from downtown '+r.city+'.')||
    !t.includes(r.city+', IL 60612')||!t.includes('10 weeks, starting on '+weekday(r.start)+' and ending on '+weekday(r.end))||
    !t.includes('The '+year+' Application Cycle is OPEN!')||!t.includes('compensation of $7,000 for the 10 week period')||
    !t.includes('will pay for travel to/from UIC')||!html.includes('href="'+apply+'"'))return;
 const form=await page(apply),s=text(form),by='by '+date(r.deadline).replace(' 0',' ')+'.';
 if(closed.test(s)||!s.includes(year+' SURF Application')||!s.includes('Sophomores or juniors majoring in biology, chemistry, biochemistry, or related field')||
    !s.includes('cannot have graduated before the fellowship')||!s.includes('GPA of 3.2 or higher on a 4.0 scale')||
    !s.includes('desire to pursue an advanced degree')||!s.includes('must be available for the full 10 weeks')||
    !s.includes('open to all US Citizens and Permanent Residents')||!s.includes('Select the top 3 mentors')||
    !s.includes('statement of purpose')||!s.includes('2 letters of recommendation')||!s.includes('official college/university letterhead and contain a signature')||
    !s.includes('uploading the personal statement and transcripts, '+by)||!s.includes('e-mailed to surf@uic.edu '+by)||
    !/href="https:\/\/uic\.ca1\.qualtrics\.com\/jfe\/form\/[a-zA-Z0-9_]+"[^>]*>Application form<\/a>/.test(form))return;
 return {venueCity:r.city,apply,stipend:7000,minGpa:3.2,domestic:true,duration:10};
}
function justice(r,html){
 const t=text(html);
 if(r.application!==r.url||r.location!==r.city+'/'+r.country||
    !t.includes('Location: '+r.location+' '+date(r.start,'en-GB','short')+', 10:00 - '+date(r.end,'en-GB','short')+', 18:00 (GMT+2) Apply Now!')||
    !t.includes('The application deadline is '+date(r.deadline).replace(' 0',' ')+' .')||
    !t.includes('International Summer School on Transnational Crime and Justice')||
    !t.includes('Delivered by the Alliance of NGOs on Crime Prevention and Criminal Justice')||
    !t.includes('guided visit to the '+r.city+' International Centre')||!t.includes('master- and doctoral-level students')||
    !t.includes('Outstanding undergraduate students may be admitted on an exceptional basis')||!t.includes('early-career professionals')||
    !t.includes('individuals who are 18 years of age or older')||!t.includes('strong written and spoken English')||
    !t.includes('Curriculum vitae (CV) in English A 250-word statement')||!t.includes('in PDF format')||
    !t.includes('registration fee is €TBC')||!t.includes('Participants are responsible for their own travel and accommodation')||
    !t.includes('two full tuition waivers will be awarded')||!t.includes('180-word statement explaining their motivation and financial need')||
    !/href=["']https:\/\/forms\.office\.com\/(?:Pages\/ResponsePage\.aspx\?id=|e\/)[a-zA-Z0-9_-]+/.test(html))return;
 return {ageMin:18,charges:'TBC',waivers:2,venueCity:r.city};
}
async function workshop(r,html,page){
 const t=text(html),name=text(html.match(/<title>([^<]{1,120})<\/title>/i)?.[1]||'');
 const site=r.city+', '+r.country,range=date(r.start,'en-GB').slice(0,2)+' – '+date(r.end,'en-GB');
 const venue=t.match(/ Venue (.{1,250}?) Show on map /)?.[1];
 const link=html.match(/<a id="register-now-link" href="(https:\/\/coms\.app\/pc\d\d-\d{1,4})"[^>]*>\s*<span id="apply1">Online application<\/span>\s*<span id="apply2">Apply now!<\/span><\/a>/);
 if(!name||!link||r.application!==r.url||r.location!==site||r.start>r.end||new Date(r.start).getUTCMonth()!==new Date(r.end).getUTCMonth()||
    !t.includes('EMBO Practical Course '+name+' '+range+' | '+site+' ')||!venue?.endsWith(' '+r.city+' '+r.country)||
    !t.includes('Registration Deadline '+date(r.deadline,'en-GB'))||!t.includes('STUDENTS/POSTDOCS EUR '+r.fee+' ACADEMIC')||
    !t.includes('Travel grants and registration fee waivers are available for participants')||!t.includes('Accommodation')||
    !t.includes('motivation letter')||!t.includes('Selection criteria'))return;
 const phd=t.includes('intended for PhD students, early-career postdocs, core facility staff members, and scientists')&&t.includes('Research Need:');
 const junior=t.includes('prioritize junior people (students, facility personnel, postdocs')&&t.includes('one-page motivation letter')&&
   t.includes('CV, publication record and summary of open access activities')&&t.includes('Abstracts must be in English, with a maximum of 250 words')&&
   t.includes('Participants are required to bring a poster')&&t.includes('Abstract Submission Deadline '+date(r.deadline,'en-GB'));
 if(!phd&&!junior)return;
 // The public landing page mirrors the application link, without opening
 // the actual form, logging in or following any user-supplied redirect.
 const apply=link[1]+'/welcome.html',landing=text(await page(apply));
 if(closed.test(landing)||!landing.includes(name+' '+site+' • '+range)||!landing.includes('Begin registration / application here'))return;
 return {name,apply,venueCity:r.city,audience:phd?'phd':'junior',support:true};
}

export async function academicCalls(places,read,now,validate){
 const doc=JSON.parse(await read('summa',3145728));
 validate(doc,now);
 const groups=places.map(()=>({generated:eventDate(doc.generated),license:doc._license_url,scanned:doc.opportunities.length,
  matched:0,reviewed:0,records:[],complete:true}));
 const rules=new Map(),seen=new Set();
 let remaining=23;
 async function request(...args){
  if(!remaining)throw Error('read-limit');
  remaining--;return read(...args);
 }
 async function page(url){
  const root=new URL(url).origin;
  if(!rules.has(root))rules.set(root,await request(root+'/robots.txt',65536,'robots'));
  if(!robotsAllowed(rules.get(root),url))throw Error('unavailable');
  const html=await request(url,393216,'organizer');
  if(/<meta\b[^>]*(?:noindex|nosnippet|none["'])/i.test(html))throw Error('unavailable');
  return html;
 }
 for(const src of doc.opportunities){
  const url=src.source_url,kind=provider.route(url);
  if(!kind||src.cities.length!==1||src.countries.length!==1||src.application_status!=='open'||src.mode!=='in-person'||
     !['competitive-funding','funded-or-low-fee'].includes(src.directory_tier)||src.sessions?.length!==0||
     src.application_opens&&(!eventDate(src.application_opens)||eventDate(src.application_opens)>now))continue;
  const city=src.cities[0],country=src.countries[0],i=places.findIndex(p=>provider.matches(city,country,p));
  if(i<0)continue;
  const b=groups[i];b.matched++;
  const start=eventDate(src.start_date),end=eventDate(src.end_date),deadline=eventDate(src.application_deadline);
  if(!start||!end||deadline<=now+14*3600000||start<=deadline||seen.has(url))continue;
  if(remaining<4){b.complete=false;continue;}
  const base={url,kind,city,country,start,end,deadline,location:src.location,application:src.application_url,
   fee:src.fee_eur,id:src.programme_id,edition:src.language_urls?.en,venue:src.venues?.length===1?src.venues[0]:''};
  seen.add(url);b.reviewed++;
  try{
   const html=await page(url);
   if(closed.test(text(html)))continue;
   const verified=kind==='fellowship'?await fellowship(base,html,page):kind==='justice'?justice(base,html):await workshop(base,html,page);
   if(!verified)continue;
   const record={...base,...verified,students:true,inPerson:true,open:true};
   if(provider.convert(record,b,places[i],now))b.records.push(record);
  }catch(e){
   // Do not invalidate an unrelated successful organizer or extend failed rows.
   if(e.retryAt)throw e;
   b.complete=false;
  }
 }
 return groups;
}
