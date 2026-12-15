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
function claim(app, input) {
  var response = { job: null, reason: 'nothing-due' };
  app.runInTransaction(function (tx) {
    var now = Date.now(), budget = reserve(tx, now), lock = state(tx, 'lease'), lease = json(lock, 'value');
    if (lease.until > now) { response.reason = 'busy'; return; }
    if (budget.value.jobs >= 80) { response.reason = 'daily-budget'; return; }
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
    var validation=input.braveEnabled===true?first(tx,'opportunity_pipeline_state','key ~ \"brave-validation:\" && value.status = \"queued\"'):null;
    var pending = input.discoveryEnabled === true && (budget.value.discovery || 0) < 12 ? queue.due(tx, now) : null;
    // Discovery gets a turn even if the monitored-source set is always busy.
    var record = pending && budget.value.jobs % 4 === 0 ? null : due[0], job;
    if (validation) {
      var check=json(validation,'value');check.status='processing';validation.set('value',check);tx.save(validation);
      job={type:'discover',token:$security.randomString(40),location:{country:check.country,city:check.city},discoveryPass:check.discoveryPass||0,searchCursor:check.searchCursor||0,plan:check.plan,allowAI:false,allowBrave:true,validationKey:check.publish===true?'':validation.getString('key'),queueKey:validation.getString('key')};record=null;
    } else if (record) {
      var source = sourceData(record), token = $security.randomString(40);
      var allowAI = source.kind === 'event' && budget.value.ai < 16;
      if (allowAI) budget.value.ai++;
      record.set('leaseUntil', new Date(now + 600000).toISOString().replace('T', ' ')); record.set('leaseToken', token); record.set('lastAttemptAt', new Date(now).toISOString().replace('T', ' ')); tx.save(record);
      job = { type: 'monitor', source: source, token: token, allowAI: allowAI, previous: json(record, 'lastResult') };
    } else if (pending) {
      var target = queue.value(pending);
      target.attempts = (target.attempts || 0) + 1; target.status = 'processing'; target.lastAttemptAt = now;
      pending.set('value', target); tx.save(pending);
      var languageAI = !target.plan && budget.value.ai < 16;
      var brave = input.braveEnabled === true;
      if (languageAI) budget.value.ai++;
      budget.value.discovery = (budget.value.discovery || 0) + 1;
      job = {type:'discover', token:$security.randomString(40), location:{country:target.country,city:target.city}, discoveryPass:target.discoveryPass||0,searchCursor:target.searchCursor||0, plan:target.plan || null, allowAI:languageAI, allowBrave:brave, queueKey:pending.getString('key')};
    }
    if (!job) return;
    if(job.allowBrave)job.publisherSources=rows(tx,'opportunity_sources','status = "approved"','',24).map(sourceData).filter(function(s){return s.trustedOfficial && s.allowChildren;}).map(function(s){return {id:s.id,status:s.status,permittedPrefix:s.permittedPrefix,permissionNotes:s.permissionNotes,allowChildren:true,trustedOfficial:true};});
    job.allowPresentationAI=job.type==='discover'&&budget.value.ai<16;
    if(job.allowPresentationAI)budget.value.ai++;
    if(job.type==='discover')job.knownEvents=rows(tx,'opportunities','source = "majormap-aggregator" && status = "published" && country = {:country}'+(job.location.city?' && city = {:city}':''),'-verifiedAt',8,{country:job.location.country,city:job.location.city}).filter(function(r){return json(r,'aggregatorMeta').presentationPending || now-Date.parse(r.getString('verifiedAt'))>86400000;}).map(function(r){return r.getString('officialUrl');});
    job.presentations=rows(tx,'opportunities','source = "majormap-aggregator" && status = "published"'+(job.location?' && country = {:country}':''),'-verifiedAt',20,{country:job.location?job.location.country:''}).map(function(r){return json(r,'aggregatorMeta').presentation;}).filter(Boolean);
    budget.value.jobs++; budget.record.set('value', budget.value); tx.save(budget.record);
    lock.set('value', { token: job.token, until: now + 600000, sourceId: record ? record.id : '', type: job.type, allowAI: !!job.allowAI, allowBrave:!!job.allowBrave, validationKey:job.validationKey || '', queueKey:job.queueKey || '', location:job.location || null }); tx.save(lock);
    response = { job: job };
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
function complete(app, input) {
  var result = { status: 'recorded' };
  app.runInTransaction(function (tx) {
    var lock = state(tx, 'lease'), lease = json(lock, 'value'), now = Date.now();
    if (!input.token || !$security.equal(input.token, lease.token || '') || lease.until < now) throw new BadRequestError('Expired or invalid job lease.');
    if(lease.validationKey){
      var validationRecord=first(tx,'opportunity_pipeline_state','key = {:key}',{key:lease.validationKey}),validationValue=json(validationRecord,'value');
      validationValue.status='complete';validationValue.result=input.braveResult || {status:'failed',hits:0};validationValue.checkedAt=new Date(now).toISOString();validationRecord.set('value',validationValue);tx.save(validationRecord);lock.set('value',{});tx.save(lock);result={status:'validation-complete',brave:validationValue.result};return;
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
      result = {status:'recorded',published:imported.published,rejected:imported.rejected,preserved:imported.preserved};
      (input.publisherCandidates || []).slice(0,1).forEach(function(candidate){var approved=tx.findRecordById('opportunity_sources',candidate.sourceId),parent=sourceData(approved);if(parent.status==='approved' && parent.trustedOfficial && parent.allowChildren && policy.allowed(candidate.url,parent))propose(tx,candidate.url,parent,lease.location);});
      (input.links || []).slice(0, 12).forEach(function (url) { propose(tx, url, null, lease.location); });
      var queued = first(tx, 'opportunity_pipeline_state', 'key = {:key}', {key:lease.queueKey});
      var progress = queue.value(queued);
      // Remote job restrictions do not establish local opportunity coverage.
      var coverageFilter = 'status = "published" && country = {:country} && mode != "online"' + (progress.city ? ' && (city = {:city} || city = "")' : '') + ' && (expiresAt = "" || expiresAt > {:now})';
      var coverage = rows(tx, 'opportunities', coverageFilter, '', 20, {country:progress.country,city:progress.city,now:new Date(now).toISOString().replace('T',' ')}).length;
      if (input.plan && JSON.stringify(input.plan).length < 2500) progress.plan = input.plan;
      progress.status = input.error ? 'retry' : imported.published ? 'published' : input.licensed ? 'no-matching-events' : 'review-needed';
      progress.published = imported.published;
      progress.braveStatus=input.braveResult ? input.braveResult.status : '';progress.braveHits=input.braveResult ? Math.min(20,Number(input.braveResult.hits)||0) : 0;
      progress.localPublished=localEvents.published;progress.localProviderStatus=input.localListings ? input.localListings.status : '';
      progress.syndicatedPublished=syndicated.published;progress.syndicatedRejected=syndicated.rejected;
      if(input.localListings && !imported.published)progress.status=input.localListings.status==='checked'?'no-matching-local-opportunities':input.localListings.status;
      progress.lastCheckedAt = now;
      progress.searchCursor=(Number(progress.searchCursor)||0)+(input.braveResult && input.braveResult.status==='ok'?1:0);
      progress.discoveryPass=(Number(progress.discoveryPass)||0)+1;
      progress.coverage=coverage;progress.target=20;
      progress.nextRunAt = Math.max(now + (coverage < 20 ? 21600000 : 86400000), typeof input.retryAt === 'number' && isFinite(input.retryAt) ? input.retryAt : 0);
      progress.diagnostics = Array.from(new Set(input.diagnostics || [])).slice(0, 24);
      progress.candidates = (input.links || []).length;
      queued.set('value', progress); tx.save(queued);
      // A country job is created only after its city has been searched, and is shared across cities.
      if (progress.city && coverage < 10 && progress.discoveryPass>=2) {
        var national=queue.enqueue(tx,{country:progress.country,city:''},progress.plan),nationalValue=queue.value(national);
        nationalValue.plan=progress.plan;
        nationalValue.nextRunAt=Math.min(nationalValue.nextRunAt || 0,now);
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
function maintenance(app) {
  queue.backfill(app);
  rows(app, 'opportunities', 'source = "majormap-aggregator" && status = "published" && aggregatorMeta.provider = "openagenda-public"', '', 100).forEach(function(record) {
    var original=json(record,'aggregatorMeta').originalText || {};
    if(!require(__hooks + '/student-relevance.js').classify(original.title || record.getString('title'), (original.description || record.getString('description'))+' '+record.getString('costDetails'))){record.set('status','archived');app.save(record);}
  });
  var now = new Date().toISOString().replace('T', ' '), stale = new Date(Date.now() - 30 * 86400000).toISOString().replace('T', ' ');
  rows(app, 'opportunities', 'source = "majormap-aggregator" && status = "published" && (expiresAt <= {:now} || verifiedAt < {:stale})', '', 500, { now: now, stale: stale }).forEach(function (record) { record.set('status', 'archived'); app.save(record); });
}
module.exports = { claim: claim, complete: complete, maintenance: maintenance };
