import {robotsAllowed} from './policy.mjs';
import publication from '../../../pb_hooks/kulighthouse.js';
const site='https://lighthouse.ku.dk/',platform='https://platform.lighthouse.ku.dk/';
const index=site+'en/events/',campus=site+'en/find-lighthouse/',day=86400000;
const days='Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
const months='January February March April May June July August September October November December'.split(' ');
const blocked=/<meta\b(?=[^>]*\bname\s*=\s*["']?(?:robots|majormapbot)\b)[^>]*\b(?:noindex|nosnippet|none)\b/i;
function invalid(){throw Error('invalid-catalog');}
const plain=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
const pad=n=>String(n).padStart(2,'0');
function local(date,hour,tz){
 const local=date+'T'+pad(hour)+':00:00';
 const offset=tz.formatToParts(new Date(local+'Z')).find(x=>x.type==='timeZoneName').value.slice(3);
 const stamp=local+offset;
 if(!/^\+\d\d:\d\d$/.test(offset)||!tz.format(new Date(stamp)).startsWith(pad(hour)+':00'))invalid();
 return stamp;
}
// Accept only an explicit weekly invitation. If another exception, closure
// or schedule qualifier appears, withhold the series until reviewed.
function schedule(r,now){
 const text=plain(r.description);
 const recurring=text.match(/\bon (\w+)s (\d{1,2})[-–](\d{1,2})\./);
 if(!recurring||!text.includes('Join our Community Breakfast and meet Lighthouse staff and fellow entrepreneurs')||
    !text.includes('No need to sign-up, simply join')||!text.includes('UCPH students and researchers')||
    !/\binnovation\b/i.test(text)||/\b(?:closed|cancelled|canceled|full|waitlist|sold out|postponed|invitation only|online|except|excluding|registration required|breakfast will not|only open)\b/i.test(text))return;
 const weekday=days.indexOf(recurring[1]),from=+recurring[2],to=+recurring[3];
 if(weekday<0||from<6||to>12||to-from!==1||!/^Europe\/[A-Za-z_]+$/.test(r.timezone))return;
 const firstDay=r.startDate.slice(0,10),lastDay=r.endDate.slice(0,10);
 if(r.startDate!==firstDay+' '+pad(from)+':00:00'||r.endDate!==lastDay+' '+pad(to)+':00:00')return;
 const low=Date.parse(firstDay),high=Date.parse(lastDay);
 if(!(low<=high&&high-low<366*day)||new Date(low).getUTCDay()!==weekday)return;
 const exceptions=[];
 for(const ex of text.matchAll(/NOTE: No community breakfast on ([A-Za-z]+) (\d{1,2})(?:st|nd|rd|th)? \([A-Za-z ]+\)/g)){
  const month=months.indexOf(ex[1]);
  if(month<0)return;
  const dates=[+firstDay.slice(0,4),+firstDay.slice(0,4)+1].map(y=>Date.UTC(y,month,+ex[2])).filter(d=>d>=low&&d<=high);
  if(dates.length!==1||new Date(dates[0]).getUTCMonth()!==month||new Date(dates[0]).getUTCDay()!==weekday)return;
  exceptions.push(new Date(dates[0]).toISOString().slice(0,10));
 }
 if((text.match(/\bNOTE\b/gi)||[]).length!==exceptions.length||(text.match(/no community breakfast/gi)||[]).length!==exceptions.length)return;
 const tz=new Intl.DateTimeFormat('en-GB',{timeZone:r.timezone,timeZoneName:'longOffset',hour:'2-digit',minute:'2-digit'});
 const first=local(firstDay,from,tz),last=local(lastDay,to,tz);
 for(let d=low;d<=high;d+=7*day){
  if(d+day<now)continue;
  const date=new Date(d).toISOString().slice(0,10);
  if(exceptions.includes(date))continue;
  const start=local(date,from,tz),end=local(date,to,tz);
  if(Date.parse(start)>now&&Date.parse(end)<=Date.parse(last))return {first,last,weekday,exceptions,start,end};
 }
}
function confirmed(page,r){
 if(blocked.test(page))return false;
 // Parse only the public event view. Never execute scripts, retain account
 // information or query any platform endpoint beyond the advertised feed.
 const encoded=page.match(/<div id="app" data-page="([^"]+)"/)?.[1];
 if(!encoded)return false;
 const doc=JSON.parse(encoded.replace(/&quot;/g,'"').replace(/&#039;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&'));
 const e=doc.props?.event;
 return doc.component==='Events/PublicShow'&&e?.name===r.title&&e.headline===r.headline&&e.is_draft===false&&
  e.dateTbd===false&&e.venue_type==='offline'&&e.address===r.address&&e.venue===r.venueName&&
  e.address_coordinates===r.addressCoordinates&&e.startDate===r.startDate&&e.endDate===r.endDate&&
  e.timezone===r.timezone&&plain(e.description)===plain(r.description)&&!e.program&&e.capacity_reached===false&&
  e.registration_deadline===null&&e.external_link===null&&e.link===null&&e.signups_disabled===true;
}
export async function kulighthouse(places,read,now){
 const [rules,platformRules]=await Promise.all([site,platform].map(origin=>read(origin+'robots.txt',65536,'robots')));
 if(!robotsAllowed(rules,index)||!robotsAllowed(rules,campus))invalid();
 const page=await read(index,98304,'organizer');
 const feed=page.match(/getFeed\("(https:\/\/platform\.lighthouse\.ku\.dk\/api\/program\/[a-f0-9-]{36}\/events)"\)/)?.[1];
 if(blocked.test(page)||!feed||!robotsAllowed(platformRules,feed))invalid();
 const events=JSON.parse(await read(feed,262144,'json'));
 if(!Array.isArray(events)||!events.length||!events.every(e=>e?.url&&e.title))invalid();
 const groups=places.map(()=>({records:[],scanned:events.length,matched:0,reviewed:0,complete:false,feed,checked:now}));
 const eligible=events.filter(r=>r.venueType==='offline'&&r.venueName==='KU Lighthouse'&&
  r.title===r.headline&&/^Community Breakfast at KU Lighthouse\b/.test(r.title)&&r.program===''&&r.registrationDeadline===null&&
  r.registrationLimit===null&&r.registrations===null&&r.externalLink===null&&r.link===null&&
  /^https:\/\/platform\.lighthouse\.ku\.dk\/event\/[a-z0-9-]{1,110}$/.test(r.url)&&robotsAllowed(platformRules,r.url)&&
  places.some(p=>publication.matches(r.address,p)));
 if(!eligible.length)return groups;
 const contact=await read(campus,98304,'organizer');
 const address=contact.match(/<h4>([^<]+)<\/h4>\s*<h4>(\d{4} [^<]+)<\/h4>/);
 if(blocked.test(contact)||!address)invalid();
 const campusAddress=address[1]+', '+address[2];
 // Five shared reads, then up to eight public pages.
 for(const r of eligible.slice(0,8)){
  if(campusAddress.toLowerCase()!==r.address.toLowerCase())continue;
  const i=places.findIndex(p=>publication.matches(r.address,p)),b=groups[i];
  b.matched++;
  const time=schedule(r,now);if(!time)continue;
  b.reviewed++;
  if(!confirmed(await read(r.url,524288,'organizer'),r))continue;
  const row={url:r.url,address:r.address,campusAddress,country:'Denmark',offline:true,students:true,dropIn:true,full:false,kind:'community-breakfast',...time};
  if(publication.convert(row,b,places[i],now)&&(!b.records.length||row.start<b.records[0].start))b.records[0]=row;
 }
 return groups;
}
