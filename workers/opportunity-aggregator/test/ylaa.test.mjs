import test from 'node:test';
import assert from 'node:assert/strict';
import {ylaa} from '../src/ylaa.mjs';
import booking from '../../../pb_hooks/ylaa.js';
import display from '../../../pb_hooks/opportunity-presentation.js';

const zone=Intl.supportedValuesOf('timeZone').find(x=>/^Australia\/[A-Z][a-z]+$/.test(x));
const city=zone.split('/')[1],place={country:'Australia',city},now=Date.parse('2027-01-01T12:00:00Z');
const base='https://www.ylaaus.com',index=base+'/sylc',url=index+'/exam27sylc',robots=base+'/robots.txt';
const venue='Example Convention Centre',day='Tuesday, 16 March 2027',title='Secondary Youth Leadership Conference';
const event={
 '@type':'Event',name:title+' '+city+' 2027',description:'Leadership day for high school students.',url,
 organizer:{name:'Youth Leadership Academy Australia',url:base},eventStatus:'https://schema.org/EventScheduled',
 eventAttendanceMode:'https://schema.org/OfflineEventAttendanceMode',startDate:'2027-03-16',endDate:'2027-03-16',
 location:{'@type':'Place',name:venue,address:{'@type':'PostalAddress',streetAddress:'1 Example St',addressLocality:city,addressCountry:'AU',addressRegion:'SA',postalCode:'5000'}},
 offers:{'@type':'Offer',name:'Student ticket',price:'49',priceCurrency:'AUD',url,validFrom:'2026-12-01'}
};
function calendar(e){
 return '<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':[e]})+'</script>'+
  '<div role="listitem" class="collection-item w-dyn-item"><div>'+city+'</div><div>'+day+'</div><div>'+venue+'</div>'+
  '<div class="text-color-body-text w-condition-invisible">Venue TBA</div><a href="/sylc/exam27sylc">Register Now</a></div>';
}
function form(kind){
 return '<form data-name="SYLC '+kind+' Request" action="https://example.org/never-submit">'+
  '<input type="hidden" name="Event Code" value="EXAM27SYLC"><input name="Event Date Human" value="'+day+'">'+
  'Student Individual Ticket $49 per person<input name="QuantityStudentTicket" type="number" required>'+
  'Adult/Teacher Individual Ticket $25 per person<input name="QuantityAdultTicket" type="number" required>'+
  'I have obtained all necessary approvals. Payment within 14 days of ticket purchase to confirm your tickets.'+
  '<input type="submit" value="Place Order"></form>';
}
const detail='<h1>'+city+' '+title+'</h1>DATE '+day+' VENUE '+venue+' COST $49 per student '+
 'A day for students in Years 7 to 12. From independent, Catholic and public schools. '+
 '<a href="#NEW-Register-Section">Register Now</a>8:45am Doors open 9:15am Conference starts 2:30pm Finish '+
 '<h3 class="sdet-cardtitle">Venue</h3><p class="sdet-cardmain">'+venue+'</p><p class="sdet-cardsub">1 Example St, '+city+' SA 5000</p>'+
 '<section id="NEW-Register-Section" class="sylc-pricing-1">Register Your School. PER STUDENT $49 PER ACCOMPANYING TEACHER $25 '+
 'PAY WITH INVOICE PAY WITH CARD</section> Your school arranges transport, supervision and travel. '+form('Invoice')+form('Card');
async function run(changes={},places=[place]){
 const calls=[],pages={[robots]:'User-agent: *\nAllow: /',[index]:calendar(event),[url]:detail,...changes};
 const results=await ylaa(places,async(u,limit,kind)=>{
  calls.push(u);assert.ok(Object.hasOwn(pages,u),u);assert.equal(kind,u===robots?'robots':'organizer');
  assert.ok(pages[u].length<limit);
  return pages[u];
 },now);
 return {calls,results};
}
test('school events require the student offer, exact venue and two live forms without sending registration data',async()=>{
 const {calls,results:[b,near,foreign]}=await run({},[place,{...place,city:'Nearby'},{...place,country:'Other'}]);
 assert.deepEqual(calls,[robots,index,url]);assert.equal(near.records.length+foreign.records.length,0);
 assert.equal(b.records.length,1);assert.ok(!JSON.stringify(b).includes('never-submit'));
 const data=booking.convert(b.records[0],b,place,now);
 assert.equal(data.officialUrl,url);assert.equal(data.deadline,'');assert.equal(data.category,'Events');
 assert.equal(data.cost,'paid');assert.match(data.costDetails,/AUD 49 per student and AUD 25/);
 assert.match(data.eligibility,/Years 7 to 12/);
 assert.equal(new Date(data.startsAt).toLocaleTimeString('en-GB',{timeZone:zone}),'09:15:00');
 assert.equal(new Date(data.endsAt).toLocaleTimeString('en-GB',{timeZone:zone}),'14:30:00');
 const input=display.input(data);
 assert.ok(display.valid({version:display.VERSION,language:'en',fields:JSON.parse(input).fields},input));
 for(const patch of [{country:'GB'},{address:'1 Example St, Nearby SA 5000'},{schoolBooking:false},{years:'1-6'},
  {inPerson:false},{studentOffer:false},{code:'OTHER'},{url:'https://example.org/'},{end:b.records[0].start}]){
  assert.equal(booking.convert({...b.records[0],...patch},b,place,now),null);
 }
});
test('blocked, misleading, sold-out or unavailable listings cannot trigger a school form check',async()=>{
 for(const patch of [{eventStatus:'https://schema.org/EventCancelled'},{eventAttendanceMode:'https://schema.org/OnlineEventAttendanceMode'},
  {location:{...event.location,address:{...event.location.address,addressLocality:'Near '+city}}},
  {offers:{...event.offers,availability:'https://schema.org/SoldOut'}},{offers:{...event.offers,validFrom:'2027-02-01'}},
  {description:'For adults.'},{startDate:'2026-03-16'},{url:'https://example.org/'}]){
  assert.equal((await run({[index]:calendar({...event,...patch})})).calls.length,2);
 }
 for(const patch of [{[robots]:'User-agent: *\nDisallow: /sylc/'},
  {[index]:calendar(event).replace('Register Now','Join Waitlist')},{[index]:calendar(event).replace('w-condition-invisible','visible')}]){
  assert.equal((await run(patch)).calls.length,2);
 }
 await assert.rejects(run({[index]:'<meta name="robots" content="noindex">'+calendar(event)}),/invalid-catalog/);
});
test('confirmation rejects disagreements, closed registration, disabled forms and mismatched costs',async()=>{
 for(const [from,to] of [['1 Example St','2 Other St'],['Register Now','Sold Out'],['Years 7 to 12','Years 1 to 6'],
  ['EXAM27SYLC','OTHER'],['2027 VENUE','2028 VENUE'],['type="submit"','disabled type="submit"'],
  ['Place Order','Ask about availability'],['PER STUDENT $49','PER STUDENT $51'],['PER ACCOMPANYING TEACHER $25','PER ACCOMPANYING TEACHER $31'],
  ['9:15am','11:99am'],[form('Card'),''],['Register Your School.','Register Your School. Waitlist only.'],
  ['<h1>','<meta name="robots" content="nosnippet"><h1>']]){
  assert.equal((await run({[url]:detail.replace(from,to)})).results[0].records.length,0,from);
 }
});
