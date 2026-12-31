// Shared, durable location jobs. No country allowlist and no per-user searches.
function value(record) { try { return JSON.parse(record.getString('value') || '{}') || {}; } catch (_) { return {}; } }
function clean(text) { return String(text || '').normalize('NFKC').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100); }
function place(input) { var country = clean(input && input.country), city = clean(input && input.city); return {country:country, city:city === 'Country-wide' ? '' : city}; }
function key(input) { var p = place(input); return 'discovery-location:' + $security.sha256((p.country + '/' + p.city).toLowerCase()); }
function enqueue(app, input, plan) {
  var p = place(input); if (!p.country) return null;
  var id = key(p), found = app.findRecordsByFilter('opportunity_pipeline_state', 'key = {:key}', '', 1, 0, {key:id});
  if (found.length) return found[0]; // Reuse queued/completed coverage; never reset on every profile save.
  var record = new Record(app.findCollectionByNameOrId('opportunity_pipeline_state'));
  record.set('key', id);
  record.set('value', {country:p.country, city:p.city, nextRunAt:0, attempts:0, status:'queued', plan:plan || null});
  try { app.save(record); } catch (error) {
    var concurrent = app.findRecordsByFilter('opportunity_pipeline_state', 'key = {:key}', '', 1, 0, {key:id});
    if (concurrent.length) return concurrent[0];
    throw error;
  }
  return record;
}
var REVISION=4, TARGET=20;
function inventory(app, place, now) {
  var filter='source = "majormap-aggregator" && status = "published" && scope = "local" && isDemo != true && country = {:country} && mode != "online" && expiresAt > {:now} && verifiedAt > {:stale} && (deadline = "" || deadline > {:now}) && (endsAt = "" || endsAt > {:now}) && city = {:city}';
  var found=app.findRecordsByFilter('opportunities',filter,'-expiresAt',500,0,{country:place.country,city:place.city||'',now:new Date(now).toISOString().replace('T',' '),stale:new Date(now-30*86400000).toISOString().replace('T',' ')});
  var seen={},occurrences={},series=require('./opportunity-series.js');
  for(var i=0;i<found.length;i++){
    var r=found[i],meta={};try{meta=JSON.parse(r.getString('aggregatorMeta')||'{}');}catch(_){}
    var data={id:r.id,sourceId:r.getString('sourceId'),title:r.getString('title'),startsAt:r.getString('startsAt'),organizer:r.getString('organizer'),country:r.getString('country'),city:r.getString('city'),category:r.getString('category'),aggregatorMeta:meta},occurrence=series.occurrence(data);
    if(occurrence&&occurrences[occurrence])continue;if(occurrence)occurrences[occurrence]=true;
    var until=Math.min(Date.parse(r.getString('expiresAt')),Date.parse(r.getString('verifiedAt'))+30*86400000,Date.parse(r.getString('deadline'))||Infinity,Date.parse(r.getString('endsAt'))||Infinity);
    var identity=series.identity(data);
    if(!seen[identity]||until>seen[identity].until)seen[identity]={id:r.id,until:until};
  }
  // Count all series. Only track expiry IDs up to the desired inventory.
  var best=Object.keys(seen).map(function(k){return seen[k];}).sort(function(a,b){return b.until-a.until;});
  var tracked=best.slice(0,TARGET);
  return {count:best.length,ids:tracked.map(function(r){return r.id;}),lossAt:tracked.length?tracked[tracked.length-1].until:0};
}
function coverage(app,p,now){return inventory(app,p,now).count;}
function due(app, now, activeOnly, preferRefresh, catchupOnly, coveredOnly, lane) {
  // Join all distinct preferences before limiting. Never send users, names or
  // account IDs to the worker. Only check the tracked IDs per job.
  var result=arrayOf(new DynamicModel({id:'',active:0,lost:0}));
  app.db().newQuery(
    "WITH saved AS (SELECT DISTINCT lower(trim(opportunityPreferences->>'country')) country, "+
    "lower(trim(COALESCE(NULLIF(opportunityPreferences->>'city','Country-wide'),''))) city FROM users WHERE json_valid(opportunityPreferences)), "+
    "jobs AS (SELECT q.id,q.value->>'city' city, s.country IS NOT NULL active, COALESCE(q.value->>'lastCheckedAt',0) checked, "+
    "q.value->>'savedAtCheck' savedBefore, q.value->>'country' country, "+
    "COALESCE(q.value->>'coverage',0) n, COALESCE(q.value->>'nextRunAt',0) due, COALESCE(q.value->>'discoveryRevision',0) rev, "+
    "COALESCE(q.value->>'retryAt',0) retry, EXISTS (SELECT 1 FROM json_each(q.value,'$.coverageIds') ref LEFT JOIN opportunities o ON o.id=ref.value "+
    "WHERE o.id IS NULL OR o.status!='published' OR o.expiresAt<={:date} OR (o.deadline!='' AND o.deadline<={:date}) OR (o.endsAt!='' AND o.endsAt<={:date})) lost "+
    "FROM opportunity_pipeline_state q LEFT JOIN saved s ON s.country=lower(q.value->>'country') AND s.city=lower(q.value->>'city') WHERE q.key LIKE 'discovery-location:%') "+
    "SELECT id,active,lost FROM jobs WHERE (active OR {:allowHistory}) AND retry<={:now} AND "+
    "({:catchup}=0 OR (city!='' AND (checked>0 OR {:cold}=1) AND (due<={:now} OR lost))) AND "+
    "({:low}=0 OR (city!='' AND (n<2 OR lost))) AND "+
    "({:covered}=0 OR (n>=2 AND lost=0)) AND "+
    "(due<={:now} OR lost OR (active AND savedBefore=0 AND n<2) OR (city!='' AND rev<{:rev} AND due<=checked+CASE WHEN n<2 THEN 43200000 ELSE 64800000 END)) "+
    // Older jobs lack coverage IDs. Prioritize a previously populated city
    // that has lost all its results during its first pass on this revision.
    // Under a sustained burst, give a lost or due saved city every fourth
    // discovery turn. With no cold backlog all existing refreshes run as usual.
    "ORDER BY active DESC, CASE WHEN {:refresh} AND checked>0 AND (active OR {:cold}=1) THEN CASE WHEN lost THEN -2 ELSE -1 END WHEN checked=0 AND n<2 THEN 0 WHEN lost THEN 1 WHEN checked=0 THEN 2 "+
    "WHEN rev<{:rev} AND n=0 AND city!='' AND EXISTS (SELECT 1 FROM opportunities old WHERE old.country=jobs.country AND old.city=jobs.city "+
    "AND old.source='majormap-aggregator' AND old.status='archived' AND old.expiresAt!='' AND old.expiresAt<={:date}) THEN 2 "+
    "WHEN city!='' AND n<2 THEN 3 WHEN city!='' AND checked<={:overdue} THEN 4 WHEN city!='' THEN 5 ELSE 6 END, "+
    "CASE WHEN {:low}=1 AND {:refresh}=0 AND n=0 THEN 0 ELSE 1 END, checked, due, id LIMIT 1"
  ).bind({now:now,date:new Date(now).toISOString().replace('T',' '),rev:REVISION,allowHistory:activeOnly?0:1,refresh:preferRefresh?1:0,catchup:catchupOnly?1:0,covered:coveredOnly?1:0,cold:lane?1:0,low:lane==='search'?1:0,overdue:now-86400000}).all(result);
  if(!result.length)return null;
  var row=result[0],record=app.findRecordById('opportunity_pipeline_state',row.id),v=value(record);
  return {record:record,active:!!row.active,urgent:!!row.active&&(preferRefresh||!v.lastCheckedAt||!!row.lost||v.coverage<2||v.discoveryRevision!==REVISION)};
}
function backfill(app) {
  // Bounded, rotating backfill for accounts predating these hooks; never a top-100 country list.
  var saved = app.findRecordsByFilter('opportunity_pipeline_state', 'key = "discovery-backfill"', '', 1, 0);
  var cursor = saved[0] || new Record(app.findCollectionByNameOrId('opportunity_pipeline_state'));
  var offset = Number(value(cursor).offset) || 0;
  var users = app.findRecordsByFilter('users', 'opportunityPreferences.country != ""', 'id', 100, offset);
  users.forEach(function (user) { enqueue(app, JSON.parse(user.getString('opportunityPreferences') || '{}')); });
  cursor.set('key', 'discovery-backfill'); cursor.set('value', {offset:users.length === 100 ? offset + 100 : 0}); app.save(cursor);
}
module.exports = {place:place, key:key, value:value, enqueue:enqueue, due:due, coverage:coverage, inventory:inventory, revision:REVISION, target:TARGET, backfill:backfill};
