import test from 'node:test';
import assert from 'node:assert/strict';
import {volunteerRow,volunteers,studentEvents,educationFairs} from '../src/community-feeds.mjs';
import programs from '../../../pb_hooks/program-feeds.js';
const now=Date.parse('2027-01-01T00:00:00Z');
const place={city:'Example',country:'Canada'};
test('a touring student fair requires matching structured details, venue and an enabled registration choice',async()=>{
 const p={city:'Example',country:'Kenya'},url='https://uniserveducation.com/events/test';
 const event={'@context':'https://schema.org','@type':'Event',url,name:'International Education Fair',
  organizer:{'@type':'EducationalOrganization',url:'https://uniserveducation.com/',name:'Test organization'},
  location:{'@type':'Place',name:'Venue, Example',address:{'@type':'PostalAddress',addressCountry:'KE',
    streetAddress:'Venue, Example',addressLocality:'Example'}},isAccessibleForFree:true,
  startDate:'2027-02-01T10:00:00+03:00',endDate:'2027-02-01T16:00:00+03:00',
  eventStatus:'https://schema.org/EventScheduled',eventAttendanceMode:'https://schema.org/OfflineEventAttendanceMode',
  offers:{'@type':'Offer',price:0,url:url+'#register',availability:'https://schema.org/InStock'}};
 const index='<script type="application/ld+json">'+JSON.stringify(event)+'</script>';
 const detail=index+'For Students &amp; parents All levels welcome <aside id="register"><form><button data-track="choose-city">Example 1 Feb</button>Get my free ticket</form></aside>';
 const checks=[];
 const run=(page=detail,robots='User-agent: *\nAllow: /',list=index)=>educationFairs([p,place,{...p,city:'Near'}],async u=>{
  checks.push(u);return u.endsWith('robots.txt')?robots:u===url?page:list;
 },now);
 const [verified,foreign,near]=await run();
 assert.equal(verified.records.length,1);assert.equal(foreign.records.length+near.records.length,0);
 assert.equal(checks.length,3);
 const row=verified.records[0],data=programs.convert('uniserv',row,verified,p,now);
 assert.equal(data.officialUrl,url);assert.equal(data.cost,'free');
 assert.equal(data.startsAt,'2027-02-01T07:00:00.000Z');
 assert.equal(programs.convert('uniserv',{...row,venue:'Venue, Near'},verified,p,now),null);
 for(const page of [detail+' Registration closed',detail.replace('Students','Others'),detail.replace('choose-city"','choose-city" disabled'),
   detail.replace('Example 1','Near 1'),detail.replace('16:00','17:00'),detail.replace('InStock','SoldOut'),detail.replace('Offline','Online')]){
  assert.equal((await run(page))[0].records.length,0);
 }
 await assert.rejects(run(detail,'User-agent: *\nDisallow: /events'));
 checks.length=0;
 assert.equal((await run(detail,'User-agent: *\nDisallow: /events/test'))[0].records.length,0);
 assert.equal(checks.length,2);
});
const role={id:123,url:'https://www.volunteerconnector.org/example/group/role',title:'Student volunteer',
 description:'We welcome youth aged 14–18 to learn about making robots and work on the team.',
 organization:{name:'Test Group'},remote_or_online:false,audience:{scope:'regional'},dates:'December 1, 2026 - March 1, 2027'};
const page='<html lang="en"><h1>'+role.title+'</h1><li class="youth">Good for youth</li>'+
 '<div class="location">123 Test Rd, Example, AB <a href="map"></a></div>'+
 '<time datetime="2026-12-01T00:00:00Z">December 1, 2026</time><time datetime="2027-03-01T00:00:00Z">March 1, 2027</time>'+
 '<pre>'+role.description+'</pre><a href="/login?next=/example/group/role/apply&opportunity=123">Apply Now</a>';
test('youth roles require a dated, open listing with a matching physical venue and student age evidence',async()=>{
 const row=volunteerRow(role,page),item=programs.convert('volunteerconnector',row,{},place,now);
 assert.equal(item.officialUrl,role.url);
 assert.equal(item.levels.length,4);
 assert.equal(item.deadline,'');
 assert.equal(programs.convert('volunteerconnector',row,{},place,Date.parse(row.end)),null);
 for(const body of [page.replace('Apply Now','Closed'),page.replace('123"','124"'),page.replace('AB','NY'),page.replace('youth','other'),
  page.replace('March 1','March 2'),page.replace('<h1>','<meta name="robots" content="noindex"><h1>')])assert.ok(!volunteerRow(role,body));
 for(const change of [{remote_or_online:true},{description:'Youth volunteer'},{description:role.description+' Remote role.'}]){
  const r={...role,...change};assert.ok(!volunteerRow(r,page.replace(role.description,r.description)));
 }
 for(const [rules,venue,expected] of [['','Example',1],['','Nearby',0],['User-agent: *\nDisallow: /example/','Example',0]]){
  const [group]=await volunteers([place],async u=>{
   if(u.endsWith('robots.txt'))return rules;
   if(u.includes('/api/'))return JSON.stringify({count:1,results:[role]});
   assert.ok(!rules);return page.replace('Example,',venue+',');
  },now);
  assert.equal(group.records.length,expected);assert.equal(group.complete,false);
 }
});
test('municipal student calendars require physical drop-in sessions and return one per recurring series',async()=>{
 const p={...place,country:'Finland'},root='https://api.hel.fi/linkedevents/v1/event/';
 const session={id:'test:123',event_status:'EventScheduled',name:{en:'Student workshop'},description:{en:'No booking required.'},
  start_time:'2027-03-01T13:00:00Z',end_time:'2027-03-01T16:00:00Z',last_modified_time:'2026-12-20T00:00:00Z',
  audience:[{id:'yso:p16486',name:{en:'students'}}],audience_min_age:13,audience_max_age:25,offers:[{is_free:true}],
  location:{name:{en:'Library'},street_address:{fi:'Street'},divisions:[{type:'muni',ocd_id:'ocd-division/country:fi/kunta:example',name:{fi:p.city}}]},
  '@id':root+'test:123/',super_event:{'@id':root+'test:series/'}};
 const read=async data=>(await studentEvents([p,{...p,city:'Nearby'}],async()=>JSON.stringify({data,meta:{count:data.length}}),now));
 const [b,other]=await read([session,{...session,id:'test:124','@id':root+'test:124/',start_time:'2027-03-01T14:00:00Z'}]);
 assert.equal(b.records.length,1);assert.equal(other.records.length,0);
 assert.equal(programs.convert('linkedevents',b.records[0],b,p,now).aggregatorMeta.seriesId,'test:series');
 for(const change of [{audience:[]},{offers:[]},{event_status:'EventCancelled'},{super_event_type:'recurring'},{description:{en:'Online drop-in'}},
  {description:{en:'Registration required.'}},{start_time:'2026-12-15T13:00:00Z'},{enrolment_end_time:'2027-02-01'}]){
  assert.equal((await read([{...session,...change}]))[0].records.length,0);
 }
});
