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
  "cities AS (SELECT q.id,s.city IS NOT NULL active,coalesce(q.value->>'$.direct.checked',0) checked,"+
  "coalesce(q.value->>'$.direct.next',0) due,coalesce(q.value->>'$.direct.active',0) previouslyActive,"+
  "coalesce(q.value->>'$.direct.retry',0) retry,coalesce(q.value->>'retryAt',0) hold,"+
  "EXISTS (SELECT 1 FROM json_each(q.value,'$.coverageIds') i LEFT JOIN opportunities o ON o.id=i.value "+
  "WHERE o.id IS NULL OR o.status!='published' OR o.expiresAt<={:date} OR (o.deadline!='' AND o.deadline<={:date}) OR (o.endsAt!='' AND o.endsAt<={:date})) lost "+
  "FROM opportunity_pipeline_state q LEFT JOIN saved s ON s.country=lower(q.value->>'country') AND s.city=lower(q.value->>'city') "+
  "WHERE q.key LIKE 'discovery-location:%' AND q.value->>'city'!='' AND coalesce(q.value->>'status','')!='processing') "+
  "SELECT id,active FROM cities WHERE retry<={:now} AND hold<={:now} AND (due<={:now} OR lost OR (active AND NOT previouslyActive)) "+
  "ORDER BY active DESC,CASE WHEN {:refresh} AND checked>0 THEN 0 WHEN checked=0 THEN 1 WHEN lost THEN 2 ELSE 3 END, checked,due,id LIMIT 1"
 ).bind({now:now,date:new Date(now).toISOString().replace('T',' '),refresh:refresh?1:0}).all(result);
 return result.length?{id:result[0].id,active:!!result[0].active}:null;
}
function roleKey(p){return 'direct-roles:'+$security.sha256(p.country.toLowerCase());}
function claim(app,now){
 var ticket=null;
 app.runInTransaction(function(tx){
  var lock=state(tx,'direct-timer'),v=queue.value(lock);
  if(v.until>now||v.minute===Math.floor(now/60000))return;
  var catalog=queue.value(state(tx,'direct-club')),job={index:true},pick;
  if(catalog.next>now){
   pick=due(tx,now,(v.turn||0)%4===3);
   if(!pick)return;
   var row=tx.findRecordById(table,pick.id),p=queue.value(row),d=p.direct||{},place=queue.place(p);
   var known=tx.findRecordsByFilter('opportunities','source = "majormap-aggregator" && status = "published" && city = {:city} && country = {:country} && mode != "online" && expiresAt > {:now}','verifiedAt',48,0,{country:p.country,city:p.city,now:new Date(now).toISOString().replace('T',' ')});
   var roles=queue.value(state(tx,roleKey(place)));
   var club=catalog.checked>now-24*HOUR?(catalog.records||[]).filter(function(r){return r.city.toLowerCase()===place.city.toLowerCase()&&r.country.toLowerCase()===place.country.toLowerCase();}).slice(0,10):[];
   var blocked=Object.keys(v.blocks||{}).filter(function(k){return v.blocks[k]>now;});
   job={location:place,plan:p.plan||null,cursor:d.cursor||0,blocked:blocked,club:club,
    roles:pick.active&&!(roles.next>now)?(roles.last==='Volunteer'?'Intern':'Volunteer'):'',
    known:known.map(function(r){var m=JSON.parse(r.getString('aggregatorMeta')||'{}');return m.catalogProvider==='foundercal'?m.sourceUrl:r.getString('officialUrl');}).filter(function(url){return url&&url.length<500;})};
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
 var seen=0,retired=0,writes=0,summary={},delay=ticket.selected.active?8*HOUR:24*HOUR;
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
  }else result=publish(tx,ticket,output,now,v);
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
