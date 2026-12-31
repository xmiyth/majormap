import {robotsAllowed} from './policy.mjs';
import academy from '../../../pb_hooks/eduexplora.js';

const root='https://www.eduexplora.com/',index=root+'programs/honors-academies/';
const application=root+'honorsacademies/',newId=root+'ha-new-id/';
const blocked=/\b(?:closed|cancell?ed|postponed|invitation|invite[- ]only|online only|virtual|hybrid|wait(?:ing )?list|sold out|fully booked|applications? (?:will |not yet )open|no longer accepting|deadline|registration required by)\b/i;
const months='January February March April May June July August September October November December'.split(' ');
function plain(html){
 return html.replace(/<(script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]+>/g,' ')
  .replace(/&amp;/g,'&').replace(/&nbsp;|\u00a0/g,' ').replace(/&middot;/g,'·')
  .replace(/&ndash;|–/g,'-').replace(/\s+/g,' ').trim();
}
const norm=v=>String(v||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function schedule(s){
 const date=s.match(/^([A-Za-z]+) (\d{1,2})\s*-\s*(\d{1,2}), (\d{4})$/);
 if(!date)return;
 const month=months.indexOf(date[1])+1;
 if(!month)return;
 const pad=d=>String(d).padStart(2,'0'),prefix=date[4]+'-'+pad(month)+'-';
 return {start:prefix+pad(date[2]),end:prefix+pad(date[3])};
}
function calendar(html){
 const summary=plain(html.split('class="country-grid"')[0]);
 const fees=summary.match(/\bTuition: US \$([\d,]+) Tuition for partner institutions: US \$([\d,]+) Tuition with Scholarship: US \$([\d,]+)\b/);
 if(!fees||blocked.test(summary)||!summary.includes('during the school holidays')||!summary.includes('Classes are held in your home country.')||
    !summary.includes('Participants of the Honors Academies must be in 6th to 12th grade at the time of the program.')||
    !summary.includes('choose up to 2 course preferences')||!html.includes('href="'+application+'"'))throw Error('invalid-catalog');
 const [fee,partnerFee,scholarshipFee]=fees.slice(1).map(s=>Number(s.replace(/,/g,'')));
 const rows=[];
 for(const item of html.matchAll(/<a class="country-card(?: soon)?" href="((?:https:\/\/www\.eduexplora\.com)?\/ha-[a-z-]+-\d{4}\/)">([\s\S]*?)<\/a>/g)){
  const name=item[2].match(/<div class="name">([^<]+)<\/div>/)?.[1];
  const text=plain(item[2].match(/<div class="dates">([^<]+)<\/div>/)?.[1]||'');
  const [city,dates]=text.split(' · '),date=schedule(dates||'');
  if(!name||!city||!date||!dates||text!==city+' · '+dates)continue;
  const url=new URL(item[1],root).href;
  if(url!==root+'ha-'+norm(name).replace(/ /g,'-')+'-'+date.start.slice(0,4)+'/')continue;
  const open=item[2].includes('<span class="status open">Applications open</span>')&&!blocked.test(plain(item[2]));
  rows.push({...date,city,country:name,url,open,closed:/\bApplications closed\b/i.test(plain(item[2])),fee,partnerFee,scholarshipFee});
 }
 if(!rows.length)throw Error('invalid-catalog');
 return rows;
}
function detail(html,row){
 const text=plain(html),heading=plain(html.match(/<h1>([^<]+)<\/h1>/)?.[1]||'');
 const dates=plain(html.match(/<p class="dates">([^<]+)<\/p>/)?.[1]||'').split(' · '),day=schedule(dates[0]);
 const venue='a partner university in '+row.city;
 if(heading!=='Honors Academies '+row.city+', '+row.country||day?.start!==row.start||day.end!==row.end||
    dates[1]!=='9:00 am - 3:30 pm, Monday to Friday'||!text.includes('Courses in '+row.city+' ')||
    !text.includes('Held at '+venue+', in the same classrooms and facilities used by regular college students.')||
    !text.includes('choose up to two course preferences')||blocked.test(text)||
    !html.includes('<p class="status">Applications open</p>')||
    !/<a class="btn-gold"\s+href="https:\/\/www\.eduexplora\.com\/honorsacademies\/">\s*Apply Now\s*<\/a>/i.test(html))return;
 const courses=[...html.matchAll(/<a class="course-card" href="[^"]+">([\s\S]*?)<\/a>/g)]
  .map(m=>plain(m[1].match(/<h3>([^<]+)<\/h3>/)?.[1]||''));
 return {...row,courses,venue,mode:'in-person',minGrade:6,maxGrade:12,application};
}
// Check the two public application pages. Do not load the third-party forms,
// collect any personal details or send a city to the publisher.
function form(html){
 return !blocked.test(plain(html))&&/<script\b[^>]*src="https:\/\/[a-z\d]+\.caspio\.com\/dp\/[a-z\d]+\/emb"/i.test(html);
}
export async function honorsAcademies(places,read,now){
 const rules=await read(root+'robots.txt',65536,'robots');
 async function article(url){
  if(!robotsAllowed(rules,url))throw Error('unavailable');
  const html=await read(url,262144,'organizer');
  if(/<meta\b[^>]*(?:noindex|nosnippet|none["'])/i.test(html)||!html.includes('rel="canonical" href="'+url+'"'))throw Error('unavailable');
  const main=html.match(/<article\b[^>]*\bstatus-publish\b[^>]*>([\s\S]*?)<\/article>/i)?.[1];
  if(!main)throw Error('invalid-catalog');
  return main;
 }
 const rows=calendar(await article(index)),details=new Map();
 const groups=places.map(()=>({records:[],matched:0,reviewed:0,scanned:rows.length,complete:false}));
 let app;
 for(const [i,p] of places.entries()){
  const b=groups[i],local=rows.filter(row=>norm(row.country)===norm(p.country)&&norm(row.city)===norm(p.city));
  b.matched=local.length;
  if(local.length!==1)continue;
  const [row]=local;
  if(!row.open){b.complete=row.closed;continue;}
  if(!(Date.parse(row.start)>now)||!robotsAllowed(rules,row.url))continue;
  if(!details.has(row.url)){
   if(details.size>=4)continue;
   details.set(row.url,detail(await article(row.url),row));
  }
  b.reviewed++;
  const record=details.get(row.url);
  if(!record||!academy.convert(record,b,p,now))continue;
  if(!app){
   app=await article(application);
   if(!form(app)||!plain(app).includes('Please use your Student ID and Google Chrome Browser to apply:')||
      !app.includes('href="'+newId+'"')||!app.includes('href="'+index+'"'))throw Error('invalid-catalog');
   const signup=await article(newId);
   if(!form(signup)||!plain(signup).includes('New Student ID'))throw Error('invalid-catalog');
  }
  if(plain(app).includes('Application Form Honors Academies '+row.start.slice(0,4)))b.records.push(record);
 }
 return groups;
}
