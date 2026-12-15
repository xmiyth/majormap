// Pure helpers shared by the PocketBase route and its tests.
function clean(value, limit) {
  return String(value || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, limit);
}
function location(preferences) {
  var country = clean(preferences && preferences.country, 100);
  var city = clean(preferences && preferences.city, 100);
  return { country: country, city: city === 'Country-wide' ? '' : city };
}
function queries(place, year) {
  var country = '"' + place.country.replace(/["\\]/g, '') + '"';
  var city = place.city ? '"' + place.city.replace(/["\\]/g, '') + '" ' : '';
  var dates = '(' + year + ' OR ' + (year + 1) + ')';
  return [
    city + country + ' students (hackathon OR competition OR workshop) registration ' + dates,
    city + country + ' students (volunteering OR research OR internship OR hackathon) (site:instagram.com OR site:t.me OR site:devpost.com) ' + dates,
    country + ' students (competition OR scholarship OR volunteering) applications ' + dates,
  ];
}
function candidates(results, place, scope, year) {
  var seen = {};
  return (results || []).filter(function (row) {
    if (!row || !/^https:\/\/[a-z0-9.-]+(?::443)?(?:\/|$)/i.test(row.url || '')) return false;
    if (/^https:\/\/(?:localhost|127\.|10\.|192\.168\.|169\.254\.)/i.test(row.url)) return false;
    var title = clean(row.title, 220);
    var text = clean(row.description, 700);
    if (!title || !text || /\b(closed|expired|registration ended|winners announced)\b/i.test(title)) return false;
    var years = title.match(/\b20\d{2}\b/g);
    if (years && years.every(function (y) { return Number(y) < year; })) return false;
    var key = row.url.split('#')[0].replace(/\/$/, '');
    if (seen[key]) return false;
    seen[key] = true;
    return true;
  }).map(function (row) {
    return { title: clean(row.title, 220), description: clean(row.description, 700), url: row.url.split('#')[0], country: place.country, city: scope === 'city' ? place.city : '', scope: scope };
  });
}
module.exports = { clean: clean, location: location, queries: queries, candidates: candidates };
