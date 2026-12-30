import test from 'node:test';import assert from 'node:assert/strict';
import {atomEntries,applicationForm,calendarEntry,syndicatedDiscovery,registrationLink} from '../src/syndicated-discovery.mjs';
import {robotsAllowed,robotsCrawlDelay} from '../src/policy.mjs';
import backend from '../../../pb_hooks/syndicated-events.js';
const place={country:'Japan',city:'Tokyo'},plan={countryCode:'JP',city:'東京'};
const feed='<feed><title>Organizer グループの新着イベント</title><id>https://group.connpass.com/</id><entry><title>学生歓迎 Webアプリ開発会</title><id>https://group.connpass.com/event/123/</id><summary>開催日時: 2027/01/16 20:00 ～ 22:00&lt;br/&gt;開催場所: 東京都品川区&lt;br/&gt;この会では学生がプログラミングでアプリを作成します。学生の参加を歓迎します。</summary></entry></feed>';
test('publisher feed facts pass city and expiry checks without storing search snippets',()=>{
 const rows=atomEntries(feed,place,plan,Date.parse('2026-12-13'));assert.equal(rows.length,1);
 const bundle={...place,countryCode:'JP',cityAliases:['東京']};assert(backend.convert(rows[0],bundle,place,Date.parse('2026-12-13')));
 assert.equal(atomEntries(feed,{country:'Japan',city:'Osaka'},{...plan,city:'大阪'}).length,0);
 assert.equal(atomEntries(feed,place,plan,Date.parse('2027-01-17')).length,0);
 assert.equal(backend.convert({...rows[0],url:'https://evil.example/event/123/'},bundle,place,Date.parse('2026-12-13')),null);
});
test('generic contact forms do not establish open competition applications',()=>{
 assert.equal(applicationForm('<h2>Заявка на поступление</h2><form>Ваш телефон Отправить</form>'),false);
 assert.equal(applicationForm('<h2>Оставьте данные для участия в конкурсе</h2><form><button>Отправить</button></form>'),true);
 assert.equal(applicationForm('<h2>Оставьте данные для участия в конкурсе</h2><form><button disabled>Отправить</button></form>'),false);
});
const robots='User-agent: Bingbot\nCrawl-delay: 20\nAllow: /\n\nUser-agent: *\nAllow: /*.ics\nAllow: /*/ja.atom\nDisallow: /\nCrawl-delay: 5\n';
const calendar='BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nSUMMARY:学生向けプログラ\r\n ミングハンズオン\r\nDTSTART:20270116T110000Z\r\nDTEND:20270116T130000Z\r\nDESCRIPTION:学生の参加を歓迎します。プログラミングでアプリを作成します。参加には事前の申し込みが必要です。ノートPCを持参してください。\r\nLOCATION:東京都品川区\r\nURL:https://group.connpass.com/event/123/\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n';
test('calendar exports honor the matching robot group and blocked Atom path',()=>{
 assert.equal(robotsCrawlDelay(robots),5);
 assert.equal(robotsAllowed(robots,'https://connpass.com/event/123.ics'),false);
 assert.equal(robotsAllowed(robots,'https://connpass.com/event/123.ics',5),true);
 assert.equal(robotsAllowed(robots,'https://group.connpass.com/ja.atom',5),false);
 assert.equal(robotsAllowed(robots,'https://group.connpass.com/event/123/',5),false);
});
test('folded publisher calendar reaches backend while unsafe or mismatched records fail',()=>{
 const now=Date.parse('2026-12-14'),row=calendarEntry(calendar,place,plan,'123',now);
 assert(row);assert.equal(row.title,'学生向けプログラミングハンズオン');
 const bundle={...place,countryCode:'JP',cityAliases:['東京']};
 assert(backend.convert(row,bundle,place,now));
 for(const bad of [calendar.replace('20270116T110000Z','20260116T110000Z'),calendar.replace('東京都品川区','大阪市'),calendar.replace('学生の参加を歓迎します。','登壇者は学生時代に学びました。'),calendar.replace('END:VEVENT','STATUS:CANCELLED\r\nEND:VEVENT')])assert.equal(calendarEntry(bad,place,plan,'123',now),null);
 assert.equal(calendarEntry(calendar,place,plan,'124',now),null);
 assert.equal(backend.convert({...row,sourceUrl:'https://connpass.com/event/124.ics'},bundle,place,now),null);
});
test('an external directory registration link cannot trigger a connpass request',async()=>{
 const old=globalThis.fetch,seen=[];
 const page=data=>new Response('<p>Student competition</p><script type="application/ld+json">'+JSON.stringify(data)+'</script>');
 globalThis.fetch=async url=>{
  seen.push(String(url));
  if(url.endsWith('/ai.txt'))return new Response('Automated assistants may retrieve, index, summarize, and cite pages');
  if(url.endsWith('/robots.txt'))return new Response('');
  if(url.includes('/hackathons/'))return page({'@type':'ListItem',url:'https://example.stavleak.com/en'});
  return page({'@type':'Event',name:'Student competition',location:'Tokyo, Japan',eventStatus:'EventScheduled',eventAttendanceMode:'Offline',endDate:'2099-01-02',potentialAction:{target:'https://group.connpass.com/event/123/'}});
 };
 try{
  const result=await syndicatedDiscovery(place,{...plan,country:'日本',cityEnglish:'Tokyo'});
  assert.deepEqual(result.diagnostics,['stavleak-public-checked']);assert.deepEqual(result.records,[]);
  assert(seen.includes('https://example.stavleak.com/en'));assert(!seen.some(u=>u.includes('connpass')));
 }finally{globalThis.fetch=old;}
});
test('country calendar discovery needs a publisher address and retains the actual locality',()=>{
 const now=Date.parse('2026-12-14'),country={country:'Japan',city:''};
 const row=calendarEntry(calendar,country,{...plan,city:'',cityEnglish:''},'123',now);
 assert(row);assert.equal(row.city,'東京都品川区');
 const data=backend.convert(row,{...country,countryCode:'JP'},country,now);
 assert.equal(data.city,'東京都品川区');assert.equal(data.aggregatorMeta.locality,'city');
 assert.equal(calendarEntry(calendar.replace('東京都品川区','Unknown venue'),country,plan,'123',now),null);
 assert.equal(backend.convert({...row,venue:'Unknown venue'},{...country,countryCode:'JP'},country,now),null);
});

test('linked team registration needs a printed edition year, future deadline and same origin',()=>{
 const html='<h1>Case Championship 2099</h1><p>Registration closes 5 January.</p><a href="/register">Register</a>';
 const expected={url:'https://organizer.example/register',deadline:'2099-01-05T00:00:00.000Z'};
 assert.deepEqual(registrationLink(html,'https://organizer.example/events','2099-01-05',Date.parse('2098-12-01')),expected);
 assert.equal(registrationLink(html,'https://organizer.example/events','2099-01-05',Date.parse('2099-01-06')),null);
 assert.equal(registrationLink(html.replace('2099',''),'https://organizer.example/events','2099-01-05',Date.parse('2098-12-01')),null);
 assert.equal(registrationLink(html.replace('/register','https://unreviewed.example/register'),'https://organizer.example/events','2099-01-05',Date.parse('2098-12-01')),null);
 assert.equal(applicationForm('<h1>Register your team</h1><form><input name="team"><button>Next</button></form>'),true);
 assert.equal(applicationForm('<h1>Register your team</h1><form><button disabled>Closed</button></form>'),false);
});
