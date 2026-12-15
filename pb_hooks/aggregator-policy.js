// ES5-compatible, deterministic verification. AI output is never a trust signal.
function normalize(value) { return String(value || '').normalize('NFKC').replace(/\s+/g, ' ').trim(); }
function canonical(value) {
  var match = String(value || '').match(/^https:\/\/([a-z0-9.-]+\.(?:[a-z]{2,}|xn--[a-z0-9-]+))(\/[^#]*)?(?:#.*)?$/i);
  if (!match || /(?:^|\.)(localhost|local|internal|invalid|test)$/i.test(match[1])) return '';
  var path = (match[2] || '/').split('?');
  var query = (path[1] || '').split('&').filter(function (p) { return p && !/^(utm_|fbclid=|gclid=)/i.test(p); }).sort().join('&');
  return 'https://' + match[1].toLowerCase() + path[0] + (query ? '?' + query : '');
}
function host(url) { return canonical(url).split('/')[2] || ''; }
function allowed(url, config) {
  var target = canonical(url), prefix = canonical(config.permittedPrefix);
  return !!target && !!prefix && (target === prefix || (prefix.slice(-1) === '/' && (target === prefix.slice(0, -1) || target.indexOf(prefix) === 0)));
}
function date(value) {
  // Require an explicit timezone. Ambiguous natural-language dates stay in review.
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?(?:Z|[+-]\d\d:\d\d)$/.test(value)) return '';
  var parts = value.slice(0, 10).split('-').map(Number), day = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  if (day.getUTCFullYear() !== parts[0] || day.getUTCMonth() !== parts[1] - 1 || day.getUTCDate() !== parts[2]) return '';
  return isFinite(Date.parse(value)) ? new Date(value).toISOString() : '';
}
function verify(item, page, config, now) {
  var reasons = [], clean = {}, evidence = item && item.evidence || {};
  var text = normalize(page.text);
  if (!item || typeof item !== 'object') return { reasons: ['invalid-extraction'], data: {} };
  function exact(key, max) {
    var value = normalize(item[key]), quote = normalize(evidence[key]);
    if (!value || value.length > max || !quote || quote.length > 2000 || text.indexOf(quote) < 0 || quote.indexOf(value) < 0) reasons.push('unsupported-' + key);
    clean[key] = value.slice(0, max);
  }
  ['title', 'organizer'].forEach(function (key) { exact(key, 250); });
  ['description', 'eligibility', 'costDetails'].forEach(function (key) { exact(key, 2000); });
  if (!require('./student-relevance.js').audience(clean.eligibility)) reasons.push('student-eligibility-unconfirmed');
  clean.activities = Array.isArray(item.activities) ? item.activities.slice(0, 6).map(normalize) : [];
  if (!clean.activities.length || clean.activities.some(function (v) { return !v || v.length > 700 || text.indexOf(v) < 0; })) reasons.push('unsupported-activities');
  clean.officialUrl = canonical(item.officialUrl);
  var urls = (page.links || []).map(canonical).concat([canonical(page.url)]);
  if (!clean.officialUrl || urls.indexOf(clean.officialUrl) < 0 || (config.officialHosts || []).indexOf(host(clean.officialUrl)) < 0 || canonical(page.applicationCheckedUrl) !== clean.officialUrl) reasons.push('unverified-application-link');
  if (!config.trustedOfficial || !config.permissionNotes || !allowed(page.url, config)) reasons.push('untrusted-source');
  var categories = ['Hackathons', 'Internships', 'Volunteering', 'Competitions', 'Research', 'Scholarships', 'Summer programs', 'Workshops', 'Courses'];
  clean.category = categories.indexOf(item.category) >= 0 ? item.category : 'Workshops';
  if (categories.indexOf(item.category) < 0) reasons.push('invalid-category');
  clean.mode = ['online', 'in-person', 'mixed'].indexOf(item.mode) >= 0 ? item.mode : 'in-person';
  if (!evidence.mode || text.indexOf(normalize(evidence.mode)) < 0) reasons.push('unsupported-mode');
  if (clean.mode === 'online' && !/online|virtual|remote|онлайн|онлајн|en ligne|en l[ií]nea|在线|線上|عن بُعد/i.test(normalize(evidence.mode))) reasons.push('ambiguous-online-mode');
  // Country/city must be canonical names maintained in the registry, with literal
  // source-language evidence. The model cannot assign a new country on its own.
  clean.country = config.country || ''; clean.city = config.city || '';
  clean.scope = config.scope === 'global' ? 'global' : 'local';
  if (clean.scope === 'local') {
    var aliases = (config.locationTerms || []).map(normalize);
    var locationQuote = normalize(evidence.location);
    if (!clean.country || !locationQuote || text.indexOf(locationQuote) < 0 || !aliases.some(function (v) { return v && locationQuote.indexOf(v) >= 0; })) reasons.push('unsupported-location');
  } else {
    var worldwide = normalize(evidence.globalEligibility);
    if (!config.worldwideEligibilityApproved || !worldwide || text.indexOf(worldwide) < 0 || !/worldwide|all countries|any country|international applicants|всех стран|дүние жүзі|全球|所有国家|tous les pays|todos los pa[ií]ses/i.test(worldwide) || /except|excluding|not eligible|not open|residents only|кроме|исключ|除外|sauf|excepto/i.test(worldwide + ' ' + clean.eligibility)) reasons.push('unsupported-global-eligibility');
  }
  clean.cost = ['free', 'paid', 'varies', 'funded'].indexOf(item.cost) >= 0 ? item.cost : 'unknown';
  if (clean.cost === 'unknown') reasons.push('unknown-cost');
  if (clean.cost === 'free' && (!/\bfree\b|no (?:entry |registration )?fee|бесплат|тегін|gratuit|gratis|免费|免費|مجاني/i.test(clean.costDetails) || /not free|не бесплатно|тегін емес|non gratuit|no es gratis/i.test(clean.costDetails))) reasons.push('unsupported-free-cost');
  var availability = normalize(evidence.availability);
  if (!availability || text.indexOf(availability) < 0 || !/applications? (?:are )?open|registration (?:is )?open|apply now|register now|при[её]м заявок|регистрация открыта|өтінім.*қабыл|inscriptions? ouvertes?|inscripciones abiertas|开放报名|報名開放/i.test(availability)) reasons.push('open-status-unconfirmed');
  ['deadline', 'startsAt', 'endsAt'].forEach(function (key) {
    if (!item[key]) { clean[key] = ''; return; }
    clean[key] = date(item[key]);
    // Require the supplied ISO value to occur literally in the document/JSON-LD.
    if (!clean[key] || text.indexOf(item[key]) < 0) reasons.push('ambiguous-' + key);
  });
  var times = [clean.deadline, clean.endsAt].filter(Boolean).map(Date.parse);
  if (!times.length) reasons.push('missing-expiry');
  var expiry = times.length ? Math.min.apply(Math, times) : 0;
  if (expiry <= now) reasons.push('expired');
  if (clean.startsAt && clean.endsAt && Date.parse(clean.startsAt) > Date.parse(clean.endsAt)) reasons.push('invalid-date-order');
  clean.expiresAt = expiry ? new Date(expiry).toISOString() : '';
  clean.majors = []; clean.levels = []; // Never infer academic eligibility/tags.
  clean.isDemo = false;
  return { data: clean, reasons: reasons, evidence: evidence };
}
module.exports = { normalize: normalize, canonical: canonical, host: host, allowed: allowed, verify: verify, date: date };
