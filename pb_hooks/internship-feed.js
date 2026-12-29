// Dreamwork's MIT-licensed daily verified-open internship lists.
// Keep the publisher's job link. The list does not assert pay, dates or admission.
var display=require('./opportunity-presentation.js');
var root='https://github.com/dreamworkhq/Tech-Internships-2027',hour=3600000;
function norm(v){return String(v||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();}
function matches(r,place,code){
 if(!place.city||!/^[A-Z]{2}$/.test(code)||r.locationCountryCode!==code||!r.location)return false;
 var parts=norm(r.location).split(',').map(norm).filter(Boolean);
 if(parts.length>3||/[;/|]/.test(r.location))return false;
 if(parts[0]===norm(code)&&parts.length===2)parts.shift();
 if(parts.length>1&&[norm(place.country).replace(/^the /,''),norm(code),'usa'].indexOf(parts[parts.length-1])<0)return false;
 return parts[0]===norm(place.city)&&!(norm(place.city)===norm(place.country)&&!/,/.test(r.location));
}
function convert(r,b,p,now){
 var checked=Date.parse(b.generatedAt);
 if(!r||!isFinite(checked)||checked>now||checked<=now-36*hour||!matches(r,p,b.code)||
    r.remoteType!=='onsite'||r.globalRemote===true||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(r.id))return null;
 var url='https://www.dreamworkhq.com/job/'+r.id;
 if(typeof r.url!=='string'||r.url.split('?')[0]!==url||!/^https:\/\/www\.dreamworkhq\.com\/job\/[a-f0-9-]+(?:\?utm_source=github&utm_campaign=gh-[a-z-]+)?$/.test(r.url))return null;
 var title=display.clean(r.title),org=display.clean(r.company);
 if(!org||!title||title!==r.title||org!==r.company||title.length>230||org.length>200||
    !/\b(?:internships?|interns?|co-op)\b/i.test(title)||/\b(?:remote|hybrid|virtual|closed|expired|manager of interns|no internships?|not an? internship|working student)\b/i.test(title)||
    r.postedAt&&!(Date.parse(r.postedAt)<=checked))return null;
 var data={title:title,organizer:org,category:'Internships',country:p.country,city:p.city,scope:'local',mode:'in-person',
  description:'On-site internship or co-op at '+org+' in '+p.city+'. Review the employer’s posting for responsibilities, dates and working hours.',
  eligibility:'Listed as an internship or co-op. Check the employer’s enrollment, degree, language and work authorization requirements before applying.',
  cost:'unknown',costDetails:'Check the employer’s posting for compensation and any expenses.',
  startsAt:'',endsAt:'',deadline:'',expiresAt:new Date(checked+48*hour).toISOString(),
  officialUrl:r.url,source:'majormap-aggregator',sourceId:'dreamwork:'+r.id,status:'published',isDemo:false,majors:[],levels:['University','Other / gap year'],
  aggregatorMeta:{catalogProvider:'dreamwork',locality:'city',sourceUrl:root,sources:[root,r.url,root+'/blob/main/LICENSE'],licenseUrl:root+'/blob/main/LICENSE',
   sourceUpdatedAt:b.generatedAt,seriesId:norm(org)+'/'+norm(title),activities:[],reasons:[],
   attribution:'Source: Dreamwork (Copyright 2026 Dreamwork, MIT).',
   verification:'Listed in Dreamwork’s daily open internship feed. Verify current availability with the employer.',
   nextStep:'Open the Dreamwork listing, follow the employer’s application link and check the requested documents and closing date.'}};
 return data;
}
function ingest(tx,b,p,now){
 var count=0,keep={},seen={},limit=Math.min(20,Math.max(4,b.limit||4));
 b.records.slice(0,20).forEach(function(r){
  var data=convert(r,b,p,now);
  if(!data||seen[data.aggregatorMeta.seriesId]||count>=limit)return;
  seen[data.aggregatorMeta.seriesId]=true;
  var key=$security.sha256(require('./aggregator-policy.js').canonical(r.url));
  var old=tx.findRecordsByFilter('opportunities','sourceId = {:id} || urlKey = {:key} || officialUrl = {:url}','',1,0,{id:data.sourceId,key:key,url:r.url})[0];
  if(old&&(old.getString('source')!==data.source||old.getString('sourceId')!==data.sourceId||old.getString('city')!==p.city||old.getString('country')!==p.country))return;
  var input=display.input(data),fields=JSON.parse(input).fields;
  // Only the structured English role label and proper names vary in these templates.
  var cache={version:display.VERSION,hash:$security.sha256(input),language:'en',fields:fields,sourceId:data.sourceId};
  if(!display.valid(cache,input)||!/^[-A-Za-z0-9., &+()'’:/[\]–—]+$/.test(data.title))return;
  display.apply(data,[cache],old);
  var record=old||new Record(tx.findCollectionByNameOrId('opportunities'));
  Object.keys(data).forEach(function(k){record.set(k,data[k]);});
  record.set('urlKey',key);record.set('dedupeKey',$security.sha256(data.sourceId));
  record.set('verifiedAt',new Date(now).toISOString());record.set('importedAt',new Date(now).toISOString());
  tx.save(record);count++;keep[data.sourceId]=true;
 });
 // A listing that drops out of the refreshed verified set loses publication.
 var previous=tx.findRecordsByFilter('opportunities','source="majormap-aggregator" && status="published" && city={:city} && country={:country} && aggregatorMeta.catalogProvider="dreamwork"','',40,0,p);
 previous.forEach(function(r){if(!keep[r.getString('sourceId')]){r.set('status','archived');tx.save(r);}});
 return count;
}
module.exports={convert:convert,ingest:ingest,matches:matches};
