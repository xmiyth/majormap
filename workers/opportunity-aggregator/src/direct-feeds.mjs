// Backend only. The runner enforces the network, time and memory bounds.
import {boundedText,publicUrl,robotsAllowed} from './policy.mjs';
import {locationPlan} from './location-plan.mjs';
import countryCodes from './country-codes.json' with {type:'json'};
import {publicEventFeed} from './public-event-feed.mjs';
import {youthPrograms} from './youth-programs.mjs';
import {filteredEvents} from './local-events.mjs';
import {studentJobs} from './student-jobs.mjs';
import club from '../../../pb_hooks/hack-club.js';
const agent={'User-Agent':'MajorMapBot/1.0 (https://majormap.duckdns.org)'};
const read=url=>fetch(url,{redirect:'error',headers:agent,signal:AbortSignal.timeout(7000)});
async function index(){
 const response=await read('https://hackathons.hackclub.com/api/events/upcoming/');
 if(!response.ok){await response.body?.cancel();throw Error('club-http-'+response.status);}
 const list=JSON.parse(await boundedText(response,524288));
 if(!Array.isArray(list))throw Error('club-index');
 const records=[];
 for(const row of list.slice(0,200)){
  const {id,name,website,start,end,city,country,countryCode,virtual,hybrid,latitude,longitude}=row;
  const item={id,name,website,start,end,city,country,countryCode,virtual,hybrid,latitude,longitude};
  if(club.active(item,Date.now())&&publicUrl(website)&&Buffer.byteLength(JSON.stringify(item))<750)records.push(item);
 }
 return {records:records.slice(0,100),scanned:list.length};
}
// Only retain factual checks. Organizer prose, contacts, images and
// registration forms never enter the database.
export function evidence(html,row){
 if(/<meta[^>]*(?:noindex|nosnippet|none["'])/i.test(html))return false;
 const visible=html.replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<!--[\s\S]*?-->/g,' ').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
 const text=visible.normalize('NFKC').toLowerCase();
 if(!text.includes(row.city.normalize('NFKC').toLowerCase())||!text.includes(row.start.slice(0,4)))return false;
 if(!/high school|teenagers|students|open to (?:all|anyone)|beginners welcome/i.test(text))return false;
 if(/(?:registration|applications?|sign[- ]?ups?) (?:is |are |now |have |has |been )*(?:closed|ended|opens?|coming soon)|waitlist only|sold out|cancel[l]?ed|postponed|apply by|registration deadline|applications? close/i.test(text))return false;
 return /<a\b[^>]*href=["'](?:https:\/\/|\/)[^"'<>]+["'][^>]*>(?:\s|<[^>]+>)*(?:register|apply|sign up)\b/i.test(html);
}
// An active build program can culminate in a physical hackathon. The program
// dates are not the local event dates. Require both independent records plus
// the organizer's matching in-stock offer and a usable public signup form.
export function programEvidence(html,row,program,now){
 const website=publicUrl(row.website);
 if(!website||!/^https:\/\/[a-z0-9-]+\.hackclub\.com\/$/.test(website)||!program||
    publicUrl(program['Website URL'])!==website||program.Name?.toLowerCase()!==row.name.toLowerCase()||
    !(Date.parse(program['Start Date'])<=now&&Date.parse(program['End Date'])>now)||
    /<meta[^>]*(?:noindex|nosnippet|none["'])/i.test(html))return null;
 const page=html.replace(/<!--[\s\S]*?-->/g,'');
 const visible=page.replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi,' ');
 if(!/<form\b[^>]*action=["'](?:\.?\/)[^"']+["'][^>]*>(?:(?!<\/form>)[\s\S])*?<button\b(?![^>]*disabled)[^>]*type=["']submit["'][^>]*>\s*sign up\s*</i.test(visible)||
    /sold out|waitlist|postponed|cancel[l]?ed|registration (?:is )?closed|sign[- ]?ups? (?:are )?closed|registration deadline|apply by/i.test(visible.replace(/<[^>]*>/g,' ')))return null;
 for(const match of page.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
  let data;try{data=JSON.parse(match[1]);}catch{continue;}
  for(const e of Array.isArray(data['@graph'])?data['@graph']:[data]){
   const a=e.location?.address,o=e.offers;
   if(e['@type']!=='Event'||publicUrl(e.url)!==website||e.eventStatus!=='https://schema.org/EventScheduled'||
      e.eventAttendanceMode!=='https://schema.org/OfflineEventAttendanceMode'||a?.addressCountry!==row.countryCode||
      a.addressLocality?.toLowerCase()!==row.city.toLowerCase()||e.startDate!==row.start.slice(0,10)||e.endDate!==row.end.slice(0,10)||
      e.audience?.audienceType!=='High school students'||!e.isAccessibleForFree||o?.price!==0||
      o.availability!=='https://schema.org/InStock'||publicUrl(o.url)!==website)continue;
   const hours=o.description?.match(/\b(?:building|making) projects for (\d{1,3}) hours\b/i);
   if(!hours||!e.description?.includes(hours[1]+' hours')||!/\bearn (?:an |your )?invite\b/i.test(e.description))continue;
   return {hours:Number(hours[1]),min:e.audience.suggestedMinAge,max:e.audience.suggestedMaxAge,activeUntil:program['End Date']};
  }
 }
 return null;
}
async function confirm(row,program){
 const site=publicUrl(row.website);
 if(!site)return false;
 const robots=await read(new URL('/robots.txt',site));
 if(robots.ok){
  if(!robotsAllowed(await boundedText(robots,65536),site))return false;
 }else{
  await robots.body?.cancel();
  if(robots.status!==404&&robots.status!==410)return false;
 }
 const page=await read(site);
 if(!page.ok||!/text\/html/i.test(page.headers.get('content-type')||'')||/noindex|nosnippet/i.test(page.headers.get('x-robots-tag')||'')){
  await page.body?.cancel();return false;
 }
 const html=await boundedText(page,524288);
 if(program)return programEvidence(html,row,program,Date.now());
 return evidence(html,row);
}
async function activePrograms(rows){
 const response=await read('https://events-api.hackclub.dev/api/programs/active');
 if(!response.ok){await response.body?.cancel();throw Error('programs-unavailable');}
 const list=JSON.parse(await boundedText(response,131072));
 if(!list.success||!Array.isArray(list.data)||list.count!==list.data.length)throw Error('programs-unavailable');
 const programs=new Map(list.data.map(x=>[publicUrl(x['Website URL']),x]));
 const records=[];
 for(const row of rows.slice(0,2)){
  const item=programs.get(publicUrl(row.website));
  if(!item)continue;
  const build=await confirm(row,item).catch(()=>null);
  if(build)records.push({...row,confirmed:true,build});
 }
 return {builds:{records,scanned:list.count}};
}
async function matches(job,plan){
 const matching=job.club.filter(r=>club.matches(r,job.location,plan.countryCode,Date.now()));
 const records=[];
 for(let i=0;i<Math.min(matching.length,2);i++){
  const row=matching[(2*job.cursor+i)%matching.length];
  if(await confirm(row).catch(()=>false))records.push({...row,confirmed:true});
 }
 return {provider:'hackclub',scanned:matching.length,records,status:'checked',countryCode:plan.countryCode};
}
export async function directFeeds(job){
 if(job.index)return index();
 // Run the shared shortlist alongside the city batch so a busy queue
 // still checks one city each minute. Isolate independent provider failures.
 const shared=job.programs?import('./program-feeds.mjs').then(m=>m.readPrograms(job.programs)).catch(()=>({})):
  job.internships?import('./internship-feed.mjs').then(m=>m.readInternships(job.internships)).catch(()=>({})):null;
 const builds=job.builds?.length?activePrograms(job.builds).catch(()=>({})):null;
 const [extra,city,clubPrograms]=await Promise.all([shared,job.location?cityFeeds(job):null,builds]);
 return {...city,...extra,...clubPrograms};
}
async function cityFeeds(job){
 const place=job.location;
 const code=Object.hasOwn(countryCodes,place.country)?countryCodes[place.country]:job.plan?.countryCodeVerified&&job.plan.countryCode;
 const plan=job.plan?.countryCodeVerified&&job.plan.countryCode===code?job.plan:locationPlan(place,code);
 if(!plan||!place.city)return {status:'unresolved-location',feeds:{}};
 const feeds={};
 async function attempt(key,run){
  if(job.blocked.includes(key))return;
  try{feeds[key]=await run();}
  catch(e){
   feeds[key]={status:'unavailable',records:[],retryAt:e.retryAt||0,limited:/429/.test(e.message)};
  }
 }
 const known=job.known,cursor=job.cursor;
 // Hold room for up to 3 list/license, 3 directory, 5 public feed,
 // 2 youth, 4 club and 1 country requests before allocating details.
 const withClub=job.club.length>0;
 const slots=24-(job.internships||job.programs?3:0)-(job.builds?.length?5:0)-3-5-(withClub?4:0)-(job.roles?1:0)-(code==='KR'?2:0);
 const youthSlots=code==='KR'?Math.min(6,Math.ceil(slots/2)):0;
 const tasks=[
  attempt('local',()=>filteredEvents(place,plan,cursor,known)),
  attempt('public',()=>publicEventFeed(place,plan,cursor,known,Math.min(6,slots-youthSlots))),
 ];
 if(youthSlots)tasks.push(attempt('youth',()=>youthPrograms(place,plan,cursor,known,youthSlots)));
 if(withClub)tasks.push(attempt('club',()=>matches(job,plan)));
 if(job.roles)tasks.push(attempt('roles',()=>studentJobs(place,code,3,job.roles)));
 await Promise.all(tasks);
 return {status:'checked',feeds};
}
