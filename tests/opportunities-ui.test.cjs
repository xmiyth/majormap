const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { act, create } = require('react-test-renderer');
const Module = require('node:module');
global.IS_REACT_ACT_ENVIRONMENT = true;
const memory = new Map();
let failWrites = false;
let openedUrl = '', failLink = false;
const original = Module._load;
Module._load = function(request, parent, isMain) {
  if (request === '@react-native-async-storage/async-storage') return { getItem: async key => memory.get(key) ?? null, setItem: async (key, value) => { if (failWrites) throw new Error('disk'); memory.set(key, value); } };
  if (request.endsWith('/useOpportunityCatalog')) return { useOpportunityCatalog: () => require('../src/data/verifiedOpportunities.ts').verifiedOpportunities };
  if (request.endsWith('/LocalOpportunitySearch')) return { LocalOpportunitySearch: () => null };
  if (request.endsWith('/MotionPressable')) return { MotionPressable: 'Pressable' };
  if (request.endsWith('/MotionReveal')) return { MotionReveal: ({ children }) => children };
  if (request.endsWith('/useReducedMotion')) return { useReducedMotion: () => true };
  if (request.endsWith('/theme')) return { useTheme: () => ({ isDark: true }) };
  if (request.endsWith('/Typography')) return { Text: 'Text', TextInput: 'TextInput' };
  if (request === 'expo-status-bar') return { StatusBar: 'StatusBar' };
  if (request.endsWith('/pocketbase')) return { pocketBaseErrorMessage: (_e, fallback) => fallback };
  if (request.endsWith('/LegalDocumentModal')) return { LegalDocumentModal: () => null };
  if (request === '@expo/vector-icons') return { Feather: 'Icon' };
  if (/\.(png|jpg|webp)$/.test(request)) return 1;
  if (request === 'react-native') return { Image: 'Image',
    Animated: { View: 'AnimatedView', Value: class { setValue() {} interpolate() { return 1; } } },
    View: 'View', SafeAreaView: 'SafeAreaView', ScrollView: 'ScrollView', KeyboardAvoidingView: 'KeyboardAvoidingView', ActivityIndicator: 'Spinner',
    Modal: ({ visible, children, onDismiss }) => { const wasVisible = React.useRef(visible); React.useEffect(() => { if (wasVisible.current && !visible) onDismiss?.(); wasVisible.current = visible; }, [visible]); return visible ? React.createElement('Modal', null, children) : null; },
    FlatList: ({ data, renderItem, ListHeaderComponent, ListEmptyComponent }) => React.createElement('List', null, ListHeaderComponent, data.length ? data.map((item, index) => React.createElement(React.Fragment, { key: item.id }, renderItem({ item, index }))) : ListEmptyComponent),
    Platform: { OS: 'ios' }, StyleSheet: { create: x => x }, Linking: { openURL: async url => { if (failLink) throw Error('offline'); openedUrl = url; } },
  };
  return original.call(this, request, parent, isMain);
};
const { OpportunitiesScreen } = require('../src/screens/OpportunitiesScreen.tsx');
const { SignUpScreen } = require('../src/screens/SignUpScreen.tsx');
const { SettingsScreen } = require('../src/screens/SettingsScreen.tsx');
Module._load = original;
const text = node => typeof node === 'string' ? node : Array.isArray(node) ? node.map(text).join('') : node?.props ? text(node.props.children) : '';
const buttons = r => r.root.findAllByType('Pressable');
const pressText = async (r, label) => act(async () => { const b = buttons(r).find(b => text(b) === label); assert.ok(b, label); assert.ok(!b.props.disabled); await b.props.onPress(); });
const pressLabel = async (r, label) => act(async () => { await buttons(r).find(b => b.props.accessibilityLabel === label).props.onPress(); });

