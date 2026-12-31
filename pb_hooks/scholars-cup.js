// Only the Senior Division. The calendar and organizer FAQ must agree on
// eligibility for the same season. Never derive a deadline from a fee change.
var display=require('./opportunity-presentation.js');
var calendar='https://calendar.scholarscup.org/',faq='https://scholarscup.org/faq/';
var registration='https://registration.scholarscup.org/onlineregistration.html?round=';
var day=86400000;
// Reviewed school contact sources only. No address is stored here. The
// calendar must still name the branch and both pages are checked every run.
var venueSources={
 'Lahore Grammar School 1A1 Senior':['https://lahoregrammarschool.com/1A1/','https://lahoregrammarschool.com/1A1/contactus.html']
};
function venueSource(venue){
 return Object.prototype.hasOwnProperty.call(venueSources,venue)?venueSources[venue]:null;
}
function norm(s){
 return String(s||'').normalize('NFKD').replace(/[\u0300-\u036f'’]/g,'').trim().toLowerCase().replace(/\s+/g,' ');
}
function date(s){
 if(typeof s!=='string'||!/^20\d\d-\d\d-\d\d$/.test(s))return 0;
 var d=Date.parse(s);
 return isFinite(d)&&new Date(d).toISOString().slice(0,10)===s?d:0;
}
function locality(r,p){
 if(!p||!p.city||!p.country||norm(r.city)!==norm(p.city)||norm(r.country)!==norm(p.country)||
    typeof r.address!=='string'||r.address.length>280||typeof r.venue!=='string'||r.venue.length>150||
    !/^[A-Za-zÀ-ž0-9 .,'’&()–-]+$/.test(r.venue)||!/[a-z]/i.test(r.venue)||
    /@|https?:|[;<>]|\b(?:virtual|online|hybrid|tentative|tbc|tba|cancelled|canceled|closed|postponed|unconfirmed)\b/i.test(r.address+' '+r.venue))return false;
 // A round can carry the name of a nearby major city. Also require a whole
 // locality component in the venue address. Never match "Metro <city>".
 var parts=r.address.split(',').map(function(s){return norm(s).replace(/^\d{3,6}(-\d+)? | (?:- [a-z]{2}|\d{3,6}(-\d+)?)$/g,'');});
 if(r.school){
  var source=venueSource(r.venue);
  if(!source||r.school.name!==r.venue||r.school.contact!==source[1]||r.school.branch!==source[0]||
     parts.length<3||parts[parts.length-1]!==norm(p.city)+' '+norm(p.country))return false;
  return true;
 }
 return parts.length>1&&parts[parts.length-1]===norm(p.country)&&parts.indexOf(norm(p.city))>=0;
}
function amount(n){return typeof n==='number'&&n>0&&n<1e8;}
function costs(r){
 if(!/^[A-Z]{3}$/.test(r.currency)||!amount(r.regular)||['team','scholar'].indexOf(r.basis)<0||
    r.early!==null&&(!amount(r.early)||!date(r.earlyUntil))||r.late!==null&&(!amount(r.late)||!date(r.regularUntil))||
    r.earlyUntil!==null&&(!date(r.earlyUntil)||r.earlyUntil>r.first)||
    r.regularUntil!==null&&(!date(r.regularUntil)||r.regularUntil>r.first||r.earlyUntil&&r.earlyUntil>r.regularUntil))return '';
 var unit=r.basis==='team'?'team':'student';
 var text='Regular fee per '+unit+' is '+r.currency+' '+r.regular+(r.regularUntil?' through '+r.regularUntil:'')+'.';
 if(r.early!==null)text+=' Early fee is '+r.currency+' '+r.early+' through '+r.earlyUntil+'.';
 if(r.late!==null)text+=' Late fee is '+r.currency+' '+r.late+'.';
 return text+' Confirm the applicable rate and any payment or travel expenses before registering.';
}
function convert(r,b,p,now){
 if(!r||!b||!locality(r,p)||r.kind!=='regional'||r.status!=='open'||r.senior!==true||r.full!==false||
    (r.remaining!==null&&(!Number.isInteger(r.remaining)||r.remaining<1))||
    !/^20\d\d-[a-z0-9-]{1,120}$/.test(r.id)||r.url!==registration+r.id||r.id.slice(0,4)!==String(r.season)||
    !Number.isInteger(r.season)||b.season!==r.season||b.cutoff!==r.cutoff||!date(r.cutoff)||!b.students||
    !(b.generated<=now&&b.generated>now-day&&Date.parse(r.updated)>0&&Date.parse(r.updated)<=b.generated))return null;
 var first=date(r.first),start=date(r.start),end=date(r.end),last=date(r.last),close=date(r.closes);
 if(!(first>now&&start>=first&&end>=start&&last>=end&&last-first<=7*day&&r.first.slice(0,4)===String(r.season))||
    r.closes!==null&&!(close>now&&close<=first)||!costs(r))return null;
 // Date-only cutoffs have no closing hour. Retire before that date can
 // start in any timezone, and recheck the source every discovery cycle.
 var expiry=Math.min(first,close||first)-14*3600000;
 if(expiry<=now)return null;
 if(r.days!==null&&(!Array.isArray(r.days)||!r.days.length||r.days[0]!==r.start||r.days[r.days.length-1]!==r.end||
    !r.days.every(function(d,i){return date(d)>0&&(!i||d>r.days[i-1]);})))return null;
 if(typeof r.repeat!=='boolean')return null;
 var schedule=r.days&&r.days.length*day!==end-start+day?' Senior Division dates are '+r.days.join(', ')+'.':'';
 var evidence=r.school?venueSource(r.venue):[];
 var id=String(r.season)+'|'+norm(p.country)+'|'+norm(p.city);
 return {country:p.country,city:p.city,scope:'local',mode:'in-person',category:'Competitions',
  title:'World Scholar’s Cup '+r.season+' – '+p.city+' Regional Round, Senior Division',organizer:'The World Scholar’s Cup',
  description:'In-person academic team competition at '+display.clean(r.venue)+' in '+p.city+'.'+schedule+' Check the organizer’s schedule for the Senior Division.',
  eligibility:'Senior Division students must be born on or before '+r.cutoff+' and enrolled in pre-university education on January 1, '+r.season+'. This includes high school students through their final year. Each team may enter one regional round per season.'+(r.repeat?' Returning participants should confirm their eligibility with the organizer before entering.':''),
  cost:'paid',costDetails:costs(r),levels:['Grade 9','Grade 10','Grade 11','Grade 12'],majors:[],
  startsAt:new Date(start).toISOString(),endsAt:new Date(end).toISOString(),deadline:close?new Date(close).toISOString():'',
  expiresAt:new Date(Math.min(now+day,expiry)).toISOString(),
  sourceId:'scholarscup:'+id,officialUrl:r.url,source:'majormap-aggregator',status:'published',isDemo:false,
  aggregatorMeta:{catalogProvider:'scholarscup',locality:'city',seriesId:id,activities:[],reasons:[],
   sourceUrl:calendar+'#r-'+r.id,sources:[r.url,calendar+'#r-'+r.id,faq].concat(evidence),sourceUpdatedAt:r.updated,
   requirements:'Check the age cutoff and school enrollment rules. Confirm any adult supervision, judging and consent requirements with the organizer.',
   verification:'The World Scholar’s Cup calendar lists registration as open.'+(r.school?' The host school confirms the venue location on its contact page.':'')+' Places and fees can change.',
   nextStep:'Open the organizer’s registration page and select the Senior Division. Register with a team or ask to be matched with teammates. Confirm your place before travelling.'}};
}
module.exports={convert:convert,locality:locality,venueSource:venueSource};
