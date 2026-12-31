// ProCUP's programming contest and AI hackathon have separate applications,
// fees and judging. Count each once per edition, including the awards day.
var root='https://procup.maju.edu.pk',day=86400000;
function date(label){
 var parts=/^(\d{1,2}) ([A-Za-z]+) (20\d\d)$/.exec(label);
 if(!parts)return 0;
 var month='January February March April May June July August September October November December'.split(' ').indexOf(parts[2]);
 var d=new Date(Date.UTC(+parts[3],month,+parts[1]));
 return month>=0&&d.getUTCMonth()===month?d.getTime():0;
}
function convert(r,b,p,now){
 if(!r||!p||p.country!=='Pakistan'||r.countryCode!=='PK'||!p.city||typeof r.city!=='string'||
    p.city.toLowerCase()!==r.city.toLowerCase()||!/^[A-Za-z ]{2,64}$/.test(r.city)||
    r.organizer!=='MAJU CodeCraft'||r.venue!=='Mohammad Ali Jinnah University (MAJU), '+r.city||
    !/^Mohammad Ali Jinnah University, [A-Za-z0-9 ,.-]{2,145}$/.test(r.address)||!r.address.endsWith(', '+r.city)||
    r.mode!=='in-person'||r.students!==true||r.registration!==true||
    !/^ProCUP 20\d\d$/.test(r.edition)||!/^[A-Za-z]{2,24} [A-Za-z]{2,24}$/.test(r.name)||
    r.url!==root+'/'+r.name.toLowerCase().replace(' ','-')||['AI Hackathon','Competitive Programming'].indexOf(r.kind)<0||
    !/^[1-9]\d?,\d{3}$/.test(r.early)||!/^[1-9]\d?,\d{3}$/.test(r.regular)||
    Number(r.early.replace(',',''))>=Number(r.regular.replace(',',''))||
    !/^(?:[1-9]|[12]\d|3[01]) (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/.test(r.through))return null;
 if(![r.starts,r.ends].every(function(s){return /^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d\+05:00$/.test(s)&&Date.parse(s)>now;}))return null;
 var start=Date.parse(r.starts.slice(0,10)),end=Date.parse(r.ends.slice(0,10)),close=date(r.deadline);
 // The organizer's calendar and visible schedule agree on dates but differ
 // on the opening hour. Use calendar dates and retire before the deadline day.
 var expiry=Math.min(now+day,close-5*3600000);
 if(!(expiry>now&&close<=start&&end===start+day)||String(r.edition).slice(-4)!==r.starts.slice(0,4)||
    new Date(start).toISOString().slice(0,10)!==r.starts.slice(0,10)||new Date(end).toISOString().slice(0,10)!==r.ends.slice(0,10))return null;
 var hack=r.kind==='AI Hackathon',id=r.edition.slice(-4)+'-'+r.kind.toLowerCase().replace(' ','-');
 var task=hack?'Build a working AI product on site and demonstrate it on the second day.':
  'Solve timed programming problems on the first day. Internet access is limited to the contest judge. Awards are on the second day.';
 return {title:r.name+' – '+r.kind+' at '+r.edition,organizer:r.organizer,category:hack?'Hackathons':'Competitions',
  country:p.country,city:p.city,scope:'local',mode:'in-person',levels:['Grade 11','Grade 12','University'],majors:[],
  description:task+' The event takes place at '+r.address+'.',
  eligibility:'Open to students and learners across Pakistan. Intermediate, A-Level and equivalent students have priority. University students from any program or year can apply.',
  cost:'paid',costDetails:'The regular fee is PKR '+r.regular+' per team. The early rate is PKR '+r.early+' through '+r.through+'.',
  startsAt:new Date(start).toISOString(),endsAt:new Date(end).toISOString(),deadline:new Date(close).toISOString(),
  expiresAt:new Date(expiry).toISOString(),sourceId:'procup:'+id,officialUrl:r.url,source:'majormap-aggregator',status:'published',isDemo:false,
  aggregatorMeta:{catalogProvider:'procup',locality:'city',seriesId:id,datePrecision:'date',activities:[],reasons:[],
   sources:[r.url,root+'/',root+'/register'],sourceUrl:r.url,
   requirements:'Form a team of two or three. Bring a CNIC or B-Form, student ID, laptop and charger. Participants under 18 need guardian consent and must leave by 6 PM unless a guardian attends.',
   verification:'The organizer lists a separate registration and fee for this competition. Confirm available places, the rulebook and arrival time before travelling.',
   nextStep:'Select Register your team on the competition page. Complete one registration form per team and follow the payment instructions.'}};
}
module.exports={convert:convert};
