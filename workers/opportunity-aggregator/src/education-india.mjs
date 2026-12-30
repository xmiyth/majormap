import {publicUrl,robotsAllowed} from './policy.mjs';
import education from '../../../pb_hooks/education-india.js';
const root='https://educationusa.in/';
const blocked=/<meta\b[^>]*\b(?:noindex|nosnippet|none["'])/i;
const closed=/\b(?:sold out|fully booked|closed|cancelled|canceled|postponed|waitlist|invitation only|deadline|registration (?:has |is |will )?(?:ended|ends|opens|closes|not open|full)|register by|not open|no longer accepting)\b/i;
function plain(s=''){
 return s.replace(/<[^>]*>/g,' ').replace(/&(?:amp|#0*38);/gi,'&').replace(/&(?:nbsp|#160);/gi,' ')
  .replace(/&#(?:39|8217);/g,"'").replace(/&(?:ndash|#8211);/gi,'–').replace(/\s+/g,' ').trim();
}
function schedule(date,time){
 const d=/^(?:(\w+),\s*)?([A-Za-z]+) (\d{1,2}), (20\d\d)$/.exec(date);
 const t=/^(\d{1,2}):([0-5]\d)\s*(?:([ap])\.?m\.?)?\s*[–-]\s*(\d{1,2}):([0-5]\d)\s*([ap])\.?m\.? IST$/i.exec(time);
 if(!d||!t||+t[1]<1||+t[1]>12||+t[4]<1||+t[4]>12)return;
 const month='January February March April May June July August September October November December'.split(' ').indexOf(d[2]);
 const day=new Date(Date.UTC(+d[4],month,+d[3]));
 if(month<0||day.getUTCMonth()!==month||d[1]&&d[1]!=='Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ')[day.getUTCDay()])return;
 const at=(h,m,a)=>day.toISOString().slice(0,10)+'T'+String(+h%12+(a.toLowerCase()==='p'?12:0)).padStart(2,'0')+':'+m+':00+05:30';
 return {start:at(t[1],t[2],t[3]||t[6]),end:at(t[4],t[5],t[6])};
}
function facts(body,city){
 const lines=body.replace(/<(?:br\s*\/?|\/p)>/gi,'\n').split('\n').map(s=>plain(s).replace(/^[^a-z0-9]+/i,''));
 const value=key=>{
  const found=lines.filter(s=>s.startsWith(key+':'));
  return found.length===1?found[0].slice(key.length+1).trim():'';
 };
 const text=plain(body);
 if(closed.test(text)||
    !/\bprior registration (?:is )?required\b/i.test(text)||!/^in[- ]person$/i.test(value('Mode')))return;
 const audience=value('Audience'),link=value('Register here')||value('Register');
 const studentGroup=audience.match(/^((?:high school |undergraduate |graduate )?students)(?:[.,]|$)/i)?.[1].toLowerCase();
 if(!studentGroup||/\b(?:except|only|not|excluding)\b/i.test(audience)||
    /\b(?:no students|students (?:are )?(?:not eligible|ineligible|excluded)|not (?:open|available) to students)\b/i.test(text)||!publicUrl(link))return;
 const when=schedule(value('Date'),value('Time')),venue=value('Venue').replace(/\s+[–-]?\s*\d{5,6}$/,'');
 if(!when||venue.split(',').pop().trim()!==city)return;
 return {...when,venue,link,mode:'in-person',students:true,studentGroup,
  free:/\b(?:free (?:in-person session|admission|entry)|no registration fee)\b/i.test(text)};
}
function verified(detail,row,expected){
 if(blocked.test(detail)||!detail.includes('<h2>')||plain(detail.match(/<h2>([^<]+)<\/h2>/)?.[1])!==row.title)return false;
 const section=detail.split('<h2>')[1].split('</section>')[0];
 if(closed.test(plain(section)))return false;
 const body=section.split('</h2>')[1]?.split(/<div class="row">/)[0];
 if(!body||JSON.stringify(facts(body,row.city))!==JSON.stringify(expected))return false;
 const location=plain(section.match(/<span>Location:<\/span>\s*<\/div>\s*<p>([^<]+)<\/p>/i)?.[1]);
 const button=section.match(/<a href="([^"]+)" class="register_now_link"[^>]*>Register Now<\/a>/i);
 return location===row.venue&&button?.[1]===expected.link&&!/\b(?:disabled|hidden)\b/i.test(button[0]);
}
export async function educationIndia(places,read,now){
 const groups=places.map(()=>({records:[],matched:0,reviewed:0,scanned:0,complete:false}));
 const rules=await read(root+'robots.txt',65536,'robots'),directory=root+'events/';
 if(!robotsAllowed(rules,directory))throw Error('invalid-catalog');
 const home=await read(directory,196608,'organizer');
 const select=home.match(/<select\b[^>]*name="by_center"[^>]*>([\s\S]*?)<\/select>/)?.[1];
 if(!select||blocked.test(home))throw Error('invalid-catalog');
 // Use only center names published by the directory. The root events feed
 // does not syndicate the per-center calendar. Never post a search or follow
 // a registration redirect. 2 shared + 6 archive/feed pairs + 6 confirmations.
 const centers=new Set([...select.matchAll(/<option value="\d+"[^>]*>([A-Za-z][A-Za-z ]{1,79})<\/option>/g)].map(m=>m[1]));
 const visited=new Set();
 let scanned=0,archives=0,checks=0;
 for(const city of centers){
  const index=places.findIndex(p=>p.country?.toLowerCase()==='india'&&p.city?.toLowerCase()===city.toLowerCase());
  if(index<0||archives>=6)continue;
  const base=root+'eventcenter/'+city.toLowerCase().replace(/ /g,'-')+'/',feed=base+'feed/';
  if(!robotsAllowed(rules,base)||!robotsAllowed(rules,feed))continue;
  archives++;
  const archive=await read(base,262144,'organizer');
  if(blocked.test(archive)||!archive.match(/<link\b[^>]*>/gi)?.some(s=>s.includes('rel="alternate"')&&s.includes('type="application/rss+xml"')&&s.includes('href="'+feed+'"')))continue;
  const rss=await read(feed,262144,'rss');
  if(!rss.includes('<title>'+city+' Archives - EducationUSA India</title>')||!rss.includes('<link>'+base+'</link>')||
     !rss.includes('<language>en-US</language>')||!rss.trim().endsWith('</rss>'))throw Error('invalid-catalog');
  const b=groups[index];b.generated=Date.parse(rss.match(/<lastBuildDate>([^<]+)<\/lastBuildDate>/)?.[1]);
  if(!b.generated||b.generated>now)throw Error('invalid-catalog');
  for(const item of rss.matchAll(/<item>([\s\S]*?)<\/item>/g)){
   scanned++;
   const raw=item[1],url=raw.match(/<link>(https:\/\/educationusa\.in\/event\/[a-z0-9-]{1,140}\/)<\/link>/)?.[1];
   const body=raw.match(/<content:encoded><!\[CDATA\[([\s\S]*?)\]\]><\/content:encoded>/)?.[1];
   if(!url||!body||!robotsAllowed(rules,url))continue;
   const candidate=facts(body,city);if(!candidate)continue;
   b.matched++;
   const {venue,start,end,mode,students,studentGroup,free}=candidate;
   const row={venue,start,end,mode,students,studentGroup,free,city,country:'India',url,feed,title:plain(raw.match(/<title>([^<]+)<\/title>/)?.[1]),
    published:Date.parse(raw.match(/<pubDate>([^<]+)<\/pubDate>/)?.[1]),registrationOpen:true};
   if(checks>=6||visited.has(url)||!education.convert(row,b,places[index],now))continue;
   visited.add(url);checks++;b.reviewed++;
   const detail=await read(url,262144,'organizer');
   if(verified(detail,row,candidate))b.records.push(row);
  }
  b.records.sort((a,b)=>Date.parse(a.start)-Date.parse(b.start));
 }
 for(const b of groups)b.scanned=scanned;
 return groups;
}
