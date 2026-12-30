// foundercal's documented free API/automated-access terms require attribution.
var english=require('./opportunity-presentation.js').templates.foundercal;
var fit=require('./student-relevance.js'),policy=require('./aggregator-policy.js');
function norm(s){return String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
function addressCity(address,aliases){
 // Strip only recognizable postal codes, never a district or another city.
 return norm(address).split(/[,;\n]/).some(function(part){
  var city=part.trim().replace(/^(?:\d{2,3}[ -]\d{2,4}|\d{4}\s?[a-z]{2}|\d{3,8})\s+/,'')
   .replace(/\s+(?:\d{3,8}|\d{2,5}[ -]\d{2,4}|[a-z]{1,2}\d[a-z\d]?\s?\d[a-z]{2}|[a-z]\d[a-z]\s?\d[a-z]\d)$/,'');
  return !!city&&aliases.indexOf(city)>=0;
 });
}
function details(text){
 var description=text.replace(/ (?:Partners|Sponsors) ([\s\S]+?)(?= (?:Join the community|Registration|Who |What |How |Agenda|Schedule|Your project|Requirements|Before you)|$)/g,function(block){return /must|required|need to|eligib|fee|cost|prize|credit/i.test(block)?block:'';});
 var audience=text.match(/(?:Who it's for|Who should join|Who is this (?:event )?for|Wer kommen sollte)\s*[:：]?\s*([\s\S]+?)(?=\s+(?:What |How |Schedule|Agenda|Before |Partners|Sponsors|Your project|Spots are|Bitte mitbringen|Über uns)|$)/i);
 if(!audience){var beginners=text.match(/(?:Egal ob Anfänger oder Profi)[^.!?]*[.!?]/i);if(beginners)audience=[beginners[0],beginners[0]];}
 var requirements=(text.match(/[^.!?]*(?:\bBring (?:a|your)|\bmust be accompanied|\bregistration (?:needs|requires)|\bonly apply if|\bEnrollment (?:is )?required)[^.!?]*[.!?]?/gi)||[]).map(function(s){return s.trim();}).join(' ');
 var supplies=text.match(/Bitte mitbringen\s*[:：]?\s*([\s\S]+?)(?=\s+Über uns|$)/i);if(supplies)requirements+=(requirements?' ':'')+supplies[0].trim();
 return {description:description,eligibility:audience?audience[1].trim()+(requirements?' '+requirements:''):text.slice(0,1500),requirements:requirements};
}
// A platform may default to free even when the organizer requests payment.
// Keep both facts and avoid mistaking prizes, credits or sponsorship for fees.
function reconcileDetails(data){
 var text=data.description||'';
 var audience=text.match(/\bWho this is for\s*:\s*([^]{10,800}?)\s+Details\s*:/i);
 if(audience&&data.eligibility===text.slice(0,1500)+english.eligibilitySuffix){
  data.eligibility=audience[1].trim()+english.eligibilitySuffix;
 }
 if(data.cost==='free'&&/\b(?:bring cash|cash only|pay in cash|cash payment required)\b/i.test(text)){
  var charge=text.match(/(?:\b\d+(?:[.,]\d{1,2})?\s*(?:NTD|TWD|USD|EUR|CHF|GBP|AUD|SGD|CAD|JPY|KES|INR|PLN)\b|[$€£¥]\s*\d+(?:[.,]\d{1,2})?)(?=[^0-9]{0,70}\b(?:bring cash|cash only|pay in cash|cash payment required)\b)/i);
  if(charge){
   data.cost='unknown';
   data.costDetails='The platform marks participation as free, but the organizer mentions '+charge[0]+' and requests cash. Confirm the charge before registering.';
  }
 }
 return data;
}
function review(row,bundle,place,now){
 var e=row&&row.event||{},a=e.location&&e.location.address||{},text=String(e.description||''),title=String(e.name||''),aliases=[place.city].concat(bundle.cityAliases||[]).map(norm),start=Date.parse(e.startDate),end=e.endDate?Date.parse(e.endDate):start;
 if(!place.city||bundle.country!==place.country||bundle.city!==place.city||!bundle.countryCode)return {reason:'location-context'};
 if(!/^https:\/\/foundercal\.com\/events\/[a-zA-Z0-9-]+$/.test(row.sourceUrl||'')||e['@id']!==row.sourceUrl)return {reason:'source-url'};
 if(norm(a.addressCountry)!==norm(bundle.countryCode)||aliases.indexOf(norm(a.addressLocality))<0)return {reason:'wrong-city-or-country'};
 // A metro feed tag alone is insufficient. Require a physical address containing the exact locality.
 if(!addressCity(a.streetAddress,aliases)||e.eventAttendanceMode!=='https://schema.org/OfflineEventAttendanceMode')return {reason:'physical-locality-unconfirmed'};
 if(e.eventStatus!=='https://schema.org/EventScheduled'||!isFinite(start)||start<=now||!isFinite(end)||end<start)return {reason:'inactive-event'};
 var offers=[].concat(e.offers||[]);
 if((offers.length&&offers.every(function(o){return /\/(?:SoldOut|OutOfStock|Discontinued)$/.test(o&&o.availability);}))||/postponed|cancelled|canceled|sold out|at full capacity|waitlist only|(?:applications?|registration)\s+(?:(?:is|are|has|now|been|already)\s+)*closed|모집\s*마감|접수\s*마감/i.test(title+' '+text))return {reason:'registration-closed'};
 // A printed registration interval is evidence even when the feed omits a structured deadline.
 var interval=text.match(/모집\s*기간\s*[:：][^•\n]{0,100}?[–—~～-]\s*(\d{1,2})월\s*(\d{1,2})일/),deadline='';
 if(interval){var date=new Date(start),year=date.getUTCFullYear();if(Number(interval[1])>date.getUTCMonth()+1)year--;deadline=new Date(Date.UTC(year,Number(interval[1])-1,Number(interval[2]))).toISOString();if(Date.parse(deadline)<=now)return {reason:'registration-deadline-passed'};}
 else if(/registration deadline|applications? close|apply by|모집\s*기간|신청\s*기간/i.test(text))return {reason:'registration-deadline-unparsed'};
 var relevance=fit.classify(title,text);if(!relevance)return {reason:'student-participation-unconfirmed'};
 var url=policy.canonical(e.url),organizer=String(e.organizer&&e.organizer.name||'');if(!url||!organizer||text.length<40)return {reason:'incomplete-evidence'};
 var extracted=details(text);
 var data={title:title.slice(0,250),organizer:organizer.slice(0,250),description:text.slice(0,6000),eligibility:text.slice(0,1500)+' Confirm enrollment, age, language and registration requirements with the organizer.',category:relevance.category,country:place.country,city:place.city,scope:'local',mode:'in-person',cost:e.isAccessibleForFree===true?'free':'unknown',costDetails:e.isAccessibleForFree===true?english.free:english.costDetails,startsAt:new Date(start).toISOString(),endsAt:e.endDate?new Date(end).toISOString():'',deadline:deadline,expiresAt:new Date(Math.min(start,deadline?Date.parse(deadline):start,now+48*3600000)).toISOString(),officialUrl:url,source:'majormap-aggregator',sourceId:'foundercal:'+row.sourceUrl,status:'published',isDemo:false,majors:[],levels:[],aggregatorMeta:{catalogProvider:'foundercal',locality:'city',sourceUrl:row.sourceUrl,sources:[row.sourceUrl,url,'https://foundercal.com/terms'],cityAliases:bundle.cityAliases||[],activities:[],reasons:[],verification:english.verification,nextStep:english.nextStep}};
 data.description=extracted.description.slice(0,6000);data.eligibility=extracted.eligibility+english.eligibilitySuffix;data.aggregatorMeta.requirements=extracted.requirements;
 return {data:reconcileDetails(data)};
}
function convert(r,b,p,n){return review(r,b,p,n).data||null;}
function ingest(app,bundle,place,now,limit){var out={published:0,rejected:0,preserved:0};if(!bundle||bundle.provider!=='foundercal'||!Array.isArray(bundle.records))return out;
 var existing=app.findRecordsByFilter('opportunities','status = "published" && country = {:country} && city = {:city}','',100,0,{country:place.country,city:place.city}),occurrences={};
 existing.forEach(function(r){var meta={};try{meta=JSON.parse(r.getString('aggregatorMeta')||'{}');}catch(_){}var key=require('./opportunity-series.js').occurrence({title:r.getString('title'),startsAt:r.getString('startsAt'),country:place.country,city:place.city,aggregatorMeta:meta});if(key&&meta.catalogProvider!=='foundercal')occurrences[key]=true;});
 bundle={...bundle,records:bundle.records.filter(function(r){var data=convert(r,bundle,place,now);if(data&&occurrences[require('./opportunity-series.js').occurrence(data)]){out.preserved++;return false;}return true;})};
 bundle.records.slice(0,Math.max(0,Math.min(8,limit))).forEach(function(row){var data=convert(row,bundle,place,now);if(!data){out.rejected++;return;}var old=app.findRecordsByFilter('opportunities','sourceId = {:id} || officialUrl = {:url}','',1,0,{id:data.sourceId,url:data.officialUrl})[0];if(old&&old.getString('source')!=='majormap-aggregator'){out.preserved++;return;}require('./opportunity-presentation.js').apply(data,bundle.presentations,old);var record=old||new Record(app.findCollectionByNameOrId('opportunities'));Object.keys(data).forEach(function(k){record.set(k,data[k]);});record.set('urlKey',$security.sha256(data.officialUrl));record.set('dedupeKey',$security.sha256(data.sourceId));record.set('verifiedAt',new Date(now).toISOString());record.set('importedAt',new Date(now).toISOString());app.save(record);out.published++;});return out;}
module.exports={review:review,convert:convert,ingest:ingest,details:details,reconcileDetails:reconcileDetails};
