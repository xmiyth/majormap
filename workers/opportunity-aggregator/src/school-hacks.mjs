// Public organizer pages only. Directory search results, application forms,
// accounts and third-party ticketing pages never enter the discovery job.
import {robotsAllowed} from './policy.mjs';
import schools from '../../../pb_hooks/school-hacks.js';

const closed=/\b(?:closed|sold[- ]out|fully booked|postponed|cancel[l]?ed|registration suspended|no (?:more )?(?:tickets|spots|places)|not accepting|registration (?:has ended|will open|coming soon)|wait[- ]?list only|join (?:the )?waiting list now|applications? (?:have ended|will open))\b/i;
const months='January February March April May June July August September October November December'.split(' ');
function day(y,m,d,weekday){
 const date=new Date(Date.UTC(+y,months.indexOf(m),+d));
 if(months[date.getUTCMonth()]!==m||weekday&&'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ')[date.getUTCDay()]!==weekday)return '';
 return date.toISOString().slice(0,10);
}
function text(html){
 return html.replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&(?:rsquo|#x27|#39);/g,"'").replace(/\s+/g,' ').trim();
}
function link(html,path,title){
 return [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].some(([,attrs,label])=>
  attrs.match(/\bhref="([^"]+)"/)?.[1]===path&&!/\b(?:disabled|hidden|aria-disabled="true")\b/i.test(attrs)&&text(label)===title);
}
function openHtml(html,until=''){
 // The HKJIC site ships both states. Ignore a future closed message only
 // when it is hidden and has the same timestamp as the active registration.
 const page=html.replace(/<(script|style|noscript|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<!--[\s\S]*?-->/g,'')
  .replace(/<(p|dd)\b[^>]*data-after="([^"]+)" hidden>[\s\S]*?<\/\1>/g,(all,tag,after)=>until&&after===until?' ':all);
 return closed.test(text(page))?'':page;
}
function penn([home]){
 const html=openHtml(home),s=text(html);
 const m=s.match(/^(PennApps [IVXL]+) \| ([A-Za-z]+) (\d+)-(\d+), (20\d\d) .*?University of Pennsylvania · ([A-Za-z ]+?) Apply Now Regular applications close\s*: ([A-Za-z]+) (\d+), (20\d\d)/);
 if(!m||!link(html,'/login','Apply Now'))return;
 const [,title,month,a,b,year,city,dm,dd,dy]=m,deadline=day(dy,dm,dd);
 if(!html.includes('dateTime="'+deadline+'"')||!s.includes('Join us '+month+' '+a+'-'+b+', '+year+', at the University of Pennsylvania in '+city+', Pennsylvania!')||
    !s.includes('Any high school, undergraduate, or graduate student is eligible to apply.')||
    !s.includes('PennApps is fully free to attend')||!s.includes('2-4, or you can participate solo')||!s.includes('a laptop to build'))return;
 return {title,city,venue:'University of Pennsylvania',start:day(year,month,a),end:day(year,month,b),deadline};
}
function brebeuf([home,redirect]){
 const html=openHtml(home),s=text(html);
 const m=s.match(/^(BrébeufHx \d+\.\d+) .*?pre-university hackathon ([A-Za-z]+) (\d+) and (\d+), (20\d\d) Collège Jean-de-Brébeuf, ([A-Za-zÀ-ž-]+) 3200,/);
 if(!m||!link(html,'/register.html','Register')||!s.includes('Registrations are open!')||
    !s.includes('open to Quebec high school and CÉGEP students')||!s.includes('Free, meals and snacks included.')||
    !s.includes('up to 2 in Beginner, 3 in Advanced, 4 in Project')||!s.includes('Bring your laptop, charger')||
    !s.includes('Fri 10 PM High school students head home')||!s.includes('Sat 7 AM High school students return'))return;
 const [,title,month,a,b,year,city]=m;
 const address=s.match(/In person at Jean-de-Brébeuf College, at the following address: 3200, Chemin de la Côte-Sainte-Catherine ([A-Za-zÀ-ž-]+), Quebec, H3T 1C1, Canada/);
 const ticket=redirect.match(/<meta http-equiv="Refresh" content="0; URL=(https:\/\/lepointdevente\.com\/billets\/[a-z0-9-]{3,80})"/i)?.[1];
 if(!address||schools.norm(address[1])!==schools.norm(city)||!ticket||!openHtml(redirect)||!redirect.includes('href="'+ticket+'?lang=en"'))return;
 return {title,city,venue:'Collège Jean-de-Brébeuf',start:day(year,month,a),end:day(year,month,b),deadline:null};
}
function campus([home,faq]){
 const html=openHtml(home),s=text(html),f=text(openHtml(faq));
 const raw=home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
 if(!raw||!link(html,'/register','Register')||!link(faq,'/register','Register'))return;
 const e=JSON.parse(raw),addr=e.location?.address;
 const m=s.match(/Registration is open ([1-9]\d{0,4}) spots? left Closes ((\w+), (\w+) (\d+), (20\d\d) at 11:59 p\.m\.) \(Alberta Time\)/);
 const confirm=f.match(/by (Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), (\w+) (\d+), (20\d\d) at 11:59 p\.m\. \(Alberta Time\)\. Spots nobody confirms/);
 if(!m||!confirm||!f.includes('and closes '+m[2]+' (Alberta Time)')||
    !s.includes('Teams of 1 to 5 Free to enter')||!f.includes('Anyone aged 14 or older can take part.')||
    !f.includes('high school, college and university students')||!f.includes('If you are under 18, we email your parent or guardian')||
    !f.includes('need their consent to check in')||!f.includes('Registering is free.')||!f.includes('Make an account with your email address')||
    !f.includes('laptop and charger, photo ID')||!f.includes('Only people with a spot can check in.'))return;
 if(e['@type']!=='Event'||e.url!==schools.sites.campus.url||e.eventStatus!=='https://schema.org/EventScheduled'||
    e.eventAttendanceMode!=='https://schema.org/OfflineEventAttendanceMode'||addr?.addressCountry!=='CA'||
    addr.addressRegion!=='AB'||addr.streetAddress!=='2500 University Drive NW'||e.organizer?.name!=='Computer Science Undergraduate Society')return;
 const range=f.match(/(\w+Hacks 20\d\d) runs (\w+) (\d+) to (\d+), (20\d\d), at the (University of [A-Za-z ]+)\./);
 if(!range||e.name!==range[1]||e.location.name!==range[6])return;
 const start=day(range[5],range[2],range[3]),end=day(range[5],range[2],range[4]);
 if(e.startDate?.slice(0,10)!==start||e.endDate?.slice(0,10)!==end)return;
 return {title:e.name,city:addr.addressLocality,venue:e.location.name,start,end,spots:+m[1],
  deadline:day(m[6],m[4],m[5],m[3]),confirm:day(confirm[4],confirm[2],confirm[3],confirm[1])};
}
function cis([home]){
 const html=openHtml(home),s=text(html);
 const m=s.match(/(HK Hacks (20\d\d)) A free hackathon at Chinese International School for students aged 11 to 18 from Hong Kong and the Greater Bay Area\. Saturday (\d+) to Saturday (\d+) ([A-Za-z]+) (20\d\d)/);
 const cutoff=s.match(/Register by Saturday (\d+) ([A-Za-z]+) (20\d\d)/);
 const city=s.match(/Place Chinese International School , 1 Hau Yuen Path, Braemar Hill, ([A-Za-z ]+) Who can enter/)?.[1];
 const register=html.match(/href="(https:\/\/forms\.gle\/[a-zA-Z0-9]+)"/)?.[1];
 if(!m||!cutoff||!city||m[2]!==m[6]||!register||!link(html,register,'Register')||!s.includes('Registration opened.')||
    !s.includes('Closes Saturday '+cutoff[1]+' '+cutoff[2])||!s.includes('Ages 11 to 18 (Grades 6 to 11)')||
    !s.includes('Up to five for the hackathon')||!s.includes('Free for everyone')||!s.includes('Everyone on the team fills in their own')||
    !s.includes('at least one teammate comes to CIS on both Saturdays')||!s.includes('parent or guardian need to do? Fill in the last two parts')||
    !s.includes('Use our Tencent form')||!s.includes('need a Google account')||!s.includes('Organised by CIS Computer Science Council'))return;
 return {title:m[1],city,venue:'Chinese International School',start:day(m[6],m[5],m[3],'Saturday'),end:day(m[6],m[5],m[4],'Saturday'),
  deadline:day(cutoff[3],cutoff[2],cutoff[1],'Saturday')};
}
function junior([registration,rules],now){
 const until=registration.match(/data-until="(20\d\d-\d\d-\d\dT23:59:00\+08:00)"><b>Registration is open\./)?.[1];
 if(!until||Date.parse(until)<=now)return;
 const html=openHtml(registration,until),s=text(html),f=text(openHtml(rules.replace('laptops closed and in your bag','laptops in your bag'),until));
 const m=s.match(/Date and time (Saturday (\d+) (\w+) (20\d\d)), 9:00 am to 1:30 pm Venue Chinese International School, 1 Hau Yuen Path, Braemar Hill, ([A-Za-z ]+) Register by (Saturday (\d+) (\w+) (20\d\d))/);
 if(!m||!html.includes('data-until="'+until+'"><a class="hm-btn" href="/register/form"')||!link(html,'/register/form','Register now')||
    !s.includes('Register for HKJIC '+m[4])||!s.includes('It closes on '+m[6])||!s.includes('Entry is free.')||
    !s.includes('Host CIS Competitive Programming Team')||!f.includes('Registration is open until '+m[6])||
    !f.includes('competition is held on '+m[1]+', from 9:00 am to 1:30 pm, at Chinese International School, 1 Hau Yuen Path, Braemar Hill, '+m[5])||
    !f.includes('Grades 6–12, Secondary 1–6) at any school in '+m[5])||!f.includes('still be enrolled at a school on that day')||
    !f.includes('problem before the competition')||!f.includes('There is no fee')||!f.includes('You enter as an individual.')||
    !f.includes('A parent or guardian must agree when you register')||!s.includes('charged laptop, photo ID, a pencil and an eraser'))return;
 const start=day(m[4],m[3],m[2],'Saturday'),deadline=day(m[9],m[8],m[7],'Saturday');
 if(until.slice(0,10)!==deadline)return;
 return {title:'HKJIC '+m[4],city:m[5],venue:'Chinese International School',start,end:start,deadline};
}
const parsers={penn,brebeuf,campus,cis,junior};
export async function schoolHacks(places,read,now){
 const groups=places.map(()=>({records:[],scanned:0,matched:0,reviewed:0,complete:true}));
 const keys=Object.keys(parsers).filter(k=>places.some(p=>p.country===schools.sites[k].country));
 // Each host is checked once per country batch. Keep independent organizers
 // available if one host is unavailable. Never archive after a partial scan.
 const results=await Promise.allSettled(keys.map(async key=>{
  const site=schools.sites[key],rules=await read(new URL('/robots.txt',site.url).href,16384,'robots'),pages=[];
  for(const url of [site.url,...site.extra]){
   if(!robotsAllowed(rules,url))throw Error('unavailable');
   const html=await read(url,site.max,'organizer');
   if(/<meta\b[^>]*\b(?:noindex|nosnippet|none["'])/i.test(html))return;
   pages.push(html);
  }
  return parsers[key](pages,now);
 }));
 const failure=results.find(v=>v.status==='rejected'&&v.reason?.retryAt);
 if(failure)throw failure.reason;
 if(results.length&&results.every(v=>v.status==='rejected'))throw results[0].reason;
 for(const [i,result] of results.entries()){
  const key=keys[i],site=schools.sites[key];
  for(const [j,p] of places.entries()){
   if(p.country!==site.country)continue;
   const b=groups[j];b.scanned++;
   if(result.status==='rejected'){b.complete=false;continue;}
   const row=result.value;
   if(!row||schools.norm(row.city)!==schools.norm(p.city))continue;
   b.matched++;b.reviewed++;
   const r={...row,key,url:site.url,open:true,students:true,free:true,mode:key==='cis'?'mixed':'in-person'};
   if(schools.convert(r,b,p,now))b.records.push(r);
  }
 }
 return groups;
}
