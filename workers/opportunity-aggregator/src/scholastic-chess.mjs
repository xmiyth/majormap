import {robotsAllowed} from './policy.mjs';
import chess from '../../../pb_hooks/scholastic-chess.js';

function visible(html){
 if(/<meta\b[^>]*(?:noindex|nosnippet|content=["']none["'])/i.test(html))throw Error('unavailable');
 const s=html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
  .replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
 return /\b(?:closed|cancelled|canceled|postponed|sold out|fully booked|wait[ -]?list|registration is full|registration will open|no longer accepting)\b/i.test(s)?'':s;
}
const months='January February March April May June July August September October November December'.split(' ');
function calendarDay(year,month,day){
 const d=new Date(Date.UTC(+year,months.indexOf(month),+day));
 if(month===months[d.getUTCMonth()]&&+day===d.getUTCDate())return d.toISOString().slice(0,10);
}
function tournament(html,listed,url,form){
 const s=visible(html);
 const header=s.match(/([A-Z][a-z]+) (\d{1,2}), (\d{4}) ([A-Za-z0-9 .'-]{3,100}) · (\d+ [A-Za-z .'-]{3,90}) · ([A-Za-z .'-]+), (VA \d{5}) Map Register /);
 const eligibility=s.match(/This event is for youth only -- must be in (Pre-K through 12th grade) in any schooling format/);
 const supervision=s.match(/NOT drop-off events for youth under the age of (\d+)\./);
 const cutoff=s.match(/Registration for this event closes at 11:59pm EST on [A-Za-z]+, ([A-Za-z]+) (\d+)(?:st|nd|rd|th)!/);
 if(!header||!eligibility||!supervision||!cutoff||!html.includes('href="'+form+'"'))return;
 const [,month,day,year,venue,street,city,postal]=header,title=listed.name;
 const fees=[...s.matchAll(/\$(\d+) (?:Early|Standard|Late|Week-of) En(?:t)?ry Fee through 11:(58|59) PM (?:on )?[A-Za-z]+,? ([A-Za-z]+) (\d{1,2})/g)]
  .map(([,amount,minute,m,d],i)=>minute===(i?'59':'58')&&{amount:+amount,day:calendarDay(year,m,d)});
 if(!s.includes(street+' '+city+', Virginia Youth')||!s.includes('Hampton Roads Chess Association presents the HRCA '+title)||
    !s.includes('8:30-9:00 - Arrival. No onsite registration. 9:00 AM - New Player Orientation 9:30 AM -- Round 1')||
    !s.includes('4-5 rounds depending on number of entries')||!s.includes('No cash refunds.')||
    !s.includes('US Chess membership is required for Open, U700, and U300.')||
    !s.includes('Unrated high school players may play in Open')||!s.includes('HRCA membership is not required for the tournament')||
    !s.includes('responsible adult to accompany your child to the tournament and stay for the duration'))return;
 return {listed,title,venue,street,city,postal,grades:eligibility[1],supervision:+supervision[1],rated:true,
  fees,start:calendarDay(year,month,day),close:calendarDay(year,cutoff[1],cutoff[2]),url,form};
}
export async function scholasticChess(places,read,now){
 const robots=await read(chess.root+'robots.txt',32768,'robots');
 async function load(url,max=98304){
  if(!robotsAllowed(robots,url))throw Error('unavailable');
  return read(url,max,'organizer');
 }
 const index=await load(chess.index,786432);
 if(/<meta\b[^>]*(?:noindex|nosnippet|content=["']none["'])/i.test(index))throw Error('unavailable');
 const doc=JSON.parse(index.match(/<script id="tl-data" type="application\/json">([\s\S]*?)<\/script>/)?.[1]||'null');
 if(doc?.baseurl!==chess.root||!Array.isArray(doc.events)||!doc.events.length||
    !(Math.abs(Date.parse(doc.today)-now)<2*86400000))throw Error('invalid-catalog');
 const groups=places.map(()=>({scanned:doc.events.length,records:[],complete:true,matched:0,reviewed:0}));
 const seen=new Set();
 let budget=10; // One event and form per candidate, within the 24-read ceiling.
 for(const e of doc.events){
  if(!chess.eligible(e,now)||seen.has(e.event))continue;
  seen.add(e.event);
  const matches=places.map((p,i)=>p.country===e.countryname&&p.city===e.city?i:-1).filter(i=>i>=0);
  if(!matches.length)continue;
  for(const i of matches)groups[i].matched++;
  if(!budget){for(const i of matches)groups[i].complete=false;continue;}
  budget--;
  const url=chess.root+'event/'+e.event,form=chess.root+'register/'+e.event;
  const data=tournament(await load(url),e,url,form);
  if(!data||data.start!==e.start||data.city!==e.city||data.venue!==e.venue||data.close!==e.deadline.slice(0,10))continue;
  const row=activeForm(await load(form),data);
  for(const i of matches){
   groups[i].reviewed++;
   if(chess.convert(row,groups[i],places[i],now))groups[i].records.push(row);
  }
 }
 return groups;
}
function activeForm(html,r){
 // Public form only. Do not follow entry lists, look up players or submit.
 const s=visible(html);
 const option=html.match(/<input type="radio"([^>]*name="section"[^>]*)>\s*Open - <span data-name="section_price_label">\$(\d+)\.00<\/span>/);
 if(!option||!option[1].includes('data-kr-capacityreached=""')||/\bdisabled\b/.test(option[1])||
    !s.includes('US Chess membership is required to play in a rated section.'))return;
 const date=new Date(r.start);
 if(!s.includes('Register for '+r.title)||!s.includes(months[date.getUTCMonth()]+' '+date.getUTCDate())||
    !html.includes('<form id="registrationForm" method="post" action="'+chess.root+'cart/addentry"')||
    !html.includes('name="event_id" value="'+r.listed.event+'"')||!html.includes('data-event-affiliate="hrca"')||
    !/<button type="submit" class="btn btn-success">Add To Cart<\/button>/.test(html))return;
 return {...r,open:true,openFee:+option[2]};
}
