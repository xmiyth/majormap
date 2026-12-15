const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { act, create } = require('react-test-renderer');
const Module = require('node:module');
const { majors } = require('../src/data/majors.ts');
global.IS_REACT_ACT_ENVIRONMENT = true;
const memory = new Map(); let failRead = false, failWrite = false;
const original = Module._load;
Module._load = function(request, parent, isMain) {
  if (request === '@react-native-async-storage/async-storage') return { getItem: async key => { if (failRead) throw Error('read'); return memory.get(key) ?? null; }, setItem: async (key, value) => { if (failWrite) throw Error('write'); memory.set(key, value); } };
  if (request === 'react-native') return { View: 'View', StyleSheet: { create: x => x } };
  if (request.endsWith('/Typography')) return { Text: 'Text', TextInput: 'TextInput' };
  if (request.endsWith('/MotionPressable')) return { MotionPressable: 'Pressable' };
  if (request.endsWith('/theme')) return { useTheme: () => ({ isDark: false }) };
  return original.call(this, request, parent, isMain);
};
const { MajorMatchSection } = require('../src/components/MajorMatchSection.tsx');
Module._load = original;
const text = node => typeof node === 'string' ? node : Array.isArray(node) ? node.map(text).join('') : node?.props ? text(node.props.children) : '';
const button = (r, label) => r.root.findAllByType('Pressable').find(n => text(n) === label);
const cs = majors.find(m => m.id === 'cs');
test('match preferences save per owner and a failed write retains the editable draft', async () => {
  let r;
  try {
    await act(async () => { r = create(React.createElement(MajorMatchSection, { major: cs, owner: 'alice' })); });
    await act(async () => button(r, 'Complete your profile').props.onPress());
    await act(async () => button(r, cs.skills[0]).props.onPress());
    failWrite = true;
    await act(async () => button(r, 'Save match profile').props.onPress());
    assert.equal(memory.has('majormap.detail-preferences.v1:alice'), false);
    assert.ok(button(r, 'Save match profile'));
    failWrite = false;
    await act(async () => button(r, 'Save match profile').props.onPress());
    assert.deepEqual(JSON.parse(memory.get('majormap.detail-preferences.v1:alice')).strengths, [cs.skills[0]]);
    await act(async () => r.update(React.createElement(MajorMatchSection, { major: cs, owner: 'bob' })));
    assert.ok(r.root.findAllByType('Text').some(n => text(n).includes('Complete your profile and assessment')));
    assert.equal(memory.has('majormap.detail-preferences.v1:bob'), false);
  } finally { failWrite = false; await act(async () => r?.unmount()); }
});
test('failed reads cannot overwrite stored preferences and retry recovers', async () => {
  let r; failRead = true;
  try {
    await act(async () => { r = create(React.createElement(MajorMatchSection, { major: cs, owner: 'alice' })); });
    assert.equal(button(r, 'Complete your profile'), undefined);
    assert.ok(button(r, 'Retry'));
    failRead = false;
    await act(async () => button(r, 'Retry').props.onPress());
    assert.ok(button(r, 'Complete your profile'));
  } finally { failRead = false; await act(async () => r?.unmount()); }
});
