// https://hackathons.hackclub.com/data/ requires a linked credit.
// The published directory is for high school hackathons. No virtual
// event is presumed worldwide, and a listed city needs organizer evidence.
var policy=require('./aggregator-policy.js');
function active(r,now){
 return !!r&&r.virtual===false&&r.hybrid===false&&typeof r.city==='string'&&!!r.city.trim()&&
  typeof r.name==='string'&&r.name.trim().length>=3&&r.name.length<=180&&!/[<>]/.test(r.name)&&
  /^[a-zA-Z0-9_-]{3,60}$/.test(r.id)&&!!policy.canonical(r.website)&&/^[A-Z]{2}$/.test(r.countryCode)&&
  typeof r.latitude==='number'&&Math.abs(r.latitude)<=90&&typeof r.longitude==='number'&&Math.abs(r.longitude)<=180&&
  Date.parse(r.start)>now&&Date.parse(r.end)>Date.parse(r.start);
}
function norm(v){return String(v||'').normalize('NFKC').trim().toLowerCase();}
function matches(r,p,code,now){
 return active(r,now)&&r.countryCode===code&&norm(r.country)===norm(p.country)&&norm(r.city)===norm(p.city);
}
function convert(r,b,p,now){
 if(!matches(r,p,b.countryCode,now)||r.confirmed!==true)return null;
 var url=policy.canonical(r.website),link='https://hackathons.hackclub.com';
 var data={title:r.name,organizer:'Listed by Hack Club Hackathons',category:'Hackathons',country:p.country,city:p.city,scope:'local',mode:'in-person',
  description:'In-person hackathon listed in the Hack Club high school directory. The event website links to registration. Check the venue, schedule and project rules there.',
  eligibility:'Listed for high school participants. Confirm age, enrollment, guardian consent and any approval requirements with the organizer.',
  cost:'unknown',costDetails:'Confirm admission and travel costs on the event website.',
  startsAt:r.start,endsAt:r.end,deadline:'',expiresAt:new Date(Math.min(Date.parse(r.start),now+48*3600000)).toISOString(),
  officialUrl:url,source:'majormap-aggregator',sourceId:'hackclub:'+r.id,status:'published',isDemo:false,majors:[],levels:['Grade 9','Grade 10','Grade 11','Grade 12'],
  aggregatorMeta:{catalogProvider:'hackclub',locality:'city',sourceUrl:link,sources:[link,url],activities:[],reasons:[],
   verification:'Source: Hack Club Hackathons. The organizer site lists the city and a registration link. Admission and remaining places are unconfirmed.',
   nextStep:'Check the current rules and register through the event website.'}};
 if(r.build){
  var build=r.build,until=Date.parse(build.activeUntil),meta=data.aggregatorMeta;
  if(!/^https:\/\/[a-z0-9-]+\.hackclub\.com\/?$/.test(url)||!(until>now)||
    !Number.isInteger(build.hours)||build.hours<1||build.hours>999||
    !Number.isInteger(build.min)||!Number.isInteger(build.max)||build.min<10||build.min>17||build.max<15||build.max>19||build.max<build.min)return null;
  data.description='In-person Hack Club hackathon in '+p.city+'. Build projects before the event to earn an invitation.';
  data.eligibility='High school students aged '+build.min+'–'+build.max+'. Check enrollment and guardian-consent rules with the organizer.';
  data.cost='free';data.costDetails='Free attendance. Confirm travel arrangements and any other expenses with Hack Club.';
  data.expiresAt=new Date(Math.min(Date.parse(data.expiresAt),until)).toISOString();
  meta.sources.push('https://events-api.hackclub.dev/api/programs/active');
  meta.requirements='Complete '+build.hours+' hours of project work to earn an invitation.';
  meta.nextStep='Sign up on the event website and follow its project and approval rules before arranging travel.';
  meta.verification='Hack Club Hackathons and the active program directory match the organizer’s scheduled event. Admission requires an invitation.';
  meta.ageMin=build.min;meta.ageMax=build.max;
 }
 return data;
}
function ingest(app,b,p,now){
 var out={published:0,preserved:0};
 if(!b||b.provider!=='hackclub')return out;
 b.records.slice(0,2).forEach(function(r){
  var data=convert(r,b,p,now);if(!data)return;
  var key=$security.sha256(data.officialUrl);
  var old=app.findRecordsByFilter('opportunities','sourceId = {:id} || urlKey = {:key} || officialUrl = {:url} || (title = {:title} && startsAt = {:start} && country = {:country} && city = {:city})','',1,0,{id:data.sourceId,key:key,url:data.officialUrl,title:data.title,start:data.startsAt.replace('T',' '),country:p.country,city:p.city})[0];
  if(old&&(old.getString('source')!==data.source||old.getString('sourceId')!==data.sourceId)){out.preserved++;return;}
  var display=require('./opportunity-presentation.js'),caches=[];
  if(r.build&&/^[-A-Za-z0-9 .!]+$/.test(r.name)){
   var input=display.input(data);
   caches.push({version:display.VERSION,hash:$security.sha256(input),language:'en',fields:JSON.parse(input).fields,sourceId:data.sourceId});
  }
  display.apply(data,caches,old);
  var record=old||new Record(app.findCollectionByNameOrId('opportunities'));
  Object.keys(data).forEach(function(k){record.set(k,data[k]);});
  record.set('urlKey',key);record.set('dedupeKey',$security.sha256(data.sourceId));
  record.set('verifiedAt',new Date(now).toISOString());record.set('importedAt',new Date(now).toISOString());app.save(record);out.published++;
 });
 return out;
}
module.exports={active:active,matches:matches,convert:convert,ingest:ingest};
