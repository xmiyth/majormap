// Public structured facts only. No article prose, images, contact or account fields.
var series=require('./opportunity-series.js');
var scopes={'DIVNVSCLNV001000':'Kindergarten','DIVNVSCLNV002000':'Elementary school','DIVNVSCLNV003000':'Middle school','DIVNVSCLNV004000':'High school','DIVNVSCLNV005000':'University','DIVNVSCLNV006000':'Adults','DIVNVSCLNV007000':'Parents','DIVNVSCLNV008000':'Other'};
function date(s){return /^\d{4}-\d{2}-\d{2}( \d{2}:\d{2})?$/.test(s||'')?Date.parse(s.replace(' ','T')+(s.length===10?'T00:00:00':'')+'+09:00'):NaN;}
function norm(s){return String(s||'').normalize('NFKC').toLowerCase().trim();}
// Korean addresses abbreviate municipal legal suffixes; districts remain distinct.
function municipality(s){return norm(s).replace(/(?:특별자치시|특별시|광역시|시)$/,'');}
function programKey(r){return norm(r.centerName)+'|'+norm(r.title).replace(/\((?:초등|중고등|고등|중등)\)?/g,'').replace(/["'“”년]/g,'').replace(/\s+/g,' ').trim();}
function activity(title){
 var t=String(title||'');
 if(/온라인|비대면|대관|상담/.test(t))return '';
 if(/자원봉사단|봉사활동|봉사자\s*모집/.test(t))return 'Volunteering';
 if(/여름(?:방학)?\s*(?:캠프|특강|학교)/.test(t))return 'Summer programs';
 if(/경진대회|공모전|경연대회/.test(t))return 'Competitions';
 if(/해커톤/.test(t))return 'Hackathons';
 if(/청소년(?:운영|참여)위원회|청소년\s*(?:활동\s*)?기획단|미디어동아리|통번역동아리/.test(t))return 'Events';
 if(/드론|코딩|프로그래밍|로봇|과학|메이커|크리에이터|공학|게임\s*만들기|역사\s*및\s*미술|바리스타|영어캠프|자원봉사소양교육|영상제작|인공지능|\b(?:coding|drone|robot|maker|science)\b/i.test(t))return 'Workshops';
 return '';
}
function review(r,b,p,now){
 if(!r||b.provider!=='youthnavi'||b.countryCode!=='KR'||b.city!==p.city||b.country!==p.country||!p.city)return {reason:'location-context'};
 if(!/^PRGUIDNV\d+$/.test(r.uidKey||''))return {reason:'source-id'};
 var municipalities=norm(r.address).split(/\s+/).slice(0,2).map(municipality),aliases=[p.city].concat(b.cityAliases||[]).map(municipality);
 // Provincial addresses put the province first and the municipality second.
 if(!municipalities.some(function(city){return aliases.indexOf(city)>=0;}))return {reason:'wrong-city'};
 if(r.status!=='IXVNV00002'||!isFinite(date(r.applyEndDate))||date(r.applyEndDate)<=now||date(r.applyStartDate)>now)return {reason:'registration-closed'};
 var codes=String(r.scopeList||'').split('|'),eligible=codes.map(function(c){return scopes[c];}).filter(Boolean);
 if(!codes.some(function(c){return /^DIVNVSCLNV00[2345]000$/.test(c);})||!eligible.length)return {reason:'student-eligibility-unconfirmed'};
 if(!activity(r.title))return {reason:'learning-activity-unconfirmed'};
 var plans=(r.plans||[]).filter(function(s){return s.statusCode==='IXVNV00002'&&Number(s.availCnt)>0&&date(s.rcpStartDate)<=now&&date(s.rcpEndDate)>now&&date(s.endDate)>now&&isFinite(date(s.startDate));}).sort(function(a,b){return date(a.startDate)-date(b.startDate);});
 if(!plans.length)return {reason:'no-open-session-with-places'};
 if(!r.centerName||typeof r.price!=='number'||r.price<0)return {reason:'incomplete-facts'};
 var session=plans[0],deadline=Math.min(date(r.applyEndDate),date(session.rcpEndDate)),url='https://www.youthnavi.net/customer/expinfo/detailExpinfo?uidKey='+r.uidKey;
 var data={title:r.title,organizer:r.centerName,description:'In-person educational program listed by the municipal youth-program portal. Venue: '+r.address+(r.detailAddress?' '+r.detailAddress:'')+'. Schedule: '+(r.schedule||'Confirm session times with the organizer')+'.',eligibility:'Listed participant groups: '+eligible.join(', ')+'. Check the selected cohort, age and grade restrictions with the organizer before registering.',category:activity(r.title),country:p.country,city:p.city,scope:'local',mode:'in-person',cost:r.price===0?'free':'paid',costDetails:'Listed program fee: KRW '+r.price+'. Confirm payment, materials and any additional charges with the organizer.',startsAt:new Date(date(session.startDate)).toISOString(),endsAt:new Date(date(session.endDate)).toISOString(),deadline:new Date(deadline).toISOString(),expiresAt:new Date(Math.min(deadline,now+48*3600000)).toISOString(),officialUrl:url,source:'majormap-aggregator',sourceId:'youthnavi:'+r.uidKey,status:'published',isDemo:false,majors:[],levels:[],aggregatorMeta:{catalogProvider:'youthnavi',seriesId:programKey(r),locality:'city',sourceUrl:url,sources:[url],cityAliases:b.cityAliases||[],activities:[],reasons:[],verification:'Public program facts from Youthnavi. Registration is open and the selected session reports available places; availability can change.',nextStep:'Open the official program page, choose an eligible session and follow the portal registration instructions. Confirm account, guardian consent, language and payment requirements.',datePrecision:'day; date-only deadlines conservatively expire at the start of the stated day in Korea'}};
 return {data:data};
}
function convert(r,b,p,n){return review(r,b,p,n).data||null;}
function ingest(app,b,p,now,limit){var out={published:0,rejected:0,preserved:0};if(!b||!Array.isArray(b.records))return out;var seen={};
 b.records.slice(0,Math.max(0,Math.min(8,limit))).forEach(function(r){var data=convert(r,b,p,now);if(!data){out.rejected++;return;}var key=series.identity(data);if(seen[key])return;seen[key]=true;var old=app.findRecordsByFilter('opportunities','sourceId = {:id} || officialUrl = {:url}','',1,0,{id:data.sourceId,url:data.officialUrl})[0];if(old&&old.getString('source')!=='majormap-aggregator'){out.preserved++;return;}require('./opportunity-presentation.js').apply(data,b.presentations,old);var record=old||new Record(app.findCollectionByNameOrId('opportunities'));Object.keys(data).forEach(function(k){record.set(k,data[k]);});record.set('urlKey',$security.sha256(data.officialUrl));record.set('dedupeKey',$security.sha256(data.sourceId));record.set('verifiedAt',new Date(now).toISOString());record.set('importedAt',new Date(now).toISOString());app.save(record);out.published++;});return out;}
module.exports={activity:activity,review:review,convert:convert,ingest:ingest,programKey:programKey};
