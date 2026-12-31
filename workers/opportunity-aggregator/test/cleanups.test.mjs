import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanups} from '../src/cleanups.mjs';
import publication from '../../../pb_hooks/cleanups.js';
import display from '../../../pb_hooks/opportunity-presentation.js';

const now=Date.parse('2027-01-01T12:00:00Z'),place={city:'Example City',country:'United States'};
const base='https://volunteercleanup.org/',root=base+'event/en/',list=root+'events-lists',url=root+'example-1';
const faq=base+'faqs/',robots=base+'robots.txt',ics=root+'add-event-to-calendar/test';
const title='Neighborhood Cleanup',street='1 Example Street, Example City, FL';
const card='<a href="'+url+'" title="'+title+'" class="event-title">'+title+'</a><span>Upcoming</span>'+
 '<span class="d-none d-md-inline">Sat, Jan 16 · 9:00–11:30 AM EDT</span>'+
 '<span class="d-none d-md-inline">'+street+' 33137</span><span>3 tickets remaining out of 10</span><a href="'+url+'">View Details</a>';
const item=(k,v)=>'<b class="text-secondary">'+k+'</b> <p class="text-body-tertiary">'+v+'</p>';
const page='<h1 class="event-detail-title">'+title+'</h1><div class="event-overview-body">Students help remove litter at a monthly cleanup. '+
 'Open to all ages and experience levels! Wear closed-toe shoes.</div><h2 class="organizer-org-heading">Example Society</h2>'+
 '<div id="event-cleanup-details-block">'+item('Start Date','Sat, Jan 16, 2027 09:00 AM (EDT)')+item('End Date','Sat, Jan 16, 2027 11:30 AM (EDT)')+
 item('Location',street+', 33137, United States')+'</div><div id="event-tickets-block">'+
 '<form id="event-ticket-checkout-form" action="'+root+'land-checkout" method="post">'+
 '<div class="event-ticket-header-row"><b>RSVP</b><b>Free</b></div><button class="qty-btn plus" data-max="3" data-allowed-qty="1">+</button>'+
 '<button id="proceed_checkout_btn" type="submit">Get Tickets</button><a href="'+ics+'">Add to your Calendar </a></form></div>';
const calendar=['BEGIN:VCALENDAR','BEGIN:VEVENT','STATUS:CONFIRMED','SUMMARY:'+title,
 'DTSTART;TZID=America/New_York:20270116T090000','DTEND;TZID=America/New_York:20270116T113000',
 'LOCATION:'+street+', USA 33137','END:VEVENT','END:VCALENDAR'].join('\r\n');
const guide='Anyone under 18 needs a parent or guardian to sign their waiver. We recommend that volunteers under 14 work alongside a parent or an older sibling.';
async function run(patch={},places=[place]){
 const docs={[robots]:'User-agent: *\nAllow: /',[faq]:guide,[list]:card,[url]:page,[ics]:calendar,...patch};
 const calls=[];
 const groups=await cleanups(places,async(u,max,kind)=>{
  calls.push(u);assert.ok(Object.hasOwn(docs,u));
  assert.equal(kind,u===robots?'robots':u===ics?'calendar':'organizer');
  assert.ok(docs[u].length<max);
  return docs[u];
 },now);
 return {groups,calls};
}
test('student cleanup checks all three addresses, event time zone, active free tickets and minor waiver',async()=>{
 const {calls,groups:[b,near,other]}=await run({},[place,{...place,city:'Other City'},{...place,country:'Elsewhere'}]);
 assert.deepEqual(calls,[robots,faq,list,url,ics]);assert.equal(near.records.length+other.records.length,0);
 assert.equal(b.records.length,1);assert.ok(!JSON.stringify(b).includes(ics));
 const [row]=b.records,data=publication.convert(row,b,place,now);
 assert.equal(data.startsAt,'2027-01-16T14:00:00.000Z');assert.equal(data.endsAt,'2027-01-16T16:30:00.000Z');
 assert.equal(data.category,'Volunteering');assert.equal(data.cost,'free');assert.equal(data.officialUrl,url);
 assert.match(data.eligibility,/under 18/);assert.equal(data.deadline,'');
 const input=display.input(data);
 assert.ok(display.valid({version:display.VERSION,fields:JSON.parse(input).fields,language:'en'},input));
 for(const patch of [{remaining:0},{calendarAddress:'Elsewhere'},{students:false},{allAges:false},{free:false},{register:false},{confirmed:false}]){
  assert.equal(publication.convert({...row,...patch},b,place,now),null);
 }
 assert.equal(publication.convert(row,b,place,Date.parse(row.start)),null);
});
test('no publication on age, ticket, date, venue or calendar conflicts, and no unapproved links',async()=>{
 for(const [u,original,from,to] of [
  [list,card,'3 tickets','0 tickets'],[list,card,'Example City','West Example City'],[list,card,'Upcoming','Closed'],
  [url,page,'Students','Staff'],[url,page,'Open to all ages','Closed to all ages'],[url,page,'Wear','Adults only. Wear'],
  [url,page,'Get Tickets','Join Waitlist'],[url,page,'data-max="3"','data-max="0"'],[url,page,'Free','Paid'],
  [url,page,'type="submit"','disabled type="submit"'],[url,page,'11:30','11:45'],[url,page,'33137','90000'],
  [url,page,ics,'https://example.org/other'],
  [ics,calendar,'STATUS:CONFIRMED','STATUS:CONFIRMED\r\nSTATUS:CANCELLED'],
  [ics,calendar,'CONFIRMED','CANCELLED'],[ics,calendar,'20270116T090000','20270116T080000'],
  [ics,calendar,'Example City','Another City'],[ics,calendar,'SUMMARY:', 'SUMMARY:Another '],
  [ics,calendar,'TZID=America/New_York','TZID=No/SuchZone']
 ]){
  assert.equal((await run({[u]:original.replace(from,to)})).groups[0].records.length,0,from);
 }
 assert.ok(!(await run({[robots]:'User-agent: *\nDisallow: /event/en/add-event-to-calendar/'})).calls.includes(ics));
 await assert.rejects(run({[faq]:'Missing waiver information'}),/invalid-catalog/);
 await assert.rejects(run({[url]:'<meta name="robots" content="noindex">'+page}),/invalid-catalog/);
});
test('a long list cannot consume more than nine detail and calendar pairs',async()=>{
 const docs={[list]:''};
 for(let i=0;i<22;i++){
  docs[list]+=card.replaceAll(url,url+'-'+i);
  docs[url+'-'+i]=page;
 }
 docs[ics]=calendar.replace('CONFIRMED','CANCELLED');
 const {calls,groups:[b]}=await run(docs);
 assert.equal(b.records.length,0);assert.equal(b.reviewed,9);
 assert.equal(calls.filter(u=>u===ics).length,9);
 assert.ok(calls.length<=24);
});
test('published dates from one recurring series are grouped before more detail requests',async()=>{
 const more=list+'?page=2',docs={[list]:card+'<a href="'+more+'">2</a>',[more]:card.replaceAll('example-1','example-2')};
 const {groups:[b],calls}=await run(docs);
 assert.equal(b.records.length,1);assert.equal(b.scanned,2);assert.equal(b.matched,2);assert.equal(b.reviewed,1);
 assert.equal(calls.length,6);
 const [row]=b.records;
 assert.equal(publication.series(row),publication.series({...row,url:root+'example-2',start:'2027-02-20T09:00:00-05:00'}));
});
