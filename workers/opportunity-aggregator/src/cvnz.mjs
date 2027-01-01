import {robotsAllowed} from './policy.mjs';
import publication from '../../../pb_hooks/cvnz.js';

const root='https://cvnz.volunteerportal.co.nz/';
const restricted=/<meta\b(?=[^>]*\bname\s*=\s*["']?(?:robots|majormapbot)\b)[^>]*\b(?:noindex|nosnippet|none)\b/i;
const stopped=/\b(?:closed(?![- ]toe)|cancelled|canceled|waitlist|waiting list|fully booked|sold out|registration (?:ends|opens|closes)|register by|deadline|postponed|invitation only|members only|adults|minimum age|overnight|virtual|online|remote|employees only)\b/i;
const parent='Volunteers aged 14 and under must be accompanied by a parent or legal guardian, who is responsible for their direct supervision throughout the event.';
// The nursery includes a cancellation courtesy note even when registration
// is open. Never accept an actual waitlist, missing or zero capacity.
const courtesy='if you are unable to make it, please contact us as there may be people on the waiting list.';
function html(s){
 if(restricted.test(s))throw Error('invalid-catalog');
 return s.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi,' ').replace(/\s+/g,' ');
}
function plain(s=''){
 return s.replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();
}
function candidate(block){
 const titleLink=block.match(/<a href="(\/Web\/Events\/Event_Display\.aspx\?EventKey=[A-Z0-9]{3,30})" class="title">([^<]+)<\/a>/);
 if(!titleLink||!block.includes('href="'+titleLink[1]+'" class="TextButton PrimaryButton">Register now</a>'))return;
 const title=plain(titleLink[2]),city=plain(block.match(/<span class="city">([^<]+)</)?.[1]);
 const listDate=block.match(/<span class="date showMDY">(\d{2}\/\d{2}\/\d{2})</)?.[1];
 const kind=publication.project(title,city);
 if(!listDate||!kind||stopped.test(plain(block)))return;
 return {url:root.slice(0,-1)+titleLink[1],title,city,listDate,kind};
}
function dateRange(when,doc){
 const m=when.match(/^(\d{1,2})\/(\d\d)\/(\d{4}) (\d{1,2}):(\d\d) (AM|PM) - (\d{1,2}):(\d\d) (AM|PM) New Zealand (Daylight|Standard) Time$/);
 const calendar=doc.match(/ciEventDisplay_AddToGoogleCalendar" href="https:\/\/www\.google\.com\/calendar\/render\?[^"]*?&amp;dates=(\d{8}T\d{6}Z)\/(\d{8}T\d{6}Z)&amp;/);
 if(!m||!calendar)return;
 const date=m[3]+'-'+m[2]+'-'+m[1].padStart(2,'0');
 const local=i=>{
  if(+m[i]<1||+m[i]>12||+m[i+1]>59)return;
  const hour=+m[i]%12+(m[i+2]==='PM'?12:0);
  const stamp=date+'T'+String(hour).padStart(2,'0')+':'+m[i+1]+':00'+(m[10]==='Daylight'?'+13:00':'+12:00');
  if(Number.isFinite(Date.parse(stamp))&&new Date(stamp).toISOString().replace(/[-:]|\.000/g,'')===calendar[i===4?1:2])return stamp;
 };
 const start=local(4),end=local(7);
 if(start&&end)return {start,end};
}
function detail(card,doc){
 const field=id=>plain(doc.match(new RegExp('ciEventDisplay_'+id+'"[^>]*>([^]*?)</span>'))?.[1]);
 const address=field('AddressData'),detailCity=card.city.toUpperCase();
 // A city without the country, or a different town followed by a regional
 // postal label, is insufficient evidence. A street must include a number.
 if(!publication.addressMatches(address,detailCity))return;
 const remaining=field('SingleAvailabilityValue').match(/^([1-9]\d{0,3}) spots? left$/);
 const times=dateRange(field('WhenData'),doc);
 if(!remaining||!times||field('TitleText')!==card.title||!plain(doc).includes('Create a new account'))return;
 const body=plain(doc.split('ciEventDisplay_DescriptionData"')[1]?.split('ciEventDisplay_ContactLocationAreaDiv"')[0]);
 const event=plain(doc.split('ciEventDisplay_TitleText"')[1]?.split('ciEventDisplay_AddToCalendarSection"')[0]);
 if(!body||!event||stopped.test(event.replace(courtesy,''))||/\b(?:aged|younger|older|guardian|under \d+|over \d+|must be|only open|restricted|fee)\b/i.test(body.replace(parent,'')))return;
 const active={
  trees:/\b(?:native trees|native plants|plant rescue)\b/i.test(body)&&/\b(?:weeds|plant rescue)\b/i.test(body),
  nursery:body.includes('repotting seedlings, weeding pots')&&body.includes('If you have your own gloves please bring them along, as well as a water bottle and sunhat.'),
  weeds:body.includes('identify native plants and invasive weeds')&&body.includes('controlling invasive species'),
  parks:body.includes('Connecting People with Parks')&&body.includes('Depending on the time of year')
 };
 if(!active[card.kind])return;
 const packedLunch=body.includes('bring a packed lunch and a full water bottle')&&body.includes('long sleeved clothing')&&body.includes('a hat, waterproof jacket and sturdy, covered footwear');
 if(!packedLunch&&body.includes('packed lunch'))return;
 return {...card,...times,address,detailCity,country:'New Zealand',register:true,remaining:+remaining[1],
  parent14:body.includes(parent),group5:/group of 5 or more/i.test(body),packedLunch,activity:true};
}
export async function cvnz(places,read,now){
 const rules=await read(root+'robots.txt',65536,'robots');
 if(!robotsAllowed(rules,root))throw Error('invalid-catalog');
 const doc=html(await read(root,262144,'organizer'));
 const intro=plain(doc.split('<div class="eventList">')[0]);
 const blocks=doc.split('<div class="eventList">').slice(1);
 if(!blocks.length||!intro.includes('Volunteer with CVNZ!')||
    !intro.includes('We regularly work with students, professionals, international visitors, retirees, schools and corporate groups.')||
    !intro.includes('need any special skills or experience, just a reasonable level of health and fitness.'))throw Error('invalid-catalog');
 const groups=places.map(()=>({records:[],matched:0,scanned:blocks.length,reviewed:0,checked:now,complete:false,students:true,fitness:true}));
 // Read only the public directory and up to 20 public details. No paging
 // postbacks, account requests, third-party calendars or registration data.
 const seen=new Set();
 for(const block of blocks.slice(0,20)){
  const card=candidate(block.split('</td>')[0]);
  if(!card||!robotsAllowed(rules,card.url))continue;
  const i=places.findIndex(p=>p.country?.toLowerCase()==='new zealand'&&p.city?.toLowerCase()===card.city.toLowerCase());
  if(i<0)continue;
  const b=groups[i];b.matched++;
  if(b.records.some(r=>r.kind===card.kind)||seen.has(card.url))continue;
  seen.add(card.url);b.reviewed++;
  const row=detail(card,html(await read(card.url,196608,'organizer')));
  if(publication.convert(row,b,places[i],now))b.records.push(row);
 }
 return groups;
}