const profile = { country: 'Kazakhstan', city: 'Almaty', level: 'Grade 10', interests: [] };
test('account signup details open the feed without setup, override stale device details and follow account changes', async t => {
  // Pin the dated catalog fixture. One of these four listings ends on Dec 17.
  t.mock.method(Date, 'now', () => Date.parse('2026-12-09T12:00:00Z'));
  let r;
  memory.set('majormap.opportunities.v1:a', JSON.stringify({ preferences: { ...profile, country: 'Canada' }, saved: [] }));
  const render = (owner, accountPreferences) => React.createElement(OpportunitiesScreen, { key: owner, owner, signedIn: true, accountPreferences, onAuthenticate() {} });
  try {
    await act(async () => { r = create(render('a', profile)); });
    assert.ok(r.root.findAllByType('Text').some(node => text(node) === 'Opportunities')); 
    assert.ok(!buttons(r).some(b => b.props.accessibilityLabel === 'Choose country'));
    await pressText(r, 'Local');
    assert.ok(r.root.findAllByType('Text').some(node => text(node) === `In ${r.root.findByType(OpportunitiesScreen).props.accountPreferences.country}`));
    assert.ok(!buttons(r).some(node => text(node) === 'All countries'));
    assert.ok(!buttons(r).some(node => text(node) === 'Online'));
    assert.equal(buttons(r).filter(b => b.props.accessibilityLabel?.startsWith('View ')).length, 4);
    assert.ok(r.root.findAllByType('Text').some(node => text(node) === 'Near you'));
    assert.ok(r.root.findAllByType('Text').some(node => text(node) === 'Across Kazakhstan'));
    assert.ok(!buttons(r).some(b => b.props.accessibilityLabel === 'Save HeartEducation online tutoring'));
    await pressText(r, 'For You');
    failWrites = true;
    await pressLabel(r, 'Save HeartEducation online tutoring');
    assert.ok(buttons(r).some(b => b.props.accessibilityLabel === 'Save HeartEducation online tutoring'));
    failWrites = false;
    await pressLabel(r, 'Save HeartEducation online tutoring');
    await pressText(r, 'Saved (1)');
    assert.equal(buttons(r).filter(b => b.props.accessibilityLabel?.startsWith('View ')).length, 1);
    await act(async () => r.update(render('b', { ...profile, country: 'Canada', city: 'Toronto' })));
    await pressText(r, 'Local');
    assert.ok(r.root.findAllByType('Text').some(node => text(node) === `In ${r.root.findByType(OpportunitiesScreen).props.accountPreferences.country}`));
    assert.ok(!buttons(r).some(node => text(node) === 'All countries'));
    assert.ok(!buttons(r).some(node => text(node) === 'Online'));
    assert.equal(buttons(r).filter(b => b.props.accessibilityLabel?.startsWith('View ')).length, 0);
    assert.ok(buttons(r).some(b => text(b) === 'Saved (0)'));
    await act(async () => r.update(render('legacy', undefined)));
    assert.ok(buttons(r).some(b => b.props.accessibilityLabel?.startsWith('View ')));
    assert.ok(!buttons(r).some(b => b.props.accessibilityLabel === 'Choose country'));
  } finally { failWrites = false; await act(async () => r?.unmount()); }
});

test('guests can browse verified opportunities; bookmarking still requires authentication', async () => {
  let r; const auth = [];
  try {
    await act(async () => { r = create(React.createElement(OpportunitiesScreen, { owner: 'guest', signedIn: false, onAuthenticate: mode => auth.push(mode) })); });
    assert.ok(buttons(r).some(b => b.props.accessibilityLabel === 'View Global Appathon 2027'));
    await pressLabel(r, 'Save Global Appathon 2027');
    assert.deepEqual(auth, ['signup']);
    assert.ok(!buttons(r).some(b => b.props.accessibilityLabel === 'Choose country'));
  } finally { await act(async () => r?.unmount()); }
});

