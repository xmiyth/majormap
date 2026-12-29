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
async function confirm(row){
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
 return evidence(await boundedText(page,524288),row);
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
 const internships=job.internships?import('./internship-feed.mjs').then(m=>m.readInternships(job.internships)).catch(()=>({})):null;
 if(!job.location)return internships||{};
 const [extra,city]=await Promise.all([internships,cityFeeds(job)]);
 return {...city,...extra};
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
 const slots=24-(job.internships?3:0)-3-5-(withClub?4:0)-(job.roles?1:0)-(code==='KR'?2:0);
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
