import test from 'node:test';
import assert from 'node:assert/strict';
import chess from '../../../pb_hooks/scholastic-chess.js';
import {scholasticChess} from '../src/scholastic-chess.mjs';

const place={city:'Norfolk',country:'United States'},today=Date.parse('2027-01-01');
const event={event:'SFES26',name:'Sherwood Showdown 2027',affiliate:'hrca',organizer:'Hampton Roads Chess Association',
 city:place.city,countryname:place.country,state:'VA',statename:'Virginia',venue:'Sherwood Forest Elementary School',
 start:'2027-02-20',end:'2027-02-20',scholastic:true,allscholastic:true,adults:false,online:false,
 closed:false,notopen:false,staledeadline:false,deadline:'2027-02-18 21:59:00',series:'hrca|sherwood showdown',
 feemin:35,feemax:35,currency:'USD',spotsleft:10};
const url=chess.root+'event/'+event.event,signup=chess.root+'register/'+event.event;
const page='Sherwood Showdown 2027 February 20, 2027 Sherwood Forest Elementary School · 3035 Sherwood Forest Lane · Norfolk, VA 23513 Map Register '+
 'Hampton Roads Chess Association presents the HRCA Sherwood Showdown 2027 3035 Sherwood Forest Lane Norfolk, Virginia Youth '+
 'This event is for youth only -- must be in Pre-K through 12th grade in any schooling format. NOT drop-off events for youth under the age of 14. '+
 'Arrange a responsible adult to accompany your child to the tournament and stay for the duration. '+
 'US Chess membership is required for Open, U700, and U300. Unrated high school players may play in Open. HRCA membership is not required for the tournament. '+
 '8:30-9:00 - Arrival. No onsite registration. 9:00 AM - New Player Orientation 9:30 AM -- Round 1. 4-5 rounds depending on number of entries. '+
 'ENTRY FEE $35 Early Enry Fee through 11:58 PM Saturday January 2 $40 Standard Entry Fee through 11:59 PM Sunday, January 17th '+
 '$45 Late Entry Fee through 11:59 PM on Sunday, February 14th $50 Week-of Entry Fee through 11:59 PM on Thursday, February 18th '+
 'Registration for this event closes at 11:59pm EST on Thursday, February 18th! No cash refunds. <a href="'+signup+'">Register</a>';
const form='Register for Sherwood Showdown 2027 Saturday February 20 US Chess membership is required to play in a rated section. '+
 '<form id="registrationForm" method="post" action="'+chess.root+'cart/addentry">'+
 '<input name="event_id" value="SFES26" data-event-affiliate="hrca">'+
 '<input type="radio" name="section" data-kr-capacityreached="">Open - <span data-name="section_price_label">$35.00</span>'+
 '<button type="submit" class="btn btn-success">Add To Cart</button></form>';
async function run({listing=page,application=form,robots='',now=today,events=[event]}={}){
 return scholasticChess([place,{...place,city:'Nearby'},{...place,country:'Canada'}],async path=>{
  if(path===chess.root+'robots.txt')return robots;
  if(path===chess.index)return '<script id="tl-data" type="application/json">'+
    JSON.stringify({baseurl:chess.root,today:new Date(now).toISOString().slice(0,10),events})+'</script>';
  if(path===url)return listing;
  assert.equal(path,signup);return application;
 },now);
}
test('one local tournament across all rounds and sections, with a live rated section and matching fee',async()=>{
 const [group,nearby,other]=await run();
 assert.equal(group.records.length,1);
 assert.equal(nearby.records.length+other.records.length,0);
 const r=group.records[0],item=chess.convert(r,group,place,today);
 assert.equal(item.deadline,'2027-02-19T04:59:00.000Z');
 assert.equal(item.startsAt,'2027-02-20T13:30:00.000Z');
 assert.equal(item.endsAt,'');
 assert.match(item.eligibility,/US Chess membership/);
 assert.match(item.aggregatorMeta.requirements,/under 14/);
 for(const change of [{postal:''},{rated:false},{supervision:18},{openFee:40},{form:'https://example.org/'}])
  assert.equal(chess.convert({...r,...change},group,place,today),null);
 assert.equal(chess.convert({...r,openFee:50},group,place,Date.parse(item.deadline)),null);
});
test('capacity, changed fees, incorrect location, missing youth eligibility and source restrictions fail closed',async()=>{
 for(const args of [{listing:page.replace('Pre-K','college')},{listing:page.replace('Norfolk','Elsewhere')},
  {application:form.replace('reached=""','reached="true"')},{application:form.replace('SFES26','other')},
  {application:form+' Registration closed'},{application:form.replace('type="submit"','disabled type="submit"')},
  {now:Date.parse('2027-01-04')}])assert.equal((await run(args))[0].records.length,0);
 const next=await run({now:Date.parse('2027-01-04'),events:[{...event,feemin:40,feemax:40}],application:form.replace('$35','$40')});
 assert.equal(next[0].records.length,1);
 await assert.rejects(run({robots:'User-agent: *\nDisallow: /register/'}),/unavailable/);
 await assert.rejects(run({listing:'<meta name="robots" content="noindex">'+page}),/unavailable/);
});
test('untrusted IDs, non-scholastic events and unavailable catalog entries never qualify',async()=>{
 for(const change of [{event:'../../orders'},{city:'Other'},{online:true},{deadline:'2027-02-12 00:00:00'},
  {scholastic:false},{adults:true},{closed:true},{spotsleft:0},{notopen:true},{staledeadline:true}]){
  const [group]=await run({events:[{...event,...change}]});
  assert.equal(group.records.length,0);
 }
});
