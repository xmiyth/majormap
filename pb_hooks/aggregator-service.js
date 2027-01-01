var policy = require(__hooks + '/aggregator-policy.js');
var queue = require(__hooks + '/discovery-queue.js');
function json(record, field) { try { return JSON.parse(record.getString(field) || '{}') || {}; } catch (_) { return {}; } }
function rows(app, collection, filter, sort, limit, params) { return app.findRecordsByFilter(collection, filter, sort || '', limit || 100, 0, params || {}); }
function first(app, collection, filter, params) { return rows(app, collection, filter, '', 1, params)[0]; }
function state(app, key) {
  var record = first(app, 'opportunity_pipeline_state', 'key = {:key}', { key: key });
  if (!record) { record = new Record(app.findCollectionByNameOrId('opportunity_pipeline_state')); record.set('key', key); record.set('value', {}); app.save(record); }
  return record;
}
function locations(app) {
  // Only aggregated country/city counts leave the database, never user records.
  var result = arrayOf(new DynamicModel({ country: '', city: '', count: 0 }));
  app.db().newQuery("SELECT json_extract(opportunityPreferences, '$.country') AS country, COALESCE(json_extract(opportunityPreferences, '$.city'), '') AS city, COUNT(*) AS count FROM users WHERE json_valid(opportunityPreferences) AND COALESCE(json_extract(opportunityPreferences, '$.country'), '') != '' GROUP BY country, city ORDER BY count DESC LIMIT 100").all(result);
  return JSON.parse(JSON.stringify(result));
}
function reserve(app, now) {
  var record = state(app, 'budget'), budget = json(record, 'value'), day = new Date(now).toISOString().replace('T', ' ').slice(0, 10);
  if (budget.day !== day) budget = { day: day, jobs: 0, ai: 0, brave: 0 };
  return { record: record, value: budget };
}
function sourceData(record) { return Object.assign({}, json(record, 'config'), { id: record.id, url: record.getString('url'), status: record.getString('status') }); }
function presentationData(record){
 var data={id:record.id,aggregatorMeta:json(record,'aggregatorMeta')};
 ['sourceId','title','organizer','description','eligibility','costDetails','country','city','category','officialUrl'].forEach(function(k){data[k]=record.getString(k);});
 return require(__hooks+'/opportunity-presentation.js').restore(data);
}
function presentationDue(app,now,staged){
 var display=require(__hooks+'/opportunity-presentation.js'),out=[],size=0,seen={};
 var filter='source = "majormap-aggregator" && status = "published" && expiresAt > {:now} && (deadline = "" || deadline > {:now}) && (endsAt = "" || endsAt > {:now})';
 var params={now:new Date(now).toISOString().replace('T',' ')},sort='aggregatorMeta.presentation.at,id';
 // Admit city results ahead of long remote listings. Include the oldest
 // remaining rows so an invalid translation rotates out of the next batch.
 var pending=filter+' && (aggregatorMeta.presentationPending = true || aggregatorMeta.presentation.version != 2)';
 var candidates=rows(app,'opportunities',pending+' && city != "" && mode != "online"',sort,2,params)
  .concat(rows(app,'opportunities',pending,sort,40,params));
 if(!candidates.length)candidates=rows(app,'opportunities',filter,sort,500,params);
 for(var i=0;i<candidates.length;i++){
  if(seen[candidates[i].id])continue;
  seen[candidates[i].id]=true;
  var data=presentationData(candidates[i]),p=data.aggregatorMeta.presentation,original=display.input(data),hash=$security.sha256(original);
  if(p&&p.sourceId===data.sourceId&&p.hash===hash&&display.valid(p,original))continue;
  // Only display source text leaves the database. Links and provenance stay on the record.
  var item;
  if(staged)item=display.pendingItem(data,hash);
  else{
   item={id:data.id,sourceId:data.sourceId};Object.assign(item,display.fields(data));
   if(p&&p.hash===hash)item.cachedPresentation=p;
  }
  var bytes=encodeURIComponent(JSON.stringify(item)).replace(/%[A-F\d]{2}/gi,'x').length;if(size+bytes>18000)continue;
  out.push(item);size+=bytes;if(out.length===12)break;
 }
 return out;
}
function claim(app, input, coveredRefreshOnly) {
  var response = { job: null, reason: 'nothing-due' };
  app.runInTransaction(function (tx) {
    var now = Date.now(), budget = reserve(tx, now), lock = state(tx, 'lease'), lease = json(lock, 'value');
    // Idle ticks may continue a deliberately paused, provider-only refresh.
    // Never take a live turn, pending request, AI reservation or search lease.
    var idleResume=false;
    if(coveredRefreshOnly&&lease.until>now){
      var r=lease.runner;
      idleResume=!!(r&&r.paused&&r.split&&!r.pending&&lease.type==='discover'&&!lease.allowBrave&&
        lease.aiReserved===0&&(r.job.providerOnly||r.job.coverage>=2&&r.job.discoveryPass>0)&&r.touched+15000<now);
      if(!idleResume)return;
    }
    if (lease.until > now) {
      // One consumer at a time, even if several triggers arrive together.
      // Rotate the nonce before resuming, invalidating a late original caller.
      if(input.staged===true&&lease.runner&&(idleResume||lease.runner.touched+150000<now)&&lease.runner.retries<2){
        // A planned yield is progress. Only an interrupted turn spends a retry.
        if(!lease.runner.paused)lease.runner.retries++;
        else lease.until=Math.min(lease.runner.started+2400000,now+600000);
        // A checkpoint can straddle midnight. Only unissued calls need a
        // reservation today. Prior-day attempts must never be refunded today.
        if(lease.runner.split&&lease.budgetDay!==budget.value.day){
          var outstanding=lease.aiReserved-lease.runner.aiAttempts;
          if(outstanding>16-budget.value.ai){
            lease.aiReserved=lease.runner.aiAttempts;
            lease.runner.job.allowPresentationAI=false;
            if(lease.runner.pending&&lease.runner.pending.ai)delete lease.runner.pending;
          }else{
            budget.value.ai+=outstanding;
            budget.record.set('value',budget.value);tx.save(budget.record);
          }
          lease.budgetDay=budget.value.day;
        }
        lease.runner.paused=false;
        lease.runner.touched=now;
        lease.runner.nonce=$security.randomString(40);
        lock.set('value',lease);tx.save(lock);
        response={job:{type:lease.type,nonce:lease.runner.nonce,resumed:true,split:!!lease.runner.split}};
      }else response.reason = 'busy';
      return;
    }
    if(input.presentationEnabled===true&&input.urgentOnly!==true)completeCachedFields(tx);
    // A backend-only check uses the existing idle minute, never a Worker
    // request, model binding or Brave permit. Account for these separately.
    if (coveredRefreshOnly ? (budget.value.providerChecks||0)>=180 : budget.value.jobs>=80) { response.reason = 'daily-budget'; return; }
    // Retain four slots for saved locations that arrive late in the UTC day.
    var discovery=budget.value.discovery||0, reserveActive=discovery>=20 || budget.value.jobs>=76;
    var scheduled=input.staged===true&&input.split===true&&input.batch===true&&input.discoveryEnabled===true&&!input.presentationOnly;
    var extra=16;
    if(coveredRefreshOnly||scheduled&&input.braveEnabled){
      var ledger=first(tx,'opportunity_pipeline_state','key = {:key}',{key:'brave-month:'+budget.value.day.slice(0,7)});
      extra=require('./brave-budget.js').catchupLimit(ledger?json(ledger,'value'):{},budget.value,now);
    }
    var candidate=!coveredRefreshOnly&&input.discoveryEnabled===true&&discovery<24?queue.due(tx,now,reserveActive||input.urgentOnly===true,discovery%4===3):null;
    // A preference change makes the previous city historical. During spare
    // five-minute turns it can still receive its first licensed search.
    if(scheduled&&!candidate&&!coveredRefreshOnly&&!reserveActive&&input.urgentOnly&&input.braveEnabled)
      candidate=queue.due(tx,now,false,discovery%4===3,true,false,'search');
    // Borrow only spare background turns from the 80-job envelope. Never
    // charge a historical refresh against the last four new-location slots.
    var catchup=false;
    if(coveredRefreshOnly){
      var turns=budget.value.providerChecks||0;
      var protectedSearch=budget.value.jobs<72&&(discovery<20||(budget.value.catchup||0)<extra);
      candidate=queue.due(tx,now,false,turns%4===3,true,protectedSearch,'local');
      if(!candidate)return;
      if(protectedSearch&&queue.coverage(tx,queue.value(candidate.record),now)<2)return;
      candidate.urgent=true;
    }else if(!candidate&&reserveActive&&input.discoveryEnabled===true&&!input.presentationOnly&&
       budget.value.jobs<72&&(budget.value.catchup||0)<extra){
      candidate=queue.due(tx,now,false,(budget.value.catchup||0)%4===3,true,false,scheduled&&input.braveEnabled?'search':null);
      catchup=!!candidate;
      if(catchup)candidate.urgent=true;
    }
    var pending=candidate&&candidate.record;
    if(candidate&&scheduled&&input.urgentOnly)candidate.urgent=true;
    var canTranslate=!coveredRefreshOnly&&input.presentationEnabled===true&&budget.value.ai<16&&(!input.urgentOnly||budget.value.ai>=12);
    if(input.urgentOnly===true&&(!candidate||!candidate.urgent)&&!canTranslate){response.reason='no-urgent-location';return;}
    if(budget.value.jobs>=76&&!pending&&!input.presentationOnly){response.reason='saved-location-reserve';return;}
    var locationState = state(tx, 'locations'), places = json(locationState, 'value');
    if (!places.refreshedAt || now - places.refreshedAt > 86400000) { places = { refreshedAt: now, items: locations(tx) }; locationState.set('value', places); tx.save(locationState); }
    var due = rows(tx, 'opportunity_sources', 'status = "approved" && (nextRunAt = "" || nextRunAt <= {:now}) && (leaseUntil = "" || leaseUntil <= {:now})', 'nextRunAt', 100, { now: new Date(now).toISOString().replace('T', ' ') });
    due = due.filter(function (r) { var c = sourceData(r); return c.permissionNotes && policy.allowed(c.url, c); });
    due.sort(function (a, b) {
      function rank(r) {
        var c = sourceData(r), pop = (places.items || []).filter(function (p) { return p.country === c.country && (!c.city || p.city === c.city); }).reduce(function (n, p) { return n + p.count; }, 0);
        var last = Date.parse(r.getString('lastAttemptAt')) || 0;
        // Long-overdue sources outrank popular locations; no permanent starvation.
        return Math.min(10000, (now - last) / 43200000) + Math.log(1 + pop);
      }
      return rank(b) - rank(a);
    });
    var validation=input.urgentOnly!==true&&input.braveEnabled===true?first(tx,'opportunity_pipeline_state','key ~ \"brave-validation:\" && value.status = \"queued\"'):null;
    // Discovery gets a turn even if the monitored-source set is always busy.
    var urgent=candidate&&(candidate.urgent||reserveActive);
    var record = pending && (urgent || budget.value.jobs % 4 === 0) ? null : due[0], job;
    // Save some inferences for late arrivals. Never strand a real backlog
    // behind a permanent reserve for hypothetical future location plans.
    var displayTurn=!candidate||!candidate.active&&budget.value.jobs%4===1;
    var displayItems=(displayTurn&&canTranslate||input.presentationOnly===true)&&budget.value.ai<16?presentationDue(tx,now,input.staged===true):[];
    if(input.presentationOnly===true&&!displayItems.length){response.reason=budget.value.ai>=16?'ai-budget':'nothing-due';return;}
    if(input.urgentOnly&&!candidate&&!displayItems.length){response.reason='no-urgent-location';return;}
    if (validation) {
      var check=json(validation,'value');check.status='processing';validation.set('value',check);tx.save(validation);
      job={type:'discover',token:$security.randomString(40),location:{country:check.country,city:check.city},discoveryPass:check.discoveryPass||0,searchCursor:check.searchCursor||0,plan:check.plan,allowAI:false,allowBrave:true,validationKey:check.publish===true?'':validation.getString('key'),queueKey:validation.getString('key')};record=null;
    } else if(displayItems.length && (input.presentationOnly===true || displayTurn&&(input.urgentOnly||budget.value.jobs%4===1||!pending&&!record))){
      job={type:'presentation',token:$security.randomString(40),items:displayItems,allowPresentationAI:true};record=null;
    } else if (record) {
      var source = sourceData(record), token = $security.randomString(40);
      var allowAI = source.kind === 'event' && budget.value.ai < 16;
      if (allowAI) budget.value.ai++;
      record.set('leaseUntil', new Date(now + 600000).toISOString().replace('T', ' ')); record.set('leaseToken', token); record.set('lastAttemptAt', new Date(now).toISOString().replace('T', ' ')); tx.save(record);
      job = { type: 'monitor', source: source, token: token, allowAI: allowAI, previous: json(record, 'lastResult') };
    } else if (pending) {
      var target = queue.value(pending);
      target.attempts = (target.attempts || 0) + 1; target.status = 'processing'; target.lastAttemptAt = now;
      target.savedAtCheck=candidate.active;
      pending.set('value', target); tx.save(pending);
      // Use the picker ISO/CLDR fallback when only one AI call per new
      // location remains. Spend that call on the actual opportunity text.
      var languageAI = !coveredRefreshOnly&&!catchup&&!target.plan && budget.value.ai < (scheduled?4:candidate.active?12:16) && (!scheduled||candidate.active);
      var coverage=queue.coverage(tx,target,now);
      var brave = !coveredRefreshOnly&&input.braveEnabled === true && !!target.city && coverage<2;
      if (languageAI) budget.value.ai++;
      if(coveredRefreshOnly)budget.value.providerChecks=(budget.value.providerChecks||0)+1;
      else if(catchup)budget.value.catchup=(budget.value.catchup||0)+1;
      else budget.value.discovery = (budget.value.discovery || 0) + 1;
      job = {type:'discover', token:$security.randomString(40), location:{country:target.country,city:target.city}, coverage:coverage,discoveryPass:target.discoveryPass||0,searchCursor:target.searchCursor||0, plan:target.plan || null, allowAI:languageAI, allowBrave:brave, queueKey:pending.getString('key')};
      // Rotate public publisher discovery with direct lookups. Search
      // responses alone never establish permission, eligibility or locality.
      job.findPublishers=brave&&!!target.lastCheckedAt&&
        (target.publicFeedStatus==='unsupported-city'?job.searchCursor%3!==2:job.searchCursor%3===1);
      // A repeated origin with a sitemap already on file should not consume
      // one of the three robots checks. Keep only host names in the private
      // runner job. This does not change permission for an approved source.
      if(job.findPublishers&&input.staged===true){
        job.mappedHosts=rows(tx,'opportunity_sources','url ~ "sitemap" && url ~ ".xml"','',128)
          .map(function(r){var m=/^https:\/\/([a-z0-9.-]{3,140})\/[a-z0-9/_-]*sitemap[a-z0-9_-]*\.xml$/i.exec(r.getString('url'));return m&&m[1].toLowerCase();})
          .filter(Boolean);
      }
    }
    if (!job) return;
    if(coveredRefreshOnly)job.providerOnly=true;
    if(job.allowBrave)job.publisherSources=rows(tx,'opportunity_sources','status = "approved"','',24).map(sourceData).filter(function(s){return s.trustedOfficial && s.allowChildren;}).map(function(s){return {id:s.id,status:s.status,permittedPrefix:s.permittedPrefix,permissionNotes:s.permissionNotes,allowChildren:true,trustedOfficial:true};});
    // Charge the job that actually won this turn. A deferred catch-up search
    // must not suppress the translation batch that took its place.
    var displayBatch=job.type==='presentation';
    var interactive=job.type==='discover'&&candidate&&candidate.active;
    job.allowPresentationAI=!coveredRefreshOnly&&budget.value.ai<(displayBatch||interactive?16:12)&&
      (displayBatch||job.type==='discover'&&!catchup||!!(job.source&&job.source.adapter));
    if(job.allowPresentationAI)budget.value.ai++;
    if(job.type==='discover'&&job.location.city){
      var activeEvents='source = "majormap-aggregator" && status = "published" && country = {:country} && city = {:city} && expiresAt > {:now} && (endsAt = "" || endsAt > {:now}) && (deadline = "" || deadline > {:now})';
      job.knownEvents=rows(tx,'opportunities',activeEvents,'verifiedAt',8,{country:job.location.country,city:job.location.city,now:new Date(now).toISOString().replace('T',' ')}).map(function(r){
        var m=json(r,'aggregatorMeta');
        return m.catalogProvider==='foundercal'?m.sourceUrl:r.getString('officialUrl');
      }).filter(Boolean);
    }
    // Send the current location's checked translations before unrelated
    // recent fields. Otherwise a busy catalog needlessly retranslates the
    // same city on every refresh and consumes the daily AI allowance.
    var cacheSize=0,cacheIds={},pool=[],base='source = "majormap-aggregator" && status = "published"';
    if(job.location&&job.location.city){
      pool=rows(tx,'opportunities',base+' && country = {:country} && city = {:city} && expiresAt > {:now}','-verifiedAt',8,{country:job.location.country,city:job.location.city,now:new Date(now).toISOString().replace('T',' ')});
    }
    // A compact list of complete source hashes covers far more rows than
    // the 7 KB field cache. Completion still revalidates the live record.
    if(input.staged===true&&job.type!=='presentation')job.cached=[];
    job.presentations=pool.concat(rows(tx,'opportunities',base,'-aggregatorMeta.presentation.at',100)).map(function(r){
      if(cacheIds[r.id])return null;
      cacheIds[r.id]=true;
      var meta=json(r,'aggregatorMeta'),p=meta.presentation;
      if(job.cached&&meta.presentationPending===false&&p&&p.version===2&&p.hash&&p.sourceId===r.getString('sourceId')){
        job.cached.push($security.sha256(JSON.stringify([p.sourceId,p.hash])));
      }
      return p;
    }).filter(function(p){
      if(!p||p.version!==2)return false;
      var n=encodeURIComponent(JSON.stringify(p)).replace(/%[A-F\d]{2}/gi,'x').length;
      if(cacheSize+n>7000)return false;
      cacheSize+=n;
      return true;
    });
    if(!coveredRefreshOnly)budget.value.jobs++;
    budget.record.set('value', budget.value); tx.save(budget.record);
    lock.set('value', { token: job.token, until: now + 600000, sourceId: record ? record.id : '', type: job.type, presentationIds:(job.items||[]).map(function(r){return r.id;}), allowAI: !!job.allowAI, aiReserved:Number(!!job.allowAI)+Number(!!job.allowPresentationAI),budgetDay:budget.value.day, allowBrave:!!job.allowBrave, validationKey:job.validationKey || '', queueKey:job.queueKey || '', location:job.location || null }); tx.save(lock);
    if(input.staged===true){
      var staged=json(lock,'value');
      staged.runner={job:job,stage:'start',nonce:$security.randomString(40),touched:now,retries:0,aiAttempts:0,
        split:input.split===true&&input.batch===true,started:now};
      lock.set('value',staged);tx.save(lock);
      response={job:{type:job.type,nonce:staged.runner.nonce,split:staged.runner.split}};
    }else response = { job: job };
  });
  return response;
}
function propose(app, url, parent, context) {
  url = policy.canonical(url); if (!url) return;
  var key = $security.sha256(url);
  var existing = first(app, 'opportunity_sources', 'urlKey = {:key}', { key: key });
  if (existing) {
    if (!parent && context.country) {
      var current = json(existing, 'config'), locations = current.discoveredLocations || [];
      var location = queue.place(context);
      if (!locations.some(function (p) { return p.country === location.country && p.city === location.city; }) && locations.length < 20) {
        locations.push(location); current.discoveredLocations = locations; existing.set('config', current); app.save(existing);
      }
    }
    return;
  }
  if (rows(app, 'opportunity_sources', '', '', 500).length >= 500) return;
  var config = parent ? Object.assign({}, parent) : { country: context.country || '', city: context.city || '', kind: 'listing', language: '', permissionNotes: '', permittedPrefix: url, trustedOfficial: false, officialHosts: [] };
  delete config.id; delete config.status; delete config.url;
  var inherited = !!parent && parent.allowChildren === true && policy.allowed(url, parent);
  if (parent && !policy.allowed(url, parent)) {
    config.permittedPrefix = url; config.permissionNotes = ''; config.trustedOfficial = false;
    config.allowChildren = false; config.officialHosts = []; config.applicationPrefixes = [];
    config.worldwideEligibilityApproved = false;
  }
  // A 24-source active window fits 12-hour refreshes within the fixed daily budget.
  var active = rows(app, 'opportunity_sources', 'status = "approved"', '', 24).length;
  if (parent) config.kind = 'event';
  config.discoveredFrom = parent ? parent.url : 'location-discovery';
  if (!parent) { config.discoveredLocations = [queue.place(context)]; config.scope = 'local'; config.allowChildren = false; config.worldwideEligibilityApproved = false; }
  var record = new Record(app.findCollectionByNameOrId('opportunity_sources'));
  record.set('url', url); record.set('urlKey', key); record.set('config', config); record.set('status', inherited && active < 24 ? 'approved' : 'pending'); app.save(record);
}
function complete(app, input,owner) {
  var result = { status: 'recorded' };
  app.runInTransaction(function (tx) {
    var lock = state(tx, 'lease'), lease = json(lock, 'value'), now = Date.now();
    if (!input.token || !$security.equal(input.token, lease.token || '') || lease.until < now) throw new BadRequestError('Expired or invalid job lease.');
    if(lease.runner&&(!owner||lease.runner.nonce!==owner))throw new BadRequestError('Lost continuation.');
    // Release only this lease's unused reservations; failed AI attempts stay charged.
    // Missing usage (older workers or crashed jobs) remains conservatively reserved.
    if(Number.isInteger(input.aiAttempts)&&Number.isInteger(lease.aiReserved)){
      if(input.aiAttempts<0||input.aiAttempts>lease.aiReserved)throw new BadRequestError('Invalid AI usage');
      var aiBudget=reserve(tx,now);if(aiBudget.value.day===lease.budgetDay){aiBudget.value.ai=Math.max(0,aiBudget.value.ai-(lease.aiReserved-input.aiAttempts));aiBudget.record.set('value',aiBudget.value);tx.save(aiBudget.record);}
    }
    if(lease.validationKey){
      var validationRecord=first(tx,'opportunity_pipeline_state','key = {:key}',{key:lease.validationKey}),validationValue=json(validationRecord,'value');
      validationValue.status='complete';validationValue.result=input.braveResult || {status:'failed',hits:0};validationValue.checkedAt=new Date(now).toISOString();validationRecord.set('value',validationValue);tx.save(validationRecord);lock.set('value',{});tx.save(lock);result={status:'validation-complete',brave:validationValue.result};return;
    }
    if(lease.type==='presentation'){
      var display=require(__hooks+'/opportunity-presentation.js'),updated=0,pendingCount=0;
      (lease.presentationIds||[]).forEach(function(id){
        var record=tx.findRecordById('opportunities',id);if(record.getString('status')!=='published')return;
        var data=presentationData(record),incoming=(input.displayUpdates||[]).filter(function(p){return p.sourceId===data.sourceId&&p.hash===$security.sha256(display.input(data))&&display.partial(p,display.input(data));});
        if(!incoming.length)return;
        display.apply(data,incoming,record);
        ['title','organizer','description','eligibility','costDetails','aggregatorMeta'].forEach(function(k){record.set(k,data[k]);});tx.save(record);
        if(data.aggregatorMeta.presentationPending)pendingCount++;else updated++;
      });
      lock.set('value',{});tx.save(lock);result={status:'presentation-updated',updated:updated,pending:pendingCount};return;
    }
    if (lease.type === 'discover') {
      if (!lease.queueKey || !lease.location) throw new BadRequestError('Missing discovery lease context.');
      var imported = require(__hooks + '/licensed-events.js').ingest(tx, input.licensed, lease.location, now);
      var studentJobs = require(__hooks + '/student-jobs.js').ingest(tx, input.studentListings, lease.location, now, Math.max(0,8-((input.licensed || {}).records || []).length));
      var localEvents=require(__hooks+'/local-events.js').ingest(tx,input.localListings,lease.location,now,Math.max(0,8-((input.licensed || {}).records || []).length-((input.studentListings || {}).records || []).length));
      imported.published += localEvents.published; imported.rejected += localEvents.rejected; imported.preserved += localEvents.preserved;
      imported.published += studentJobs.published; imported.rejected += studentJobs.rejected; imported.preserved += studentJobs.preserved;
      var syndicated=require(__hooks+'/syndicated-events.js').ingest(tx,input.syndicated,lease.location,now,Math.max(0,8-imported.published));
      imported.published+=syndicated.published;imported.rejected+=syndicated.rejected;imported.preserved+=syndicated.preserved;
      var publicEvents=require(__hooks+'/public-event-feed.js').ingest(tx,input.publicListings,lease.location,now,Math.max(0,8-imported.published));
      imported.published+=publicEvents.published;imported.rejected+=publicEvents.rejected;imported.preserved+=publicEvents.preserved;
      var youth=require(__hooks+'/youth-programs.js').ingest(tx,input.youthListings,lease.location,now,Math.max(0,8-imported.published));
      imported.published+=youth.published;imported.rejected+=youth.rejected;imported.preserved+=youth.preserved;
      var availability=require(__hooks+'/source-availability.js');
      var retired=[input.localListings,input.publicListings,input.youthListings].reduce(function(n,bundle){return n+availability.retire(tx,bundle,lease.location,now);},0);
      result = {status:'recorded',published:imported.published,rejected:imported.rejected,preserved:imported.preserved};
      (input.publisherCandidates || []).slice(0,1).forEach(function(candidate){var approved=tx.findRecordById('opportunity_sources',candidate.sourceId),parent=sourceData(approved);if(parent.status==='approved' && parent.trustedOfficial && parent.allowChildren && policy.allowed(candidate.url,parent))propose(tx,candidate.url,parent,lease.location);});
      (input.links || []).slice(0, 12).forEach(function (url) { propose(tx, url, null, lease.location); });
      var queued = first(tx, 'opportunity_pipeline_state', 'key = {:key}', {key:lease.queueKey});
      var progress = queue.value(queued);
      var inventory=queue.inventory(tx,progress,now),coverage=inventory.count;
      if (input.plan && JSON.stringify(input.plan).length < 2500) progress.plan = input.plan;
      progress.status = input.error ? 'retry' : imported.published ? 'published' : input.licensed ? 'no-matching-events' : 'review-needed';
      progress.published = imported.published;
      progress.braveStatus=input.braveResult ? input.braveResult.status : '';progress.braveHits=input.braveResult ? Math.min(20,Number(input.braveResult.hits)||0) : 0;
      if(progress.braveStatus==='ok'){
        progress.lastSearchAt=now;
        progress.lastSearchMode=input.braveResult.findPublishers?'publishers':'catalogs';
        progress.lastSearchSources=Math.min(3,Number(input.braveResult.sitemaps)||0);
      }
      progress.localPublished=localEvents.published;progress.localProviderStatus=input.localListings ? input.localListings.status : '';
      progress.syndicatedPublished=syndicated.published;progress.syndicatedRejected=syndicated.rejected;
      progress.publicFeedStatus=input.publicListings?input.publicListings.status:'';
      progress.publicFeedScanned=input.publicListings?input.publicListings.scanned||0:0;
      progress.localScanned=input.localListings?input.localListings.scanned||0:0;
      progress.rejectedCandidates=(input.localListings?input.localListings.rejections||[]:[]).slice(0,5)
        .concat((input.publicListings?input.publicListings.rejections||[]:[]).slice(0,5));
      progress.publicFeedPublished=publicEvents.published;
      progress.youthFeedStatus=input.youthListings?input.youthListings.status:'';
      progress.youthPublished=youth.published;
      progress.retired=retired;
      progress.rejectedCandidates=progress.rejectedCandidates.concat(input.youthListings?input.youthListings.rejections||[]:[]).slice(0,14);
      if(input.localListings && !imported.published)progress.status=input.localListings.status==='checked'?'no-matching-local-opportunities':input.localListings.status;
      if(input.publicListings&&input.publicListings.status==='checked'&&!imported.published)progress.status='no-eligible-open-events';
      progress.lastCheckedAt = now;
      progress.searchCursor=(Number(progress.searchCursor)||0)+(input.braveResult && input.braveResult.status==='ok'?1:0);
      progress.discoveryPass=(Number(progress.discoveryPass)||0)+1;
      progress.discoveryRevision=queue.revision;
      progress.coverage=coverage;progress.target=queue.target;
      progress.coverageIds=inventory.ids;progress.coverageLossAt=inventory.lossAt;
      progress.retryAt=typeof input.retryAt==='number'&&isFinite(input.retryAt)?input.retryAt:0;
      var refresh=now+(coverage<2?43200000:64800000);
      if(inventory.lossAt)refresh=Math.min(refresh,inventory.lossAt);
      progress.nextRunAt=Math.max(refresh,progress.retryAt);
      progress.diagnostics = Array.from(new Set(input.diagnostics || [])).slice(0, 24);
      progress.candidates = (input.links || []).length;
      queued.set('value', progress); tx.save(queued);
      // A country job is created only after its city has been searched, and is shared across cities.
      if (progress.city && coverage < 2 && progress.discoveryPass>=2) {
        var national=queue.enqueue(tx,{country:progress.country,city:''},progress.plan),nationalValue=queue.value(national);
        nationalValue.plan=progress.plan;
        // Preserve the shared country's existing refresh/backoff schedule.
        national.set('value',nationalValue);tx.save(national);
      }
      var discoveryResult = state(tx, 'discovery-last');
      discoveryResult.set('value', { checkedAt: new Date(now).toISOString(), status: progress.status, error: String(input.error || '').slice(0, 100), candidates: (input.links || []).length, published:imported.published, rejected:imported.rejected });
      tx.save(discoveryResult);
    } else {
      var sourceRecord = tx.findRecordById('opportunity_sources', lease.sourceId), source = sourceData(sourceRecord);
      if (source.status !== 'approved') throw new BadRequestError('Source no longer approved.');
      var page = input.page || {}, error = String(input.error || '').slice(0, 100);
      if(source.adapter && !error){
        result=require(__hooks+'/student-catalogs.js').ingest(tx,input.catalog,source,now);
      }
      if (page.url && !policy.allowed(page.url, source)) throw new BadRequestError('Page outside permitted source.');
      if (!error) {
        if (source.kind !== 'event') (page.links || []).slice(0, 24).forEach(function (url) { propose(tx, url, source, {}); });
        if (input.item && source.kind === 'event') {
          if (!lease.allowAI) throw new BadRequestError('No extraction budget reserved.');
          if (String(page.text || '').length > 12000) throw new BadRequestError('Evidence too large.');
          var review = policy.verify(input.item, page, source, now), data = review.data;
          if (review.reasons.length) {
            rows(tx, 'opportunities', 'source = "majormap-aggregator" && status = "published" && aggregatorMeta.sourceId = {:id}', '', 5, {id: source.id}).forEach(function (old) { old.set('status', 'draft'); tx.save(old); });
          }
          // Idempotent across retries, syndication, tracking URLs and equivalent editions.
          var urlKey = $security.sha256(policy.canonical(data.officialUrl) || source.url);
          var dedupeKey = $security.sha256([data.title, data.organizer, data.country, data.startsAt || data.deadline || ''].map(function (v) { return policy.normalize(v).toLowerCase(); }).join('|'));
          var record = first(tx, 'opportunities', 'urlKey = {:url} || dedupeKey = {:key} || officialUrl = {:official}', { url: urlKey, key: dedupeKey, official: data.officialUrl });
          if (record && record.getString('source') !== 'majormap-aggregator') { result.status = 'curated-preserved'; }
          else if (data.title && data.organizer && data.officialUrl) {
            // Do not replace a verified entry from another source with an incomplete scrape.
            if (!record || record.getString('status') !== 'published' || !review.reasons.length || json(record, 'aggregatorMeta').sourceId === source.id) {
              if (!record) record = new Record(tx.findCollectionByNameOrId('opportunities'));
              Object.keys(data).forEach(function (key) { if (key !== 'activities') record.set(key, data[key]); });
              record.set('source', 'majormap-aggregator'); record.set('sourceId', urlKey); record.set('urlKey', urlKey); record.set('dedupeKey', dedupeKey);
              record.set('status', review.reasons.length ? 'draft' : 'published'); record.set('importedAt', new Date(now).toISOString().replace('T', ' '));
              record.set('verifiedAt', review.reasons.length ? '' : new Date(now).toISOString().replace('T', ' '));
              record.set('aggregatorMeta', { sourceId: source.id, sourceUrl: page.url, language: source.language || '', activities: data.activities, reasons: review.reasons, evidence: review.evidence, contentHash: input.hash || '', verification: 'Source-evidenced extraction; not an endorsement.' });
              tx.save(record); result = { status: record.getString('status'), reasons: review.reasons };
            }
          } else result = { status: 'rejected', reasons: review.reasons };
        }
        if (!input.item && input.hash && input.hash === json(sourceRecord, 'lastResult').hash) {
          rows(tx, 'opportunities', 'source = "majormap-aggregator" && status = "published" && aggregatorMeta.sourceId = {:id}', '', 5, {id: source.id}).forEach(function (record) { record.set('verifiedAt', new Date(now).toISOString().replace('T', ' ')); tx.save(record); });
        }
        sourceRecord.set('lastSuccessAt', new Date(now).toISOString().replace('T', ' ')); sourceRecord.set('failures', 0);
      } else sourceRecord.set('failures', sourceRecord.getInt('failures') + 1);
      var failures = sourceRecord.getInt('failures');
      sourceRecord.set('nextRunAt', new Date(now + Math.min(7 * 86400000, 43200000 * Math.pow(2, Math.min(failures, 4)))).toISOString().replace('T', ' '));
      sourceRecord.set('leaseToken', ''); sourceRecord.set('leaseUntil', '');
      var previous = json(sourceRecord, 'lastResult');
      // Only suppress future inference after an extraction actually succeeded.
      sourceRecord.set('lastResult', { error: error, status: result.status, published:result.published || 0, cursor:source.adapter && !error && Number.isInteger(input.cursor) && input.cursor>=0 && input.cursor<=100000?input.cursor:previous.cursor || 0, hash: input.item ? input.hash : previous.hash || '', etag: input.etag || '', checkedAt: new Date(now).toISOString().replace('T', ' ') }); tx.save(sourceRecord);
    }
    lock.set('value', {}); tx.save(lock);
  });
  return result;
}
function completeCachedFields(app) {
  // Backfill missing static English fields only when the complete cache can
  // be verified. Never extend verification or rewrite publisher text here.
  var display=require(__hooks+'/opportunity-presentation.js');
  rows(app,'opportunities','source = "majormap-aggregator" && status = "published" && expiresAt > {:now} && aggregatorMeta.presentationPending = true && aggregatorMeta.presentation.version = 2 && aggregatorMeta.presentation.fields.description != ""','-verifiedAt',12,{now:new Date().toISOString().replace('T',' ')}).forEach(function(record){
    var data=presentationData(record),meta=json(record,'aggregatorMeta');
    display.apply(data,[],record);
    if(data.aggregatorMeta.presentationPending)return;
    meta.presentation=data.aggregatorMeta.presentation;meta.presentationPending=false;
    record.set('aggregatorMeta',meta);app.save(record);
  });
}
function maintenance(app) {
  queue.backfill(app);
  var nowMs=Date.now(),studentJobs=require(__hooks+'/student-jobs.js');
  rows(app,'opportunities','source = "majormap-aggregator" && status = "published" && aggregatorMeta.provider = "himalayas" && city = "" && mode = "online"','verifiedAt',100).forEach(function(record){
    var original=json(record,'aggregatorMeta').originalText||{};
    if(studentJobs.missedStart(original.description||record.getString('description'),nowMs)){
      record.set('status','archived');app.save(record);
    }
  });
  completeCachedFields(app);
  rows(app, 'opportunities', 'source = "majormap-aggregator" && status = "published" && aggregatorMeta.provider = "openagenda-public"', '', 100).forEach(function(record) {
    var original=json(record,'aggregatorMeta').originalText || {};
    if(!require(__hooks + '/student-relevance.js').classify(original.title || record.getString('title'), (original.description || record.getString('description'))+' '+record.getString('costDetails'))){record.set('status','archived');app.save(record);}
  });
  var now = new Date().toISOString().replace('T', ' '), stale = new Date(Date.now() - 30 * 86400000).toISOString().replace('T', ' ');
  rows(app, 'opportunities', 'source = "majormap-aggregator" && status = "published" && (expiresAt <= {:now} || verifiedAt < {:stale})', '', 500, { now: now, stale: stale }).forEach(function (record) { record.set('status', 'archived'); app.save(record); });
}
function refreshCovered(app){
  var ticket=claim(app,{discoveryEnabled:true,urgentOnly:true,staged:true,batch:true,split:true},true);
  if(!ticket.job)return null;
  return require('./discovery-runner.js').batch(app,{nonce:ticket.job.nonce},{complete:complete},true);
}
module.exports = { claim: claim, complete: complete, maintenance: maintenance, refreshCovered:refreshCovered };
