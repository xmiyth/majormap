import test from 'node:test';import assert from 'node:assert/strict';
import feed from '../../../pb_hooks/public-event-feed.js';
import {locationPlan} from '../src/location-plan.mjs';
import {structuredEvent,publicEventFeed} from '../src/public-event-feed.mjs';
import series from '../../../pb_hooks/opportunity-series.js';
const now=Date.parse('2026-12-18T00:00:00Z');
const place={city:'Example City',country:'Example Country'},bundle={...place,countryCode:'KR',cityAliases:['Example City']};
const row={sourceUrl:'https://foundercal.com/events/student-workshop',event:{'@id':'https://foundercal.com/events/student-workshop',name:'Student coding workshop',description:'University students can register to build working applications together in this practical workshop.',url:'https://organizer.example.org/register',startDate:'2027-01-08T10:00:00Z',endDate:'2027-01-08T12:00:00Z',eventStatus:'https://schema.org/EventScheduled',eventAttendanceMode:'https://schema.org/OfflineEventAttendanceMode',location:{address:{addressCountry:'KR',addressLocality:'Example City',streetAddress:'10 Example Road, Example City'}},organizer:{name:'Example university'}}};
test('a cash payment conflicts with a free flag, while credits and prizes do not',()=>{
 const offer=extra=>feed.review({...row,event:{...row.event,isAccessibleForFree:true,
  description:row.event.description+' Who this is for: Students with a project. Details: '+extra}},bundle,place,now).data;
 const paid=offer('300 NTD. Refreshments included. Please bring cash.');
 assert.equal(paid.cost,'unknown');
 assert.match(paid.costDetails,/300 NTD/);
 assert.match(paid.eligibility,/^Students with a project\./);
 assert.doesNotMatch(paid.eligibility,/Details|300 NTD/);
 assert.equal(offer('Free tool credits worth 100 PLN and a $500 prize.').cost,'free');
});
test('global feed requires exact physical locality, learner evidence and active registration',()=>{
 assert(feed.review(row,bundle,place,now).data);
 const data=feed.convert(row,bundle,place,now);assert.equal(series.count([data,{...data,sourceId:'other-provider:same-event'}]),1,'the same titled event at the same time and place does not count twice across feeds');
 const weekly={...data,title:'Community electronics workshop',description:'Wir treffen uns immer am Dienstag und am Freitag ab 18:00 Uhr. Anfänger willkommen.'};assert.equal(series.count([weekly,{...weekly,sourceId:'other-session',startsAt:'2027-01-15T10:00:00Z'}]),1,'explicit recurrence in source description also groups sessions');
 const change=(fields)=>({...row,event:{...row.event,...fields}});
 assert.equal(feed.review(change({eventAttendanceMode:'https://schema.org/OnlineEventAttendanceMode'}),bundle,place,now).reason,'physical-locality-unconfirmed');
 assert.equal(feed.review(change({location:{address:{...row.event.location.address,streetAddress:'10 Example City Road, Another City'}}}),bundle,place,now).reason,'physical-locality-unconfirmed','a city name inside a street name is not physical city evidence');
 for(const streetAddress of ['Venue, 111 53 Example City, Country','Venue, 1018 LL Example City','Venue, Example City WC2A 2AB, Country']){
  assert(feed.review(change({location:{address:{...row.event.location.address,streetAddress}}}),bundle,place,now).data,streetAddress);
 }
 assert.equal(feed.review(change({offers:{availability:'https://schema.org/SoldOut'}}),bundle,place,now).reason,'registration-closed');
 assert.equal(feed.review(change({name:'Investor networking',description:'Join executives and investors to discuss funding opportunities.'}),bundle,place,now).reason,'student-participation-unconfirmed');
 assert.equal(feed.review(change({description:row.event.description+' 모집 기간: 11월 30일 (월) – 12월 11일 (금) 17:00'}),bundle,place,now).reason,'registration-deadline-passed');
 assert.equal(feed.review(change({location:{address:{addressCountry:'KR',addressLocality:'Other City',streetAddress:'Other City'}}}),bundle,place,now).reason,'wrong-city-or-country');
 assert.equal(feed.review(change({eventStatus:'https://schema.org/EventCancelled'}),bundle,place,now).reason,'inactive-event');
 assert.equal(feed.review(change({description:row.event.description+' Registration is now closed due to venue capacity.'}),bundle,place,now).reason,'registration-closed');
 assert.equal(feed.review(change({name:'Multimodal Data Build Day',description:'For developers, designers and students. Build working projects with others. Bring a laptop. Registration needs approval; apply for the full day.'}),bundle,place,now).data.category,'Hackathons');
 assert.equal(feed.review(change({name:'Vibe Coding: deine eigene App',description:'Du brauchst keine Programmierkenntnisse. Wir bauen gemeinsam einen Prototyp am eigenen Laptop. Bitte mitbringen: Laptop.'}),bundle,place,now).data.category,'Workshops');
 const fields=feed.details('Who it\'s for Students and designers. What you could build A working application. Bring a laptop and charger. Partners Example Sponsor is a software company. Registration needs approval. Please only apply if you can stay the full day.');
 assert(!fields.description.includes('software company'));assert(fields.description.includes('Registration needs approval'));assert(fields.eligibility.includes('Students and designers'));assert(!fields.eligibility.includes('software company'));assert(fields.requirements.includes('full day'));
 const german=feed.details('Wer kommen sollte Alle Interessierten. Programmierkenntnisse brauchst du nicht. Bitte mitbringen: deinen Laptop und, wenn vorhanden, einen Account. Über uns Softwareberatung.');assert(german.requirements.includes('wenn vorhanden'));assert(!german.requirements.includes('Softwareberatung'));assert(german.eligibility.includes('Programmierkenntnisse brauchst du nicht'));
 assert.equal(structuredEvent('<script type="application/ld+json">'+JSON.stringify({...row.event,'@type':'Event'})+'</script>',row.sourceUrl).name,row.event.name);
});
test('provider aliases come from the directory, both categories are searched and a broken detail is isolated',async()=>{
 const original=globalThis.fetch,calls=[];
 globalThis.fetch=async raw=>{
  const u=new URL(raw);calls.push(u);
  if(u.pathname==='/robots.txt')return new Response('User-agent: *\nAllow: /');
  if(u.pathname==='/llms.txt')return new Response('- [Other Name](https://foundercal.com/cities/abbr.md): 3 upcoming events');
  if(u.pathname==='/api/events.json'){
   if(u.searchParams.get('city')!=='abbr')return new Response('',{status:400});
   const type=u.searchParams.get('type');
   return Response.json({city:'abbr',events:[{type,title:'Workshop',venue:'Venue, Example City',event_url:'https://foundercal.com/events/'+type}]});
  }
  if(u.pathname.endsWith('hackathon'))return new Response('',{status:404});
  const event={...row.event,'@type':'Event','@id':u.href,startDate:'2099-01-08T10:00:00Z',endDate:'2099-01-08T12:00:00Z'};
  return new Response('<script type="application/ld+json">'+JSON.stringify(event)+'</script>');
 };
 try{
  const out=await publicEventFeed(place,{countryCode:'KR',alternateNames:['Other Name']});
  assert.equal(out.scanned,2);assert.equal(out.records.length,1);assert.equal(out.rejections[0].reason,'detail-unavailable');
  assert.equal(out.records[0].sourceUrl,'https://foundercal.com/events/workshop');
  assert(calls.every(u=>u.hostname==='foundercal.com'));
 }finally{globalThis.fetch=original;}
});
test('new locations get reusable search vocabulary without an AI reservation or city allowlist',()=>{
 for(const code of ['KR','JP','DE','FR','BR','EG','US']){const p=locationPlan({country:'Country',city:'Unseen town'},code);assert(p.countryCodeVerified);assert.equal(p.city,'Unseen town');assert.equal(p.terms.length,6);}
 assert.equal(locationPlan(place,'KR').language,'ko');assert.equal(locationPlan(place,'invalid'),null);
});
test('previously published reviewed pages refresh before rotating candidates without search',async()=>{
 const original=globalThis.fetch,calls=[],known='https://foundercal.com/events/known-program';
 globalThis.fetch=async raw=>{const u=new URL(raw);calls.push(u.href);if(u.pathname==='/robots.txt')return new Response('User-agent: *\nAllow: /');if(u.pathname==='/api/events.json')return Response.json({city:'example-city',events:Array.from({length:8},(_,i)=>({type:'workshop',title:'Workshop '+i,event_url:'https://foundercal.com/events/event-'+i}))});const e={...row.event,'@type':'Event','@id':u.href,startDate:'2099-01-08T10:00:00Z',endDate:'2099-01-08T12:00:00Z'};return new Response('<script type="application/ld+json">'+JSON.stringify(e)+'</script>');};
 try{const out=await publicEventFeed(place,{countryCode:'KR',cityEnglish:'Example City'},2,[known,'https://unreviewed.example/event']);assert.equal(out.records[0].sourceUrl,known);assert.equal(calls.filter(u=>u.includes('/events/')).length,3);assert(!calls.some(u=>u.includes('unreviewed')));}finally{globalThis.fetch=original;}
});
