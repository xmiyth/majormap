import {robotsAllowed} from './policy.mjs';
import booking from '../../../pb_hooks/ylaa.js';
const base='https://www.ylaaus.com',index=base+'/sylc',title='Secondary Youth Leadership Conference';
const blocked=/<meta\b(?=[^>]*\bname\s*=\s*["']?(?:robots|majormapbot)\b)[^>]*\b(?:noindex|nosnippet|none)\b/i;
const closed=/\b(?:waitlist|sold out|at capacity|fully booked|closed|cancelled|canceled|postponed|coming soon|venue tba|on hold|registration opens)\b/i;
const invalid=()=>{throw Error('invalid-catalog');};
const plain=s=>s.replace(/<!--[^]*?-->/g,'').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
function catalog(html){
 if(blocked.test(html))invalid();
 const source=html.match(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i);
 if(!source)invalid();
 const schema=JSON.parse(source[1]),events=schema['@graph'];
 if(schema['@context']!=='https://schema.org'||!Array.isArray(events)||!events.length||
    !events.every(e=>e?.['@type']==='Event'&&e.organizer?.name==='Youth Leadership Academy Australia'&&e.organizer.url===base)||
    new Set(events.map(e=>e.url)).size!==events.length)invalid();
 return events;
}
function candidate(e,html,now){
 const address=e.location?.address,o=e.offers,date=e.startDate,url=e.url;
 if(!/^20\d\d-\d\d-\d\d$/.test(date)||!(Date.parse(date)>now)||new Date(date).toISOString().slice(0,10)!==date||
    e.endDate!==date||e.eventStatus!=='https://schema.org/EventScheduled'||
    e.eventAttendanceMode!=='https://schema.org/OfflineEventAttendanceMode'||e.location?.['@type']!=='Place'||!e.location.name||
    address?.['@type']!=='PostalAddress'||address.addressCountry!=='AU'||!address.addressLocality||!address.streetAddress||
    !/^https:\/\/www\.ylaaus\.com\/sylc\/[a-z0-9-]{1,64}sylc$/.test(url)||
    o?.['@type']!=='Offer'||o.name!=='Student ticket'||o.priceCurrency!=='AUD'||o.url!==url||!(Date.parse(o.validFrom)<now)||
    !/^\d{1,4}(?:\.\d\d)?$/.test(o.price)||o.availability&&o.availability!=='https://schema.org/InStock'||
    o.validThrough||o.priceValidUntil||o.availabilityEnds||!/\bfor high school students\b/.test(e.description)||closed.test(e.description))return;
 const city=address.addressLocality,venue=e.location.name;
 const day=new Date(date).toLocaleDateString('en-AU',{dateStyle:'full',timeZone:'UTC'});
 const items=html.split('<div role="listitem" class="collection-item w-dyn-item">').slice(1).map(s=>s.split('</a>')[0]);
 const listing=items.filter(s=>s.includes('href="'+url.slice(base.length)+'"'));
 if(listing.length!==1||e.name!==title+' '+city+' '+date.slice(0,4))return;
 const visible=listing[0].replace(/<div class="text-color-body-text w-condition-invisible">Venue TBA<\/div>/g,'');
 if(/\b(?:hidden|disabled|w-condition-invisible)\b/i.test(visible)||plain(visible)!==[city,day,venue,'Register Now'].join(' '))return;
 return {city,venue,url,day,date,street:address.streetAddress,country:address.addressCountry,
  code:url.split('/').pop().toUpperCase(),region:address.addressRegion+' '+address.postalCode,student:+o.price,
  currency:o.priceCurrency,validFrom:o.validFrom,inPerson:true,scheduled:true,studentOffer:true};
}
// Resolve the published local hours only for an exact IANA time zone match.
function hours(row,time){
 const h=/^(1[0-2]|[1-9]):([0-5]\d)(am|pm)$/.exec(time);
 if(!h)return;
 const local=String(+h[1]%12+(h[3]==='pm'?12:0)).padStart(2,'0')+':'+h[2];
 try{
  const tz=new Intl.DateTimeFormat('en-GB',{timeZone:'Australia/'+row.city.replace(/ /g,'_'),timeZoneName:'longOffset',hour:'2-digit',minute:'2-digit'});
  const offset=tz.formatToParts(new Date(row.date)).find(p=>p.type==='timeZoneName').value.slice(3);
  const stamp=row.date+'T'+local+':00'+offset;
  if(tz.format(new Date(stamp)).startsWith(local))return stamp;
 }catch{}
}
function orderForm(html,r,kind,teacher){
 // Only compare fields on the public page. Never save a form action,
 // follow it, submit a form or read any registration records.
 const forms=[...html.matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/gi)].map(m=>m[0])
  .filter(s=>s.includes('data-name="SYLC '+kind+' Request"'));
 if(forms.length!==1)return false;
 const form=forms[0],text=plain(form);
 return !/\b(?:disabled|inert|w-condition-invisible|readonly)\b/i.test(form)&&!closed.test(text)&&
  /<form\b[^>]*\baction="https:\/\/[^"]+"[^>]*>/i.test(form)&&
  form.includes('name="Event Code" value="'+r.code+'"')&&form.includes('name="Event Date Human" value="'+r.day+'"')&&
  /<input\b[^>]*name="QuantityStudentTicket"[^>]*type="number"[^>]*required/i.test(form)&&
  /<input\b[^>]*name="QuantityAdultTicket"[^>]*type="number"[^>]*required/i.test(form)&&
  /<input\b[^>]*type="submit"[^>]*value="Place Order"/i.test(form)&&
  text.includes('Student Individual Ticket $'+r.student+' per person')&&text.includes('Adult/Teacher Individual Ticket $'+teacher+' per person')&&
  text.includes('obtained all necessary approvals')&&text.includes('within 14 days of ticket purchase to confirm your tickets');
}
function checked(page,r){
 if(blocked.test(page))return;
 const html=page.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
 const pricing=html.match(/<section id="NEW-Register-Section" class="sylc-pricing-1">([\s\S]*?)<\/section>/)?.[1];
 if(!pricing||/\b(?:disabled|hidden|inert|w-condition-invisible)\b/i.test(pricing)||
    !/<a href="#NEW-Register-Section"[^>]*>(?:<span[^>]*>)?Register Now/.test(html))return;
 const details=html.split('<section id="NEW-Register-Section"')[0],text=plain(details),price=plain(pricing);
 if(closed.test(text+' '+price)||!text.includes(r.city+' '+title)||!text.includes('DATE '+r.day+' VENUE '+r.venue+' COST $'+r.student+' per student')||
    !text.includes('students in Years 7 to 12')||!text.includes('From independent, Catholic and public schools.')||
    !plain(html).includes('arranges transport, supervision')||!price.includes('Register Your School.')||
    !price.includes('PER STUDENT $'+r.student+' ')||!price.includes('PAY WITH INVOICE PAY WITH CARD'))return;
 const teacher=Number(price.match(/PER ACCOMPANYING TEACHER \$(\d+) /)?.[1]);
 const address=details.match(/<h3 class="sdet-cardtitle">Venue<\/h3><p class="sdet-cardmain">([^<]+)<\/p><p class="sdet-cardsub">([^<]+)<\/p>/);
 const slots=text.match(/\b(\d+:\d\d[ap]m) Doors open (\d+:\d\d[ap]m) Conference starts (\d+:\d\d[ap]m) Finish\b/);
 if(!slots||!address||plain(address[1])!==r.venue||!teacher||!orderForm(html,r,'Invoice',teacher)||!orderForm(html,r,'Card',teacher))return;
 const start=hours(r,slots[2]),end=hours(r,slots[3]);
 if(!(Date.parse(hours(r,slots[1]))<Date.parse(start)&&Date.parse(start)<Date.parse(end)))return;
 return {...r,address:plain(address[2]),teacher,doors:slots[1],start,end,schoolBooking:true,years:'7-12'};
}
export async function ylaa(places,read,now){
 const rules=await read(base+'/robots.txt',65536,'robots');
 if(!robotsAllowed(rules,index))invalid();
 const html=await read(index,262144,'organizer'),events=catalog(html);
 const groups=places.map(()=>({scanned:events.length,checked:now,matched:0,reviewed:0,complete:false,records:[]}));
 let visits=0;
 for(const event of events){
  const row=candidate(event,html,now);
  if(!row||visits>=8||!robotsAllowed(rules,row.url))continue;
  const ix=places.findIndex(p=>p.country?.toLowerCase()==='australia'&&p.city?.toLowerCase()===row.city.toLowerCase());
  if(ix<0)continue;
  const b=groups[ix];b.matched++;b.reviewed++;visits++;
  const result=checked(await read(row.url,262144,'organizer'),row);
  if(booking.convert(result,b,places[ix],now))b.records.push(result);
 }
 return groups;
}
