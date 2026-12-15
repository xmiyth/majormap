const test = require('node:test');
const assert = require('node:assert/strict');
const { demoOpportunities: items, filterOpportunities: filter, recommendationScore, officialOpportunityUrl, parseOpportunityState } = require('../src/lib/opportunities.ts');
const prefs = { country: ' kazakhstan ', city: 'ALMATY', level: 'Grade 10', interests: ['Computer Science'] };
test('local matches country; Global includes eligible online opportunities', () => {
  assert.equal(filter(items, prefs, 'Local', '', 'All', false, []).length, 3);
  assert.equal(filter(items, { ...prefs, country: 'Canada' }, 'Local', '', 'All', false, []).length, 0);
  assert.ok(filter(items, prefs, 'Online', '', 'All', false, []).every(x => x.scope === 'global' || x.mode === 'online'));
  assert.ok(filter(items, prefs, 'Global', '', 'All', false, []).every(x => x.scope === 'global'));
});
test('search, category and saved filters intersect; preferences change ranking', () => {
  assert.deepEqual(filter(items, prefs, 'For You', 'engineering', 'Hackathons', true, [items[0].id]).map(x => x.id), [items[0].id]);
  assert.equal(filter(items, prefs, 'For You', '', 'All', true, []).length, 0);
  const ranked = filter(items, prefs, 'For You', '', 'All', false, []);
  assert.equal(ranked[0].id, items[0].id);
  assert.ok(recommendationScore(items[0], prefs) > recommendationScore(items[0], { ...prefs, interests: [], level: 'Other', country: 'Canada' }));
});
test('demo has no actionable dates or links; only safe official HTTPS links open', () => {
  assert.equal(new Set(items.map(x => x.category)).size, 8);
  for (const item of items) { assert.equal(item.isDemo, true); assert.equal(item.deadline, null); assert.equal(officialOpportunityUrl(item), null); }
  assert.equal(officialOpportunityUrl({ ...items[0], isDemo: false, officialUrl: 'https://example.org/apply' }), 'https://example.org/apply');
  for (const url of ['javascript:alert(1)', 'http://example.org', 'https://user:password@example.org', 'invalid']) assert.equal(officialOpportunityUrl({ ...items[0], isDemo: false, officialUrl: url }), null);
});
test('preferences and bookmarks roundtrip; corrupted storage is not silently overwritten', () => {
  const state = { preferences: prefs, saved: [items[0].id] };
  assert.deepEqual(parseOpportunityState(JSON.stringify(state)), state);
  assert.deepEqual(parseOpportunityState(null), { preferences: null, saved: [] });
  assert.throws(() => parseOpportunityState('{'));
  assert.throws(() => parseOpportunityState(JSON.stringify({ preferences: { ...prefs, level: '' }, saved: [] })));
});

