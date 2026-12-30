// Keep only the dated session's public facts. Registration stays on the
// original event page, never a shortened or user-supplied URL.
var policy=require('./aggregator-policy.js'),display=require('./opportunity-presentation.js');
function norm(value){return String(value||'').trim().toLowerCase().replace(/\s+/g,' ');}
function convert(r,b,p,now){
 if(!r||!p||!p.city||norm(p.country)!=='india'||r.country!=='India'||norm(r.city)!==norm(p.city)||
    !/^(?:high school |undergraduate |graduate )?students$/.test(r.studentGroup)||
    !/^[A-Za-z][A-Za-z ]{1,79}$/.test(r.city)||r.mode!=='in-person'||r.students!==true||r.registrationOpen!==true||
    r.feed!=='https://educationusa.in/eventcenter/'+norm(r.city).replace(/ /g,'-')+'/feed/'||
    !/^https:\/\/educationusa\.in\/event\/[a-z0-9-]{1,140}\/$/.test(r.url)||
    !r.venue||r.venue.length>200||r.venue.indexOf(',')<1||norm(r.venue.split(',').pop())!==norm(p.city)||
    !r.title||r.title.length>180||!display.clean(r.title)||!/[a-z]/i.test(r.title)||
    /@|https?:|[<>]|\b(?:cancelled|canceled|online|virtual|webinar|closed|hybrid|zoom)\b/i.test(r.venue+' '+r.title))return null;
 var start=Date.parse(policy.date(r.start)),end=Date.parse(policy.date(r.end));
 if(!(start>now&&end>start&&end-start<=12*3600000&&r.published>0&&r.published<=now&&r.published<=b.generated&&b.generated<=now))return null;
 var title=display.clean(r.title),audience=r.studentGroup.charAt(0).toUpperCase()+r.studentGroup.slice(1);
 var levels=r.studentGroup==='high school students'?['Grade 9','Grade 10','Grade 11','Grade 12']:r.studentGroup==='students'?[]:['University'];
 return {country:p.country,city:p.city,scope:'local',mode:'in-person',category:/\b(?:workshop|masterclass)\b/i.test(title)?'Workshops':'Events',
  title:title,organizer:'EducationUSA India',status:'published',source:'majormap-aggregator',isDemo:false,
  sourceId:'educationindia:'+r.url.split('/')[4],officialUrl:r.url,majors:[],levels:levels,
  startsAt:new Date(start).toISOString(),endsAt:new Date(end).toISOString(),deadline:'',
  expiresAt:new Date(Math.min(start,now+24*3600000)).toISOString(),
  description:'EducationUSA India lists an in-person session at '+display.clean(r.venue)+'. Advance registration is required.',
  eligibility:audience+' are among the invited participants. Confirm age, enrollment and venue access requirements before attending.',
  cost:r.free?'free':'unknown',costDetails:r.free?'The organizer lists free admission.':'Confirm admission costs with the organizer.',
  aggregatorMeta:{catalogProvider:'educationindia',locality:'city',seriesId:norm(title),activities:[],reasons:[],
   sources:[r.url,r.feed,'https://educationusa.in/events/'],sourceUrl:r.url,sourceUpdatedAt:new Date(b.generated).toISOString(),
   verification:'The EducationUSA India calendar and the event page agree on the venue, schedule and registration link. A place is not guaranteed.',
   nextStep:'Use Register Now on the EducationUSA India event page and check your registration confirmation before travelling.'}};
}
module.exports={convert:convert};
