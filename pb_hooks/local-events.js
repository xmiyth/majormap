// Reviewed API terms: https://www.hackathonmaxxing.com/dev (free reuse with links/attribution).
var relevance=require('./student-relevance.js');
function norm(v){return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
function slug(v){return norm(v).replace(/\s+/g,'-');}
function convert(row,bundle,location,now){
 if(!row || !location.city || !bundle.city || norm(bundle.city.country)!==norm(location.country))return null;
 var aliases=[location.city].concat(bundle.cityAliases || []).map(norm);
 if(aliases.indexOf(norm(bundle.city.name))<0 || row.city!==bundle.city.slug || norm(row.country)!==norm(location.country))return null;
 if(row.mode!=='in-person' || row.status!=='upcoming' || !row.venue || !row.organizer)return null;
 var start=Date.parse(row.start),end=Date.parse(row.end),updated=Date.parse(bundle.updatedAt),deadline=row.reg_deadline?Date.parse(row.reg_deadline):null;
 if(!isFinite(start)||start<=now||!isFinite(end)||end<start||!isFinite(updated)||updated>now+86400000||now-updated>7*86400000)return null;
 if(row.reg_deadline && (!isFinite(deadline)||deadline<=now))return null;
 if(!/^https:\/\/www\.hackathonmaxxing\.com\/event\/[a-z0-9-]+$/.test(row.page_url || '') || !/^[a-zA-Z0-9:_-]{1,180}$/.test(row.id || ''))return null;
 var description=String(row.description || row.summary || '').replace(/<[^>]*>/g,' ').trim().slice(0,6000);
 var fit=relevance.classify(String(row.title || ''),description);if(!fit || description.length<40)return null;
 return {title:String(row.title).slice(0,250),organizer:String(row.organizer).slice(0,220),description:description,
 eligibility:'The source describes student or beginner participation. Confirm age, enrollment, registration and guardian-consent requirements with the organizer.',
 category:fit.category,country:location.country,city:location.city,scope:'local',mode:'in-person',cost:'unknown',costDetails:'Confirm fees and remaining places on the registration page.',
 startsAt:new Date(start).toISOString(),endsAt:new Date(end).toISOString(),deadline:deadline?new Date(deadline).toISOString():'',expiresAt:new Date(Math.min(start,deadline || start,now+48*3600000)).toISOString(),
 officialUrl:row.page_url,source:'majormap-aggregator',sourceId:'hackathonmaxxing:'+row.id,status:'published',isDemo:false,majors:[],levels:[],
 aggregatorMeta:{catalogProvider:'hackathonmaxxing',locality:'city',cityAliases:[bundle.city.name],sourceUpdatedAt:bundle.updatedAt,
 sources:[row.page_url,'https://www.hackathonmaxxing.com','https://www.hackathonmaxxing.com/dev'],activities:[],reasons:[],
 verification:'Event data via hackathonmaxxing.com. Student/beginner participation is described by the directory; confirm availability with the organizer. No registration deadline is inferred.',
 nextStep:'Open the event page and use its registration link. A listing is not a confirmed place.'}};
}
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
module.exports={convert:convert,ingest:ingest,slug:slug};
