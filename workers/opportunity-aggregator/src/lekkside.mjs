// Public admissions calendar, event JSON-LD and student portal only. Never
// access dashboards, attendee information, form submissions or private APIs.
import {robotsAllowed} from './policy.mjs';
import fair from '../../../pb_hooks/lekkside.js';
const root='https://educationfair.com.ng/',portal='https://www.lekksideexpo.com/';
const calendar=root+'students-parents-education-fair-registration/';
const closed=/\b(?:sold out|registration (?:is )?closed|fully booked|wait(?:ing )?list|postponed|cancell?ed|invitation only|no longer available|students (?:are )?not eligible)\b/i;
const norm=s=>String(s||'').trim().toLowerCase();
function plain(s){
 return s.replace(/<(script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]*>/g,' ')
  .replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
}
function schema(html,type){
 const entries=[];
 for(const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
  const e=JSON.parse(m[1]);
  if(e?.['@context']==='https://schema.org'&&e['@type']===type)entries.push(e);
 }
 return entries.length===1?entries[0]:null;
}
function studentCities(html){
 const org=schema(html,'Organization'),body=plain(html);
 if(org?.url!==portal||org.name!=='Lekkside Education Fair'||closed.test(body)||
    !/connecting African students with universities/i.test(org.description)||!/<script\b[^>]*src=["']\/assets\/[^"']+\.js["']/i.test(html))return [];
 const cities=body.match(/in person at Lekkside education fairs in ([^.]+)\. Registration and attendance are free\b/i)?.[1];
 return cities?cities.split(/,|\band\b/i).map(norm).filter(Boolean):[];
}
function stops(html){
 const text=plain(html);
 if(!/For students and parents\b/i.test(text)||!/\bRegistration required\b/i.test(text)||
    !/\bRegister online Pick your city\b/i.test(text)||!/\bQR code by email\b/i.test(text)||
    !/\bBring your certificates and transcripts\b/i.test(text)||!/\byou can attend while studying\b/i.test(text)||
    !/\bFree Entry\b/i.test(text)||closed.test(text))throw Error('invalid-catalog');
 const rows=[];
 for(const card of html.split(/<div\b[^>]*data-elementor-type=["']loop-item["']/i).slice(1)){
  const tag=card.split('>',1)[0];
  if(!/\bevent-type-physical\b/.test(tag)||!/\bstatus-publish\b/.test(tag))continue;
  const country=tag.match(/\bevent-location-([a-z-]+)\b/)?.[1];
  const link=card.match(/<h3\b[^>]*>\s*<a href=["'](https:\/\/educationfair\.com\.ng\/events\/[a-z0-9-]+\/)["']>([^<]+)<\/a>\s*<\/h3>/i);
  if(!link||!country)continue;
  const title=plain(link[2]),body=plain(card.slice(tag.length+1));
  const date=body.match(/^([A-Z]{3}) (\d{1,2}) (\d{4}) [A-Z]{3} /);
  if(!date||!body.startsWith(date[0]+title+' '))continue;
  const venue=body.slice(date[0].length+title.length+1).match(/^(.{4,180}?) (?:Open|Filling Fast)\b/)?.[1];
  const time=Date.parse(date[2]+' '+date[1]+' '+date[3]+' UTC');
  if(!venue||!time||new Date(time).getUTCDate()!==Number(date[2]))continue;
  rows.push({title,country,venue,url:link[1],day:new Date(time).toISOString().slice(0,10)});
 }
 return rows;
}
function confirms(html,r){
 const e=schema(html,'EducationEvent'),a=e?.location,o=e?.offers,body=plain(html);
 if(!e||e.name!==r.title||e.organizer?.url!==root||e.organizer?.name!=='Lekkside Education Fair'||
    e.eventStatus!=='https://schema.org/EventScheduled'||e.eventAttendanceMode!=='https://schema.org/OfflineEventAttendanceMode'||
    a?.['@type']!=='Place'||a.name!==r.venue||a.address?.['@type']!=='PostalAddress'||a.address.streetAddress!==r.venue||
    o?.['@type']!=='Offer'||o.price!=='0'||o.availability!=='https://schema.org/InStock'||o.url!==r.url||
    !e.startDate?.startsWith(r.day+'T')||!e.endDate?.startsWith(r.day+'T')||!(Date.parse(e.endDate)>Date.parse(e.startDate))||
    !body.includes('Venue '+r.venue+' Institutions ')||!/\bStudent entry Free\b/i.test(body)||
    !/\bRegister to Attend\b/i.test(body)||!/\bin[ -]person\b/i.test(body)||closed.test(body+' '+e.description))return false;
 const dates=[...(body+' '+e.description).matchAll(/\bDate:\s*[a-z]+,\s*([a-z]+) (\d{1,2})(?:st|nd|rd|th)?,? (\d{4})/gi)];
 return dates.length>0&&dates.every(m=>Date.parse(m[2]+' '+m[1]+' '+m[3]+' UTC')===Date.parse(r.day));
}
export async function lekksideFairs(places,read,now){
 const rules=await read(root+'robots.txt',65536,'robots'),entryRules=await read(portal+'robots.txt',65536,'robots');
 if(!robotsAllowed(rules,calendar)||!robotsAllowed(entryRules,portal))throw Error('unavailable');
 async function page(url){
  const html=await read(url,524288,'organizer');
  if(/<meta\b[^>]*(?:noindex|nosnippet|none["'])/i.test(html))throw Error('unavailable');
  return html;
 }
 const cities=studentCities(await page(portal));
 if(!cities.length)throw Error('invalid-catalog');
 const rows=stops(await page(calendar)),checked=new Map();
 const result=places.map(()=>({records:[],matched:0,reviewed:0,scanned:rows.length,complete:false}));
 for(const [i,p] of places.entries()){
  const b=result[i],city=norm(p.city);
  if(!cities.includes(city))continue;
  for(const row of rows){
   if(norm(p.country)!==row.country||!norm(row.title).startsWith(city+' international education fair '))continue;
   b.matched++;
   if(!fair.venueIn(row.venue,city)||Date.parse(row.day)<=now||!robotsAllowed(rules,row.url))continue;
   if(!checked.has(row.url)){
    if(checked.size>=6)break;
    checked.set(row.url,await page(row.url));
   }
   b.reviewed++;
   if(!confirms(checked.get(row.url),row))continue;
   const verified={...row,city:p.city,country:p.country,students:true,free:true,available:true,mode:'in-person',portal};
   if(fair.convert(verified,b,p,now)){b.records.push(verified);break;}
  }
 }
 return result;
}
