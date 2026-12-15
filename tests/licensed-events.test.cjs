const test=require('node:test'),assert=require('node:assert/strict');
const {convert}=require('../pb_hooks/licensed-events.js');
const row={uid:'123',canonicalurl:'https://openagenda.com/education/events/public-exhibition',title_fr:'Student hackathon',longdescription_fr:'<p>University students can register to participate and build a working project together.</p>',firstdate_begin:'2099-01-01T10:00:00Z',lastdate_end:'2099-01-02T10:00:00Z',updatedat:'2026-12-01T10:00:00Z',location_countrycode:'JP',location_city:'Tokyo',location_address:'Gallery, Tokyo',originagenda_title:'Publisher',status:'{"id":1}',attendancemode:'{"id":1}'};
test('student events retain dates, attribution and unknown participation facts',()=>{
 const event=convert(row,{country:'Japan',countryCode:'JP'},Date.now());
 assert.equal(event.category,'Hackathons');assert.equal(event.deadline,'');assert.equal(event.cost,'unknown');assert.match(event.eligibility,/not confirmed/);assert.match(event.organizer,/Published by/);assert.equal(event.startsAt,'2099-01-01T10:00:00.000Z');assert.match(event.aggregatorMeta.attribution,/2026-12-01/);assert(!event.description.includes('<p>'));
});
test('wrong countries, off-platform URLs, expired, cancelled, incomplete and online events fail closed',()=>{
 for(const bad of [{location_countrycode:'DE'},{canonicalurl:'https://evil.example/events/x'},{lastdate_end:'2000-01-01T00:00:00Z'},{status:'{"id":4}'},{status:null},{attendancemode:'{"id":2}'},{originagenda_title:''},{firstdate_begin:'January 1'},{updatedat:''}])assert.equal(convert({...row,...bad},{country:'Japan',countryCode:'JP'},Date.now()),null);
});

test('generic exhibitions and conferences do not qualify',()=>{for(const title of ['Exposition','Research conference'])assert.equal(convert({...row,title_fr:title},{country:'Japan',countryCode:'JP'},Date.now()),null);});
