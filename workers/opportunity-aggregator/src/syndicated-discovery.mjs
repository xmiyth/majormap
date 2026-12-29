import {boundedText,publicUrl,robotsAllowed,robotsCrawlDelay} from './policy.mjs';
import {decode} from './extract.mjs';
import syndicated from '../../../pb_hooks/syndicated-events.js';
const agent='MajorMapBot/1.0 (https://majormap.duckdns.org)';
export const plain=s=>decode(String(s || '').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').trim();
async function read(url,max=65536){const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{'User-Agent':agent}});if(!r.ok){await r.body?.cancel();throw Error('syndication-http-'+r.status);}return boundedText(r,max);}
async function readRobots(url){const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{'User-Agent':agent}});if(r.status===404){await r.body?.cancel();return '';}if(!r.ok){await r.body?.cancel();throw Error('robots-unavailable');}return boundedText(r,16384);}
function nodes(html){const all=[];const walk=x=>{if(Array.isArray(x))x.forEach(walk);else if(x&&typeof x==='object'){all.push(x);Object.values(x).filter(v=>v&&typeof v==='object').forEach(walk);}};for(const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){try{walk(JSON.parse(m[1]));}catch{}}return all;}
function contains(text,words){return words.filter(Boolean).some(w=>text.normalize('NFKC').toLowerCase().includes(w.normalize('NFKC').toLowerCase()));}
export function applicationForm(html){return [...html.matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/gi)].some(m=>!/\bdisabled\b/i.test(m[0])&&/участи[ея]\s+в\s+конкурс|apply for|register for|register your team/i.test(plain(html.slice(Math.max(0,m.index-5000),m.index)).slice(-400)+' '+plain(m[0])));}
export function registrationLink(html,base,start,now=Date.now()){
 const text=plain(html),year=String(start||'').slice(0,4),months=['january','february','march','april','may','june','july','august','september','october','november','december'];
 if(!/^\d{4}$/.test(year)||!text.includes(year))return null;
 const m=text.match(/(?:registration closes|open until)\s+(\d{1,2})\s+([a-z]+)/i),month=m?months.indexOf(m[2].toLowerCase()):-1;
 if(month<0)return null;
 // The source must print the edition year. Midnight is conservative for date-only deadlines.
 const date=new Date(Date.UTC(Number(year),month,Number(m[1]))),deadline=date.toISOString();
 if(date.getUTCMonth()!==month || date.getUTCDate()!==Number(m[1]) || date.getTime()<=now || date.getTime()>Date.parse(start))return null;
 for(const link of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){
  if(!/^register(?: your team)?$/i.test(plain(link[2])))continue;
  const url=publicUrl(new URL(decode(link[1]),base).href);
  if(url&&new URL(url).origin===new URL(base).origin&&/^\/register\/?$/.test(new URL(url).pathname))return {url,deadline};
 }
 return null;
}
export function atomEntries(xml,place,plan,now=Date.now()){
 const records=[],group=plain(xml.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1]);
 for(const m of xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/g)){
  const entry=m[1],title=plain(entry.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1]);
  const text=plain(decode(entry.match(/<summary[^>]*>([\s\S]*?)<\/summary>/)?.[1] || ''));
  const url=publicUrl(decode(entry.match(/<id[^>]*>([^<]+)<\/id>/)?.[1] || ''));
  const dates=text.match(/開催日時:\s*(\d{4})\/(\d\d)\/(\d\d)\s+(\d\d:\d\d)\s*[～〜]\s*(?:(\d{4})\/(\d\d)\/(\d\d)\s+)?(\d\d:\d\d)/);
  const venue=text.match(/開催場所:\s*([^]+?)(?=\s{1}(?:https?:|この|今回|#|【|参加|開催概要)|$)/)?.[1]?.slice(0,180) || '';
  if(!dates||!url||!contains(venue,[place.city,plan.city,plan.cityEnglish])||plan.countryCode!=='JP')continue;
  const start=`${dates[1]}-${dates[2]}-${dates[3]}T${dates[4]}:00+09:00`,end=`${dates[5]||dates[1]}-${dates[6]||dates[2]}-${dates[7]||dates[3]}T${dates[8]}:00+09:00`;
  if(Date.parse(start)<=now||Date.parse(end)<Date.parse(start)||!/学生|初心者歓迎|初心者・学生/.test(title+' '+text)||!/開発|プログラミング|ハッカソン|ハンズオン|workshop/i.test(title))continue;
  if(/募集終了|受付終了|開催中止|中止にな/.test(text))continue;
  records.push({provider:'connpass-atom',url,title,organizer:group.replace(/グループの新着イベント$/,''),description:text.slice(0,600),eligibility:(title+' '+text).match(/[^。.!?]{0,100}(?:学生|初心者歓迎)[^。.!?]{0,120}/)?.[0] || '',start,end,venue,category:/ハッカソン/.test(title)?'Hackathons':'Workshops',mode:'in-person',cost:'unknown',costDetails:'Check current ticket prices and availability with the organizer.',sourceUrl:publicUrl(xml.match(/<id[^>]*>([^<]+)<\/id>/)?.[1] || '')});
 }
 return records;
}
export function calendarEntry(ics,place,plan,id,now=Date.now()){
 if(plan.countryCode!=='JP'||!/^\d+$/.test(id)||!ics.startsWith('BEGIN:VCALENDAR'))return null;
 const events=ics.replace(/\r?\n[ \t]/g,'').match(/BEGIN:VEVENT\r?\n([\s\S]*?)\r?\nEND:VEVENT/g);
 if(events?.length!==1)return null;
 const fields={};
 for(const line of events[0].split(/\r?\n/)){
  const colon=line.indexOf(':');if(colon<0)continue;
  const key=line.slice(0,colon);fields[key]=line.slice(colon+1).replace(/\\([nN,;\\])/g,(_,c)=>/[nN]/.test(c)?'\n':c);
 }
 const url=publicUrl(fields.URL),title=plain(fields.SUMMARY),text=plain(fields.DESCRIPTION),venue=plain(fields.LOCATION);
 if(!url||!new RegExp('^https://(?:[a-z0-9-]+\\.)?connpass\\.com/event/'+id+'/$').test(url))return null;
 const date=v=>/^\d{8}T\d{6}Z$/.test(v||'')?v.replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/,'$1-$2-$3T$4:$5:$6Z'):'';
 const start=date(fields.DTSTART),end=date(fields.DTEND);
 if(!start||!end||!Number.isFinite(Date.parse(start))||!Number.isFinite(Date.parse(end))||Date.parse(start)<=now||Date.parse(end)<Date.parse(start))return null;
 const city=place.city || syndicated.calendarCity(venue);
 if(!city || place.city&&!contains(venue,[place.city,plan.city,plan.cityEnglish])||/オンライン|場所未定|未定|online/i.test(venue))return null;
 if(fields.STATUS==='CANCELLED'||/募集終了|受付終了|開催中止|中止にな/.test(text))return null;
 // Require an audience statement, not a speaker bio or an incidental student mention.
 const eligible=text.match(/[^。.!?]{0,70}(?:学生[^。.!?]{0,35}(?:歓迎|参加|対象)|初心者[^。.!?]{0,25}(?:歓迎|参加|対象)|初学者から年齢[^。.!?]{0,60}|小中学生[^。.!?]{0,35}(?:対象|参加))[^。.!?]{0,100}/)?.[0]?.trim();
 if(!eligible||!/開発|プログラミング|ハッカソン|ハンズオン|workshop|コード|Code|Python|CoderDojo/i.test(title)||!/参加|申込|申し込|登録/.test(text))return null;
 const group=new URL(url).hostname.replace(/\.connpass\.com$/,'');
 return {provider:'connpass-calendar',url,sourceUrl:'https://connpass.com/event/'+id+'.ics',title,city,organizer:group==='connpass.com'?'Event organizer on connpass':group+' (connpass group)',description:text.slice(0,600),eligibility:eligible,start,end,venue,category:/ハッカソン/.test(title)?'Hackathons':'Workshops',mode:'in-person',cost:'unknown',costDetails:'Check the organizer for ticket prices, required tools and remaining places.'};
}
// Provider-level syndication permissions, not country/location allowlists.
// Search URLs are used only in memory; every retained field comes from a fresh publisher response.
export async function syndicatedDiscovery(urls,place,plan,{directory=true}={}){
 const records=[],diagnostics=[];
 // Group /ja.atom is disallowed by current robots. Event calendar exports on
 // the main host are explicitly allowed; result URLs only select an export.
 const ids=[...new Set(urls.map(u=>u.match(/^https:\/\/(?:[a-z0-9-]+\.)?connpass\.com\/event\/(\d+)(?:\/|$)/)?.[1]).filter(Boolean))].slice(0,8);
 if(ids.length && plan.countryCode==='JP'){try{
   const rules=await read('https://connpass.com/robots.txt',16384),delay=Math.max(5,robotsCrawlDelay(rules));
   for(const id of ids){
    const calendar='https://connpass.com/event/'+id+'.ics';
    if(delay>10||!robotsAllowed(rules,calendar,delay)){diagnostics.push('connpass-calendar-robots-denied');break;}
    await new Promise(resolve=>setTimeout(resolve,delay*1000+100));
    try{const row=calendarEntry(await read(calendar),place,plan,id);if(row)records.push(row);diagnostics.push(row?'connpass-calendar-accepted':'connpass-calendar-no-match');}
    catch{diagnostics.push('connpass-calendar-unavailable');}
    if(records.length>=8)break;
   }
 }catch{diagnostics.push('connpass-robots-unavailable');}}
 if(directory && records.length<8){try{
  const permission=await read('https://www.stavleak.com/ai.txt',16384);
  if(!permission.includes('Automated assistants may retrieve, index, summarize, and cite pages'))return {records,diagnostics};
  const rules=await read('https://www.stavleak.com/robots.txt',16384);
  const search='https://www.stavleak.com/ru/hackathons/'+(plan.cityEnglish || place.city).toLowerCase().replace(/\s+/g,'-');
  if(!robotsAllowed(rules,search))return {records,diagnostics};
  const listing=await read(search,1048576).catch(()=>read('https://www.stavleak.com/ru/hackathons?search='+encodeURIComponent(plan.city || plan.country),1048576));
  // Each candidate may need a publisher page, robots, an organizer page
  // and a registration form. Leave room for the city feeds and completion.
  const candidates=nodes(listing).filter(n=>n['@type']==='ListItem'&&n.url&&/^https:\/\/[a-z0-9-]+\.stavleak\.com\/(ru|en|kk)$/.test(n.url)).slice(0,2);
  for(const candidate of candidates){
   if(!robotsAllowed(rules,candidate.url))continue;
   const html=await read(candidate.url,1048576),event=nodes(html).find(n=>n['@type']==='Event');if(!event)continue;
   if(/<meta[^>]*\bcontent=["'][^"']*noindex/i.test(html))continue;
   const body=plain(html),location=JSON.stringify(event.location || {});
   const translatedCountry=new Intl.DisplayNames([(event.inLanguage || 'en').split('-')[0]],{type:'region'}).of(plan.countryCode);
   if((place.city&&!contains(location,[place.city,plan.city,plan.cityEnglish])) || !contains(location,[place.country,plan.country,translatedCountry]))continue;
   if(!/EventScheduled$/.test(event.eventStatus || '') || !/Offline|Mixed/.test(event.eventAttendanceMode || '') || Date.parse(event.endDate)<=Date.now())continue;
   let registration=publicUrl(event.potentialAction?.target);if(!registration||!/школьни[кц]|студент|обучающ|student/i.test(body))continue;
   // Independently check the organizer, not a search snippet or the directory's "ongoing" badge.
   const robots=await readRobots(new URL('/robots.txt',registration).href).catch(()=>null);
   if(robots===null)continue;
   if(!robotsAllowed(robots,registration))continue;
   let official=await read(registration,1048576),deadline='';
   if(!applicationForm(official)){
    const linked=registrationLink(official,registration,event.startDate);
    if(!linked||!robotsAllowed(robots,linked.url)){diagnostics.push('stavleak-no-open-application');continue;}
    official=await read(linked.url,1048576);registration=linked.url;deadline=linked.deadline;
   }
   if(!applicationForm(official)||/при[её]м заявок заверш[её]н|регистрация закрыта|registration closed|applications closed/i.test(plain(official)))continue;
   const canonical=publicUrl(event.url);if(!canonical)continue;
   records.push({provider:'stavleak-public',url:registration,sourceUrl:canonical,title:event.name,organizer:event.organizer?.name,description:event.description,eligibility:body.match(/[^.!?]{0,80}(?:К участию приглашают|рассчитан на|для школьни[кц]|Участвовать могут)[^.!?]{0,350}/)?.[0] || '',start:event.startDate,end:event.endDate,deadline,city:plain((Array.isArray(event.location)?event.location.find(l=>l['@type']==='Place'):event.location)?.address?.addressLocality),venue:plain(Array.isArray(event.location)?event.location.find(l=>l['@type']==='Place')?.name:event.location?.name),category:'Competitions',mode:/Mixed/.test(event.eventAttendanceMode)?'mixed':'in-person',cost:'unknown',costDetails:'Confirm current costs with the organizer.',organizerChecked:true});
   if(records.length>=8)break;
  }
  diagnostics.push('stavleak-public-checked');
 }catch{diagnostics.push('stavleak-public-unavailable');}}
 return {records,diagnostics};
}
