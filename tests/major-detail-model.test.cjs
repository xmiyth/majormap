const test = require('node:test');
const assert = require('node:assert/strict');
const { majors } = require('../src/data/majors.ts');
const { questions, rankMajors } = require('../src/lib/matching.ts');
const { detailMatch, emptyDetailPreferences, parseDetailPreferences, majorProfile, learningTopics, guideFor, relevantOpportunities } = require('../src/lib/majorDetailModel.ts');
const { careerDetail, verifiedCareers } = require('../src/data/careerDetails.ts');
const { specializationFocus } = require('../src/data/specializationFocus.ts');
const { resolveAPCourses } = require('../src/data/apCourses.ts');
const cs = majors.find(m => m.id === 'cs');

test('missing data stays unmeasured; assessment-only scores preserve the existing model', () => {
  assert.equal(detailMatch(cs, undefined, emptyDetailPreferences).score, null);
  const answers = Object.fromEntries(questions.map(q => [q.id, q.id.endsWith(':interest') ? 'some' : 'repeated']));
  const result = detailMatch(cs, answers, emptyDetailPreferences);
  assert.equal(result.score, Math.round(rankMajors(answers, [cs])[0].score));
  assert.equal(result.complete, false);
  assert.deepEqual(result.breakdown.slice(1).map(x => x.score), [null, null, null]);
  assert.deepEqual(result, detailMatch(cs, answers, emptyDetailPreferences));
});
test('explicit goals change matches without changing assessment records or confusing unknown with zero', () => {
  const answers = Object.fromEntries(questions.map(q => [q.id, q.id.endsWith(':interest') ? 'some' : 'repeated']));
  const snapshot = JSON.stringify(answers);
  const aligned = { strengths: [cs.skills[0]], academics: ['code'], careers: [cs.careers[0]] };
  const other = { strengths: ['Unrelated strength'], academics: ['perform'], careers: ['Unrelated role'] };
  const a = detailMatch(cs, answers, aligned), b = detailMatch(cs, answers, other);
  assert.equal(a.complete, true); assert.ok(a.score > b.score);
  assert.deepEqual(b.breakdown.slice(1).map(x => x.score), [0, 0, 0]);
  assert.equal(JSON.stringify(answers), snapshot);
});
test('every catalog entry has profiles, assignments, an activity, and real detail destinations', () => {
  for (const major of majors) {
    assert.equal(majorProfile(major).length, 6);
    assert.ok(majorProfile(major).every(x => x.level >= 0 && x.level <= 3));
    assert.equal(learningTopics(major).length, major.courses.length);
    assert.ok(learningTopics(major).every(x => x.explanation && x.assignment));
    assert.equal(guideFor(major).steps.length, 3);
    for (const title of major.specializations ?? []) assert.ok(majors.some(m => m.title.toLowerCase() === title.toLowerCase()) || specializationFocus[title], title);
    for (const id of major.related) assert.ok(majors.some(m => m.id === id));
    for (const label of major.apCourses) assert.ok(resolveAPCourses(label).length);
    for (const title of major.careers) assert.ok(careerDetail(title, major).source.startsWith('https://'));
    for (const opportunity of relevantOpportunities(major)) assert.equal(opportunity.isDemo, false);
  }
});
test('career statistics are restricted to exact sourced occupations and preference parsing fails safely', () => {
  assert.equal(careerDetail('Software Engineer', cs).verified.pay, '$135,980');
  assert.equal(careerDetail('Backend Developer', cs).verified, undefined);
  assert.ok(Object.values(verifiedCareers).every(x => x.source.startsWith('https://www.bls.gov/ooh/')));
  assert.throws(() => parseDetailPreferences('{"strengths":5}'));
  assert.throws(() => parseDetailPreferences('broken'));
  assert.deepEqual(parseDetailPreferences(null), emptyDetailPreferences);
});


test('every career has preparation, a work brief, skills, and a progression path', () => {
  const { majors } = require('../src/data/majors.ts');
  const { careerDetail } = require('../src/data/careerDetails.ts');
  for (const major of majors) for (const title of major.careers) {
    const detail = careerDetail(title, major);
    assert.ok(detail.family, title);
    assert.ok(detail.qualifications.length > 40, title);
    assert.ok(detail.workSample.length > 40, title);
    assert.ok(detail.skills.length >= 3, title);
    assert.ok(detail.progression.length > 30, title);
  }
});
