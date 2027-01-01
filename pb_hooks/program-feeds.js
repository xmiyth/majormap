// Recheck both the location and the admission evidence inside the publishing transaction.
var policy=require('./aggregator-policy.js'),display=require('./opportunity-presentation.js');
var hour=3600000,license='https://creativecommons.org/licenses/by/4.0/';
function norm(v){return String(v||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();}
function day(s){
 if(typeof s!=='string'||!/^\d{4}-\d\d-\d\d$/.test(s)||!isFinite(Date.parse(s)))return 0;
 return new Date(s).toISOString().slice(0,10)===s?Date.parse(s):0;
}
function samePlace(city,country,p){
 return !!p.city&&!!p.country&&norm(city)===norm(p.city)&&norm(country).replace(/^the /,'')===norm(p.country).replace(/^the /,'');
}
function english(s){
 return typeof s==='string'&&/\b(the|for|and|will|with|are|this|to|of|from|undergraduate|graduate|research|students?)\b/i.test(s)
  &&!/\b(?:pour|avec|dans|les|des|los|und|der|que|para|eine|estudiantes|estudantes)\b/i.test(s);
}
function url(s){return typeof s==='string'&&s.length<=500&&/^https:\/\/[a-z0-9.-]+\/[^\s<>"\\]*$/i.test(s)&&!!policy.canonical(s);}
function base(provider,id,p,category,start,end,deadline,official,now){
 var until=Math.min(deadline||Infinity,start,now+36*hour);
 if(!url(official)||!(end>=start&&start>now&&until>now))return null;
 return {country:p.country,city:p.city,scope:'local',mode:'in-person',category:category,cost:'unknown',
  startsAt:new Date(start).toISOString(),endsAt:new Date(end).toISOString(),deadline:deadline?new Date(deadline).toISOString():'',
  expiresAt:new Date(until).toISOString(),officialUrl:official,source:'majormap-aggregator',sourceId:provider+':'+id,
  status:'published',isDemo:false,majors:[],levels:[],
  aggregatorMeta:{catalogProvider:provider,locality:'city',activities:[],reasons:[]}};
}
function summa(r,b,p,now){
 var root='https://summamap.com/',updated=day(b.generated),start=day(r.start_date),end=day(r.end_date),deadline=day(r.application_deadline);
 if(b.license!==license||!updated||updated>now||updated<=now-48*hour||r.application_status!=='open'||r.mode!=='in-person'||
    !/^(funded-or-low-fee|competitive-funding|official-listing|verified-self-funded)$/.test(r.directory_tier)||
    !samePlace(r.city,r.country,p)||!r.location||!r.programme_id||!/^[-a-z0-9:]{1,120}$/i.test(r.programme_id)||
    !r.edition||!/^https:\/\/summamap\.com\/en\/opportunities\/[a-z0-9-]+\.html$/.test(r.edition)||
    !url(r.application_url)||!url(r.source_url)||/^[^:]+:\/\/[^/]+\/$/.test(r.source_url)||!start||!end||deadline<=now||deadline>start||
    r.application_opens&&(!day(r.application_opens)||day(r.application_opens)>now)||r.sessions!==0)return null;
 // The catalog also supplies exact one-city records with a single named
 // venue repeated in both fields. Never infer a city from a school name.
 var named=r.locationBasis==='named_location'&&r.venue&&norm(r.location)===norm(r.venue)&&
  norm(r.venue)!==norm(p.country)&&!/\b(?:online|virtual|region|multiple|various|tba)\b|[,/;]/i.test(r.venue);
 if(!named&&!norm(r.location).split(',').some(function(s){return s.trim()===norm(p.city);}))return null;
 var categories={'research training':'Research','summer_research_programme':'Research','summer school':'Summer programs',
  'practical course':'Workshops','training school':'Workshops','workshop':'Workshops','scholarship':'Scholarships',
  'hackathon':'Hackathons','competition':'Competitions'};
 // Some licensed English editions retain the organizer's French abstract.
 // Keep the English eligibility gate and reject closures in either language.
 var french=/\b(?:les|des|avec|dans|cette|pour|chaque|une|aux)\b/i.test(r.summary)&&
  /\b(?:atelier|recherche|chercheurs|doctorants|participants|apprentissage|formation|universitaires)\b/i.test(r.summary);
 var text=norm(r.title+' '+r.summary);
 if(/\b(?:inscriptions?|candidatures?) (?:sont |est )?(?:closes?|fermees?|terminees?|suspendues?)\b/.test(text)||
    /\b(?:annulee?s?|reportee?s?|sur invitation|liste d['’]attente|uniquement en ligne)\b/.test(text)||
    french&&/\b(?:complet(?:e?s)?|exclus?|inadmissibles?|(?:non|pas) (?:admis|eligibles?|ouvert aux etudiants)|uniquement aux professionnels)\b/.test(text))return null;
 if(!Object.prototype.hasOwnProperty.call(categories,r.type)||!display.clean(r.title)||!display.clean(r.organizer)||r.title.length>230||r.organizer.length>230||
    (!english(r.summary)&&!french)||!english(r.eligibility)||r.summary.length<40||r.summary.length>2000||r.eligibility.length>2000||
    !/\b(?:students?|undergraduates?|graduates?|doctoral candidates?|high school)\b/i.test(r.eligibility)||
    /\b(?:no students|students (?:are )?(?:not eligible|ineligible|excluded)|not (?:open|available) to students|by invitation only|applications? (?:are |have )?closed|cancelled|canceled|fully booked|postponed|online only|virtual only)\b/i.test([r.title,r.summary,r.eligibility].join(' ')))return null;
 var university=/\b(?:undergraduates?|graduates?|doctoral|ph\.?d|university|master'?s?|college|teacher-researchers)\b/i.test(r.eligibility);
 var school=/\b(?:(?:open to|for|welcomes?) (?:all )?(?:high|secondary)[ -]school students?|(?:high|secondary)[ -]school students? (?:may apply|are eligible|are welcome))\b/i.test(r.eligibility)&&!/\b(?:not|except|excluding|ineligible|graduates only)\b/i.test(r.eligibility);
 if(!school&&!university)return null;
 var data=base('summa',r.programme_id+':'+r.start_date,p,categories[r.type],start,end,deadline,r.source_url,now);
 if(!data)return null;
 data.levels=school?['Grade 9','Grade 10','Grade 11','Grade 12']:[];
 if(university)data.levels.push('University');
 data.title=display.clean(r.title);data.organizer=display.clean(r.organizer);
 data.description=display.clean(r.summary);data.eligibility=display.clean(r.eligibility);
 data.cost=r.fee_eur===0&&r.cost_status==='free'?'free':r.fee_eur>0?'paid':'unknown';
 data.costDetails=display.clean(r.financial_summary||r.fee||'Confirm participation fees with the organizer.')+
  (r.funding_available?' Funding is subject to the organizer’s conditions.':'')+' Confirm travel and living expenses separately.';
 var m=data.aggregatorMeta;
 if(french)m.translationFields=['title','description'];
 m.seriesId=r.programme_id;m.sourceUrl=r.edition;m.licenseUrl=license;m.sourceUpdatedAt=b.generated;
 m.sources=[r.source_url,r.application_url,r.edition,root,license].filter(function(v,i,a){return a.indexOf(v)===i;});
 m.verification='Summa (CC BY 4.0), formatted and categorized by MajorMap. Listed as open. Confirm the application cutoff and funding conditions with the organizer.';
 m.nextStep='Review the official program and prerequisites, then follow the application instructions. Check the local closing time and any separate funding deadline.';
 return data;
}
function mapping(r,b,p,now){
 if(!samePlace(r.city,r.country,p)||!r.venue||!r.open||!r.activity||!/^\d+$/.test(r.id)||r.url!=='https://osmcal.org/event/'+r.id+'/'||
    !r.title||r.title.length>180||!/\b(?:mapping party|mapathon|mapping workshop|map editing)\b/i.test(r.title))return null;
 var data=base('osmcal',r.id,p,r.activity==='training'?'Workshops':'Volunteering',Date.parse(policy.date(r.start)),Date.parse(policy.date(r.end)),0,r.url,now);
 if(!data)return null;
 data.title=display.clean(r.title);data.organizer='Listed by OpenStreetMap Calendar';
 data.description='In-person OpenStreetMap '+(r.activity==='training'?'mapping workshop':'volunteer mapping event')+' at '+display.clean(r.venue)+'. Check the event page for the mapping task and equipment needed.';
 data.eligibility='The organizer welcomes '+(r.school?'participants of all ages':'students or newcomers')+'. Confirm age, supervision and account requirements before attending.';
 data.levels=['University'];if(r.school)data.levels.push('Grade 9','Grade 10','Grade 11','Grade 12');
 data.costDetails='Confirm fees, equipment and travel costs with the organizer.';
 var m=data.aggregatorMeta;
 m.seriesId=norm(r.title).replace(/\b\d+(?:st|nd|rd|th)?\b|#/g,'').replace(/\s+/g,' ').trim();
 m.sources=[r.url,'https://osmcal.org/'];m.sourceUrl=r.url;
 m.verification='OpenStreetMap Calendar lists this event. Check the organizer’s current meeting and participation instructions.';
 m.nextStep='Open the event listing, check the meeting point and follow any sign-up instructions.';
 return data;
}
var atlasTypes={'Summer Program':'Summer programs',Competition:'Competitions',Volunteer:'Volunteering',
 Research:'Research',Hackathon:'Hackathons',Workshop:'Workshops',Scholarship:'Scholarships',Internship:'Internships'};
function atlasPlace(r,p){
 if(!p.city||!p.country||!r.location||r.format!=='in-person'||!Array.isArray(r.states)||!r.grades||!Object.prototype.hasOwnProperty.call(atlasTypes,r.category))return false;
 var parts=r.location.split(',').map(norm);
 if(parts.length<2||parts.length>3||parts[parts.length-2]!==norm(p.city)||/[;\/|&]|\band\b/i.test(r.location))return false;
 var country=parts[parts.length-1];
 return country===norm(p.country)||(p.country==='United States'&&r.states.length===1&&/^[A-Z]{2}$/.test(r.states[0])&&country===norm(r.states[0]));
}
function atlas(r,b,p,now){
 var root='https://www.atlasofopportunity.org/',deadline=day(r.cutoff);
 if(b.license!=='CC-BY'||!atlasPlace(r,p)||r.confirmed!==true||deadline<=now||deadline>now+365*24*hour||
   !/^[-a-z0-9]{1,160}$/.test(r.id)||!url(r.url)||!display.clean(r.name)||!display.clean(r.org)||r.name.length>230||r.org.length>230||
   !english(r.desc)||!english(r.label)||r.desc.length<40||r.desc.length>1500||r.label.length>1200||
   !Array.isArray(r.grades)||!r.grades.length||!r.grades.every(function(g){return Number.isInteger(g)&&g>=9&&g<=12;}))return null;
 var data={country:p.country,city:p.city,scope:'local',mode:'in-person',category:atlasTypes[r.category],
   title:display.clean(r.name),organizer:display.clean(r.org),description:display.clean(r.desc),
   eligibility:'Atlas lists grades '+r.grades.join(', ')+'. Check school, residency, grade and supervision requirements with the organizer.',
   cost:r.cost==='free'?'free':r.cost==='paid'?'paid':'unknown',
   costDetails:(r.cost==='free'?'Listed as free. ':r.cost==='paid'?'Participation has a fee. ':'')+'Check fees and any additional expenses on the official page.',
   startsAt:'',endsAt:'',deadline:new Date(deadline).toISOString(),expiresAt:new Date(Math.min(deadline,now+36*hour)).toISOString(),
   officialUrl:r.url,source:'majormap-aggregator',sourceId:'atlas:'+r.id,status:'published',isDemo:false,majors:[],
   levels:r.grades.map(function(g){return 'Grade '+g;}),
   aggregatorMeta:{catalogProvider:'atlas',seriesId:norm(r.org)+'/'+norm(r.name),locality:'city',activities:[],reasons:[],
    sourceUrl:root,sources:[r.url,root,root+'finder'],requirements:display.clean(r.label),
    verification:'Atlas of Opportunity (CC BY), formatted and categorized by MajorMap. The organizer lists open registration and a dated cutoff. Check the local closing time.',
    nextStep:'Read the organizer’s full eligibility rules and complete the required registration and supporting forms.'}};
 return data;
}
function volunteer(r,p,now){
 var start=Date.parse(r.start),end=Date.parse(r.end);
 if(!samePlace(r.city,'Canada',p)||r.country!=='Canada'||!r.youth||!r.open||
    !(start>0&&end>now&&end>start)||!/^\d+$/.test(r.id)||!url(r.url)||
    !/^https:\/\/www\.volunteerconnector\.org\/[-a-z0-9]+\/[-a-z0-9]+\/[-a-z0-9]+$/.test(r.url)||
    !r.title||r.title.length>180||!r.org||r.org.length>180||!english(r.description)||r.description.length<35||r.description.length>650||
    /@|https?:|(?:\d[-. ]?){7}/i.test(r.description)||!/\b(?:volunteers?|youth|students?)\b/i.test(r.title+' '+r.description)||
    !(r.grades===true||r.min>=10&&r.min<=14&&r.max>=18&&r.max<=30))return null;
 // This is an open role, not a past event. Keep its actual start and end.
 var data={country:p.country,city:p.city,scope:'local',mode:'in-person',category:'Volunteering',cost:'unknown',
  startsAt:r.start,endsAt:r.end,deadline:'',expiresAt:new Date(Math.min(end,now+30*hour)).toISOString(),
  officialUrl:r.url,source:'majormap-aggregator',sourceId:'volunteerconnector:'+r.id,status:'published',isDemo:false,majors:[],
  levels:['Grade 9','Grade 10','Grade 11','Grade 12'],title:display.clean(r.title),organizer:display.clean(r.org),
  description:display.clean(r.description),eligibility:(r.grades?'Students in grades 9–12.':'The organizer welcomes young people aged '+r.min+'–'+r.max+'.')+
   ' Check the full role description for any additional requirements.',
  costDetails:'Confirm any expenses and reimbursements with the volunteer coordinator.',
  aggregatorMeta:{catalogProvider:'volunteerconnector',seriesId:norm(r.org)+'/'+norm(r.title),locality:'city',activities:[],reasons:[],
   sources:[r.url,'https://www.volunteerconnector.org/api'],sourceUrl:r.url,
   verification:'VolunteerConnector lists this in-person role as suitable for youth and provides an application link.',
   nextStep:'Check the role dates, duties and screening requirements, then use Apply Now on VolunteerConnector.'}};
 if(/^\d+(?:\.\d+)? hours? \/ (?:weekly|monthly|daily)$/.test(r.duration))data.aggregatorMeta.commitment=r.duration;
 return data;
}
function linkedEvent(r,p,now){
 var pattern=/^[a-z0-9_-]+:[a-z0-9_-]{3,100}$/i,updated=Date.parse(r.modified);
 if(!samePlace(r.city,'Finland',p)||r.country!=='Finland'||!r.students||!r.free||!r.dropIn||!pattern.test(r.id)||!pattern.test(r.series)||
    !r.venue||r.venue.length>180||!r.title||r.title.length>180||!/\b(?:workshop|training|hackathon|competition|mapathon)\b/i.test(r.title)||
    !(r.min>0&&r.min<=18&&r.max>=16&&r.max>=r.min&&r.max<=100)||!(updated>0&&updated<=now))return null;
 var category=/\bhackathon\b/i.test(r.title)?'Hackathons':/\bcompetition\b/i.test(r.title)?'Competitions':/\bmapathon\b/i.test(r.title)?'Volunteering':'Workshops';
 var data=base('linkedevents',r.id,p,category,Date.parse(policy.date(r.start)),Date.parse(policy.date(r.end)),0,'https://tapahtumat.hel.fi/en/events/'+r.id,now);
 if(!data||Date.parse(r.end)<=Date.parse(r.start))return null;
 data.title=display.clean(r.title);data.organizer='Listed by Linked Events';
 data.description='In-person student event at '+display.clean(r.venue)+'. Check the official event page for the activity details and meeting point.';
 data.eligibility='Students are included in the audience. The listed age range is '+r.min+'–'+r.max+'.';
 if(r.min<=14&&r.max>=18)data.levels=['Grade 9','Grade 10','Grade 11','Grade 12'];
 if(r.max>=19)data.levels.push('University');
 if(!data.levels.length)return null;
 data.cost='free';data.costDetails='The event listing states that admission is free.';
 var m=data.aggregatorMeta;
 m.seriesId=r.series;m.sourceUpdatedAt=r.modified;m.sourceUrl='https://api.hel.fi/linkedevents/v1/event/'+r.id+'/';
 m.sources=[data.officialUrl,m.sourceUrl,'https://api.hel.fi/linkedevents/v1/',license];m.licenseUrl=license;
 m.verification='Event facts from the City of Helsinki Linked Events open data service, formatted and categorized by MajorMap.';
 m.nextStep='The organizer lists drop-in participation. Check the session time and any materials to bring before attending.';
 return data;
}
function educationFair(r,p,now){
 if(!samePlace(r.city,'Kenya',p)||r.country!=='Kenya'||r.students!==true||r.open!==true||
    !/^https:\/\/uniserveducation\.com\/events\/[a-z0-9-]{1,120}$/.test(r.url)||!r.org||!r.venue||!r.title||
    !/\beducation fair\b/i.test(r.title)||r.title.length>200||r.org.length>180||r.venue.length>200||
    !norm(r.venue).endsWith(', '+norm(p.city))||!r.start||!r.end||r.start.slice(0,10)!==r.end.slice(0,10))return null;
 var id=r.url.split('/').pop()+'|'+norm(p.city);
 var data=base('uniserv',id,p,'Events',Date.parse(policy.date(r.start)),Date.parse(policy.date(r.end)),0,r.url,now);
 if(!data||Date.parse(r.end)<=Date.parse(r.start))return null;
 data.expiresAt=new Date(Math.min(now+24*hour,Date.parse(data.startsAt))).toISOString();
 data.title=display.clean(r.title);data.organizer=display.clean(r.org);
 data.description='Meet international university representatives in person at '+display.clean(r.venue)+'. Ask about admission, study options and costs.';
 data.eligibility='Open to students of all levels and their parents. Confirm any age or supervision requirements with the organizer.';
 data.cost='free';data.costDetails='Admission to the fair is free. Travel and university fees are separate.';
 var m=data.aggregatorMeta;
 m.seriesId=id;m.sourceUrl=r.url;m.sources=[r.url,'https://uniserveducation.com/events'];
 m.verification='Uniserv Education lists an in-person fair and offers free registration for this stop.';
 m.nextStep='Choose '+p.city+' on the organizer’s registration form and request a free ticket. Check the venue and time for this stop.';
 return data;
}
function convert(provider,r,b,p,now){
 if(!r||!b||!p)return null;
 if(provider==='eduexplora')return require('./eduexplora.js').convert(r,b,p,now);
 if(provider==='procup')return require('./procup.js').convert(r,b,p,now);
 if(provider==='ylaa')return require('./ylaa.js').convert(r,b,p,now);
 if(provider==='eccedu')return require('./eccedu.js').convert(r,b,p,now);
 if(provider==='schoolhacks')return require('./school-hacks.js').convert(r,b,p,now);
 if(provider==='immerse')return require('./immerse.js').convert(r,b,p,now);
 if(provider==='cleanups')return require('./cleanups.js').convert(r,b,p,now);
 if(provider==='nuniversity')return require('./nuniversity.js').convert(r,b,p,now);
 if(provider==='nulabs')return require('./nu-labs.js').convert(r,b,p,now);
 if(provider==='academiccalls')return require('./academic-calls.js').convert(r,b,p,now);
 if(provider==='campusworkshops')return require('./campus-workshops.js').convert(r,b,p,now);
 if(provider==='physicsschools')return require('./physics-schools.js').convert(r,b,p,now);
 if(provider==='kulighthouse')return require('./kulighthouse.js').convert(r,b,p,now);
 if(provider==='cityarts')return require('./city-arts.js').convert(r,b,p,now);
 if(provider==='cvnz')return require('./cvnz.js').convert(r,b,p,now);
 if(provider==='scholasticchess')return require('./scholastic-chess.js').convert(r,b,p,now);
 if(provider==='studentfest')return require('./student-fest.js').convert(r,b,p,now);
 if(provider==='spacedesign')return require('./space-design.js').convert(r,b,p,now);
 if(provider==='scholarscup')return require('./scholars-cup.js').convert(r,b,p,now);
 if(provider==='lekkside')return require('./lekkside.js').convert(r,b,p,now);
 if(provider==='educationindia')return require('./education-india.js').convert(r,b,p,now);
 if(provider==='uniserv')return educationFair(r,p,now);
 if(provider==='volunteerconnector')return volunteer(r,p,now);
 if(provider==='linkedevents')return linkedEvent(r,p,now);
 if(provider==='atlas')return atlas(r,b,p,now);
 return provider==='summa'?summa(r,b,p,now):provider==='osmcal'?mapping(r,b,p,now):null;
}
function ingest(tx,provider,b,p,now){
 var count=0,keep={},seen={};
 b.records.forEach(function(r){
  var data=convert(provider,r,b,p,now);
  if(!data||seen[data.aggregatorMeta.seriesId])return;
  // Independent schools may use one nomination portal. Their licensed
  // edition pages have distinct URLs. Preserve the organizer link for users.
  var shared=provider==='summa'&&r.sharedPortal===true;
  var tour=provider==='uniserv'||provider==='lekkside';
  var key=$security.sha256(policy.canonical(shared?r.edition:data.officialUrl)+(tour?'|'+norm(p.country)+'|'+norm(p.city):''));
  var filter='sourceId = {:id} || urlKey = {:key} || officialUrl = {:url}';
  if(shared)filter='sourceId = {:id} || urlKey = {:key} || (officialUrl = {:url} && (sourceId !~ "summa:%" || title = {:title}))';
  if(tour)filter='sourceId = {:id} || urlKey = {:key} || (officialUrl = {:url} && sourceId !~ "'+provider+':%")';
  var old=tx.findRecordsByFilter('opportunities',filter,'',1,0,{id:data.sourceId,key:key,url:data.officialUrl,title:data.title})[0];
  if(old&&(old.getString('source')!==data.source||old.getString('sourceId')!==data.sourceId||old.getString('city')!==p.city||old.getString('country')!==p.country))return;
  var input=display.input(data),fields=JSON.parse(input).fields;
  var cache={version:display.VERSION,hash:$security.sha256(input),language:'en',fields:fields,sourceId:data.sourceId};
  var missing=data.aggregatorMeta.translationFields||[];
  missing.forEach(function(k){delete fields[k];});
  if(missing.length?!display.partial(cache,input):!display.valid(cache,input))return;
  display.apply(data,[cache],old);
  var record=old||new Record(tx.findCollectionByNameOrId('opportunities'));
  Object.keys(data).forEach(function(k){record.set(k,data[k]);});
  record.set('urlKey',key);record.set('dedupeKey',$security.sha256(data.sourceId));
  record.set('verifiedAt',new Date(now).toISOString());if(!old)record.set('importedAt',new Date(now).toISOString());
  tx.save(record);count++;keep[data.sourceId]=true;seen[data.aggregatorMeta.seriesId]=true;
 });
 if(b.complete){
  var previous=tx.findRecordsByFilter('opportunities','source="majormap-aggregator" && status="published" && city={:city} && country={:country} && aggregatorMeta.catalogProvider={:provider}','',40,0,{city:p.city,country:p.country,provider:provider});
  previous.forEach(function(r){if(!keep[r.getString('sourceId')]){r.set('status','archived');tx.save(r);}});
 }
 return count;
}
module.exports={convert:convert,ingest:ingest,day:day,samePlace:samePlace,atlasPlace:atlasPlace};
