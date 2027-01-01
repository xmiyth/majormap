import {robotsAllowed,robotsCrawlDelay} from './policy.mjs';
import nbi from '../../../pb_hooks/physics-schools.js';

const required=['First Name','Last Name','Email Address','Country','Affiliation','Participation Mode',
 'Academic Level','Student Talk (in person only)','Dietary Requirements','Respect','Open Science',
 'Photos, Videos & Social Media','GDPR Notice'];
const entity=s=>s.replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(n)).replaceAll('&quot;','"').replaceAll('&amp;','&');
function date(text){
 const parts=text?.match(/^([A-Z][a-z]+) (\d{1,2}), (\d{4})$/);
 if(!parts)return;
 const month='January February March April May June July August September October November December'.split(' ').indexOf(parts[1]);
 const t=Date.UTC(+parts[3],month,+parts[2]);
 if(month>=0&&new Date(t).getUTCDate()===+parts[2])return t;
}
function page(html){
 if(/<meta\b[^>]*(?:noindex|nosnippet|content=["']none["'])/i.test(html))throw Error('unavailable');
 const raw=html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
 if(!raw)throw Error('invalid-catalog');
 const event=JSON.parse(raw);
 const text=entity(html.replace(/<(script|style|select)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
  .replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();
 if(event['@type']!=='Event'||event.name!==nbi.title||event.url!==nbi.url||
    event.location?.['@type']!=='Place'||event.eventStatus&&!event.eventStatus.endsWith('/EventScheduled')||
    /\b(?:cancelled|canceled|postponed|sold out|fully booked|at capacity|is full|no places left|wait[ -]?list|closed|no longer|not open|by invitation only|online(?: participation)? only|virtual only)\b/i.test(text))return;
 const fee=text.match(/For in-person participants, there is a participation fee of (\d+) EUR to cover catering during coffee and lunch breaks, the school reception, and the school dinner\./);
 if(!fee||!text.includes('Students are expected to cover their travel and local expenses.'))return;
 return {text,event,fee:+fee[1]};
}
function overview(html){
 const part=page(html);
 if(!part)return;
 const {text,event,fee}=part;
 const audience=text.match(/The Niels Bohr Institute invites (PhD students and advanced Master students) to the International PhD Summer School on Neutrinos/);
 const cutoff=date(text.match(/The deadline for in-person registration is ([A-Za-z]+ \d{1,2}, \d{4})\./)?.[1]);
 const seats=text.match(/In-person participation is limited to (\d+) students/);
 const address=event.location.address,city=address?.match(/\nDK-\d{4} ([A-Za-z -]+)$/)?.[1];
 const link=html.match(/href="(https:\/\/www\.google\.com\/maps\?[^"]+)"/)?.[1];
 const map=link&&new URL(entity(link)).searchParams.get('q');
 const room=html.match(/<div class="room">\s*([^<]+?)\s*<\/div>/)?.[1];
 if(!audience||!cutoff||!seats||!city||!map||!room||!text.includes('Registration for this event is currently open.')||
    !text.includes('Registering is solely an expression of interest')||!text.includes('invitation letter to apply for a visa')||
    !text.includes('via credit card, debit card, or bank transfer')||
    ![nbi.registration,nbi.dates].every(url=>html.includes('href="'+new URL(url).pathname+'"')))return;
 return {url:event.url,title:event.name,start:event.startDate,end:event.endDate,
  city,country:map.split(', ').at(-1),room,venue:event.location.name,address,map,cutoff,
  fee,seats:+seats[1],audience:audience[1],open:true,dates:nbi.dates};
}
function registration(html,row){
 const part=page(html);
 if(!part)return;
 const {text,event,fee}=part;
 const inPersonCutoff=date(text.match(/After ([A-Za-z]+ \d{1,2}, \d{4}): only registration for online participation is allowed/)?.[1]);
 if(inPersonCutoff!==row.cutoff||fee!==row.fee||event.startDate!==row.start||event.endDate!==row.end||
    event.location.address!==row.address||event.location.name!==row.venue||
    !text.includes('The organizers will assess your application and determine your eligibility.')||
    !text.includes('instead of filling the form below, please write to the organizer.'))return;
 // Inspect public form configuration only. Do not submit or retain form data.
 const tag=html.match(/<div id="registration-form-submission-container"[^>]*>/)?.[0];
 if(!tag?.includes('data-submit-url="'+nbi.registration+'"')||/(?:aria-disabled|data-(?:closed|disabled))="true"/i.test(tag))return;
 const raw=tag.match(/data-form-data="([^"]+)"/)?.[1];
 if(!raw)return;
 const {items,sections}=JSON.parse(entity(raw));
 const fields=Object.values(items).filter(f=>f.isRequired);
 if(fields.length!==required.length||!required.every(title=>fields.some(f=>f.title===title&&
    f.isEnabled===true&&f.isPurged===false&&!f.lockedReason&&!f.showIfFieldId&&
    sections[f.sectionId]?.enabled===true&&sections[f.sectionId].isManagerOnly===false)))return;
 function active(name,caption){
  const field=fields.find(x=>x.title===name);
  return field.inputType==='single_choice'&&field.choices?.find(c=>c.caption===caption&&
   c.isEnabled===true&&c.placesLimit===0&&c.price===0);
 }
 const mode=active('Participation Mode','In Person');
 if(!mode||!active('Academic Level','PhD Student')||!active('Academic Level','MSc Student'))return;
 return {...row,registration:nbi.registration,inPersonCutoff,verifiedForm:true,mode:mode.caption};
}
export async function physicsSchools(places,read,now){
 const groups=places.map(()=>({records:[],matched:0,reviewed:0,scanned:1,complete:true}));
 const robots=await read(new URL('/robots.txt',nbi.url).href,32768,'robots');
 const delay=robotsCrawlDelay(robots);
 if(delay>10||robots.trim()&&!/^\s*User-agent:/im.test(robots))throw Error('unavailable');
 async function load(url){
  if(!robotsAllowed(robots,url,delay))throw Error('unavailable');
  if(delay)await new Promise(resolve=>setTimeout(resolve,delay*1000));
  return read(url,196608,'organizer');
 }
 const row=overview(await load(nbi.url));
 if(!row||row.cutoff-7200000<=now)return groups;
 const matches=places.map(p=>p.city===row.city&&p.country===row.country);
 if(!matches.some(Boolean))return groups;
 const record=registration(await load(nbi.registration),row);
 for(const [i,group] of groups.entries()){
  if(!matches[i])continue;
  group.matched=1;group.reviewed=1;
  if(nbi.convert(record,group,places[i],now))group.records.push(record);
 }
 return groups;
}
