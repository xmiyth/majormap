import {robotsAllowed} from './policy.mjs';
import cup from '../../../pb_hooks/scholars-cup.js';

const calendar='https://calendar.scholarscup.org/',faq='https://scholarscup.org/faq/';
const registration='https://registration.scholarscup.org/onlineregistration.html?round=';
const blocked=/<meta\b(?=[^>]*\bname\s*=\s*["']?(?:robots|majormapbot)\b)[^>]*\b(?:noindex|nosnippet|none)\b/i;
function invalid(){throw Error('invalid-catalog');}
function admission(html){
 const text=html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
 const season=Number(text.match(/throughout the (20\d\d) season/)?.[1]);
 const born=text.match(/Senior Division\s*:\s*any student who is 14 by [A-Za-z]+ \d+, (20\d\d) \(i\.e\. born on or before ([A-Za-z]+ \d+, 20\d\d)\)/);
 if(!season||!born||+born[1]!==season||!text.includes('Schools can field unlimited teams at regional rounds.')||
    !text.includes('Any given team can only participate at one regional round per season.')||
    !text.includes('Students may also register individually and ask to be joined')||
    !text.includes('pre-university level of schooling')||!text.includes('high school')||
    !text.includes('enrolled in such an institution on January 1 of the calendar year'))invalid();
 const cutoff=new Date(born[2]+' UTC');
 if(cutoff.getUTCFullYear()!==season-14||cutoff.toLocaleDateString('en-US',{dateStyle:'long',timeZone:'UTC'})!==born[2])invalid();
 return {season,cutoff:cutoff.toISOString().slice(0,10),students:true};
}
// A missing street address can only be corroborated by the exact host
// branch. Never replace conflicting venue data or follow links from a row.
async function schoolAddress(name,read){
 const [branch,contact]=cup.venueSource(name);
 const origin=new URL(branch).origin;
 if(origin!==new URL(contact).origin)return;
 const rules=await read(origin+'/robots.txt',65536,'robots');
 if(!robotsAllowed(rules,branch)||!robotsAllowed(rules,contact))return;
 const profile=await read(branch,131072,'organizer'),page=await read(contact,131072,'organizer');
 if(blocked.test(profile)||blocked.test(page))return;
 const headings=html=>[...html.matchAll(/<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/gi)].map(m=>
  m[1].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim());
 const title=profile.match(/<title>([^<]+)<\/title>/i)?.[1];
 const key=s=>s.toLowerCase().replace(/-/g,'').replace(/\s+/g,' ');
 const code=name.match(/\b(?=[a-z0-9]*\d)[a-z0-9]+\b/i)?.[0];
 if(!title||!code||!title.endsWith(code)||page.match(/<title>([^<]+)<\/title>/i)?.[1]!==title||
    !headings(profile).some(s=>key(s).startsWith(key(name)+' ')))return;
 const fields=headings(page),addresses=fields.filter(s=>s.startsWith(code+' ')&&s.includes(','));
 if(!fields.includes('Contact Us')||addresses.length!==1||/@|https?:|[<>]/i.test(addresses[0]))return;
 return {address:addresses[0],school:{name,branch,contact}};
}
function round(r){
 const {dates:d,venue:v,registration:g,divisions:div,fees:f}=r;
 if(r.v!==2||r.kind!=='regional'||r.final!==false||r.status!=='open'||r.externalForm!==null||
    !v?.name||(!v.address&&!(v.address===''&&v.mapUrl===''&&r.host?.school===v.name&&cup.venueSource(v.name)))||
    !g||g.full===true||g.full!==undefined&&g.full!==false||
    !Array.isArray(div?.offered)||!div.offered.includes('SR')||d?.estimated!==false||!d.byDivision||
    r.audience!==''||r.policies?.eligibilityText!==''||typeof r.policies?.repeatScholarsWelcome!=='boolean'||
    r.theater||r.group||!f?.scholar||f.display?.currency||f.display?.perUnit||
    /\b(?:cancelled|canceled|online|virtual|hybrid|postponed|sold out|closed|waitlist|invitation|private)\b/i.test(r.name))return;
 // Unknown local restrictions need review. A stricter local minimum for
 // juniors is compatible only if all qualifying seniors already meet it.
 const blurb=r.public?.blurb;
 if(blurb!==''){
  const min=/^Scholars must turn (\d+) by 31 December (20\d\d) \(born on or before 31 December (20\d\d)\)\.$/.exec(blurb);
  if(!min||Number(min[2])!==r.season||+min[2]-Number(min[1])!==Number(min[3])||div.seniorBornOnOrBefore>min[3]+'-12-31')return;
 }
 const sr=d.byDivision.SR;
 if(sr!==null&&(!sr||!Array.isArray(sr.days)||sr.days[0]!==sr.start||sr.days.at(-1)!==sr.end||
    sr.days.some((day,i)=>i&&day<=sr.days[i-1])))return;
 return {id:r.id,season:r.season,city:r.city,country:r.country,kind:r.kind,status:r.status,senior:true,
  days:sr?sr.days:null,repeat:r.policies.repeatScholarsWelcome,
  venue:v.name,address:v.address,first:d.start,last:d.end,start:sr?sr.start:d.start,end:sr?sr.end:d.end,
  cutoff:div.seniorBornOnOrBefore,updated:r.updatedAt,url:registration+r.id,full:false,remaining:g.placesLeft??null,
  closes:g.closes,earlyUntil:g.earlyUntil,regularUntil:g.regularUntil,currency:f.currency,basis:f.basis,
  early:f.scholar.early,regular:f.scholar.regular,late:f.scholar.late};
}
export async function scholarsCup(places,read,now){
 for(const url of [calendar,faq]){
  const rules=await read(new URL('/robots.txt',url).href,65536,'robots');
  if(!robotsAllowed(rules,url))invalid();
 }
 const page=await read(calendar,1048576,'organizer'),rules=await read(faq,196608,'organizer');
 if(blocked.test(page)||blocked.test(rules)||
    !page.includes("r.status === 'open' && !begun(r)")||
    !page.includes(registration+"' + encodeURIComponent(r.id) + '\">Register</a>"))invalid();
 // Parse only the organizer's public initial calendar as inert JSON.
 // Do not execute page scripts, read private APIs or follow any forms.
 const raw=page.match(/^var DATA = (\{"rounds":\[.+\});\s*$/m)?.[1];
 if(!raw)invalid();
 const {rounds}=JSON.parse(raw);
 if(!Array.isArray(rounds)||!rounds.length||!rounds.every(r=>r&&r.id&&r.status&&r.kind)||
    new Set(rounds.map(r=>r.id)).size!==rounds.length)invalid();
 const generated=Math.max(...rounds.map(r=>Date.parse(r.updatedAt)||0));
 if(!(generated<=now&&generated>now-86400000))invalid();
 const meta={...admission(rules),generated,scanned:rounds.length,complete:true};
 const groups=places.map(()=>({...meta,matched:0,reviewed:0,records:[]}));
 // Four shared reads plus three reads per distinct school, at most 22.
 const visited=new Map();
 for(const raw of rounds){
  const row=round(raw);
  if(!row)continue;
  for(const [i,p] of places.entries()){
   if(row.city?.toLowerCase()!==p.city?.toLowerCase()||row.country?.toLowerCase()!==p.country?.toLowerCase())continue;
   const b=groups[i];b.matched++;b.reviewed++;
   if(!row.address){
    if(!visited.has(row.venue)){
     if(visited.size>=6)continue;
     visited.set(row.venue,await schoolAddress(row.venue,read).catch(()=>null));
    }
    const found=visited.get(row.venue);
    if(!found)continue;
    Object.assign(row,found);
   }
   if(!cup.convert(row,b,p,now))continue;
   const prior=b.records[0];
   if(!prior||row.start<prior.start||row.start===prior.start&&row.id<prior.id)b.records[0]=row;
  }
 }
 return groups;
}
