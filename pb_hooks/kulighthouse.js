var policy=require('./aggregator-policy.js');
var index='https://lighthouse.ku.dk/en/events/',campus='https://lighthouse.ku.dk/en/find-lighthouse/';
var day=86400000;
function norm(s){return String(s||'').trim().toLowerCase();}
function matches(address,p){
 if(!p||!p.city||norm(p.country)!=='denmark'||typeof address!=='string'||address.length>150)return false;
 // The English campus directory follows the Danish postal district format.
 var m=/^([A-Za-zÀ-ž .'-]+ \d+[a-zA-Z]?), (\d{4}) ([A-Za-zÀ-ž .'-]+?)(?: [A-Z])?$/.exec(address);
 return !!m&&norm(m[3])===norm(p.city);
}
function convert(r,b,p,now){
 if(!r||!b||!matches(r.address,p)||norm(r.campusAddress)!==norm(r.address)||r.country!=='Denmark'||
    !/^https:\/\/platform\.lighthouse\.ku\.dk\/event\/[a-z0-9-]{1,110}$/.test(r.url)||
    !/^https:\/\/platform\.lighthouse\.ku\.dk\/api\/program\/[0-9a-f-]{36}\/events$/.test(b.feed)||
    !(b.checked>now-3600000&&b.checked<=now)||r.offline!==true||r.students!==true||r.dropIn!==true||
    r.full!==false||r.kind!=='community-breakfast'||!Array.isArray(r.exceptions)||
    !Number.isInteger(r.weekday)||r.weekday<0||r.weekday>6)return null;
 var start=Date.parse(policy.date(r.start)),end=Date.parse(policy.date(r.end));
 var first=Date.parse(policy.date(r.first)),last=Date.parse(policy.date(r.last));
 if(!(start>now&&end-start===3600000&&first<=start&&end<=last&&last-first<366*day)||
    new Date(r.start.slice(0,10)).getUTCDay()!==r.weekday||r.start.slice(11,16)!==r.first.slice(11,16)||
    r.end.slice(11,16)!==r.last.slice(11,16)||r.exceptions.indexOf(r.start.slice(0,10))>=0)return null;
 var id='community-breakfast|'+norm(r.address);
 return {country:p.country,city:p.city,scope:'local',mode:'in-person',category:'Events',status:'published',
  source:'majormap-aggregator',sourceId:'kulighthouse:'+id,officialUrl:r.url,isDemo:false,majors:[],levels:['University'],
  title:'KU Lighthouse Community Breakfast',organizer:'University of Copenhagen',
  startsAt:new Date(start).toISOString(),endsAt:new Date(end).toISOString(),deadline:'',
  expiresAt:new Date(Math.min(now+day,start)).toISOString(),
  description:'Meet KU Lighthouse staff and entrepreneurs to learn about student support for innovation and entrepreneurship at '+r.address+'.',
  eligibility:'For University of Copenhagen students and researchers interested in entrepreneurship and social change.',
  cost:'unknown',costDetails:'Confirm any costs with KU Lighthouse.',
  aggregatorMeta:{catalogProvider:'kulighthouse',seriesId:id,locality:'city',activities:[],reasons:[],
   sources:[r.url,index,campus],sourceUrl:r.url,
   commitment:'One hour. The next scheduled session is on '+r.start.slice(0,10)+' from '+r.start.slice(11,16)+' to '+r.end.slice(11,16)+' local time.',
   verification:'The university calendar and the event page invite students to attend without registration. The venue matches the campus directory.',
   nextStep:'Check the event page for changes, then join the breakfast at KU Lighthouse. No sign-up is required.'}};
}
module.exports={convert:convert,matches:matches};
