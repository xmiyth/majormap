const test = require('node:test');
const assert = require('node:assert/strict');
const { verifiedOpportunities: items } = require('../src/data/verifiedOpportunities.ts');
const { opportunityAvailability, filterOpportunities, officialOpportunityUrl } = require('../src/lib/opportunities.ts');
test('published opportunities have evidence, actionable links, and no fictional dates', () => {
  assert.ok(items.length >= 21);
  assert.ok(items.every(item => item.kind !== 'directory'));
  assert.ok(!items.some(item => item.id === 'google-internships'));
  assert.ok(items.filter(item => item.category === 'Hackathons').length >= 2);
  assert.equal(new Set(items.map(item => item.id)).size, items.length);
  for (const item of items) {
    assert.equal(item.isDemo, false);
    assert.ok(officialOpportunityUrl(item));
    assert.equal(item.checkedAt, '2026-12-09');
    assert.ok(item.sources.length && item.sources.every(url => url.startsWith('https://')));
    assert.ok(item.nextStep && item.eligibility && item.costDetails);
    assert.ok(item.overview.length > 100, item.id);
    assert.ok(item.activities.length >= 3, item.id);
    assert.ok(item.deliverable && item.applicationSteps.length >= 2, item.id);
    if (item.kind === 'directory') assert.equal(item.deadline, null);
    for (const date of [item.deadline, item.startsAt, item.endsAt].filter(Boolean)) assert.ok(Number.isFinite(Date.parse(date)));
  }
});
test('stale or expired listings never claim to be open', () => {
  const item = items.find(x => x.id === 'technovation-2027');
  assert.equal(opportunityAvailability(item, Date.parse('2026-12-10')), 'Open at last check');
  assert.equal(opportunityAvailability(item, Date.parse('2027-02-10')), 'Recheck availability');
  assert.equal(opportunityAvailability(item, Date.parse('2027-03-12')), 'Closed');
  const ended = { ...item, deadline: '2000-01-01', id: 'ended' };
  const prefs = { country: '', city: '', interests: [], level: '' };
  assert.deepEqual(filterOpportunities([ended], prefs, 'Global', '', 'All', false, []), []);
  assert.equal(filterOpportunities([ended], prefs, 'Global', '', 'All', true, ['ended']).length, 0);
});
test('country aliases and global scope filter independently of online delivery', () => {
  const prefs = { country: 'KZ', city: '', interests: [], level: '' };
  const now = Date.parse('2026-12-09T12:00:00Z');
  const local = filterOpportunities(items, prefs, 'Local', '', 'All', false, [], 'All topics', now);
  assert.deepEqual(local.map(r=>r.id).sort(),['kz-economics-2027','kz-gamepreneurs-dec-2026','kz-infomatrix-2027','kz-nu-olympiad-2027']);
  const us = filterOpportunities(items, { ...prefs, country: 'USA' }, 'Local', '', 'All', false, [], 'All topics', now);
  assert.equal(us[0].id, 'nasa-ostem-summer-2027');
  assert.ok(filterOpportunities(items, prefs, 'Global', '', 'All', false, [], 'All topics', now).every(item => item.scope === 'global'));
});


test('Local without a country does not guess a location', () => {
  const { filterOpportunities } = require('../src/lib/opportunities.ts');
  const { verifiedOpportunities } = require('../src/data/verifiedOpportunities.ts');
  const result = filterOpportunities(verifiedOpportunities, { country: '', city: '', level: '', interests: [] }, 'Local', '', 'All', false, []);
  assert.equal(result.length, 0);
  assert.ok(result.every(item => item.scope === 'local' && item.country));
});


test('expiry removes listings from feed and saved views at the boundary; date-only dates include the full day', () => {
  const { opportunityExpiry, opportunityAvailability, filterOpportunities, opportunityValidity } = require('../src/lib/opportunities.ts');
  const item = { ...items[0], id: 'expiring', kind: 'program', deadline: '2027-03-01', endsAt: null };
  const expiry = Date.parse('2027-03-02T00:00:00Z');
  assert.equal(opportunityExpiry(item), expiry);
  assert.notEqual(opportunityAvailability(item, expiry - 1), 'Closed');
  assert.equal(opportunityAvailability(item, expiry), 'Closed');
  const prefs = { country: '', city: '', level: '', interests: [] };
  for (const savedOnly of [false, true]) assert.equal(filterOpportunities([item], prefs, 'For You', '', 'All', savedOnly, [item.id], 'All topics', expiry).length, 0);
  assert.equal(opportunityExpiry({ ...item, deadline: null }), Infinity);
  assert.equal(opportunityValidity({ ...item, deadline: null }), 'No closing date published');
  assert.equal(opportunityExpiry({ ...item, deadline: '2027-03-01T23:59:00-05:00' }), Date.parse('2027-03-02T04:59:00Z'));
});


test('foreign country-restricted opportunities are excluded from every tab and saved results', () => {
  const prefs = { country: 'Kazakhstan', city: '', interests: [], level: '' };
  const foreign = { ...items[0], id: 'foreign', scope: 'local', country: 'United States', mode: 'online', deadline: null };
  const local = { ...foreign, id: 'local-online', country: 'Kazakhstan' };
  for (const tab of ['For You', 'Local', 'Global']) {
    for (const saved of [false, true]) {
      const results = filterOpportunities([foreign, local], prefs, tab, '', 'All', saved, [foreign.id, local.id]);
      // Country-restricted remote jobs can be recommended, but cannot count
      // as either in-person local opportunities or worldwide opportunities.
      assert.deepEqual(results.map(item => item.id), tab==='For You'?['local-online']:[]);
    }
  }
});


test('global expansion has specific choices across interests and excludes restricted countries', () => {
  const now = Date.parse('2026-12-09T12:00:00Z');
  const prefs = { country: 'Kazakhstan', city: '', level: 'Grade 10', interests: [] };
  const global = filterOpportunities(items, prefs, 'Global', '', 'All', false, [], 'All topics', now).filter(x => x.scope === 'global');
  assert.ok(global.length >= 29);
  for (const category of ['Hackathons', 'Competitions', 'Research', 'Volunteering', 'Courses']) assert.ok(global.some(x => x.category === category), category);
  assert.ok(global.filter(x => x.category === 'Hackathons').length >= 9);
  const restricted = items.filter(x => ['cloud9-jetbrains-2026', 'twilio-voice-2027'].includes(x.id));
  assert.equal(filterOpportunities(restricted, prefs, 'Global', '', 'All', false, [], 'All topics', now).length, 2);
  for (const tab of ['For You', 'Global', 'Online']) {
    assert.equal(filterOpportunities(restricted, { ...prefs, country: ' Russia ' }, tab, '', 'All', true, restricted.map(x => x.id), 'All topics', now).length, 0);
  }
});

test('new event deadlines respect published timezone and local-midnight rules', () => {
  const { opportunityExpiry, opportunityValidity } = require('../src/lib/opportunities.ts');
  const sunny = items.find(x => x.id === 'sunnyhacks-jan-2027');
  assert.equal(opportunityExpiry(sunny), Date.parse('2027-02-01T07:45:00Z'));
  const checkpoint = items.find(x => x.id === 'checkpoint-games-2027');
  assert.equal(opportunityExpiry(checkpoint), Date.parse('2027-01-10T12:00:00Z'));
  const blue = items.find(x => x.id === 'blue-ocean-2027');
  assert.equal(opportunityExpiry(blue), new Date(2027, 1, 22).getTime());
  assert.match(opportunityValidity(blue), /your local time/);
  assert.equal(opportunityAvailability(blue, opportunityExpiry(blue)), 'Closed');
});
