const test=require('node:test'),assert=require('node:assert/strict');
const {convert}=require('../pb_hooks/local-events');
const {classify}=require('../pb_hooks/student-relevance');
const now=Date.parse('2026-12-13T00:00:00Z'),place={country:'Germany',city:'Berlin'};
const bundle={provider:'hackathonmaxxing',city:{name:'Berlin',slug:'berlin',country:'Germany'},updatedAt:'2026-12-12T10:00:00Z'};
const row={id:'fixture:one',title:'Student workshop',summary:'Students build practical projects together and get feedback during a hands-on workshop.',organizer:'Fixture university',country:'Germany',city:'berlin',status:'upcoming',mode:'in-person',venue:'Campus',start:'2026-12-15T13:00:00Z',end:'2026-12-15T14:00:00Z',page_url:'https://www.hackathonmaxxing.com/event/fixture'};
test('local publication binds country and city, preserves unknown fees and deadlines',()=>{
 const d=convert(row,bundle,place,now);assert.equal(d.city,'Berlin');assert.equal(d.scope,'local');assert.equal(d.deadline,'');assert.equal(d.cost,'unknown');assert.equal(d.category,'Workshops');assert.equal(d.expiresAt,'2026-12-15T00:00:00.000Z');
 for(const change of [{country:'Brazil'},{city:'Tokyo'}])assert.equal(convert(row,bundle,{...place,...change},now),null);
 for(const change of [{mode:'online'},{status:'cancelled'},{start:'2026-12-01T13:00:00Z'},{reg_deadline:'2026-12-12T00:00:00Z'},{venue:null},{page_url:'https://evil.example/event/fixture'},{summary:'Conference networking for professional executives and investors.'}])assert.equal(convert({...row,...change},bundle,place,now),null);
 assert.equal(convert(row,{...bundle,updatedAt:'2026-11-01'},place,now),null);
});
test('workshops need meaningful practical participation; generic talks stay excluded',()=>{
 assert.equal(classify('Student workshop','Students build a practical project.').category,'Workshops');
 assert.equal(classify('Exhibition','Students can register to view artwork.'),null);
 assert.equal(classify('Workshop','Investors attend a networking reception.'),null);
});
test('short summaries need a real participant task and never override closure or virtual delivery',()=>{
 const review=require('../pb_hooks/local-events').review;
 const event={...row,title:'ExampleHacks',summary:'A hackathon where teams build solutions together. Aimed at engineers, designers and students.'};
 assert.equal(review(event,bundle,place,now).data.category,'Hackathons');
 assert.equal(review({...event,title:'[Postponed] ExampleHacks'},bundle,place,now).reason,'inactive-event');
 assert.equal(review({...event,summary:event.summary+' This session is at full capacity.'},bundle,place,now).reason,'registration-closed');
 assert.equal(review({...event,summary:event.summary+' A hands-on live stream.'},bundle,place,now).reason,'physical-locality-unconfirmed');
 assert.equal(classify('Spring competition','Teams pitch prototypes for investors. Professionals only, students are not eligible.'),null);
 assert.equal(classify('Case competition','Teams create prototypes and pitch to judges. Open to university students.').category,'Competitions');
 assert.equal(classify('Hack Edition','Hands-on build day for curious learners. All experience levels are welcome.').category,'Hackathons');
 assert.equal(classify('Career Lab','Hands-on lab where learners build a working application. For students and graduates.').category,'Workshops');
});

test('practical student activities survive title variation while metro suburbs stay excluded',()=>{
 assert.equal(classify('Build with Codex: Deadline Manager','TU Berlin students build a deadline manager in pairs. No coding experience needed.').category,'Workshops');
 assert.equal(classify('AI x Finance Hackathon','Students from business schools use AI to rebrand a company and defend their recommendations before a jury.').category,'Hackathons');
 assert.equal(classify('Industry hackathon','Our speaker was a student; founders attend a reception.'),null);
 assert.equal(convert({...row,location:'Potsdam, Germany'},bundle,place,now),null);
 assert.ok(convert({...row,location:'Berlin, Germany'},bundle,place,now));
});

test('a named adolescent making activity is a workshop, not an exhibition or discount',()=>{
 const text="Une activité manuelle pour réaliser un objet scientifique, destinée au public adolescent et adulte.";
 assert.equal(classify('Creative science lab',text).category,'Workshops');
 assert.equal(classify('Exposition',text),null);
 assert.equal(classify('Concert','Student discounts available.'),null);
});

test('student mentoring retains access restrictions and excludes professional-only clinics',()=>{
 assert.equal(classify('Startup mentoring clinic','Get advice on business challenges, with limited spaces for LSE students, alumni and staff.').category,'Workshops');
 assert.equal(classify('Startup mentoring clinic','Get advice for professional founders from a former student.'),null);
});

test('explicit exact-city location survives a missing venue, but a metro tag alone cannot',()=>{
 const activity={...row,title:'Hack, demo and build',summary:'Build matchday tech with mentoring and prizes. All levels welcome.',venue:null,location:'Berlin, Germany'};
 assert.equal(convert(activity,bundle,place,now).category,'Hackathons');
 assert.equal(convert({...activity,location:null},bundle,place,now),null);
 assert.equal(convert({...activity,location:'Potsdam, Germany'},bundle,place,now),null);
 assert.equal(classify('Hack, demo and build','Professional teams build proprietary products.'),null);
});
