import {robotsAllowed} from './policy.mjs';
import festival from '../../../pb_hooks/student-fest.js';

const {root,kinds}=festival;
const closed=/\b(?:closed|sold out|fully booked|registration paused|waitlist|cancelled|postponed|submission deadline|registration will open)\b/i;
function plain(html){
 return html.replace(/<!--[\s\S]*?-->|<(script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
  .replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
}
function date(year,day,clock){
 const n=Date.parse(year+'-01-'+day+'T'+clock);
 if(!n||new Date(n).getUTCDate()!==Number(day))throw Error('invalid-catalog');
 return n;
}
function available(html,title){
 const visible=plain(html);
 if(closed.test(visible)||!visible.includes('Official Entry Form Register Your Team')||
    !visible.includes('Student ID * University / Institution * Department')||!visible.includes('Submit Registration')||
    !/<button type="submit" class="[^"]*">/.test(html))return;
 const opt=html.match(/<option value="(\d+)" selected>([^<]+)<\/option>/);
 if(!opt||opt[2]!==title)return;
 // Read only contest-level availability. No submission or participant lookup.
 const json=html.match(/<script id="contest-configs" type="application\/json">([^\n]+?)<\/script>/);
 if(!json)return;
 const o=JSON.parse(json[1])[opt[1]];
 if(!o||o.title!==title||o.min!==1||o.max!==1||o.fixed_university!==false||o.skip_payment!==false||
    o.is_hackathon!==false||o.is_open!==true)return;
 return {fee:o.fee,capacity:o.max_slots,taken:o.registered_count,open:true,solo:true};
}
export async function studentFest(places,read,now){
 const rules=await read(root+'robots.txt',32768,'robots');
 async function page(url){
  if(!robotsAllowed(rules,url))throw Error('unavailable');
  const html=await read(url,524288,'organizer');
  if(/<meta\b[^>]*(?:noindex|nosnippet|none["'])/i.test(html))throw Error('unavailable');
  return html;
 }
 const index=await page(root),intro=plain(index);
 const event=intro.match(/Event Dates Jan (\d\d)–(\d\d), (20\d\d) Campus Venue (Satarkul), ([A-Za-z ]+?) Competition Arenas/);
 if(!event||Number(event[1])+1!==Number(event[2]))throw Error('invalid-catalog');
 const [,,day,y,district,city]=event,year=Number(y),organizer=city+' International University',day2=date(y,day,'00:00:00Z');
 const groups=places.map(()=>({records:[],complete:true,matched:0,scanned:2,reviewed:0,day2}));
 const i=places.findIndex(p=>p.country==='Bangladesh'&&p.city===city);
 if(i<0||day2<=now||closed.test(intro))return groups;
 const schedule=plain(await page(root+'schedule/'));
 if(!schedule.includes('Fest Schedule '+year+' '+organizer+' Permanent Campus, '+district+', '+city+'.'))return groups;
 const b=groups[i];
 for(const [kind,c] of Object.entries(kinds)){
  const slug=kind+'-'+year,path='contests/'+slug+'/',reg='register/?contest='+slug;
  const card=intro.split(c.title+' ● Open '+c.title+' ')[1]?.split('View Rules')[0];
  const closes=card?.match(/Team: 1 Member Fee: ৳100 Onsite Slots: 100 Closes: (Jan (\d\d), \d{4} · 11:59 PM)/);
  if(!closes||!closes[1].includes(', '+year+' ')||!index.includes('href="/'+path+'"')||
     !index.includes('href="/'+reg+'"')||!schedule.includes('Day 2 · '+c.slot+' ★ Highlight '+c.label+' '+c.title+' · '))continue;
  const deadline=date(y,closes[2],'23:59:00+06:00');
  b.matched++;
  if(deadline<=now||b.cutoff&&b.cutoff!==deadline)continue;
  b.cutoff=deadline;b.reviewed++;
  const url=root+path,registration=root+reg,details=await page(url),t=plain(details);
  if(closed.test(t)||!details.includes('href="/'+reg+'"')||
     !t.includes(c.title+' ● Registration Open '+c.title+' First Come, First Serve.')||
     !t.includes('Entry Fee ৳100 Onsite Slots 100 Registration Closes '+closes[1])||
     !t.includes('Eligibility: Open to all university students of Bangladesh')||
     !t.includes('BECL Building, '+organizer+' Format: Onsite, solo (individual participation)')||
     !t.includes('Every participant must bring a valid university ID card')||
     !t.includes('Segment Schedule Day 2 · '+c.slot+' ★ Highlight '+c.label+' ')||
     !(kind==='math-olympiad'?t.includes('Total Problems: 10 ')&&t.includes('partial marks')&&t.includes('No Calculators or Devices'):
       t.includes('Total Questions: 40 multiple-choice questions')&&t.includes('No Electronic Devices')))continue;
  const stock=available(await page(registration),c.title);
  if(!stock)continue;
  const r={...stock,kind,year,district,city,organizer,venue:'BECL Building',title:c.title,slot:c.slot,
   university:true,start:day2,deadline,url,registration};
  if(festival.convert(r,b,places[i],now))b.records.push(r);
 }
 return groups;
}
