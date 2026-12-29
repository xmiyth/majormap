// Reviewed API terms: https://www.hackathonmaxxing.com/dev (free reuse with links/attribution).
var english=require('./opportunity-presentation.js').templates.hackathonmaxxing;
var relevance=require('./student-relevance.js');
function norm(v){return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
function slug(v){return norm(v).replace(/\s+/g,'-');}
function countryName(v){return norm(v).replace(/^the\s+/,'');}
function review(row,bundle,location,now){
 if(!row || !location.city || !location.country || !bundle.city || countryName(bundle.city.country)!==countryName(location.country))return {reason:'wrong-country'};
 var aliases=[location.city].concat(bundle.cityAliases || []).map(norm);
 if(aliases.indexOf(norm(bundle.city.name))<0 || row.city!==bundle.city.slug || countryName(row.country)!==countryName(location.country))return {reason:'wrong-city-or-country'};
 // A metro feed slug is not evidence that an outlying municipality is the saved city.
 if(row.location && aliases.indexOf(norm(String(row.location).split(',')[0]))<0)return {reason:'wrong-venue-city'};
 if(row.mode!=='in-person' || (!row.venue && !row.location) || /\b(?:live stream|livestream|online only|virtual only)\b/i.test(row.summary||row.description||''))return {reason:'physical-locality-unconfirmed'};
 if(!row.organizer||!row.title)return {reason:'incomplete-evidence'};
 var start=Date.parse(row.start),end=Date.parse(row.end),updated=Date.parse(bundle.updatedAt),deadline=row.reg_deadline?Date.parse(row.reg_deadline):null;
 if(!isFinite(updated)||updated>now+86400000||now-updated>7*86400000)return {reason:'stale-feed'};
 if(!isFinite(start)||!isFinite(end)||end<start)return {reason:'invalid-dates'};
 if(start<=now||/^(cancelled|canceled|postponed|ended)$/.test(row.status)||/\b(postponed|cancelled|canceled|date tbd|date tbc)\b/i.test(row.title))return {reason:'inactive-event'};
 if(row.status!=='upcoming')return {reason:'status-unconfirmed'};
 if(row.reg_deadline && !isFinite(deadline))return {reason:'invalid-deadline'};
 if(row.reg_deadline && deadline<=now)return {reason:'registration-deadline-passed'};
 if(!/^https:\/\/www\.hackathonmaxxing\.com\/event\/[a-z0-9-]+$/.test(row.page_url || '') || !/^[a-zA-Z0-9:_-]{1,180}$/.test(row.id || ''))return {reason:'source-url'};
 var description=String(row.description || row.summary || '').replace(/<[^>]*>/g,' ').trim().slice(0,6000);
 if(/\b(?:sold out|at full capacity|registration (?:is )?closed|applications (?:are )?closed|waitlist only)\b/i.test(description))return {reason:'registration-closed'};
 var fit=relevance.classify(String(row.title || ''),description);if(!fit || description.length<40)return {reason:'student-participation-unconfirmed'};
 return {data:{title:String(row.title).slice(0,250),organizer:String(row.organizer).slice(0,220),description:description,
 eligibility:description.slice(0,500)+english.eligibilitySuffix,
 category:fit.category,country:location.country,city:location.city,scope:'local',mode:'in-person',cost:'unknown',costDetails:english.costDetails,
 startsAt:new Date(start).toISOString(),endsAt:new Date(end).toISOString(),deadline:deadline?new Date(deadline).toISOString():'',expiresAt:new Date(Math.min(start,deadline || start,now+48*3600000)).toISOString(),
 officialUrl:row.page_url,source:'majormap-aggregator',sourceId:'hackathonmaxxing:'+row.id,status:'published',isDemo:false,majors:[],levels:[],
 aggregatorMeta:{catalogProvider:'hackathonmaxxing',locality:'city',cityAliases:[bundle.city.name],sourceUpdatedAt:bundle.updatedAt,
 sources:[row.page_url,'https://www.hackathonmaxxing.com','https://www.hackathonmaxxing.com/dev'],activities:[],reasons:[],
 verification:english.verification,
 nextStep:english.nextStep}}};
}
function convert(row,bundle,location,now){return review(row,bundle,location,now).data||null;}
function ingest(app,bundle,location,now,limit){
 var out={published:0,rejected:0,preserved:0};if(!bundle || bundle.provider!=='hackathonmaxxing' || !Array.isArray(bundle.records))return out;
 bundle.records.slice(0,Math.max(0,Math.min(8,limit))).forEach(function(row){
  var data=convert(row,bundle,location,now);if(!data){out.rejected++;return;}
  var found=app.findRecordsByFilter('opportunities','sourceId = {:id} || officialUrl = {:url}','',1,0,{id:data.sourceId,url:data.officialUrl})[0];
  if(found && found.getString('source')!=='majormap-aggregator'){out.preserved++;return;}
  require('./opportunity-presentation.js').apply(data,bundle.presentations,found);
  var record=found || new Record(app.findCollectionByNameOrId('opportunities'));
  Object.keys(data).forEach(function(k){record.set(k,data[k]);});record.set('urlKey',$security.sha256(data.officialUrl));record.set('dedupeKey',$security.sha256(data.sourceId));record.set('verifiedAt',new Date(now).toISOString());record.set('importedAt',new Date(now).toISOString());app.save(record);out.published++;
 });return out;
}
module.exports={convert:convert,review:review,ingest:ingest,slug:slug};
