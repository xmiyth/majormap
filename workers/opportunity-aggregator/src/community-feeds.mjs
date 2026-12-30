// Public indexes only. No coordinates, user data or city searches are sent.
import {robotsAllowed,publicUrl} from './policy.mjs';
import programs from '../../../pb_hooks/program-feeds.js';
const vc='https://www.volunteerconnector.org/',linked='https://api.hel.fi/linkedevents/v1/event/';
const hour=3600000;
const fairs='https://uniserveducation.com/events';
function groups(places,scanned){
 return places.map(()=>({records:[],matched:0,reviewed:0,scanned,complete:false}));
}
function plain(s){
 return String(s||'').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&#39;|&apos;/g,"'")
  .replace(/&quot;/g,'"').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
}
// Use the publisher's public schema.org fields, never its private API,
// embedded app state, marketing text, images or registration data.
function fairEvents(html){
 if(/<meta[^>]*(?:noindex|nosnippet|none["'])/i.test(html))throw Error('invalid-catalog');
 const rows=[];
 for(const tag of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
  const e=JSON.parse(tag[1]);
  if(e?.['@context']!=='https://schema.org'||e['@type']!=='Event'||!/^https:\/\/uniserveducation\.com\/events\/[a-z0-9-]+$/.test(e.url))continue;
  const a=e.location?.address,o=e.offers;
  if(e.eventStatus!=='https://schema.org/EventScheduled'||e.eventAttendanceMode!=='https://schema.org/OfflineEventAttendanceMode'||
     !e.name||!/\beducation fair\b/i.test(e.name)||e.organizer?.['@type']!=='EducationalOrganization'||
     e.organizer?.url!=='https://uniserveducation.com/'||!e.organizer.name||e.location?.['@type']!=='Place'||
     a?.['@type']!=='PostalAddress'||a.addressCountry!=='KE'||!a.addressLocality||!a.streetAddress||
     !e.location.name||a.streetAddress!==e.location.name||e.isAccessibleForFree!==true||o?.['@type']!=='Offer'||
     o.price!==0||o.availability!=='https://schema.org/InStock'||o.url!==e.url+'#register'||
     !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+]03:00$/.test(e.startDate)||!e.endDate?.endsWith('+03:00'))continue;
  rows.push({city:a.addressLocality,country:'Kenya',org:e.organizer.name,title:e.name,venue:e.location.name,
   url:e.url,start:e.startDate,end:e.endDate});
 }
 return rows;
}
export async function educationFairs(places,read,now){
 const robots=await read(new URL('/robots.txt',fairs).href,65536,'robots');
 if(!robotsAllowed(robots,fairs))throw Error('unavailable');
 const rows=fairEvents(await read(fairs,1048576,'organizer'));
 const result=groups(places,rows.length),details=new Map();
 for(const [i,p] of places.entries()){
  const b=result[i];
  for(const row of rows){
   if(!programs.samePlace(row.city,row.country,p)||!(Date.parse(row.start)>now))continue;
   b.matched++;
   if(!robotsAllowed(robots,row.url))continue;
   if(!details.has(row.url)){
    if(details.size>=4)continue;
    const html=await read(row.url,1048576,'organizer');
    const body=plain(html.replace(/<(script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' '));
    const registration=html.match(/<aside\b[^>]*id=["']register["'][^>]*>([\s\S]*?)<\/aside>/i)?.[1]||'';
    const choices=[...registration.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)]
     .filter(m=>/data-track=["']choose-city["']/.test(m[1])&&!/\bdisabled\b/i.test(m[1])).map(m=>plain(m[2]));
    const open=/\bFor Students (?:&|and) parents All levels welcome\b/i.test(body)&&
      /\bget my free ticket\b/i.test(body)&&/<form\b/i.test(registration)&&
      !/\b(?:sold out|registration closed|fully booked|wait(?:ing )?list|deadline|postponed|cancell?ed|no longer available)\b/i.test(body);
    details.set(row.url,{open,choices,entries:fairEvents(html)});
   }
   const {open,choices,entries}=details.get(row.url);
   b.reviewed++;
   if(!open||!choices.some(s=>s.startsWith(row.city+' '))||
      !entries.some(e=>JSON.stringify(e)===JSON.stringify(row)))continue;
   const verified={...row,open:true,students:true};
   if(programs.convert('uniserv',verified,b,p,now))b.records.push(verified);
  }
 }
 return result;
}
function eligibility(r){
 if(r.remote_or_online!==false||!Number.isSafeInteger(r.id)||r.audience?.scope!=='regional'||!r.organization?.name||
    !/^https:\/\/www\.volunteerconnector\.org\/[-a-z0-9]+\/[-a-z0-9]+\/[-a-z0-9]+$/.test(r.url)||!publicUrl(r.url)||
    !/\b(?:we (?:welcome|are looking for|need)|we're looking for)\b/i.test(r.description)||
    /\b(?:virtual|online(?! presence\b)|remote|hybrid|closed|not open|deadline|waitlist|adults only|full capacity|cancell?ed|not eligible|except|university students only|must be 18|applications? due)\b|18\+/i.test(r.title+' '+r.description))return;
 const ages=r.description.match(/\b(?:welcome|looking for) [^\n.]{0,55}?(?:youth|students?|teens?) (?:aged?|ages) (\d\d)\s*[-–]\s*(\d\d)\b/i);
 const grades=r.description.match(/\b(?:welcome|looking for) students? in grades? (\d+)\s*[-–]\s*(\d+)\b/i);
 if(ages&&Number(ages[1])<=14&&Number(ages[2])>=18)return {min:+ages[1],max:+ages[2]};
 if(grades&&+grades[1]===9&&+grades[2]===12)return {grades:true};
}
export function volunteerRow(r,html){
 const age=eligibility(r);
 if(!age||!/<html lang="en"/i.test(html)||/<meta[^>]*(?:noindex|nosnippet|none["'])/i.test(html)||
    !html.includes('<li class="youth">Good for youth</li>')||!html.includes('/apply&opportunity='+r.id+'"')||
    !/>\s*Apply Now\s*<\/a>/i.test(html)||plain(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1])!==plain(r.title)||
    plain(html.match(/<pre>([\s\S]*?)<\/pre>/)?.[1])!==plain(r.description))return;
 const address=plain(html.match(/<div class="location">([\s\S]*?)<a /)?.[1]).split(/,\s*/);
 const province=address.findIndex(s=>/^(?:AB|BC|MB|NB|NL|NS|NT|NU|ON|PE|QC|SK|YT)$/.test(s));
 if(province<1||!address[province-1]||/[\/;&]| and /i.test(address[province-1]))return;
 const dates=[...html.matchAll(/<time datetime="([^"]+)">\s*([^<]+)\s*<\/time>/g)];
 if(dates.length!==2||dates.map(m=>m[2].trim()).join(' - ')!==r.dates||
    dates.some(m=>new Date(m[2].trim()+' UTC').toISOString().slice(0,10)!==m[1].slice(0,10)))return;
 const description=plain(r.description.split(/\r?\n/)[0]);
 return {...age,id:String(r.id),url:r.url,title:plain(r.title),org:plain(r.organization.name),description,
  duration:r.duration,city:address[province-1],country:'Canada',youth:true,open:true,
  start:new Date(dates[0][1]).toISOString(),end:new Date(dates[1][1]).toISOString()};
}
export async function volunteers(places,read,now){
 const rules=await read(vc+'robots.txt',65536,'robots'),rows=[];
 // Revisit the earliest dated openings and rotate through the remaining
 // youth pages. A partial result must never retire unseen listings.
 let pages=0;
 for(let i=0;i<4;i++){
  if(i&&pages<3)break;
  const page=i<2?i+1:3+(Math.floor(now/(12*hour))*2+i-2)%(pages-2);
  const url=vc+'api/search/?gy=on'+(page===1?'':'&page='+page);
  if(!robotsAllowed(rules,url))throw Error('invalid-catalog');
  const data=JSON.parse(await read(url,262144));
  if(!Array.isArray(data.results)||!Number.isInteger(data.count)||!data.results.length)throw Error('invalid-catalog');
  if(!i)pages=Math.ceil(data.count/data.results.length);
  rows.push(...data.results);
  if(!data.next&&i<2||pages<=i+1)break;
 }
 const result=groups(places,rows.length);
 let visits=0;
 for(const r of rows){
  if(visits>=8||!eligibility(r)||!robotsAllowed(rules,r.url))continue;
  // A publisher's URL slug is only a prefilter. Require the actual role's
  // physical address to match independently, including its Canadian province.
  if(!places.some(p=>programs.samePlace(r.url.split('/')[3].replaceAll('-',' '),'Canada',p)))continue;
  visits++;
  if(visits>1)await new Promise(resolve=>setTimeout(resolve,1000));
  const row=volunteerRow(r,await read(r.url,262144,'organizer'));
  if(!row)continue;
  for(const [i,p] of places.entries()){
   if(!programs.samePlace(row.city,row.country,p))continue;
   result[i].matched++;result[i].reviewed++;
   if(programs.convert('volunteerconnector',row,result[i],p,now))result[i].records.push(row);
  }
 }
 return result;
}
export async function studentEvents(places,read,now){
 const tomorrow=new Date(now+24*hour).toISOString().slice(0,10);
 const url=linked+'?include=location,audience&language=en&start='+tomorrow+'&sort=start_time&page_size=100&keyword=yso:p16486';
 const doc=JSON.parse(await read(url,2097152));
 if(!Array.isArray(doc.data)||!Number.isInteger(doc.meta?.count)||!doc.data.length)throw Error('invalid-calendar');
 const result=groups(places,doc.data.length);
 for(const r of doc.data){
  const loc=r.location,municipalities=loc?.divisions?.filter(x=>x.type==='muni'&&x.ocd_id?.startsWith('ocd-division/country:fi/kunta:'));
  const desc=plain(r.description?.en),title=plain(r.name?.en);
  if(r.event_status!=='EventScheduled'||r.deleted||r.replaced_by||r.super_event_type||r.sub_events?.length||
     !r.audience?.some(q=>q.id==='yso:p16486'&&q.name?.en==='students')||municipalities?.length!==1||
     !loc.street_address?.fi||!loc.name?.en||r['@id']!==linked+r.id+'/'||!r.offers?.length||
     !r.offers.every(q=>q.is_free===true)||r.enrolment_start_time||r.enrolment_end_time||
     !/\b(?:no (?:booking|registration|enrolment|sign-up) (?:is )?(?:required|needed)|drop[- ]in|just show up)\b/i.test(desc)||
     /\b(?:online|internet|zoom|virtual|cancelled|canceled|postponed|sold out|closed|invite only|members only|fully booked|waitlist|hybrid|deadline)\b/i.test([title,desc,loc.name.en].join(' ')))continue;
  const row={id:r.id,start:r.start_time,end:r.end_time,modified:r.last_modified_time,
   series:r.super_event?.['@id']?.split('/').at(-2)||r.id,title,venue:plain(loc.name.en),city:municipalities[0].name.fi,
   country:'Finland',students:true,free:true,dropIn:true,min:r.audience_min_age,max:r.audience_max_age};
  for(const [i,p] of places.entries()){
   if(!programs.samePlace(row.city,row.country,p))continue;
   const b=result[i];b.matched++;
   if(!programs.convert('linkedevents',row,b,p,now)||b.records.some(q=>q.series===row.series||q.title===title)||b.records.length>=12)continue;
   b.records.push(row);
  }
 }
 return result;
}
