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
