const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { act, create } = require('react-test-renderer');
const Module = require('node:module');
global.IS_REACT_ACT_ENVIRONMENT = true;
let reduced = false, loops = [], listener;
const appState = { currentState: 'active', addEventListener: (_name, callback) => { listener = callback; return { remove() { listener = null; } }; } };
const animation = () => ({ started: false, stopped: false, start() { this.started = true; }, stop() { this.stopped = true; } });
const original = Module._load;
Module._load = function(request, parent, isMain) {
  if (request === 'react-native') return { View: 'View', StyleSheet: { create: x => x }, Platform: { OS: 'web' }, AppState: appState, Easing: { linear: x => x, cubic: x => x, sin: x => x, out: x => x, inOut: x => x }, Animated: { View: 'AnimatedView', Value: class { constructor(value) { this.value = value; } setValue(value) { this.value = value; } stopAnimation() {} interpolate(options) { return options; } }, timing: animation, sequence: animation, loop: () => { const a = animation(); loops.push(a); return a; } } };
  if (request.endsWith('/Typography')) return { Text: 'Text' };
  if (request.endsWith('/theme')) return { useTheme: () => ({ isDark: false }) };
  if (request.endsWith('/useReducedMotion')) return { useReducedMotion: () => reduced };
  return original.call(this, request, parent, isMain);
};
const { MatchRing } = require('../src/components/MatchRing.tsx');
Module._load = original;
test('match labels follow score thresholds regardless of missing profile categories', () => {
  const { matchLabel } = require('../src/lib/matchLabel.ts');
  assert.equal(matchLabel(90), 'Strong match');
  assert.equal(matchLabel(85), 'Strong match');
  assert.equal(matchLabel(84), 'Good match');
  assert.equal(matchLabel(65), 'Good match');
  assert.equal(matchLabel(45), 'Some overlap');
  assert.equal(matchLabel(44), 'Lower match');
  assert.equal(matchLabel(null), 'Your match');
});
test('ring distinguishes score strength from profile completeness; motion stops offscreen, in background, and on unmount', async () => {
  let r;
  try {
    await act(async () => { r = create(React.createElement(MatchRing, { score: null, complete: false })); });
    assert.match(r.root.findAllByType('View')[0].props.accessibilityLabel, /not measured/);
    assert.equal(loops.filter(x => x.started && !x.stopped).length, 2);
    appState.currentState = 'background'; await act(async () => listener('background'));
    assert.ok(loops.every(x => x.stopped));
    appState.currentState = 'active'; await act(async () => listener('active'));
    await act(async () => r.update(React.createElement(MatchRing, { score: 74, complete: false, active: false })));
    assert.match(r.root.findAllByType('View')[0].props.accessibilityLabel, /74 out of 100. Good match/);
    assert.ok(loops.every(x => x.stopped));
    await act(async () => r.update(React.createElement(MatchRing, { score: 88, complete: false })));
    assert.match(r.root.findAllByType('View')[0].props.accessibilityLabel, /88 out of 100. Strong match/);
  } finally { await act(async () => r?.unmount()); }
  assert.ok(loops.every(x => x.stopped)); assert.equal(listener, null);
});
test('reduced motion never starts decorative animation loops', async () => {
  reduced = true; loops = []; let r;
  try { await act(async () => { r = create(React.createElement(MatchRing, { score: 70, complete: true })); }); assert.equal(loops.length, 0); }
  finally { await act(async () => r?.unmount()); reduced = false; }
});
