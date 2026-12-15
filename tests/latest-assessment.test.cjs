const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { act, create } = require('react-test-renderer');
const Module = require('node:module');
const { dimensions, rankMajors, MODEL_VERSION } = require('../src/lib/matching.ts');
const { withCurrentScores } = require('../src/lib/assessmentResults.ts');
global.IS_REACT_ACT_ENVIRONMENT = true;
const memory = new Map(); let delayedRead, failWrite = false;
const original = Module._load;
Module._load = function(request, parent, isMain) {
  if (request === '@react-native-async-storage/async-storage') return { getItem: async key => delayedRead ? delayedRead : memory.get(key) ?? null, setItem: async (key, value) => { if (failWrite) throw Error('disk'); memory.set(key, value); }, removeItem: async key => memory.delete(key) };
  return original.call(this, request, parent, isMain);
};
const { useLatestAssessment, completedSnapshot } = require('../src/lib/useLatestAssessment.ts');
Module._load = original;
const answers = preferred => Object.fromEntries(dimensions.flatMap(([id]) => [[`${id}:interest`, preferred.includes(id) ? 'yes' : 'no'], [`${id}:evidence`, 'repeated']]));
let state;
function Harness({ owner }) { state = useLatestAssessment(owner); return null; }
test('completed results stay identical across rerenders and reloads, and a new completion replaces them', async () => {
  let r;
  try {
    await act(async () => { r = create(React.createElement(Harness, { owner: 'alice' })); });
    const firstAnswers = answers(['code', 'quant', 'build']);
    await act(async () => state.complete(firstAnswers));
    const expected = rankMajors(firstAnswers); const id = state.snapshot.id;
    await act(async () => r.update(React.createElement(Harness, { owner: 'alice' })));
    assert.deepEqual(state.snapshot.results, expected); assert.equal(state.snapshot.id, id);
    await act(async () => r.unmount());
    await act(async () => { r = create(React.createElement(Harness, { owner: 'alice' })); });
    assert.deepEqual(state.snapshot.results, expected);
    await act(async () => state.complete(answers(['visual', 'perform', 'words'])));
    assert.notDeepEqual(state.snapshot.results.slice(0, 5), expected.slice(0, 5));
    assert.equal(state.snapshot.modelVersion, MODEL_VERSION);
  } finally { await act(async () => r?.unmount()); }
});
test('late disk reads cannot erase a newly completed quiz; accounts remain isolated', async () => {
  let r, resolveRead;
  delayedRead = new Promise(resolve => { resolveRead = resolve; });
  try {
    await act(async () => { r = create(React.createElement(Harness, { owner: 'bob' })); });
    await act(async () => state.complete(answers(['code', 'quant', 'build'])));
    const latest = state.snapshot;
    await act(async () => resolveRead(JSON.stringify(completedSnapshot(answers(['words']), 'bob'))));
    assert.deepEqual(state.snapshot, latest);
    delayedRead = undefined;
    await act(async () => r.update(React.createElement(Harness, { owner: 'charlie' })));
    assert.equal(state.snapshot, undefined);
    await act(async () => r.update(React.createElement(Harness, { owner: 'bob' })));
    assert.deepEqual(state.snapshot.results, latest.results);
  } finally { delayedRead = undefined; await act(async () => r?.unmount()); }
});
test('storage failure retains current results and reports the failure', async () => {
  let r; failWrite = true;
  try {
    await act(async () => { r = create(React.createElement(Harness, { owner: 'offline' })); });
    await act(async () => state.complete(answers(['nature', 'lab'])));
    assert.ok(state.snapshot.results.length); assert.match(state.error, /could not be saved/);
  } finally { failWrite = false; await act(async () => r?.unmount()); }
});
test('current-model saved ordering is immutable and incomplete quizzes are rejected', () => {
  const snapshot = completedSnapshot(answers(['code', 'build']), 'test');
  assert.deepEqual(withCurrentScores(snapshot).results, snapshot.results);
  assert.notEqual(withCurrentScores(snapshot).results, snapshot.results);
  assert.throws(() => completedSnapshot({ 'code:interest': 'yes' }, 'test'));
});
