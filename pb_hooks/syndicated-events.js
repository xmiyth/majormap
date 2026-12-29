var policy=require('./aggregator-policy.js');
// Recognize an organizer-published Japanese administrative address, not a city allowlist.
function calendarCity(venue){var m=String(venue||'').match(/(?:^|[\s(（])([一-龯]{2,3}[都道府県])([一-龯々ヶケ]{1,12}[市区町村])/);return m?m[1]+m[2]:'';}
function convert(row,bundle,location,now){
 if(!row||bundle.country!==location.country||bundle.city!==location.city)return null;
 var url=policy.canonical(row.url),source=policy.canonical(row.sourceUrl),text=String(row.description||''),eligible=String(row.eligibility||'');
 if(row.provider==='connpass-atom'){
  if(!/^https:\/\/[a-z0-9-]+\.connpass\.com\/event\/\d+\/$/.test(url)||!/^https:\/\/[a-z0-9-]+\.connpass\.com\/$/.test(source)||policy.host(url)!==policy.host(source)||bundle.countryCode!=='JP')return null;
 }else if(row.provider==='connpass-calendar'){
  var eventId=url.match(/^https:\/\/(?:[a-z0-9-]+\.)?connpass\.com\/event\/(\d+)\/$/);
  if(!eventId||source!=='https://connpass.com/event/'+eventId[1]+'.ics'||bundle.countryCode!=='JP')return null;
 }else if(row.provider==='stavleak-public'){
  if(!/^https:\/\/[a-z0-9-]+\.stavleak\.com\/(ru|en|kk)$/.test(source)||!row.organizerChecked||!url)return null;
 }else return null;
 if(!location.city && /^connpass-/.test(row.provider) && !calendarCity(row.venue))return null;
 var aliases=[location.city].concat(bundle.cityAliases||[]).filter(Boolean);
 if(location.city&&!aliases.some(function(a){return String(row.venue||'').toLowerCase().indexOf(a.toLowerCase())>=0;}))return null;
 if(!row.title||!row.organizer||text.length<40||!/student|школьник|студент|обучающ|学生|初心者|初学者/i.test(eligible))return null;
 var start=Date.parse(row.start),end=Date.parse(row.end),deadline=row.deadline?Date.parse(row.deadline):null;
 if(row.deadline && (!isFinite(deadline)||deadline<=now||deadline>end))return null;
 if(!isFinite(start)||!isFinite(end)||end<=now||end<start||/^connpass-/.test(row.provider)&&start<=now)return null;
 if(['Hackathons','Workshops','Competitions'].indexOf(row.category)<0||['in-person','mixed'].indexOf(row.mode)<0)return null;
 return {title:String(row.title).slice(0,250),organizer:String(row.organizer).slice(0,250),description:text.slice(0,600),eligibility:eligible.slice(0,500),
 category:row.category,country:location.country,city:location.city||String(row.city||row.venue).slice(0,100),scope:'local',mode:row.mode,cost:'unknown',costDetails:row.costDetails,
 startsAt:new Date(start).toISOString(),endsAt:new Date(end).toISOString(),deadline:deadline?new Date(deadline).toISOString():'',expiresAt:new Date(Math.min(start>now?start:end,deadline||end,now+48*3600000)).toISOString(),
 officialUrl:url,source:'majormap-aggregator',sourceId:row.provider+':'+url,status:'published',isDemo:false,majors:[],levels:[],
 aggregatorMeta:{provider:row.provider,locality:'city',sources:[source,row.provider==='connpass-atom'?source+'ja.atom':row.provider==='connpass-calendar'?'https://connpass.com/robots.txt':'https://www.stavleak.com/ai.txt',url],cityAliases:aliases,datePrecision:/^\d{4}-\d\d-\d\d$/.test(row.start)?'date':'time',activities:[],reasons:[],verification:/^connpass-/.test(row.provider)?'Organizer-published calendar/feed via connpass. Check remaining places, ticket conditions and required tools before registering.':'Public event summary via Stavleak; organizer application page checked. Confirm remaining places and registration conditions.',nextStep:'Open the organizer page to check availability and apply.'}};
}
function ingest(app,bundle,location,now,limit){var out={published:0,rejected:0,preserved:0};if(!bundle||!Array.isArray(bundle.records))return out;
 bundle.records.slice(0,Math.max(0,Math.min(8,limit))).forEach(function(row){var data=convert(row,bundle,location,now);if(!data){out.rejected++;return;}
 var found=app.findRecordsByFilter('opportunities','sourceId = {:id} || officialUrl = {:url}','',1,0,{id:data.sourceId,url:data.officialUrl})[0];if(found&&found.getString('source')!=='majormap-aggregator'){out.preserved++;return;}
 if(found&&!location.city){var previous={};try{previous=JSON.parse(found.getString('aggregatorMeta')||'{}');}catch(_){}var priorAliases=[found.getString('city')].concat(previous.cityAliases||[]);if(priorAliases.filter(Boolean).some(function(a){return String(row.venue||'').toLowerCase().indexOf(a.toLowerCase())>=0;})){data.city=found.getString('city');data.aggregatorMeta.cityAliases=priorAliases;}}
 var record=found||new Record(app.findCollectionByNameOrId('opportunities'));require('./opportunity-presentation.js').apply(data,bundle.presentations,found);Object.keys(data).forEach(function(k){record.set(k,data[k]);});record.set('urlKey',$security.sha256(data.officialUrl));record.set('dedupeKey',$security.sha256(data.sourceId));record.set('verifiedAt',new Date(now).toISOString());record.set('importedAt',new Date(now).toISOString());app.save(record);out.published++;
 });return out;}
module.exports={convert:convert,ingest:ingest,calendarCity:calendarCity};
