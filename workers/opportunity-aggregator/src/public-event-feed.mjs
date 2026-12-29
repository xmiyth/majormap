import {boundedText,robotsAllowed} from './policy.mjs';
import feed from '../../../pb_hooks/public-event-feed.js';
import {slug} from '../../../pb_hooks/local-events.js';
import fit from '../../../pb_hooks/student-relevance.js';
const root='https://foundercal.com';
async function read(url,max=131072){const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{'User-Agent':'MajorMapBot/1.0 (https://majormap.duckdns.org)'}});if(!r.ok){await r.body?.cancel();throw Error('feed-http-'+r.status);}return boundedText(r,max);}
export function structuredEvent(html,url){for(const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){try{const e=JSON.parse(m[1]);if(e['@type']==='Event'&&e['@id']===url)return e;}catch{}}return null;}
export async function publicEventUrls(urls,place,plan){
 const out={provider:'foundercal',country:place.country,city:place.city,countryCode:plan.countryCode,cityAliases:[place.city,plan.city,plan.cityEnglish].filter(Boolean),records:[],rejections:[],status:'checked'};
 const permitted=urls.filter(u=>/^https:\/\/foundercal\.com\/events\/[a-zA-Z0-9-]+$/.test(u)).slice(0,2);if(!permitted.length)return out;
 const rules=await read(root+'/robots.txt',16384);
 for(const sourceUrl of permitted){if(!robotsAllowed(rules,sourceUrl))continue;const event=structuredEvent(await read(sourceUrl),sourceUrl);if(!event)continue;const row={sourceUrl,event},v=feed.review(row,out,place,Date.now());if(v.data)out.records.push(row);else out.rejections.push({url:sourceUrl,reason:v.reason});}
 return out;
}
export async function publicEventFeed(place,plan,cursor=0,known=[],detailLimit=3){
 const out={provider:'foundercal',country:place.country,city:place.city,countryCode:plan.countryCode,cityAliases:[place.city,plan.city,plan.cityEnglish].filter(Boolean),records:[],rejections:[],status:'checked'};
 const rules=await read(root+'/robots.txt',16384);
 let city=slug(plan.cityEnglish||place.city);
 const events=new Map();
 async function list(type){
  if(!/^[a-z0-9-]{1,100}$/.test(city))return false;
  const url=root+'/api/events.json?city='+city+'&limit=40&type='+type;
  if(!robotsAllowed(rules,url))throw Error('robots-denied');
  const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(12000)});
  if(response.status===400){await response.body?.cancel();return false;}
  if(!response.ok){await response.body?.cancel();throw Error('feed-http-'+response.status);}
  const data=JSON.parse(await boundedText(response,131072));
  if(data.city!==city||!Array.isArray(data.events))throw Error('feed-invalid-response');
  for(const entry of data.events.slice(0,40))events.set(entry.event_url,entry);
  return true;
 }
 // The general chronological page can be entirely meetups. Query each
 // practical category directly, resolving provider-specific slugs on a miss.
 if(!await list('hackathon')){
  const directory=root+'/llms.txt';
  if(!robotsAllowed(rules,directory))return {...out,status:'robots-denied'};
  const names=new Set([...out.cityAliases,...(plan.alternateNames||[])].map(slug));
  const matches=[...(await read(directory,32768)).matchAll(/\[([^\]\n]{1,100})\]\(https:\/\/foundercal\.com\/cities\/([a-z0-9-]{1,100})\.md\)/g)].filter(m=>names.has(slug(m[1])));
  if(matches.length!==1||matches[0][2]===city)return {...out,status:'unsupported-city'};
  city=matches[0][2];out.cityAliases.push(matches[0][1]);
  if(!await list('hackathon'))return {...out,status:'unsupported-city'};
 }
 try{await list('workshop');}catch(error){if(!events.size)throw error;out.status='partial';}
 out.scanned=events.size;
 const score=e=>Number(!!e.venue)*4+Number(!!fit.classify(e.title||'',e.description||''))*2+Number(fit.audience(e.description||''));
 const previous=[...new Set(known.filter(u=>/^https:\/\/foundercal\.com\/events\/[a-zA-Z0-9-]+$/.test(u)))];
 const candidates=[...events.values()].filter(e=>!previous.includes(e.event_url)).map(e=>({url:e.event_url,score:score(e)})).sort((a,b)=>b.score-a.score);
 // Leave room for a replacement even when three stale sessions are cached.
 const cap=Math.min(8,Math.max(1,detailLimit));
 const urls=new Set(previous.slice(0,candidates.length?Math.ceil(cap/2):cap));
 const slots=cap-urls.size;
 for(let i=0;i<candidates.length&&urls.size<cap;i++)urls.add(candidates[(Number(cursor)*slots+i)%candidates.length].url);
 for(const sourceUrl of [...urls].slice(0,cap)){
  if(!/^https:\/\/foundercal\.com\/events\/[a-zA-Z0-9-]+$/.test(sourceUrl)||!robotsAllowed(rules,sourceUrl)){out.rejections.push({reason:'source-permission'});continue;}
  let event;
  try{event=structuredEvent(await read(sourceUrl),sourceUrl);}
  catch(error){out.rejections.push({url:sourceUrl,reason:'detail-unavailable'});out.status='partial';if(error.message==='feed-http-429'){out.retryAt=Date.now()+3600000;break;}continue;}
  if(!event){out.rejections.push({url:sourceUrl,reason:'missing-structured-event'});continue;}
  const candidate={sourceUrl,event},verdict=feed.review(candidate,out,place,Date.now());
  if(verdict.data)out.records.push(candidate);else out.rejections.push({url:sourceUrl,reason:verdict.reason});
 }
 return out;
}
