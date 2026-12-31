// Recheck the organizer's offer and the school booking evidence before saving.
var policy=require('./aggregator-policy.js'),display=require('./opportunity-presentation.js');
var index='https://www.ylaaus.com/sylc';
function same(a,b){return typeof a==='string'&&typeof b==='string'&&a.trim().toLowerCase()===b.trim().toLowerCase();}
function convert(r,b,p,now){
 if(!r||!p||!b||!p.city||!same(p.country,'Australia')||!same(p.city,r.city)||r.country!=='AU'||
    !/^[A-Za-z][A-Za-z ]{1,60}$/.test(r.city)||!/^https:\/\/www\.ylaaus\.com\/sylc\/[a-z0-9-]{1,64}sylc$/.test(r.url)||
    r.code!==r.url.split('/').pop().toUpperCase()||!r.venue||r.venue.length>140||
    typeof r.street!=='string'||!r.street||r.street.length>120||!/^([A-Z]{2,3}) \d{4}$/.test(r.region)||
    r.address!==r.street+', '+r.city+' '+r.region||/[<>@]|https?:|\b(?:online|virtual|hybrid|tba|cancelled|closed|waitlist)\b/i.test(r.venue+' '+r.address)||
    r.inPerson!==true||r.years!=='7-12'||r.scheduled!==true||r.schoolBooking!==true||r.studentOffer!==true||
    r.currency!=='AUD'||!Number.isFinite(r.student)||!Number.isFinite(r.teacher)||r.student<=0||r.teacher<=0||
    !(b.checked>now-3600000&&b.checked<=now))return null;
 var start=Date.parse(policy.date(r.start)),end=Date.parse(policy.date(r.end)),opened=Date.parse(r.validFrom);
 if(!(start>now&&end>start&&end-start<12*3600000&&opened>0&&opened<now)||
    !/^20\d\d-\d\d-\d\d$/.test(r.validFrom)||new Date(opened).toISOString().slice(0,10)!==r.validFrom||
    r.start.slice(0,10)!==r.end.slice(0,10)||r.start.slice(0,10)!==r.date||!/^\d{1,2}:\d\d[ap]m$/.test(r.doors))return null;
 var year=r.date.slice(0,4),id='sylc|'+year+'|'+r.city.toLowerCase();
 return {country:p.country,city:p.city,scope:'local',mode:'in-person',category:'Events',status:'published',
  source:'majormap-aggregator',sourceId:'ylaa:'+id,officialUrl:r.url,isDemo:false,majors:[],
  title:'Secondary Youth Leadership Conference '+year+' – '+p.city,organizer:'Youth Leadership Academy Australia',
  startsAt:new Date(start).toISOString(),endsAt:new Date(end).toISOString(),deadline:'',
  expiresAt:new Date(Math.min(now+86400000,start)).toISOString(),
  levels:['Grade 8 or below','Grade 9','Grade 10','Grade 11','Grade 12'],
  description:'One-day leadership conference for secondary students at '+display.clean(r.venue)+', '+display.clean(r.address)+'. Doors open at '+r.doors+' local time.',
  eligibility:'For students in Years 7 to 12 at independent, Catholic or public schools. School booking and approval are required.',
  cost:'paid',costDetails:'AUD '+r.student+' per student and AUD '+r.teacher+' per accompanying teacher. The booking form requires payment within 14 days of purchase to confirm tickets.',
  aggregatorMeta:{catalogProvider:'ylaa',seriesId:id,locality:'city',activities:[],reasons:[],sources:[r.url,index],sourceUrl:r.url,
   requirements:'Ask your school to arrange approval, transport and supervision.',
   verification:'The organizer lists a student ticket and school booking forms for this venue and date. Confirm availability before making travel plans.',
   nextStep:'Ask a school representative to select Register Now on the event page. They can request an invoice or pay by card and should confirm the booking.'}};
}
module.exports={convert:convert};