test('signup collects location and education once and submits them as account details', async () => {
  let r, completed;
  try {
    await act(async () => { r = create(React.createElement(SignUpScreen, { opportunitiesSignup: true, onComplete: async value => { completed = value; }, onCompleteGoogle() {}, onLogin() {}, onBack() {} })); });
    for (const [placeholder, value] of [['What should we call you?', 'Student'], ['futurebuilder', 'student123'], ['you@example.com', 'student@example.com'], ['At least 8 characters', 'password123'], ['Enter your password again', 'password123']]) {
      await act(async () => r.root.findAllByType('TextInput').find(x => x.props.placeholder === placeholder).props.onChangeText(value));
    }
    await act(async () => buttons(r).find(b => text(b).startsWith('Continue')).props.onPress());
    await pressLabel(r, 'Choose country');
    await act(async () => r.root.findByProps({ accessibilityLabel: 'Search country' }).props.onChangeText('Kazakhstan'));
    await pressLabel(r, 'Select country Kazakhstan');
    await pressLabel(r, 'Choose city');
    await pressLabel(r, 'Select city Almaty');
    await pressText(r, 'Grade 10');
    await act(async () => buttons(r).find(b => text(b).startsWith('Start exploring')).props.onPress());
    assert.deepEqual(completed.opportunityPreferences, profile);
  } finally { await act(async () => r?.unmount()); }
});


test('real listing details expose sources, open the organizer, and handle link failure', async () => {
  let r;
  try {
    await act(async () => { r = create(React.createElement(OpportunitiesScreen, { owner: 'links', signedIn: false, onAuthenticate() {} })); });
    await pressLabel(r, 'View Global Appathon 2027');
    assert.ok(r.root.findAllByType('Text').some(node => text(node).includes('Sources & verification')));
    assert.ok(r.root.findAllByType('Text').some(node => text(node).includes('What you’ll actually do')));
    assert.ok(r.root.findAllByType('Text').some(node => text(node).includes('How to join')));
    await pressText(r, 'Open official opportunity');
    assert.equal(openedUrl, 'https://globalappathon.org/registration-submission/');
    failLink = true; await pressText(r, 'Open official opportunity');
    assert.ok(r.root.findAllByType('Text').some(node => text(node).includes('Could not open the source')));
    await pressLabel(r, 'Back to opportunities');
    assert.equal(r.root.findAllByType('Modal').length, 0);
  } finally { failLink = false; await act(async () => r?.unmount()); }
});


test('Local never collects location and routes missing account locations to settings', async () => {
 let r, settings = 0;
 await act(async () => { r = create(React.createElement(OpportunitiesScreen, { owner: 'missing-location', signedIn: true, onAuthenticate() {}, onOpenSettings() { settings++; } })); });
 await pressText(r, 'Local');
 assert.equal(r.root.findAllByProps({ accessibilityLabel: 'Local opportunities country' }).length, 0);
 await pressText(r, 'Open Settings');
 assert.equal(settings, 1);
 await act(async () => r.unmount());
});

test('Settings saves the account location and reports failed saves without success', async () => {
 let r, saved, fail = false;
 await act(async () => { r = create(React.createElement(SettingsScreen, {
  student: { name: 'Test', username: 'test', email: 'test@example.com', school: '', grade: '10', opportunityPreferences: profile }, blockedUsers: [],
  onUpdateLocation: async (country, city) => { saved = { country, city }; return fail ? 'Save failed' : null; }
 })); });
 await pressText(r, 'Save location');
 assert.deepEqual(saved, { country: 'Kazakhstan', city: 'Almaty' });
 assert.ok(r.root.findAllByType('Text').some(n => text(n) === 'Location saved.'));
 fail = true;
 await pressText(r, 'Save location');
 assert.ok(r.root.findAllByType('Text').some(n => text(n) === 'Save failed'));
 assert.ok(!r.root.findAllByType('Text').some(n => text(n) === 'Location saved.'));
 await act(async () => r.unmount());
});
