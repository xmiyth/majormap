// Compatibility endpoint for older app builds. Read the shared catalog only;
// Brave discovery is scheduled by the Worker, never triggered per user.
routerAdd('GET', '/api/majormap/local-opportunities', function (e) {
  var helpers = require(__hooks + '/local-search.js');
  var account = e.app.findRecordById('users', e.auth.id);
  var place = helpers.location(JSON.parse(account.getString('opportunityPreferences') || '{}'));
  if (!place.country) return e.json(200, {status:'missing-location',items:[]});
  try {
    var records = e.app.findRecordsByFilter('opportunities', 'source = "majormap-aggregator" && status = "published" && country = {:country} && expiresAt > {:now} && verifiedAt > {:stale}', '-verifiedAt', 30, 0, {country:place.country,now:new Date().toISOString().replace('T', ' '),stale:new Date(Date.now()-30*86400000).toISOString().replace('T', ' ')});
    var items = records.map(function (record) {
      return {title:record.getString('title'),description:record.getString('description'),url:record.getString('officialUrl'),country:place.country,city:record.getString('city'),scope:record.getString('city') === place.city ? 'city' : 'country'};
    });
    return e.json(200,{status:items.length?'ok':'empty',items:items,country:place.country,city:place.city});
  } catch (_) { return e.json(200,{status:'unavailable',items:[]}); }
}, $apis.requireAuth('users'));
