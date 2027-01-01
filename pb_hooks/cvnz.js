var policy=require('./aggregator-policy.js');
var root='https://cvnz.volunteerportal.co.nz/';
function norm(s){return String(s||'').trim().toLowerCase();}
function addressMatches(address,city){
 var tail=city+' NEW ZEALAND';
 if(address===tail)return true;
 if(typeof address!=='string'||address.length>150||!address.endsWith(' '+tail))return false;
 var street=address.slice(0,-tail.length-1);
 return /^(?:[A-Za-zÀ-ž '-]+ Campus )?\d{1,5} [A-Za-zÀ-ž '-]+ (?:Rd|Road|St|Street|Lane|Drive|Ave|Avenue)(?: [A-Za-zÀ-ž '-]+)?$/.test(street);
}
// The directory can list a regional branch as the city. Require the actual
// venue in the event title, and compare its city with the Where field too.
function project(title,city){
 if(!/^[A-Za-zÀ-ž '-]{2,50}$/.test(city)||typeof title!=='string'||title.length>130||
    !title.endsWith(', '+city)||/\b(?:regional|district|coast|online|cancelled|closed)\b/i.test(title))return;
 var site=title.slice(0,-city.length-2);
 if(site==='CVNZ Community Nursery')return 'nursery';
 if(!/^[A-Za-zÀ-ž ',.-]+$/.test(site))return;
 if(/^(?:Tree Rescue(?: at)?|Bring your Tamariki to) [^,]+ (?:Station|Park|Reserve)(?: and play area)?(?:, [^,]+)?$/i.test(site)||
    /^[^,]+ Landing Tree Releasing$/i.test(site))return 'trees';
 if(/^Weed Busting at [^,]+ (?:Reserve|Park)$/i.test(site))return 'weeds';
 if(/^Connecting People With Parks, [^,]+ (?:Reserve|Park)$/i.test(site))return 'parks';
}
function convert(r,b,p,now){
 if(!r||!b||!p||!p.city||norm(p.country)!=='new zealand'||r.country!=='New Zealand'||norm(p.city)!==norm(r.city)||
    !r.kind||project(r.title,r.city)!==r.kind||r.detailCity!==r.city.toUpperCase()||!addressMatches(r.address,r.detailCity)||
    !/^https:\/\/cvnz\.volunteerportal\.co\.nz\/Web\/Events\/Event_Display\.aspx\?EventKey=[A-Z0-9]{3,30}$/.test(r.url)||
    b.students!==true||b.fitness!==true||!(b.checked>now-3600000&&b.checked<=now)||
    r.register!==true||r.activity!==true||!Number.isInteger(r.remaining)||r.remaining<1||r.remaining>10000||
    typeof r.parent14!=='boolean'||typeof r.packedLunch!=='boolean'||typeof r.group5!=='boolean')return null;
 var start=Date.parse(policy.date(r.start)),end=Date.parse(policy.date(r.end));
 if(!(start>now&&end>start&&end-start<=10*3600000)||!/[+]1[23]:00$/.test(r.start)||
    r.start.slice(-6)!==r.end.slice(-6)||r.start.slice(0,10)!==r.end.slice(0,10)||
    r.listDate!==r.start.slice(8,10)+'/'+r.start.slice(5,7)+'/'+r.start.slice(2,4))return null;
 // CVNZ rotates sites between sessions of a programme.
 var id=norm(r.city)+'|'+r.kind;
 var street=r.address.slice(0,-(r.detailCity+' NEW ZEALAND').length).trim();
 var intro={trees:'Help young native trees grow by clearing competing vegetation.',
  nursery:'Help repot native seedlings and remove weeds at the community nursery.',
  weeds:'Learn to identify and control invasive weeds as part of a local restoration project.',
  parks:'Help a conservation team care for local parks. Tasks vary by season.'}[r.kind];
 var requirements='No special skills are needed. Volunteers should be reasonably fit.';
 if(r.packedLunch)requirements+=' Bring lunch, water, long sleeves, a hat, a waterproof jacket and sturdy covered shoes.';
 if(r.kind==='nursery')requirements+=' Bring water, a sunhat and gloves if you have them.';
 if(r.group5)requirements+=' Groups of five or more should contact the organizer.';
 return {country:p.country,city:p.city,scope:'local',mode:'in-person',category:'Volunteering',status:'published',
  source:'majormap-aggregator',sourceId:'cvnz:'+id,officialUrl:r.url,isDemo:false,majors:[],
  title:r.title,organizer:'Conservation Volunteers New Zealand',
  startsAt:new Date(start).toISOString(),endsAt:new Date(end).toISOString(),deadline:'',
  expiresAt:new Date(Math.min(start,now+86400000)).toISOString(),
  levels:r.parent14?['Grade 9','Grade 10','Grade 11','Grade 12','University']:['University'],
  description:intro+(street?' The event is at '+street+', '+r.city+'.':'')+' Check the event page for meeting instructions.',
  eligibility:'The conservation volunteer programme welcomes students. '+(r.parent14?'Volunteers aged 14 and younger must be supervised by a parent or legal guardian.':'Ask the organizer about supervision and age requirements before registering anyone under 18.'),
  cost:'unknown',costDetails:'Check any participation and travel costs with the organizer.',
  aggregatorMeta:{catalogProvider:'cvnz',seriesId:id,locality:'city',activities:[],reasons:[],sources:[r.url,root],sourceUrl:r.url,
   requirements:requirements,commitment:'One session on '+r.start.slice(0,10)+' from '+r.start.slice(11,16)+' to '+r.end.slice(11,16)+' local time.',
   verification:'The official volunteer calendar links to registration. The event page confirmed available places at the last check.',
   nextStep:'Sign in or create an account on the official volunteer portal, check availability and register for the event.'}};
}
module.exports={convert:convert,project:project,addressMatches:addressMatches};
