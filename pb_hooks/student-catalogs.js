// Deterministic adapters for reviewed public catalogs. Never infer worldwide access from online delivery.
var policy = require('./aggregator-policy.js');
var levels = ['Grade 8 or below','Grade 9','Grade 10','Grade 11','Grade 12'];
function text(v,n){return String(v || '').replace(/<[^>]*>/g,' ').replace(/[\u0000-\u0008]/g,'').trim().slice(0,n || 6000);}
function day(v){return typeof v==='string' && /^\d{4}-\d\d-\d\d$/.test(v) && isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v ? v : '';}
function fresh(v,now){var d=typeof v==='number'?v:Date.parse(v);return isFinite(d) && d<=now+86400000 && now-d<180*86400000;}
function base(provider,id,title,organizer,description,url,now){
  if(!/^[a-zA-Z0-9_-]{1,180}$/.test(id || '') || !title || !organizer || text(description).length<40 || !policy.canonical(url))return null;
  return {title:text(title,250),organizer:text(organizer,220),description:text(description),officialUrl:url,
    source:'majormap-aggregator',sourceId:provider+':'+id,isDemo:false,status:'published',country:'',city:'',scope:'global',mode:'online',
    cost:'unknown',costDetails:'Check the organizer for current fees.',category:'Competitions',startsAt:'',endsAt:'',deadline:'',
    expiresAt:new Date(now+7*86400000).toISOString(),majors:[],levels:levels.slice(),
    aggregatorMeta:{catalogProvider:provider,locality:'global',sources:[],activities:[],reasons:[],nextStep:'Read the official rules, confirm your age and eligibility, then register through the organizer.'}};
}
function study(row,now){
  if(!row || typeof row.age_min!=='number' || typeof row.age_max!=='number' || row.age_min>18 || row.age_max<13 || !fresh(row.verified && row.verified.on,now))return null;
  if(!day(row.valid_till) || Date.parse(row.valid_till)<=now)return null;
  // Reviewed provider errors: reject the affected edition until the source corrects it.
  // Davidson's official 2027 deadline is Feb 17, not the catalog's Feb 11.
  if(row.id==='davidson-fellows-scholarship' && (row.dates || []).some(function(d){return d.date==='2027-02-11';}))return null;
  // The 2026 picoCTF rules do not substantiate a 2027 competition deadline.
  if(row.id==='picoctf' && /2026-spring/.test(row.official_url || '') && (row.dates || []).some(function(d){return /^2027/.test(d.date);}))return null;
  var deadlines=(row.dates || []).filter(function(d){return (d.type==='deadline'||d.type==='registration_close') && d.estimated===false && day(d.date) && policy.canonical(d.source_url);}).sort(function(a,b){return a.date.localeCompare(b.date);});
  if(!deadlines.length || Date.parse(deadlines[0].date)<=now)return null;
  var opens=(row.dates || []).filter(function(d){return d.type==='registration_open' && d.estimated===false;});
  if(opens.some(function(d){return Date.parse(d.date)>now;}))return null;
  var result=base('studymap',row.id,row.name,row.organizer,row.description,row.official_url,now);if(!result)return null;
  if(row.region!=='international' && !/^[A-Z]{2}$/.test(row.region))return null;
  // Reject contradictory eligibility and organizer links pointing only at previous winners.
  if(/\bwinners?\b/i.test(row.official_url))return null;
  if(row.region==='international' && /(?:residents?|citizens?) (?:of .{1,30} )?only|open exclusively|US-only/i.test(row.description))return null;
  var urlYear=(row.official_url.match(/\b20\d{2}\b/) || [])[0];if(urlYear && Number(urlYear)<new Date(now).getUTCFullYear())return null;
  result.category=/summer (?:school|program|academy|camp|institute)/i.test(row.name)?'Summer programs':row.category==='scholarship'?'Scholarships':row.category==='research'?'Research':/hackathon/i.test(row.name)?'Hackathons':'Competitions';
  result.mode={online:'online',in_person:'in-person',hybrid:'mixed'}[row.format];if(!result.mode)return null;
  result.scope=row.region==='international'?'global':'local';
  result.aggregatorMeta.locality=result.scope==='global'?'global':'country';
  result.aggregatorMeta.countryCode=result.scope==='local'?row.region:'';
  result.eligibility='Ages '+row.age_min+'–'+row.age_max+'. '+(result.scope==='global'?'Listed as internationally accessible.':'Restricted to '+row.region+'.')+' '+text(row.participation,50)+' participation. Check school, residency and guardian-consent rules on the official page.';
  if(/olympiad/i.test(row.name)){result.eligibility+=' National qualification may be required; an international final is not a direct-entry promise.';}
  result.deadline=deadlines[0].date+'T00:00:00Z';
  // Catalog supplies dates, not a precise closing hour. Hide conservatively at the start of that UTC date.
  result.expiresAt=new Date(Math.min(Date.parse(deadlines[0].date),Date.parse(row.valid_till),now+30*86400000)).toISOString();
  if(row.fee && typeof row.fee.amount==='number' && row.fee.amount>=0 && /^[A-Z]{3}$/.test(row.fee.currency)){
    result.cost=row.fee.amount===0?'free':'paid';result.costDetails=row.fee.amount===0?'No entry fee listed.':row.fee.amount+' '+row.fee.currency+' entry fee listed; check current conditions.';
  }
  result.aggregatorMeta.sources=[row.official_url,deadlines[0].source_url,'https://www.studyymap.com/docs/competitions-api','https://github.com/StudentSuite/StudyMap/blob/main/LICENSE'];
  result.aggregatorMeta.verification='Source: StudyMap (Copyright 2026 StudyMap, MIT). Catalog checked '+row.verified.on+'. Deadline is a calendar date; confirm the organizer’s cutoff time. No estimated dates imported.';
  result.aggregatorMeta.sourceUpdatedAt=row.verified.on;
  result.aggregatorMeta.ageMin=row.age_min;result.aggregatorMeta.ageMax=row.age_max;
  return result;
}
function hack(row,now){
  if(!row || row.status!=='published' || !fresh(row.lastVerifiedAt,now))return null;
  var description=text(row.description), highSchool=/high.school|secondary.school|lycéen|teenager|teens|高校生|школьник/i.test(description);
  if(!highSchool || !/register|registration|apply|candidatur|inscri/i.test(description))return null;
  var start=Date.parse(row.startAt),end=Date.parse(row.endAt),deadline=Date.parse(row.registrationDeadline);
  // Do not treat an event that has started as still accepting participants.
  if(!isFinite(start)||start<=now||!isFinite(end)||end<start||!isFinite(deadline)||deadline<=now)return null;
  var result=base('hackalendar',row.id,row.name,row.organizer,description,row.registrationUrl,now);if(!result)return null;
  result.category='Hackathons';result.mode={online:'online',in_person:'in-person',hybrid:'mixed'}[row.mode];if(!result.mode)return null;
  var worldwide=/worldwide|all countries|any country|students around the world/i.test(description) && !/exclusively|residents only|nationality.*required|nationalité.*obligatoire/i.test(description);
  if(worldwide){result.scope='global';result.aggregatorMeta.locality='global';}
  else {if(result.mode==='online'||!/^[A-Z]{2}$/.test(row.countryCode)||!row.cityLabel)return null;result.scope='local';result.city=text(row.cityLabel,100);result.aggregatorMeta.countryCode=row.countryCode;result.aggregatorMeta.locality='city';}
  result.startsAt=new Date(start).toISOString();result.endsAt=new Date(end).toISOString();result.deadline=new Date(deadline).toISOString();
  result.expiresAt=new Date(Math.min(deadline,end,now+7*86400000)).toISOString();
  result.cost=typeof row.isFree==='boolean'?(row.isFree?'free':'unknown'):'unknown';
  result.costDetails=row.isFree===true?'Free entry reported by the catalog.':'Confirm fees with the organizer.';
  result.eligibility='High-school participation is described by the organizer. Confirm exact age, residency and parental-consent requirements.';
  result.aggregatorMeta.verification='Source: Hackalendar public API. Organizer description retained. Checked '+row.lastVerifiedAt+'.';
  result.aggregatorMeta.sources=[row.registrationUrl,row.url,'https://hackalendar.com/api'];
  return result;
}
function science(row,now){
  if(!row || row.publish!==true || row.draft || row.is_test || row.duplicate || !row.status || row.status.value!==1 || !fresh(row.changed,now))return null;
  if(row.promotion_time && row.promotion_time.value==='NEVER')return null;
  if(!(row.audience || []).some(function(a){return a.value===113 || /13.*17/.test(a.label || '');}))return null;
  if(row.limited_to || row.specific_audience)return null;
  if(row.end && (!isFinite(Number(row.end))||Number(row.end)<=now))return null;
  var result=base('scistarter',String(row.id),row.name,row.presenter || 'Listed by SciStarter',row.description,row.signup_url || row.url,now);if(!result || !text(row.task))return null;
  if(row.entirely_online===true && row.location_type && row.location_type.value==='ANY'){
    if(row.country || row.city)return null;result.scope='global';result.mode='online';
  }else{
    if(row.entirely_online || !/^[A-Z]{2}$/.test(row.country || '') || !text(row.city,100))return null;
    result.scope='local';result.mode='in-person';result.city=text(row.city,100);result.aggregatorMeta.locality='city';result.aggregatorMeta.countryCode=row.country;
  }
  if(row.end){result.endsAt=new Date(Number(row.end)).toISOString();result.expiresAt=new Date(Math.min(Number(row.end),Date.parse(result.expiresAt))).toISOString();}
  result.category=/volunteer/i.test(row.description+' '+row.task)?'Volunteering':'Research';
  result.eligibility='The project lists ages 13–17 among its audiences. Check supervision, consent and any account requirements before joining.';
  result.costDetails='Confirm equipment and participation costs on the project page.';
  result.aggregatorMeta.activities=[text(row.task,700)];
  result.aggregatorMeta.sources=['https://scistarter.org/'+row.slug,row.signup_url || row.url,'https://creativecommons.org/licenses/by-sa/4.0/'];
  result.aggregatorMeta.verification='Powered by SciStarter. Project text: CC BY-SA 4.0; formatting removed. Provider marks the project active; no application deadline is supplied. Not a research internship or credential.';
  result.aggregatorMeta.nextStep=text(row.how_to_join,2000) || 'Open the project page and follow its participation instructions.';
  return result;
}
function convert(provider,row,now){return provider==='studymap'?study(row,now):provider==='hackalendar'?hack(row,now):provider==='scistarter'?science(row,now):null;}
function ingest(app,bundle,source,now){
  var result={status:'catalog-checked',published:0,rejected:0,preserved:0};
  if(!bundle || bundle.provider!==source.adapter || !Array.isArray(bundle.records))return result;
  bundle.records.slice(0,3).forEach(function(row){
    var data=convert(bundle.provider,row,now);if(!data){result.rejected++;return;}
    var record=app.findRecordsByFilter('opportunities','sourceId = {:id} || officialUrl = {:url}','',1,0,{id:data.sourceId,url:data.officialUrl})[0];
    if(record && record.getString('source')!=='majormap-aggregator'){result.preserved++;return;}
    data.aggregatorMeta.sourceId=source.id;
    require('./opportunity-presentation.js').apply(data,bundle.presentations,record);
    record=record || new Record(app.findCollectionByNameOrId('opportunities'));
    Object.keys(data).forEach(function(k){record.set(k,data[k]);});
    record.set('urlKey',$security.sha256(policy.canonical(data.officialUrl)));record.set('dedupeKey',$security.sha256(data.sourceId));
    record.set('verifiedAt',new Date(now).toISOString());record.set('importedAt',new Date(now).toISOString());app.save(record);result.published++;
  });return result;
}
module.exports={convert:convert,ingest:ingest};
