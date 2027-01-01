import {robotsAllowed} from './policy.mjs';
import provider from '../../../pb_hooks/space-design.js';

const {root,competition,registration}=provider;
function date(label){
 const n=Date.parse(label+' UTC');
 if(!Number.isFinite(n)||new Date(n).toLocaleDateString('en-GB',{dateStyle:'long',timeZone:'UTC'})!==label)return 0;
 return n;
}
export async function spaceDesign(places,read,now){
 const rules=await read(root+'robots.txt',65536,'robots');
 async function page(url){
  if(!robotsAllowed(rules,url))throw Error('unavailable');
  const html=await read(url,393216,'organizer');
  if(/<meta\b[^>]*(?:noindex|nosnippet|none["'])/i.test(html))throw Error('unavailable');
  const t=html.replace(/<!--[\s\S]*?-->|<(script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
   .replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
  if(/\b(?:closed|full capacity|fully booked|sold out|waitlist|cancelled|postponed|registration will open)\b/i.test(t))return {html:'',t:''};
  return {html,t};
 }
 const groups=places.map(()=>({records:[],matched:0,scanned:1,reviewed:0,complete:true}));
 const {t,html}=await page(competition);
 if(!html.includes('href="/w-c"')||!t.includes('Teams must be school-affiliated')||
    !t.includes('One team per school; a team drawn from several schools may enter if at least two schools are represented.')||
    !t.includes('The minimum age for the international finals (ISSDC) is 15.')||
    !t.includes('No prior STEM background is required')||!t.includes('regionals are held in person')||
    !t.includes('Work together to design a futuristic space settlement.')||
    !t.includes('Recruit 4 to 12 learners in Grades 8 to 12, aged 14 to 18, and register with a teacher as your supervising adult.'))return groups;
 const url=root+'w-c',venue=await page(url);
 const m=venue.t.match(/(Western Cape) Regionals, ([A-Za-z ]{2,48}), UCT: (\d{1,2}) and (\d{1,2}) ([A-Z][a-z]+) (20\d\d) National Finals/);
 if(!m)return groups;
 const [,region,city,first,last,month,year]=m,host='University of '+city,range=first+' and '+last+' '+month+' '+year;
 const i=places.findIndex(p=>p.country==='South Africa'&&p.city===city);
 if(i<0)return groups;
 const b=groups[i];b.matched++;
 const due=venue.t.match(/Registration closes: ([A-Za-z]+) (\d{1,2} [A-Z][a-z]+ 20\d\d) /);
 if(!due||!t.includes(region+' Regional '+range+', '+host+' Confirmed')||
    !venue.t.includes('The '+region+' Regional is held '+range+', '+host+'. Teams of 4-12 register from schools across the province.')||
    !venue.t.includes('Register your team using our national registration form by '+due[2]+'. Entry is free.')||
    !venue.html.includes('href="/register"'))return groups;
 const deadline=date(due[2]);
 if(deadline<=now+7200000||new Date(deadline).toLocaleDateString('en-GB',{weekday:'long',timeZone:'UTC'})!==due[1])return groups;
 b.reviewed++;
 const signup=await page(registration);
 if(![t,venue.t,signup.t].every(s=>s.includes('Registration for '+year+' is open.'))||
    !signup.t.includes('the Western Cape Regional and the Digital Qualifier.')||
    !signup.t.includes('A teacher or supervising adult from the school registers the team.')||
    !signup.t.includes('Registration closes on '+due[2]+', and places are allocated in order of registration.')||
    !/href="https:\/\/docs\.google\.com\/forms\/d\/e\/[A-Za-z0-9_-]{30,100}\/viewform(?:\?usp=dialog)?"/.test(signup.html))return groups;
 const r={url,city,region,host,route:'regional',inPerson:true,free:true,open:true,ageMin:14,ageMax:18,minTeam:4,maxTeam:12,
  application:registration,deadline,start:date(first+' '+month+' '+year),end:date(last+' '+month+' '+year)};
 b.school=true;
 if(provider.convert(r,b,places[i],now))b.records.push(r);
 return groups;
}
