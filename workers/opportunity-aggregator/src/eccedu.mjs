import {robotsAllowed} from './policy.mjs';
import admissions from '../../../pb_hooks/eccedu.js';
const {root,programs}=admissions;
const closed=/\b(?:applications? (?:are |is )?(?:closed|not open|paused)|applications? open (?:in|on)|fully booked|sold out|waitlist only|online only|cancelled|canceled|postponed|no longer accepting|not accepting applications|no places remaining|invitation only)\b/i;
const text=html=>html.replace(/<(script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]+>/g,' ')
 .replace(/&amp;/g,'&').replace(/&#39;|&apos;/g,"'").replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
function date(label){
 const t=Date.parse(label+' UTC');
 return t&&new Date(t).toLocaleDateString('en-GB',{dateStyle:'long',timeZone:'UTC'})===label?t:0;
}
const key=s=>s.replace(/ & /g,' and ').toLowerCase();
export async function eccedu(places,read,now){
 const rules=await read(root+'robots.txt',65536,'robots');
 async function page(url){
  if(!robotsAllowed(rules,url))throw Error('unavailable');
  const html=await read(url,196608,'organizer');
  if(/<meta\b[^>]*(?:noindex|nosnippet|none["'])/i.test(html))throw Error('unavailable');
  return html;
 }
 const list=await page(root+'programs'),catalog=text(list);
 const result=places.map(()=>({scanned:0,matched:0,reviewed:0,records:[],complete:true}));
 const terms=text(await page(root+'faq')),support=text(await page(root+'scholarships'));
 if(!terms.includes('Who can apply? University students and recent graduates.')||
    !terms.includes('Pre-University program is open to high-school students aged 16 and over')||
    !terms.includes('B2-level English')||!support.includes('one full scholarship per program')||
    !support.includes('motivation, goals and need')||!support.includes('Up to 50% of tuition covered')||
    !support.includes('In your motivation letter, say you are applying for a scholarship')||
    closed.test(catalog+' '+support))throw Error('invalid-catalog');
 for(const [slug,name] of Object.entries(programs)){
  const path='programs/'+slug,url=root+path,application=root+'apply?program='+slug;
  if(!list.includes('href="/'+path+'"'))continue;
  for(const b of result)b.scanned++;
  const html=await page(url),body=text(html);
  const headline=text(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]||'');
  const group=body.match(/\bLocation ([A-Za-zÀ-ž .'-]{2,65}), Czech Republic Dates (\d{1,2} [A-Za-z]+) – (\d{1,2} [A-Za-z]+) (20\d\d) (?:Lectures: \d{1,2} – \d{1,2} [A-Za-z]+ 20\d\d )?Apply by (\d{1,2} [A-Za-z]+ 20\d\d) Format 2 weeks of lectures · (\d+) weeks internship Tuition from €([\d,]+)/);
  if(!group||headline!==name)continue;
  const [,city,from,to,year,cutoff,weeks,amount]=group;
  const i=places.findIndex(p=>p.country==='Czechia'&&p.city.toLowerCase()===city.toLowerCase());
  if(i<0)continue;
  const b=result[i],school=slug==='pre-university';b.matched++;
  const full=body.match(/Full program €([\d,]+)/)?.[1];
  if(!full||closed.test(body)||!catalog.includes(city+' '+year+' '+from+' – '+to+' '+year)||
     !body.includes('field trips and company visits')||
     !catalog.includes('Apply by '+cutoff+' Price from €'+amount)||!body.includes('Lectures only €'+amount)||
     !body.includes('rolling basis until '+cutoff)||
     !body.includes('A non-refundable €300 deposit')||!body.includes('30-minute online entry interview')||
     !body.includes('B2-level English')||!body.includes('one full scholarship')||!body.includes('up to 50% of tuition')||
     !html.includes('href="/apply?program='+slug+'"'))continue;
  if(school?(weeks!=='0'||!body.includes('High-school students, aged 16 and above')||
     !body.includes('supervised accommodation in '+city)||!body.includes('does not include an internship placement')||
     !body.includes('optional job shadowing')):weeks!=='4'||!body.includes('guaranteed four-week internship'))continue;
  const deadline=date(cutoff);
  if(deadline<=now)continue;
  const signup=await page(application);b.reviewed++;
  const form=signup.match(/<form\b[^>]*action="\/api\/form\/apply"[^>]*>([\s\S]*?)<\/form>/i)?.[1];
  if(!form||closed.test(text(signup))||!/<button type="submit"[^>]*>[\s\S]*?Submit application/i.test(form)||
     /<button\b[^>]*\bdisabled\b/i.test(form)||!text(form).includes('CV in English')||!text(form).includes('PDF or Word')||
     !text(form).includes('Letter of motivation')||!text(signup).includes('Scholarships available'))continue;
  const options=[...form.matchAll(/<option\b([^>]*)>([^<]+)<\/option>/gi)].filter(m=>!/\bdisabled\b/.test(m[1])).map(m=>key(text(m[2])));
  if(!options.some(s=>s===key(name)||s.startsWith(key(name)+' or '))||!options.includes('lectures'))continue;
  const row={slug,url,name,application,city,country:'Czechia',open:true,scholarships:true,inPerson:true,
   english:'B2',audience:school?'school16':'university',start:date(from+' '+year),end:date(to+' '+year),
   deadline,fee:Number(amount.replace(/,/g,'')),full:Number(full.replace(/,/g,''))};
  if(admissions.convert(row,b,places[i],now))b.records.push(row);
 }
 return result;
}
