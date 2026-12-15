const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { act, create } = require('react-test-renderer');
const Module = require('node:module');
global.IS_REACT_ACT_ENVIRONMENT = true;
let reduced = false, loops = [], listener;
const appState = { currentState: 'active', addEventListener: (_name, callback) => { listener = callback; return { remove() { listener = null; } }; } };
const original = Module._load;
Module._load = function(request, parent, isMain) {
  if (request === 'react-native') return { View: 'View', Text: 'Text', SafeAreaView: 'SafeAreaView', StyleSheet: { create: x => x }, Platform: { OS: 'web' }, AppState: appState, Easing: { cubic: x => x, inOut: x => x }, Animated: { View: 'AnimatedView', Value: class { setValue() {} interpolate(x) { return x; } }, timing: () => ({}), loop: () => { const a = { stopped: false, start() {}, stop() { this.stopped = true; } }; loops.push(a); return a; } } };
  if (request.endsWith('/useReducedMotion')) return { useReducedMotion: () => reduced };
  return original.call(this, request, parent, isMain);
};
const { AppLoadingScreen } = require('../src/components/AppLoadingScreen.tsx');
Module._load = original;
test('loading remains indeterminate, updates its status without restarting, and stops in background', async () => {
  let r;
  try {
    await act(async () => { r = create(React.createElement(AppLoadingScreen)); });
    const progress = () => r.root.findAllByType('View').find(x => x.props.accessibilityRole === 'progressbar');
    assert.equal(progress().props.accessibilityValue, undefined);
    assert.equal(loops.length, 1);
    await act(async () => r.update(React.createElement(AppLoadingScreen, { label: 'Restoring your session', dark: true })));
    assert.equal(progress().props.accessibilityLabel, 'Restoring your session');
    assert.equal(loops.length, 1);
    appState.currentState = 'background'; await act(async () => listener('background'));
    assert.ok(loops.every(x => x.stopped));
    appState.currentState = 'active'; await act(async () => listener('active'));
    assert.equal(loops.length, 2);
  } finally { await act(async () => r?.unmount()); }
  assert.ok(loops.every(x => x.stopped)); assert.equal(listener, null);
});
test('reduced motion uses a static indicator', async () => {
  reduced = true; loops = []; let r;
  try { await act(async () => { r = create(React.createElement(AppLoadingScreen)); }); assert.equal(loops.length, 0); }
  finally { await act(async () => r?.unmount()); reduced = false; }
});
