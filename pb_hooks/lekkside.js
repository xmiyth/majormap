// The organizer publishes an event page per stop and one shared student portal.
var display=require('./opportunity-presentation.js');
var portal='https://www.lekksideexpo.com/',calendar='https://educationfair.com.ng/students-parents-education-fair-registration/';
function norm(v){return String(v||'').replace(/\s+/g,' ').trim().toLowerCase();}
function venueIn(venue,city){
 var name=norm(venue).replace(/,+$/,'');
 return !!city&&/\b(?:hotel|convention cent(?:er|re))\b/.test(name)&&name.endsWith(' '+norm(city));
}
function convert(r,b,p,now){
 if(!r||!p||!p.city||!p.country||norm(p.city)!==norm(r.city)||norm(p.country)!==norm(r.country)||
    !/^(?:ghana|kenya|nigeria|rwanda|uganda)$/.test(norm(r.country))||
    r.students!==true||r.free!==true||r.available!==true||r.mode!=='in-person'||r.portal!==portal||
    !/^https:\/\/educationfair\.com\.ng\/events\/[a-z0-9-]{1,135}\/$/.test(r.url)||
    typeof r.title!=='string'||r.title.length>170||!norm(r.title).startsWith(norm(r.city)+' international education fair ')||
    typeof r.venue!=='string'||r.venue.length>180||!venueIn(r.venue,r.city)||
    /[<>#]|https?:|\b(?:virtual|online|hybrid|cancelled|canceled|postponed|closed|sold out|waitlist|tba)\b/i.test(r.title+' '+r.venue)||
    typeof r.day!=='string'||!/^\d{4}-\d\d-\d\d$/.test(r.day)||!r.title.endsWith(r.day.slice(0,4)))return null;
 // Clocks on the two public sites can disagree. Only publish the confirmed
 // calendar day and stop showing the entry before that day begins locally.
 var date=Date.parse(r.day),until=Math.min(now+24*3600000,date-12*3600000);
 if(!(until>now)||new Date(date).toISOString().slice(0,10)!==r.day)return null;
 var month='january february march april may june july august september october november december'.split(' ')[new Date(date).getUTCMonth()];
 var edition=norm(r.title).slice((norm(r.city)+' international education fair ').length).replace(',','');
 if(edition!==r.day.slice(0,4)&&edition!==month+' '+r.day.slice(0,4))return null;
 var series=norm(r.country)+'|'+norm(r.city),iso=new Date(date).toISOString();
 return {country:p.country,city:p.city,scope:'local',mode:'in-person',category:'Events',cost:'free',
  title:display.clean(r.title),organizer:'Lekkside Education Fair',status:'published',source:'majormap-aggregator',
  sourceId:'lekkside:'+series,isDemo:false,officialUrl:portal,majors:[],levels:[],
  startsAt:iso,endsAt:iso,deadline:'',expiresAt:new Date(until).toISOString(),
  description:'Meet university and college representatives at '+display.clean(r.venue.replace(/,+$/,'')).replace(/\s*@\s*/g,', ')+'. Discuss admissions, study costs and scholarship options.',
  eligibility:'Students and parents can attend. Students may register before completing their exams.',
  costDetails:'Student admission is free. Confirm study costs directly with the institutions.',
  aggregatorMeta:{catalogProvider:'lekkside',locality:'city',seriesId:series,activities:[],reasons:[],
   sources:[portal,r.url,calendar],sourceUrl:r.url,
   verification:'The organizer lists free student entry and availability for this date. Confirm the time and remaining places before travelling.',
   nextStep:'Open the Lekkside Expo index, choose '+p.city+' under Upcoming fairs and select Register for this event. Bring your registration QR code, certificates and transcripts.'}};
}
module.exports={convert:convert,venueIn:venueIn};
