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
function due(app, now) {
  return app.findRecordsByFilter('opportunity_pipeline_state', 'key ~ "discovery-location:" && value.nextRunAt <= {:now}', 'value.nextRunAt,key', 1, 0, {now:now})[0];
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
module.exports = {place:place, key:key, value:value, enqueue:enqueue, due:due, backfill:backfill};
