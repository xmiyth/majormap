// One credential-free provider batch per minute, shared by every profile.
// The deep discovery lease, search budget and translation queue are separate.
var queue=require('./discovery-queue.js'),HOUR=3600000,table='opportunity_pipeline_state';
function state(app,key){
 var row=app.findRecordsByFilter(table,'key = {:key}','',1,0,{key:key})[0];
 if(!row){row=new Record(app.findCollectionByNameOrId(table));row.set('key',key);}
 return row;
}
function save(app,row,value){row.set('value',value);app.save(row);}
function due(app,now,refresh){
 var result=arrayOf(new DynamicModel({id:'',active:0}));
 app.db().newQuery(
  "WITH saved AS (SELECT DISTINCT lower(trim(opportunityPreferences->>'country')) country, "+
  "lower(trim(opportunityPreferences->>'city')) city FROM users WHERE json_valid(opportunityPreferences)), "+
  "cities AS (SELECT q.id,s.city IS NOT NULL active,coalesce(q.value->>'coverage',0) n,coalesce(q.value->>'$.direct.checked',0) checked,"+
  "coalesce(q.value->>'$.direct.next',0) due,coalesce(q.value->>'$.direct.active',0) previouslyActive,"+
  "coalesce(q.value->>'$.direct.retry',0) retry,coalesce(q.value->>'retryAt',0) hold,"+
  "EXISTS (SELECT 1 FROM json_each(q.value,'$.coverageIds') i LEFT JOIN opportunities o ON o.id=i.value "+
  "WHERE o.id IS NULL OR o.status!='published' OR o.expiresAt<={:date} OR (o.deadline!='' AND o.deadline<={:date}) OR (o.endsAt!='' AND o.endsAt<={:date})) lost "+
  "FROM opportunity_pipeline_state q LEFT JOIN saved s ON s.country=lower(q.value->>'country') AND s.city=lower(q.value->>'city') "+
  "WHERE q.key LIKE 'discovery-location:%' AND q.value->>'city'!='' AND (coalesce(q.value->>'status','')!='processing' OR coalesce(q.value->>'lastAttemptAt',0)<{:now}-2400000)) "+
  "SELECT id,active FROM cities WHERE retry<={:now} AND hold<={:now} AND (due<={:now} OR checked+43200000<={:now} OR lost OR (active AND NOT previouslyActive)) "+
  "ORDER BY active DESC,CASE WHEN {:refresh} AND checked>0 THEN 0 WHEN checked=0 THEN 1 WHEN lost THEN 2 WHEN n<2 THEN 3 ELSE 4 END, checked,due,id LIMIT 1"
 ).bind({now:now,date:new Date(now).toISOString().replace('T',' '),refresh:refresh?1:0}).all(result);
 return result.length?{id:result[0].id,active:!!result[0].active}:null;
}
function roleKey(p){return 'direct-roles:'+$security.sha256(p.country.toLowerCase());}
// One download per feed for a group of due cities. Never forward account data.
function internshipBatch(tx,now){
 var result=arrayOf(new DynamicModel({id:'',country:'',city:'',turn:0}));
 tx.db().newQuery(
  "SELECT id,value->>'country' country,value->>'city' city,coalesce(value->>'$.internships.turn',0) turn "+
  "FROM opportunity_pipeline_state WHERE key LIKE 'discovery-location:%' AND value->>'city'!='' "+
  "AND coalesce(value->>'$.internships.next',0)<={:now} "+
  "ORDER BY CASE WHEN coalesce(value->>'coverage',0)<2 THEN 0 ELSE 1 END,coalesce(value->>'$.internships.next',0),id LIMIT 12"
 ).bind({now:now}).all(result);
 return result.map(function(row){return {id:row.id,country:row.country,city:row.city,limit:Math.min(20,4+row.turn*4)};});
}
function publishInternships(tx,places,output,now){
 var total=0,failed=0;
 places.forEach(function(place,i){
  var row=tx.findRecordById(table,place.id),p=queue.value(row),b=output.batches&&output.batches[i];
  if(p.city!==place.city||p.country!==place.country)return;
  var prev=p.internships||{};
  if(!b){failed++;prev.next=now+2*HOUR;prev.status='deferred';p.internships=prev;}
  else{
   var count=require('./internship-feed.js').ingest(tx,b,queue.place(p),now);
   var inventory=queue.inventory(tx,p,now);
   p.coverage=inventory.count;p.coverageIds=inventory.ids;p.coverageLossAt=inventory.lossAt;
   p.internships={checked:now,next:now+12*HOUR,turn:(prev.turn||0)+1,status:'checked',upserts:count,scanned:b.scanned,generatedAt:b.generatedAt};
   total+=count;
  }
  save(tx,row,p);
 });
 return {status:failed?'internships-deferred':'internships',upserts:total};
}
// Calendars have independent clocks and backoffs. A slow or failed
// provider never invalidates another provider's last successful snapshot.
// Standalone readers have their own idle slot. An empty country selects a
// global public calendar that can answer a whole batch in one download.
var standalone={scholarscup:[],volunteerconnector:['Canada'],linkedevents:['Finland'],uniserv:['Kenya'],
 educationindia:['India'],lekkside:['Ghana','Nigeria','Rwanda','Uganda','Kenya'],
 eduexplora:['Colombia','Chile','Peru','Brazil'],procup:['Pakistan'],ylaa:['Australia'],eccedu:['Czechia'],
 schoolhacks:['United States','Canada','Hong Kong'],immerse:['Australia','Canada'],
 cleanups:['United States'],nuniversity:['Kazakhstan'],nulabs:['Kazakhstan'],
 academiccalls:[],campusworkshops:['Portugal','Austria'],physicsschools:['Denmark'],kulighthouse:['Denmark'],
 cityarts:['Japan'],cvnz:['New Zealand'],scholasticchess:['United States'],studentfest:['Bangladesh'],
 spacedesign:['South Africa']};
