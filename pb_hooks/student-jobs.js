// Reviewed API permission: https://himalayas.app/terms#terms-and-conditions-for-api-users
function clean(v,max){return String(v || '').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<\/(p|li|h[1-6])>|<br\s*\/?\s*>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").trim().slice(0,max);}
// An API expiry in the future does not reopen an elapsed mandatory start.
// Only an unqualified, complete requirement counts. Leave ranges, examples
// and optional dates alone. Allow the whole month in every time zone.
function missedStart(description,now){
 var m=String(description||'').match(/\b(?:be available to start|must start) (?:the )?(?:internship|volunteer)(?: program(?:me)?)? in (January|February|March|April|May|June|July|August|September|October|November|December) (20\d\d)\s*(?:[.!](?=\s|$)|$)/i);
 if(!m)return false;
 var month='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(m[1].slice(0,3).toLowerCase());
 return now>=Date.UTC(Number(m[2]),month+1,1,12);
}
function convert(row,location,now){
  if(!row || !location.country || !Array.isArray(row.locationRestrictions) || !Array.isArray(row.timezoneRestrictions))return null;
  // Country-filtered API results are remote opportunities, never evidence of an in-person city event.
  if(!row.locationRestrictions.some(function(c){return String(c).toLowerCase()===location.country.toLowerCase();}))return null;
  var title=clean(row.title,250),description=clean(row.description,6000),company=clean(row.companyName,220);
  if(!title || !company || description.length<100 || !['Intern','Volunteer'].includes(row.employmentType)||missedStart(description,now))return null;
  // Guard against incorrectly tagged experienced jobs in upstream feeds.
  if(!/\bintern\b|internship|working student|werkstudent|praktik|estagi|apprentice|volunteer|volunt[aá]ri|インターン|学生|стаж[её]р/i.test(title))return null;
  var guid=String(row.guid || ''),apply=String(row.applicationLink || '');
  if(!/^https:\/\/himalayas\.app\/companies\/[a-z0-9-]+\/jobs\/[a-z0-9-]+$/.test(guid) || !apply.startsWith(guid+'?') && apply!==guid)return null;
  if(typeof row.expiryDate!=='number' || typeof row.pubDate!=='number' || row.expiryDate*1000<=now || row.pubDate*1000>now+86400000)return null;
  var expiry=new Date(row.expiryDate*1000).toISOString();
  // Short verification lifetime; unknown application deadlines must not be invented.
  var freshness=new Date(Math.min(row.expiryDate*1000,now+7*86400000)).toISOString();
  return {title:title,organizer:company,description:description,category:row.employmentType==='Intern'?'Internships':'Volunteering',
    country:location.country,city:'',scope:'local',mode:'online',cost:'unknown',costDetails:'See the employer listing for compensation and conditions.',
    eligibility:'Remote role listed for applicants in '+location.country+'. Check enrollment, work authorization, language and time-zone requirements in the full description. Himalayas is for ages 18+.',
    startsAt:'',endsAt:'',deadline:'',expiresAt:freshness,officialUrl:apply,source:'majormap-aggregator',sourceId:'himalayas:'+guid,
    status:'published',isDemo:false,majors:[],levels:['University','Other / gap year'],
    aggregatorMeta:{provider:'himalayas',sourceUrl:guid,licenseUrl:'https://himalayas.app/terms',eligibleCountries:[location.country],
      attribution:'Source: Himalayas. Employer description retained; HTML formatting removed.',providerExpiresAt:expiry,sourceUpdatedAt:new Date(row.pubDate*1000).toISOString(),
      timezoneRestrictions:row.timezoneRestrictions,studentRelevance:'Provider-classified '+row.employmentType+' with a matching role title.',
      verification:'Listed by Himalayas as an internship or volunteer role. Confirm employer requirements before applying.',activities:[],reasons:[]}};
}
function ingest(app,bundle,location,now,limit){
  var result={published:0,rejected:0,preserved:0};
  if(!bundle || bundle.provider!=='himalayas' || bundle.country!==location.country || !Array.isArray(bundle.records))return result;
  bundle.records.slice(0,limit).forEach(function(row){
    var data=convert(row,location,now);if(!data){result.rejected++;return;}
    var record=app.findRecordsByFilter('opportunities','sourceId = {:id} || officialUrl = {:url}','',1,0,{id:data.sourceId,url:data.officialUrl})[0];
    if(record && record.getString('source')!=='majormap-aggregator'){result.preserved++;return;}
    if(record){var old={};try{old=JSON.parse(record.getString('aggregatorMeta') || '{}');}catch(_){}
      if(old.provider==='himalayas')data.aggregatorMeta.eligibleCountries=Array.from(new Set((old.eligibleCountries || []).concat(location.country)));
    }
    require('./opportunity-presentation.js').apply(data,bundle.presentations,record);
    record=record || new Record(app.findCollectionByNameOrId('opportunities'));
    Object.keys(data).forEach(function(key){record.set(key,data[key]);});
    record.set('urlKey',$security.sha256(row.guid));record.set('dedupeKey',$security.sha256(data.sourceId));
    record.set('importedAt',new Date(now).toISOString());record.set('verifiedAt',new Date(now).toISOString());app.save(record);result.published++;
  });return result;
}
module.exports={convert:convert,ingest:ingest,missedStart:missedStart};
