const test = require('node:test'), assert = require('node:assert/strict');
const React = require('react'), { act, create } = require('react-test-renderer');
const Module = require('node:module');
global.IS_REACT_ACT_ENVIRONMENT = true;
let reduced = false, targets = [], started = 0, stopped = 0;
const original = Module._load;
Module._load = function(name, parent, main) {
  if (name.endsWith('/useReducedMotion')) return { useReducedMotion: () => reduced };
  if (name.endsWith('/Typography')) return { Text: 'Text' };
  if (name === 'react-native') return { Platform: { OS: 'web' }, Easing: { cubic: 1, quad: 2, out: x => x, inOut: x => x }, Animated: { View: 'AnimatedView', Value: class { setValue() {} }, timing: (_v, config) => { targets.push(config.toValue); return {}; }, sequence: () => ({ start() { started++; }, stop() { stopped++; } }) } };
  return original.call(this, name, parent, main);
};
const { SuccessFeedback } = require('../src/components/SuccessFeedback.tsx');
Module._load = original;
test('correct feedback pops once, settles, and honors reduced motion', async () => {
  let r;
  await act(async () => { r = create(React.createElement(SuccessFeedback, null, 'Explanation')); });
  assert.deepEqual(targets, [1.045, 1]); assert.equal(started, 1);
  assert.equal(r.root.findByType('AnimatedView').props.accessibilityLiveRegion, 'polite');
  await act(async () => r.unmount()); assert.equal(stopped, 1);
  reduced = true; targets = [];
  await act(async () => { r = create(React.createElement(SuccessFeedback, null, 'Explanation')); });
  assert.deepEqual(targets, []); assert.equal(started, 1);
  await act(async () => r.unmount());
});
