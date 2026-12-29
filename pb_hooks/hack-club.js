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
 return {title:r.name,organizer:'Listed by Hack Club Hackathons',category:'Hackathons',country:p.country,city:p.city,scope:'local',mode:'in-person',
  description:'In-person hackathon listed in the Hack Club high school directory. The event website links to registration. Check the venue, schedule and project rules there.',
  eligibility:'Listed for high school participants. Confirm age, enrollment, guardian consent and any approval requirements with the organizer.',
  cost:'unknown',costDetails:'Confirm admission and travel costs on the event website.',
  startsAt:r.start,endsAt:r.end,deadline:'',expiresAt:new Date(Math.min(Date.parse(r.start),now+48*3600000)).toISOString(),
  officialUrl:url,source:'majormap-aggregator',sourceId:'hackclub:'+r.id,status:'published',isDemo:false,majors:[],levels:['Grade 9','Grade 10','Grade 11','Grade 12'],
  aggregatorMeta:{catalogProvider:'hackclub',locality:'city',sourceUrl:link,sources:[link,url],activities:[],reasons:[],
   verification:'Source: Hack Club Hackathons. The organizer site lists the city and a registration link. Admission and remaining places are unconfirmed.',
   nextStep:'Check the current rules and register through the event website.'}};
}
function ingest(app,b,p,now){
 var out={published:0,preserved:0};
 if(!b||b.provider!=='hackclub')return out;
 b.records.slice(0,2).forEach(function(r){
  var data=convert(r,b,p,now);if(!data)return;
  var key=$security.sha256(data.officialUrl);
  var old=app.findRecordsByFilter('opportunities','sourceId = {:id} || urlKey = {:key} || officialUrl = {:url} || (title = {:title} && startsAt = {:start} && country = {:country} && city = {:city})','',1,0,{id:data.sourceId,key:key,url:data.officialUrl,title:data.title,start:data.startsAt.replace('T',' '),country:p.country,city:p.city})[0];
  if(old&&(old.getString('source')!==data.source||old.getString('sourceId')!==data.sourceId)){out.preserved++;return;}
  require('./opportunity-presentation.js').apply(data,[],old);
  var record=old||new Record(app.findCollectionByNameOrId('opportunities'));
  Object.keys(data).forEach(function(k){record.set(k,data[k]);});
  record.set('urlKey',key);record.set('dedupeKey',$security.sha256(data.sourceId));
  record.set('verifiedAt',new Date(now).toISOString());record.set('importedAt',new Date(now).toISOString());app.save(record);out.published++;
 });
 return out;
}
module.exports={active:active,matches:matches,convert:convert,ingest:ingest};
