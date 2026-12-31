// VolunteerCleanup's directory repeats an organizer's recurring event for
// each date. Keep one stable identity so the next session replaces it.
var policy=require('./aggregator-policy.js'),display=require('./opportunity-presentation.js');
var listing='https://volunteercleanup.org/event/en/events-lists',faq='https://volunteercleanup.org/faqs/';
function key(s){return String(s||'').toLowerCase().trim().replace(/\s+/g,' ');}
function series(r){return [r.org,r.title,r.street,r.city,r.state].map(key).join('|');}
function convert(r,b,p,now){
 if(!r||!p||!p.city||key(p.country)!=='united states'||r.country!=='United States'||key(p.city)!==key(r.city)||
    !/^[a-z][a-z .'-]{1,65}$/i.test(r.city)||!/^[A-Z]{2}$/.test(r.state)||!/^\d{5}$/.test(r.zip)||
    !r.street||r.street.length>120||!r.title||r.title.length>140||!r.org||r.org.length>90||
    [r.street,r.org,r.title].some(function(s){return !/[a-z]/i.test(s)||s!==display.clean(s)||/@|[<>]|https?:|\d{7}|\b(?:virtual|online|remote|cancelled|canceled|postponed|waitlist|closed)\b/i.test(s);})||
    !/^https:\/\/volunteercleanup\.org\/event\/en\/[a-z0-9-]{1,150}$/.test(r.url)||!Number.isInteger(r.page)||r.page<1||r.page>4||
    !b||b.waiver!==true||!(b.checked<=now&&b.checked>now-3600000)||
    r.students!==true||r.allAges!==true||r.register!==true||r.free!==true||r.confirmed!==true||
    !Number.isInteger(r.remaining)||r.remaining<1||r.remaining>100000)return null;
 var street=r.street+', '+r.city+', '+r.state;
 if(r.listAddress!==street+' '+r.zip||r.address!==street+', '+r.zip+', United States'||r.calendarAddress!==street+', USA '+r.zip)return null;
 var start=Date.parse(policy.date(r.start)),end=Date.parse(policy.date(r.end));
 if(!(start>now&&end>start&&end-start<=12*3600000)||r.start.slice(0,10)!==r.end.slice(0,10))return null;
 var id=series(r),source=listing+(r.page>1?'?page='+r.page:'');
 if(id.length>240)return null;
 return {country:p.country,city:p.city,scope:'local',mode:'in-person',category:'Volunteering',status:'published',
  source:'majormap-aggregator',sourceId:'cleanups:'+id,officialUrl:r.url,isDemo:false,majors:[],
  title:r.title,organizer:r.org,startsAt:new Date(start).toISOString(),endsAt:new Date(end).toISOString(),
  expiresAt:new Date(Math.min(now+86400000,start)).toISOString(),deadline:'',
  levels:['Grade 8 or below','Grade 9','Grade 10','Grade 11','Grade 12','University'],
  description:'Join a local litter cleanup at '+street+' '+r.zip+'. Check the organizer’s meeting point and supply list before attending.',
  eligibility:'Students are welcome. The organizer accepts volunteers of all ages and experience levels. A parent or guardian must sign the waiver for anyone under 18.',
  cost:'free',costDetails:'The volunteer ticket is free. Check any travel or parking costs before attending.',
  aggregatorMeta:{catalogProvider:'cleanups',seriesId:id,locality:'city',activities:[],reasons:[],sources:[r.url,source,faq],sourceUrl:r.url,
   requirements:'Review the waiver and confirm supervision arrangements. VolunteerCleanup recommends that volunteers under 14 work alongside a parent or older sibling.',
   verification:'VolunteerCleanup lists free tickets. The calendar confirms the date and site. Check weather updates and remaining places before travelling.',
   nextStep:'Select a free ticket on the event page, choose Get Tickets and complete the organizer’s registration and waiver.'}};
}
module.exports={convert:convert,series:series};
