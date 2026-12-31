// Bind every organizer to its public calendar and instructions. City values come
// from the organizer's physical venue. Registration is never submitted here.
var sites={
 penn:{url:'https://pennapps.com/',extra:[],max:196608,country:'United States',duration:2,title:/^PennApps [IVXL]+$/},
 brebeuf:{url:'https://brebeufhackathon.com/',extra:['https://brebeufhackathon.com/register.html'],max:65536,country:'Canada',duration:1,title:/^BrébeufHx \d+\.\d+$/},
 campus:{url:'https://calgaryhacks.ca/',extra:['https://calgaryhacks.ca/faq'],max:524288,country:'Canada',duration:1,title:/^[A-Za-z]+Hacks 20\d\d$/},
 cis:{url:'https://hkhacks.org/',extra:[],max:65536,country:'Hong Kong',duration:7,title:/^HK Hacks 20\d\d$/},
 junior:{url:'https://www.hkjic.org/register',extra:['https://www.hkjic.org/rules'],max:65536,country:'Hong Kong',duration:0,title:/^HKJIC 20\d\d$/}
};
function norm(value){return String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();}
function date(value){
 if(!/^20\d\d-\d\d-\d\d$/.test(value))return 0;
 var d=Date.parse(value);
 return isFinite(d)&&new Date(d).toISOString().slice(0,10)===value?d:0;
}
function convert(r,b,p,now){
 if(!r||!p||!Object.prototype.hasOwnProperty.call(sites,r.key)||!p.city||norm(p.city)!==norm(r.city)||
    !/^[A-Za-zÀ-ž -]{2,60}$/.test(r.city)||r.free!==true||r.open!==true||r.students!==true||
    r.mode!==(r.key==='cis'?'mixed':'in-person'))return null;
 var site=sites[r.key],start=date(r.start),end=date(r.end),close=date(r.deadline),day=86400000;
 if(p.country!==site.country||r.url!==site.url||!site.title.test(r.title)||start<=now||
    end-start!==day*site.duration||(r.key==='brebeuf'?r.deadline!==null:!(close>now&&close<=start))||
    /20\d\d$/.test(r.title)&&!r.title.endsWith(r.start.slice(0,4)))return null;
 // Day precision. Stop signups before the local date can begin. No deadline
 // is invented for a school which only announces an open registration.
 var expiry=Math.min(now+day,(close||start)-14*3600000);
 if(expiry<=now)return null;
 var series=r.key+'-'+r.start.slice(0,4),levels=['Grade 9','Grade 10','Grade 11','Grade 12'];
 var m={catalogProvider:'schoolhacks',locality:'city',seriesId:series,activities:[],reasons:[],datePrecision:'date',
  sources:[site.url].concat(site.extra),sourceUrl:site.url,
  verification:'The organizer invites applications for this edition. Confirm admission, availability and the schedule before travel.'};
 var data={title:r.title,category:r.key==='junior'?'Competitions':'Hackathons',country:p.country,city:p.city,scope:'local',mode:r.mode,
  sourceId:'schoolhacks:'+series,officialUrl:site.url,source:'majormap-aggregator',status:'published',isDemo:false,majors:[],levels:levels,
  cost:'free',costDetails:'The organizer lists free entry. Check travel expenses separately.',
  startsAt:new Date(start).toISOString(),endsAt:new Date(end).toISOString(),deadline:close?new Date(close).toISOString():'',
  expiresAt:new Date(expiry).toISOString(),aggregatorMeta:m};
 if(r.key==='penn'){
  if(r.venue!=='University of Pennsylvania')return null;
  data.organizer='PennApps';levels.push('University');
  data.description='Work alone or in a team of two to four at the University of Pennsylvania in '+p.city+'. Team formation is available on the first day.';
  data.eligibility='High school, undergraduate and graduate students may apply. An engineering major is not required.';
  m.requirements='Bring a laptop, toiletries and sleeping gear if possible.';
  m.nextStep='Choose Apply Now on the event website and sign in to submit an application.';
 }else if(r.key==='brebeuf'){
  if(r.venue!=='Collège Jean-de-Brébeuf')return null;
  data.organizer='BrébeufHx';
  data.description='Build a project or take on coding challenges at Collège Jean-de-Brébeuf in '+p.city+'. Solo participation is allowed. Team limits are two for Beginner, three for Advanced and four for Project.';
  data.eligibility='Quebec high school and CÉGEP students. High school participants must leave by 10 PM Friday and may return at 7 AM Saturday.';
  data.costDetails='Admission, meals and snacks are free.';
  m.requirements='Bring a laptop and charger. Only CÉGEP students may stay overnight.';
  m.nextStep='Select Register on the event page to request a place. Check that your ticket is confirmed.';
 }else if(r.key==='campus'){
  if(!Number.isInteger(r.spots)||r.spots<1||r.spots>99999||r.venue!=='University of '+r.city||
     r.title!==r.city+'Hacks '+r.start.slice(0,4)||!(date(r.confirm)>=close&&date(r.confirm)<start))return null;
  data.organizer='Computer Science Undergraduate Society';levels.push('University');m.ageMin=14;
  data.description='Build a project from scratch and present it to judges at the '+r.venue+'. Work solo or in a team of up to five.';
  data.eligibility='Anyone aged 14 or older may enter, including high school and university students. Participants under 18 need parent or guardian consent to check in.';
  data.costDetails='Entry and meals for checked-in participants are free. Travel and accommodation are not covered.';
  m.requirements='Bring a laptop, charger and photo ID. Only confirmed participants can check in.';
  m.nextStep='Create and verify your account, then register. Places are first come, first served. Confirm your spot by '+r.confirm+' at 11:59 PM Alberta time.';
 }else{
  if(r.venue!=='Chinese International School'||r.city!==p.country)return null;
  if(r.key==='cis'){
   data.organizer='CIS Computer Science Council';levels.pop();m.ageMin=11;m.ageMax=18;
   data.description='Build a project for the hackathon and present it at Chinese International School, 1 Hau Yuen Path, Braemar Hill. At least one teammate must attend both Saturdays on site.';
   data.eligibility='Students aged 11–18 in grades 6–11 from Hong Kong or the Greater Bay Area may enter. Students elsewhere may join a team remotely.';
   m.requirements='Teams of up to five. Each student must register with a parent or guardian and use the same team name. On-site individuals can ask for a team.';
   m.nextStep='Select Register and use a Google account, or choose the Tencent form from mainland China. Complete the final two sections with a parent or guardian.';
  }else{
   data.organizer='CIS Competitive Programming Team';
   data.description='Individual programming competition at Chinese International School, 1 Hau Yuen Path, Braemar Hill. Entry is first come, first served.';
   data.eligibility='Students in grades 6–12 enrolled at a school in Hong Kong on the competition day. Problem setters, testers and anyone who has seen the problems in advance cannot enter.';
   m.requirements='Bring a charged laptop, photo ID, a pencil and an eraser.';
   m.nextStep='Choose Register now. Enter once with a parent or guardian and accept the code of conduct together. Check your confirmation email.';
  }
 }
 return data;
}
module.exports={sites:sites,norm:norm,convert:convert};