var providers=['summa','osmcal','atlas'].concat(Object.keys(standalone));
function programBatch(tx,v,now,idle){
 var due=[],params={now:now},columns=[],holds=v.programHold||{},eligible=[];
 providers.forEach(function(k){
  if(holds[k]>now||k in standalone||k==='atlas'&&!idle)return;
  eligible.push(k);
  var next="coalesce(value->>'$.programs."+k+".next',0)";
  // Re-evaluate only previously rejected low-coverage matches when the
  // language parser changes. Failed reads keep their provider backoff.
  if(k==='summa')next="CASE WHEN value->>'$.programs.summa.status'='checked' AND "+
    "coalesce(value->>'$.programs.summa.revision',0)<1 AND coalesce(value->>'coverage',0)<2 AND "+
    "value->>'$.programs.summa.matched'>value->>'$.programs.summa.accepted' THEN 0 ELSE "+next+" END";
  columns.push(next+" "+k);due.push(next+"<={:now}");
 });
 var rows=arrayOf(new DynamicModel({id:'',city:'',country:'',summa:0,osmcal:0,atlas:0}));
 if(due.length)tx.db().newQuery("SELECT id,value->>'city' city,value->>'country' country,"+columns.join(',')+
  " FROM opportunity_pipeline_state WHERE key LIKE 'discovery-location:%' AND value->>'city'!='' AND ("+due.join(' OR ')+") "+
  "ORDER BY CASE WHEN coalesce(value->>'coverage',0)<2 THEN 0 ELSE 1 END,coalesce(value->>'$.programs.checked',0),id LIMIT 40"
 ).bind(params).all(rows);
 // Keep regional API and venue checks in an otherwise idle job. This preserves
 // the 24-request ceiling even when a full Atlas or club batch is due.
 if(idle&&!rows.length){
  var keys=Object.keys(standalone);
  for(var i=0;i<keys.length;i++){
   var k=keys[i];if(holds[k]>now)continue;
   var next="coalesce(value->>'$.programs."+k+".next',0)";
   // The old reader skipped rounds without a calendar address before
   // recording a match. Revisit empty results once with venue evidence.
   if(k==='scholarscup')next="CASE WHEN value->>'$.programs.scholarscup.status'='checked' AND "+
    "coalesce(value->>'$.programs.scholarscup.revision',0)<1 AND coalesce(value->>'coverage',0)<2 AND "+
    "value->>'$.programs.scholarscup.accepted'=0 THEN 0 ELSE "+next+" END";
   var args={now:now},countries=standalone[k].map(function(country,i){
    args['country'+i]=country.toLowerCase();return '{:country'+i+'}';
   });
   var scope=countries.length?" AND lower(value->>'country') IN ("+countries.join(',')+")":"";
   tx.db().newQuery("SELECT id,value->>'city' city,value->>'country' country FROM opportunity_pipeline_state "+
    "WHERE key LIKE 'discovery-location:%' AND value->>'city'!=''"+scope+" AND "+next+"<={:now} "+
    "ORDER BY CASE WHEN coalesce(value->>'coverage',0)<2 THEN 0 ELSE 1 END,"+next+",id LIMIT "+(countries.length?40:120))
    .bind(args).all(rows);
   if(rows.length){
    // Course and registration pages share a national index. A second
    // country gets its own idle slot so both fit the per-run read limit.
    var batch=k==='immerse'?rows.filter(function(r){return r.country===rows[0].country;}):rows;
    return batch.map(function(r){return {id:r.id,country:r.country,city:r.city,providers:[k]};});
   }
  }
 }
 return rows.map(function(r){return {id:r.id,country:r.country,city:r.city,providers:eligible.filter(function(k){return r[k]<=now;})};});
}
function publishPrograms(tx,places,output,now,v){
 var result=output.programs||{},groups=result.groups||{},stats=result.stats||{},total=0,failed=0;
 v.programHold=v.programHold||{};
 providers.forEach(function(k){
  if(!places.some(function(p){return p.providers.indexOf(k)>=0;}))return;
  var s=stats[k]||{status:'deferred'};
  if(!groups[k]||groups[k].length!==places.length){
   delete groups[k];failed++;v.programHold[k]=Math.max(now+2*HOUR,s.retryAt||0);
  }else v.programHold[k]=now+(k==='atlas'||k in standalone?900000:60000);
 });
 places.forEach(function(place,i){
  var row=tx.findRecordById(table,place.id),p=queue.value(row);
  if(p.country!==place.country||p.city!==place.city)return;
  p.programs=p.programs||{};
  place.providers.forEach(function(k){
   var b=groups[k]&&groups[k][i],previous=p.programs[k]||{};
   if(!b){
    previous.next=v.programHold[k];previous.status=(stats[k]||{}).status||'deferred';p.programs[k]=previous;
    return;
   }
   var count=require('./program-feeds.js').ingest(tx,k,b,place,now);
   total+=count;
   p.programs[k]={status:'checked',checked:now,next:now+12*HOUR,upserts:count,matched:b.matched,accepted:b.records.length,reviewed:b.reviewed||0,
    turn:(previous.turn||0)+1,scanned:b.scanned,generated:b.generated||''};
   if(k==='summa'||k==='scholarscup')p.programs[k].revision=1;
  });
  if(output.builds){
   var matches=output.builds.records.filter(function(r){return r.city.toLowerCase()===p.city.toLowerCase()&&r.country.toLowerCase()===p.country.toLowerCase();});
   matches.forEach(function(r){
    total+=require('./hack-club.js').ingest(tx,{provider:'hackclub',countryCode:r.countryCode,records:[r]},place,now).published;
   });
  }
  var inventory=queue.inventory(tx,p,now);
  p.programs.checked=now;p.coverage=inventory.count;p.coverageIds=inventory.ids;p.coverageLossAt=inventory.lossAt;
  save(tx,row,p);
 });
 v.programStats={at:now,places:places.length,feeds:stats,totals:result.totals,upserts:total};
 if(output.builds)v.programStats.builds={scanned:output.builds.scanned,verified:output.builds.records.length};
 return {status:failed?'programs-deferred':'programs',upserts:total};
}
function claim(app,now){
 var ticket=null;
 app.runInTransaction(function(tx){
  var lock=state(tx,'direct-timer'),v=queue.value(lock);
  if(v.until>now||v.minute===Math.floor(now/60000))return;
  var catalog=queue.value(state(tx,'direct-club')),job={index:true},pick;
  if(catalog.next>now){
   pick=due(tx,now,(v.turn||0)%4===3);
   var places=(!pick||v.turn%4===2)&&!(v.internshipHold>now)?internshipBatch(tx,now):[];
   var programs=(!pick||v.turn%4===1)&&!places.length?programBatch(tx,v,now,!pick):[];
   if(!pick){
    if(!places.length&&!programs.length)return;
    job=places.length?{internships:places}:{programs:programs};
   }else{
   var row=tx.findRecordById(table,pick.id),p=queue.value(row),d=p.direct||{},place=queue.place(p);
   var known=tx.findRecordsByFilter('opportunities','source = "majormap-aggregator" && status = "published" && city = {:city} && country = {:country} && mode != "online" && expiresAt > {:now}','verifiedAt',48,0,{country:p.country,city:p.city,now:new Date(now).toISOString().replace('T',' ')});
   var roles=queue.value(state(tx,roleKey(place)));
   var club=catalog.checked>now-24*HOUR?(catalog.records||[]).filter(function(r){return r.city.toLowerCase()===place.city.toLowerCase()&&r.country.toLowerCase()===place.country.toLowerCase();}).slice(0,10):[];
   var blocked=Object.keys(v.blocks||{}).filter(function(k){return v.blocks[k]>now;});
   job={location:place,plan:p.plan||null,cursor:d.cursor||0,blocked:blocked,club:club,
    roles:pick.active&&!(roles.next>now)?(roles.last==='Volunteer'?'Intern':'Volunteer'):'',
    known:known.map(function(r){var m=JSON.parse(r.getString('aggregatorMeta')||'{}');return m.catalogProvider==='foundercal'?m.sourceUrl:r.getString('officialUrl');}).filter(function(url){return url&&url.length<500;})};
   if(places.length)job.internships=places;
   if(programs.length)job.programs=programs;
   }
   if(programs.some(function(p){return p.providers.indexOf('summa')>=0;})&&catalog.checked>now-24*HOUR){
    var candidates=[];
    programs.forEach(function(place){
     (catalog.records||[]).forEach(function(r){
      if(/^https:\/\/[a-z0-9-]+\.hackclub\.com\/?$/.test(r.website)&&r.city.toLowerCase()===place.city.toLowerCase()&&r.country.toLowerCase()===place.country.toLowerCase())candidates.push(r);
     });
    });
    if(candidates.length){
     var offset=(v.programCursor||0)%candidates.length;
     job.builds=candidates.concat(candidates).slice(offset,offset+Math.min(2,candidates.length));
     v.programCursor=offset+job.builds.length;
    }
   }
  }
  v.token=$security.randomString(32);v.until=now+55000;v.minute=Math.floor(now/60000);
  v.turn=(v.turn||0)+1;save(tx,lock,v);
  ticket={token:v.token,selected:pick,job:job,started:now};
 });
 return ticket;
}
function publish(tx,ticket,output,now,v){
 var row=tx.findRecordById(table,ticket.selected.id),p=queue.value(row),job=ticket.job;
 var status=output.status||'failed',feeds=output.feeds||{},previous=p.direct||{};
 var seen=0,retired=0,writes=0,summary={},delay=ticket.selected.active?8*HOUR:12*HOUR;
 var adapters={local:'local-events',public:'public-event-feed',youth:'youth-programs',club:'hack-club',roles:'student-jobs'};
 Object.keys(adapters).forEach(function(k){
  var b=feeds[k];if(!b)return;
  var count=0;
  if(b.limited||b.retryAt>now)v.blocks[k]=Math.max(now+HOUR,Number(b.retryAt)||0);
  if(b.status!=='unavailable'){
   seen++;
   count=require('./'+adapters[k]+'.js').ingest(tx,b,job.location,now,8).published;
   if(k!=='roles'&&k!=='club')retired+=require('./source-availability.js').retire(tx,b,job.location,now);
   writes+=count;
  }
  if(k==='roles')save(tx,state(tx,roleKey(p)),{last:job.roles,next:now+(b.status==='unavailable'?3:24)*HOUR});
  summary[k]={status:b.status||'checked',scanned:b.scanned||b.records.length,upserts:count};
 });
 var inventory=queue.inventory(tx,p,now);
 p.coverage=inventory.count;p.target=queue.target;p.coverageIds=inventory.ids;p.coverageLossAt=inventory.lossAt;
 if(!seen){delay=status==='unresolved-location'?8*HOUR:2*HOUR;status='deferred';}
 // Keep normal deep-search scheduling and its independent cursor intact.
 p.direct={checked:now,active:ticket.selected.active,status:status,feeds:summary,upserts:writes,retired:retired,
  cursor:(previous.cursor||0)+(seen?1:0),retry:seen?0:now+delay,
  next:Math.min(now+delay,inventory.lossAt||Infinity),elapsedMs:now-ticket.started};
 save(tx,row,p);
 return p.direct;
}
function finish(app,ticket,output,now){
 var result;
 app.runInTransaction(function(tx){
  var lock=state(tx,'direct-timer'),v=queue.value(lock);
  if(v.token!==ticket.token||v.until<=now)return;
  v.blocks=v.blocks||{};
  if(ticket.job.index){
   var record=state(tx,'direct-club'),data=queue.value(record);
   if(output.records){data={records:output.records,checked:now,scanned:output.scanned,next:now+6*HOUR};}
   else data.next=now+HOUR;
   save(tx,record,data);
   result={status:output.records?'indexed':'index-deferred',upserts:0};
  }else{
   if(ticket.job.location)result=publish(tx,ticket,output,now,v);
   if(ticket.job.programs){
    var extra=publishPrograms(tx,ticket.job.programs,output,now,v);
    if(!result)result=extra;
    else result={status:/deferred/.test(extra.status)?extra.status:result.status,upserts:result.upserts+extra.upserts};
   }
   if(ticket.job.internships){
    var roles=publishInternships(tx,ticket.job.internships,output,now);
    v.internshipHold=now+(output.batches?60000:HOUR);
    if(!result)result=roles;
    else result={status:roles.status==='internships'?result.status:roles.status,upserts:result.upserts+roles.upserts};
   }
  }
  v.until=0;delete v.token;
  var day=new Date(now).toISOString().slice(0,10);
  if(v.day!==day){v.day=day;v.batches=0;v.upserts=0;v.failures=0;}
  v.batches++;v.upserts+=result.upserts;if(/deferred/.test(result.status))v.failures++;
  v.last={at:now,status:result.status,elapsedMs:now-ticket.started};
  save(tx,lock,v);
 });
 return result;
}
function tick(app){
 var ticket=claim(app,Date.now());if(!ticket)return;
 var output={};
 try{output=require('./discovery-runner.js').invoke({job:ticket.job,stage:'direct-feeds'});}
 catch(_){app.logger().warn('Direct discovery reader deferred');}
 try{return finish(app,ticket,output,Date.now());}
 catch(error){
  // A schema mismatch in one city must not keep it at the head of the queue.
  app.logger().error('Direct discovery publication deferred', 'error',String(error).slice(0,200));
  return finish(app,ticket,{},Date.now());
 }
}
module.exports={due:due,claim:claim,finish:finish,tick:tick};
