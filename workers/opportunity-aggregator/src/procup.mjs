import {robotsAllowed} from './policy.mjs';
import procup from '../../../pb_hooks/procup.js';

const root='https://procup.maju.edu.pk';
const closed=/\b(?:cancelled|canceled|postponed|closed|sold[- ]out|wait[- ]?list|fully booked|(?:registrations?|applications?) (?:(?:is|are|has|have|now) )*(?:will open|opens|ended|full|paused|coming soon)|not (?:open|eligible)|no longer accepting|invitation only|adults only|university students only|online only|virtual event)\b/i;
const audience='Open to all students and learners across Pakistan, colleges first';
function visible(html){
 if(/<meta\b[^>]*\b(?:noindex|nosnippet|none["'])/i.test(html))return '';
 const text=html.replace(/<(script|style|noscript|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<!--[\s\S]*?-->/g,'')
  .replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
 return closed.test(text)?'':text;
}
function event(html){
 const list=[...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
 if(list.length!==1)return;
 const e=JSON.parse(list[0][1]);
 if(e['@type']!=='Event'||e.eventStatus!=='https://schema.org/EventScheduled'||
    e.eventAttendanceMode!=='https://schema.org/OfflineEventAttendanceMode'||
    e.organizer?.name!=='MAJU CodeCraft'||e.organizer.url!==root||e.location?.address?.addressCountry!=='PK')return;
 return e;
}
function deadline(text){
 const labels=[...text.matchAll(/\bRegistrations close (\d{1,2} [A-Za-z]+ 20\d\d)\b/ig)].map(m=>m[1]);
 if(new Set(labels).size===1)return labels[0];
}
function schedule(series){
 const day=s=>new Date(s.slice(0,10)+'T00:00:00Z');
 const a=day(series.startDate),b=day(series.endDate);
 const week=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
 const month='January February March April May June July August September October November December'.split(' ')[b.getUTCMonth()];
 return week[a.getUTCDay()]+' '+a.getUTCDate()+' – '+week[b.getUTCDay()]+' '+b.getUTCDate()+' '+month+' '+b.getUTCFullYear();
}
function detailFacts(html,sub,series,registration,label){
 const text=visible(html),e=event(html);
 if(!text||!e||deadline(text)!==label||e.url!==sub.url||e.superEvent?.name!==series.name||e.superEvent.url!==root||
    e.startDate!==series.startDate||e.endDate!==series.endDate||JSON.stringify(e.location)!==JSON.stringify(series.location))return;
 const name=sub.name.match(/^([A-Za-z][A-Za-z ]{2,48}) \((AI Hackathon|Competitive Programming)\)$/);
 if(!name||e.name!==name[1]+' · '+series.name||!text.includes(name[1]+' · '+name[2])||!text.includes(schedule(series))||
    sub.url!==root+'/'+name[1].toLowerCase().replace(/ /g,'-'))return;
 const admission=text.match(/TEAMS (\d+) TEAM SIZE 2–3 members FEE (PKR ([1-9]\d?,\d{3}) per team early bird \(till (\d{1,2} [A-Z][a-z]{2})\) · PKR ([1-9]\d?,\d{3}) after) REGISTRATIONS CLOSE /);
 if(!admission||!registration.includes(name[2]+' · '+admission[1]+' teams')||
    !text.includes(audience+' Teams of 2–3 members CNIC or B-Form plus a student ID on the day Under-18s need guardian consent')||
    !text.includes('Under-18s leave by 6 PM unless a guardian attends.')||!text.includes('student ID, your laptop and charger.'))return;
 // The form loads when scrolled into view. Check the explicit call to action,
 // named timer, fee and registration component without invoking /api/ or submitting.
 const section=html.match(/<section id="register"[^>]*>([\s\S]*?)<\/section>/)?.[1],signup=visible(section||'');
 if(!/<a href="#register"[^>]*>Register your team<\/a>/.test(html)||!section||/\b(?:disabled|aria-disabled="true")\b/i.test(section)||
    !section.includes('aria-label="Time left to register for '+name[1]+'"')||
    !signup.includes('Register for '+name[1]+' '+admission[1]+' team slots. '+audience)||
    !signup.includes('One form per team · 2–3 members · '+admission[2])||deadline(signup)!==label||
    !signup.includes('Loading the registration form'))return;
 const hack=name[2]==='AI Hackathon';
 if(hack?!text.includes('Project showcase on Day 2')||!text.includes('The product must run live in the demo'):
    !text.includes('DAY 1 · MIDDAY '+name[1]+' contest')||!text.includes('Internet access limited to the contest judge'))return;
 const a=e.location.address;
 return {url:e.url,name:name[1],kind:name[2],edition:series.name,city:a.addressLocality,countryCode:a.addressCountry,
  address:a.streetAddress,venue:e.location.name,organizer:e.organizer.name,students:true,registration:true,mode:'in-person',
  starts:e.startDate,ends:e.endDate,deadline:label,early:admission[3],through:admission[4],regular:admission[5]};
}
export async function proCup(places,read,now){
 const rules=await read(root+'/robots.txt',16384,'robots');
 async function page(url){
  if(!robotsAllowed(rules,url))throw Error('unavailable');
  return read(url,196608,'organizer');
 }
 const home=await page(root+'/'),series=event(home);
 if(!series||series.url!==root||!Array.isArray(series.subEvent)||series.subEvent.length>2)throw Error('invalid-catalog');
 const groups=places.map(()=>({records:[],matched:0,reviewed:0,scanned:series.subEvent.length,complete:true}));
 const city=series.location.address.addressLocality;
 const index=places.findIndex(p=>p.country==='Pakistan'&&p.city?.toLowerCase()===city?.toLowerCase());
 const text=visible(home),label=deadline(text);
 if(index<0||!label||!(Date.parse(series.startDate)>now)||!text.includes(schedule(series)+' MAJU Campus, '+city+' ·')||
    !text.includes('Intermediate, A-Level and equivalent students from any city.')||
    !text.includes('University students Any programme, any year, from any university in Pakistan.')||
    !text.includes('Each competition page has its own registration form.'))return groups;
 const registration=visible(await page(root+'/register'));
 if(!registration.includes(audience)||deadline(registration)!==label)return groups;
 const b=groups[index],seen=new Set(),visited=new Set();
 for(const sub of series.subEvent){
  if(sub?.['@type']!=='Event'||sub.startDate!==series.startDate||JSON.stringify(sub.location)!==JSON.stringify(series.location)||
     !/^https:\/\/procup\.maju\.edu\.pk\/[a-z]{2,24}-[a-z]{2,24}$/.test(sub.url)||!home.includes('href="'+sub.url.slice(root.length)+'"'))continue;
  if(visited.has(sub.url))continue;
  visited.add(sub.url);b.matched++;
  const r=detailFacts(await page(sub.url),sub,series,registration,label);b.reviewed++;
  if(r&&procup.convert(r,b,places[index],now)&&!seen.has(r.kind)){b.records.push(r);seen.add(r.kind);}
 }
 return groups;
}
