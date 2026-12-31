import {robotsAllowed} from './policy.mjs';
import publication from '../../../pb_hooks/cleanups.js';

const root='https://volunteercleanup.org/',listing=root+'event/en/events-lists',faq=root+'faqs/';
const stopped=/\b(?:sold out|fully booked|at capacity|registration (?:ends|closes|opens)|deadline|register by|closed(?![- ]toe)|cancelled|canceled|postponed|wait[ -]?list|invite only|members only|adults only|online|virtual|remote)\b/i;
const restricted=/<meta\b(?=[^>]*\bname\s*=\s*["']?(?:robots|majormapbot)\b)[^>]*\b(?:noindex|nosnippet|none)\b/i;
function html(text){
 if(restricted.test(text))throw Error('invalid-catalog');
 return text.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi,' ').replace(/\s+/g,' ');
}
function plain(text=''){
 return text.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
}
function* cards(body,page){
 const links=body.matchAll(/<a href="(https:\/\/volunteercleanup\.org\/event\/en\/[a-z0-9-]{1,150})" title="([^"]+)" class="event-title">(.{0,1400}?)View Details/g);
 for(const [,url,label,block] of links){
  const title=plain(label),remaining=block.match(/>(\d+) tickets? remaining out of (\d+)</);
  if(!remaining||+remaining[1]<1||+remaining[1]>+remaining[2]||!block.includes('>Upcoming</span>')||
    !block.includes('href="'+url+'"')||title!==plain(block.split('</a>')[0])||stopped.test(plain(block)))continue;
  const fields=[...block.matchAll(/<span class="d-none d-md-inline">([^<]+)<\/span>/g)];
  if(fields.length!==2)continue;
  const listAddress=plain(fields[1][1]),site=listAddress.match(/^([^,]+), ([^,]+), ([A-Z]{2}) (\d{5})$/);
  if(!site)continue;
  const [,street,city,state,zip]=site;
  yield {url,page,title,street,city,state,zip,country:'United States',remaining:+remaining[1],listAddress,when:fields[0][1]};
 }
}
function details(doc,card){
 const overview=plain(doc.match(/<div class="event-overview-body">(.+?)<\/div>/)?.[1]);
 const heading=plain(doc.match(/<h1 class="[^"]*event-detail-title">([^<]+)<\/h1>/)?.[1]);
 const org=plain(doc.match(/<h2 class="[^"]*organizer-org-heading">([^<]+)<\/h2>/)?.[1]);
 const facts=doc.split('id="event-cleanup-details-block"')[1]?.split('id="event-tickets-block"')[0];
 const form=doc.match(/<form id="event-ticket-checkout-form" action="https:\/\/volunteercleanup\.org\/event\/en\/land-checkout" method="post">(.+?)<\/form>/)?.[1];
 if(heading!==card.title||!org||!facts||!form||stopped.test(overview+' '+plain(facts)+' '+plain(form))||
    !/\b(?:cleanup|clean-up)\b/i.test(overview)||!/(?:remove|collect|pick up) (?:litter|debris|trash)/i.test(overview)||
    !/\bstudents\b/i.test(overview)||!/\bopen to all ages and experience levels[!.]/i.test(overview)||
    /\b(?:except|excluding|not eligible|limited to|no students|only|under \d+|aged? \d+|minimum age|must be|invitation)\b|\d+\+/i.test(overview))return;
 const field=k=>plain(facts.match(new RegExp('<b class="text-secondary">'+k+'</b> <p class="text-body-tertiary">([^<]+)</p>'))?.[1]);
 const address=field('Location');
 if(address!==card.street+', '+card.city+', '+card.state+', '+card.zip+', United States')return;
 const button=form.match(/<button [^>]*class="qty-btn plus"[^>]*>/)?.[0];
 if(!button||!/data-max="[1-9]\d*"/.test(button)||!/data-allowed-qty="[1-9]\d*"/.test(button)||
    /\b(?:disabled|readonly|inert)\b|display:\s*none/i.test(form)||!form.includes('<b>Free</b>')||
    (form.match(/class="event-ticket-header-row"/g)||[]).length!==1||!/<b>[^<]*RSVP<\/b>/i.test(form)||
    !/<button [^>]*id="proceed_checkout_btn" type="submit">\s*Get Tickets\s*<\/button>/i.test(form))return;
 const calendar=form.match(/<a href="(https:\/\/volunteercleanup\.org\/event\/en\/add-event-to-calendar\/[a-z0-9=_%-]{1,700})"[^>]*>.*?Add to your Calendar\s*<\/a>/i)?.[1];
 if(calendar)return {calendar,org,address,from:field('Start Date'),to:field('End Date')};
}
// The site's displayed US daylight abbreviation is constant across seasons.
// Require the organizer's iCalendar zone and matching local wall times.
function local(ics,key,shown){
 const match=ics.match(new RegExp('^'+key+';TZID=(America/[A-Za-z_]+):(\\d{4})(\\d{2})(\\d{2})T(\\d{2})(\\d{2})00$','m'));
 if(!match)return;
 const [,zone,year,month,day,hour,minute]=match,iso=year+'-'+month+'-'+day+'T'+hour+':'+minute+':00';
 try{
  const fmt=new Intl.DateTimeFormat('en-US',{timeZone:zone,timeZoneName:'longOffset',weekday:'short',month:'short',
   day:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:true});
  const fields=date=>Object.fromEntries(fmt.formatToParts(date).map(p=>[p.type,p.value]));
  const offset=fields(new Date(iso+'Z')).timeZoneName.slice(3);
  const stamp=iso+offset,f=fields(new Date(stamp));
  const label=f.weekday+', '+f.month+' '+f.day+', '+f.year+' '+f.hour+':'+f.minute+' '+f.dayPeriod;
  if(!/^-[0-9]{2}:00$/.test(offset)||shown.replace(/ \([ECMP][DS]T\)$/,'')!==label)return;
  return {zone,stamp,short:f.weekday+', '+f.month+' '+Number(f.day)+' · '+Number(f.hour)+':'+f.minute};
 }catch{}
}
function confirmed(text,card,data){
 const doc=text.replace(/\r\n?/g,'\n').replace(/\n[ \t]/g,'');
 const events=doc.split('BEGIN:VEVENT');
 if(!doc.startsWith('BEGIN:VCALENDAR')||!doc.trim().endsWith('END:VCALENDAR')||events.length!==2)return;
 const event=events[1].split('END:VEVENT');
 if(event.length!==2||!/^STATUS:CONFIRMED$/m.test(event[0])||/^RRULE:|^EXDATE|^RECURRENCE-ID/m.test(event[0])||
    ['STATUS','SUMMARY','DTSTART','DTEND','LOCATION'].some(k=>(event[0].match(new RegExp('^'+k+'[:;]','gm'))||[]).length!==1))return;
 const field=k=>event[0].match(new RegExp('^'+k+':(.+)$','m'))?.[1].replace(/\\,/g,',');
 if(field('SUMMARY')!==card.title)return;
 const start=local(event[0],'DTSTART',data.from),end=local(event[0],'DTEND',data.to);
 const {when,...facts}=card;
 if(!start||!end||start.zone!==end.zone||!when.startsWith(start.short))return;
 return {...facts,org:data.org,address:data.address,calendarAddress:field('LOCATION'),start:start.stamp,end:end.stamp,
  students:true,allAges:true,free:true,register:true,confirmed:true};
}
export async function cleanups(places,read,now){
 const rules=await read(root+'robots.txt',65536,'robots');
 const permitted=url=>robotsAllowed(rules,url);
 if(!permitted(faq)||!permitted(listing))throw Error('invalid-catalog');
 const guide=plain(html(await read(faq,393216,'organizer')));
 if(!guide.includes('Anyone under 18 needs a parent or guardian to sign their waiver.')||
    !guide.includes('under 14 work alongside a parent or an older sibling.'))throw Error('invalid-catalog');
 const groups=places.map(()=>({records:[],scanned:0,matched:0,reviewed:0,complete:false,checked:now,waiver:true}));
 // At most two shared reads + four public pages + nine detail/calendar pairs.
 // Never keep temporary calendar links, forms or individual contact details.
 const seen=new Set(),published=new Set();
 let visits=0,scanned=0;
 for(let page=1;page<=4;page++){
  const url=listing+(page===1?'':'?page='+page);
  if(!permitted(url))break;
  const directory=html(await read(url,262144,'organizer'));
  const count=(directory.match(/class="event-title"/g)||[]).length;
  if(!count)throw Error('invalid-catalog');
  scanned+=count;
  for(const card of cards(directory,page)){
   const index=places.findIndex(p=>p.country?.toLowerCase()==='united states'&&p.city?.toLowerCase()===card.city.toLowerCase());
   if(index<0||!permitted(card.url))continue;
   const b=groups[index];b.matched++;
   const key=[card.title,card.street,card.city,card.state].join('|').toLowerCase();
   if(visits>=9||seen.has(card.url)||published.has(key))continue;
   seen.add(card.url);visits++;b.reviewed++;
   const data=details(html(await read(card.url,262144,'organizer')),card);
   if(!data||!permitted(data.calendar))continue;
   const row=confirmed(await read(data.calendar,65536,'calendar'),card,data);
   if(!publication.convert(row,b,places[index],now))continue;
   b.records.push(row);published.add(key);
  }
  if(visits>=9||!directory.includes('href="'+listing+'?page='+(page+1)+'"'))break;
 }
 for(const b of groups)b.scanned=scanned;
 return groups;
}
