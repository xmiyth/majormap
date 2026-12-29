// Reviewed structured-data provider, not permission to scrape arbitrary organizer pages.
var DATASET = 'https://public.opendatasoft.com/explore/dataset/evenements-publics-openagenda/';
var LICENSE = 'https://www.etalab.gouv.fr/wp-content/uploads/2014/05/Open_Licence.pdf';
function text(value, max) {
  return String(value || '').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?\s*>|<\/p>/gi, '\n').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/[ \t]+/g, ' ').replace(/\n\s*\n/g, '\n').trim().slice(0, max);
}
function date(v) { return typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(v) && isFinite(Date.parse(v)) ? new Date(v).toISOString() : ''; }
function object(value) { try { return typeof value === 'string' ? JSON.parse(value) : value; } catch (_) { return null; } }
function category(row) {
  // Do not turn an exhibition or talk into a scholarship or research placement.
  var title = text(row.title_fr, 250).toLowerCase();
  if (/hackathon/.test(title)) return 'Hackathons';
  if (/\b(workshop|atelier)\b/.test(title)) return 'Workshops';
  if (/\b(competition|concours)\b/.test(title)) return 'Competitions';
  return 'Events';
}
function convert(row, context, now) {
  if (!row || !/^\d{1,20}$/.test(String(row.uid || ''))) return null;
  var url = String(row.canonicalurl || '');
  if (!/^https:\/\/openagenda\.com\/[a-z0-9_-]+\/events\/[a-z0-9_-]+\/?$/i.test(url)) return null;
  if (!context.country || !/^[A-Z]{2}$/.test(context.countryCode) || row.location_countrycode !== context.countryCode) return null;
  var title = text(row.title_fr, 250), description = text(row.longdescription_fr || row.description_fr, 6000);
  var publisher = text(row.originagenda_title, 220), city = text(row.location_city, 100), address = text(row.location_address, 500);
  var relevance = require('./student-relevance.js').classify(title, description + ' ' + text(row.conditions_fr,2000));
  if (!relevance) return null;
  var starts = date(row.firstdate_begin), ends = date(row.lastdate_end), updated = date(row.updatedat);
  var status = object(row.status), mode = object(row.attendancemode);
  if (!title || description.length < 40 || !publisher || !city || !address || !starts || !ends || !updated || Date.parse(starts) > Date.parse(ends) || Date.parse(ends) <= now || !status || status.id !== 1 || !mode || mode.id !== 1) return null;
  var attribution = 'OpenAgenda / ' + publisher + '. Updated ' + updated.slice(0,10) + '. Open Licence v1.0. HTML formatting removed; source-language text retained.';
  var age = typeof row.age_min === 'number' ? 'Minimum age reported: ' + row.age_min + '.' : '';
  if (typeof row.age_max === 'number') age += ' Maximum age reported: ' + row.age_max + '.';
  return {
    title:title, organizer:'Published by ' + publisher, description:description,
    eligibility:(age ? age + ' ' : '') + 'Student eligibility and registration availability are not confirmed; check the event page.',
    cost:'unknown', costDetails:text(row.conditions_fr, 2000) || 'Cost not supplied by the publisher.',
    category:relevance.category, country:context.country, city:city, scope:'local', mode:'in-person',
    startsAt:starts, endsAt:ends, deadline:'', expiresAt:new Date(Math.min(Date.parse(ends),now+48*3600000)).toISOString(), officialUrl:url,
    source:'majormap-aggregator', sourceId:'openagenda:' + row.uid, status:'published', isDemo:false, majors:[], levels:[],
    aggregatorMeta:{coordinates:row.location_coordinates || null,nearbyCities:require('./opportunity-geo.js').nearby(context.origin,row.location_coordinates,context.countryCode),provider:'openagenda-public',providerId:String(row.uid),sourceUrl:url,language:'fr',address:address,
      attribution:attribution,licenseUrl:LICENSE,datasetUrl:DATASET,publisher:publisher,sourceUpdatedAt:updated,
      studentRelevance:relevance.evidence, verification:'Student participation is described by the publisher. Check current registration and eligibility; not an endorsement.',activities:[],reasons:[]}
  };
}
function ingest(app, bundle, location, now) {
  var summary = {published:0, rejected:0, preserved:0};
  if (!bundle || bundle.provider !== 'openagenda-public' || bundle.license !== 'Open License v1.0' || bundle.country !== location.country || !Array.isArray(bundle.records)) return summary;
  bundle.records.slice(0,8).forEach(function (row) {
    var data = convert(row, {country:location.country,countryCode:bundle.countryCode,origin:bundle.origin}, now);
    var sourceId = 'openagenda:' + String(row.uid || '');
    var existing = app.findRecordsByFilter('opportunities', 'sourceId = {:id} && source = "majormap-aggregator"', '', 1, 0, {id:sourceId})[0];
    if (!data) {
      summary.rejected++;
      if (existing && (object(existing.getString('aggregatorMeta')) || {}).provider === 'openagenda-public') { existing.set('status','archived'); app.save(existing); }
      return;
    }
    var duplicate = app.findRecordsByFilter('opportunities','officialUrl = {:url}', '', 1, 0, {url:data.officialUrl})[0];
    if (duplicate && duplicate.getString('source') !== 'majormap-aggregator') { summary.preserved++; return; }
    var record = existing || duplicate || new Record(app.findCollectionByNameOrId('opportunities'));
    var old = object(record.getString('aggregatorMeta')) || {};
    if (JSON.stringify(old.coordinates) === JSON.stringify(data.aggregatorMeta.coordinates)) {
      data.aggregatorMeta.nearbyCities = data.aggregatorMeta.nearbyCities.concat((old.nearbyCities || []).filter(function(p) { return !data.aggregatorMeta.nearbyCities.some(function(n) { return n.city === p.city; }); })).slice(0,20);
    }
    require('./opportunity-presentation.js').apply(data,bundle.presentations,existing || duplicate);
    Object.keys(data).forEach(function (key) { record.set(key,data[key]); });
    record.set('urlKey',$security.sha256(data.officialUrl));
    record.set('dedupeKey',$security.sha256(sourceId));
    record.set('importedAt',new Date(now).toISOString()); record.set('verifiedAt',new Date(now).toISOString());
    app.save(record); summary.published++;
  });
  return summary;
}
module.exports = {convert:convert,ingest:ingest};
