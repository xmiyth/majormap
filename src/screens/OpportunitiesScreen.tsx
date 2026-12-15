import { useOpportunityCatalog } from '../lib/useOpportunityCatalog';
import { OpportunityImage } from '../components/OpportunityImage';
import { opportunityImages } from '../data/opportunityImages';
import { OpportunityArtwork } from '../components/OpportunityArtwork';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, AppState, FlatList, Linking, Modal, SafeAreaView, ScrollView, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text, TextInput } from '../components/Typography';
import { MotionPressable } from '../components/MotionPressable';
import { MotionReveal } from '../components/MotionReveal';
import { useTheme } from '../lib/theme';
import { useReducedMotion } from '../lib/useReducedMotion';
import { useOpportunities } from '../lib/useOpportunities';
import { localSection, opportunityAvailability, opportunityExpiry, opportunityValidity, opportunityCostLabel, filterOpportunities, officialOpportunityUrl, Opportunity, opportunityCategories, opportunityInterests, OpportunityPreferences } from '../lib/opportunities';

const emptyPreferences: OpportunityPreferences = { country: '', city: '', level: '', interests: [] };
const categoryIcons: Record<string, keyof typeof Feather.glyphMap> = { Hackathons: 'code', Internships: 'briefcase', Volunteering: 'heart', Competitions: 'award', Research: 'search', Scholarships: 'bookmark', 'Summer programs': 'sun', Workshops: 'tool', Courses: 'book-open' };
const dateLabel = (value: string | null) => value ? new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', ...(value.includes('T') ? {} : { timeZone: 'UTC' }) }) : 'Not published';
const deadlineLabel = (value: string) => value.includes('T') ? new Date(value).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }) : dateLabel(value);

export function OpportunitiesScreen({ owner, signedIn, accountPreferences, onOpenSettings, onAuthenticate, initialTopic = 'All topics', navigationRequest = 0 }: { initialTopic?: string; navigationRequest?: number; owner: string; signedIn: boolean; accountPreferences?: OpportunityPreferences | null; onOpenSettings?: () => void; onAuthenticate: (mode: 'signup' | 'login') => void }) {
  const store = useOpportunities(owner);
  const { isDark } = useTheme();
  const reduced = useReducedMotion();
  const catalog = useOpportunityCatalog(signedIn ? accountPreferences?.country ?? store.preferences?.country ?? '' : '');
  const colors = { bg: isDark ? '#080D18' : '#FFFFFF', card: isDark ? '#131B2D' : '#FFFFFF', text: isDark ? '#F4F7FC' : '#182343', muted: isDark ? '#A7B2C7' : '#667188', line: isDark ? '#2A3852' : '#E3E7F0', accent: isDark ? '#A9B2FF' : '#4056C6', tint: isDark ? '#202B50' : '#EEF0FF' };
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const next = Math.min(...catalog.map(opportunityExpiry).filter(time => time > Date.now()));
    const timer = setTimeout(() => setNow(Date.now()), Math.min(60000, Math.max(1, next - Date.now())));
    const subscription = AppState?.addEventListener('change', state => { if (state === 'active') setNow(Date.now()); });
    return () => { clearTimeout(timer); subscription?.remove(); };
  }, [now, catalog]);
  const [moreFilters, setMoreFilters] = useState(false);
  const [tab, setTab] = useState('For You');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [topic, setTopic] = useState(initialTopic);
  useEffect(() => { setTopic(initialTopic); setTab('For You'); setQuery(''); setCategory('All'); setSavedOnly(false); }, [initialTopic, navigationRequest]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [selected, setSelected] = useState<Opportunity | null>(null);
  const [linkError, setLinkError] = useState('');
  useEffect(() => { setSelected(null); }, [owner]);
  const preferences = signedIn ? accountPreferences ?? store.preferences ?? emptyPreferences : emptyPreferences;
  useEffect(() => { setQuery(''); setCategory('All'); setTopic('All topics'); setSavedOnly(false); }, [preferences.country, preferences.city]);
  const localCount = filterOpportunities(catalog, preferences, 'Local', '', 'All', false, [], 'All topics', now).length;
  const openUrl = (url: string) => { if (!url.startsWith('https://')) return; void Linking.openURL(url).catch(() => setLinkError('Could not open the source. Please try again.')); };
  const results = useMemo(() => preferences ? filterOpportunities(catalog, preferences, tab, query, category, savedOnly, store.saved, topic, now) : [], [catalog, preferences, tab, query, category, savedOnly, store.saved, topic, now]);
  useEffect(() => { if (selected && !filterOpportunities([selected], preferences, 'For You', '', 'All', false, [], 'All topics', now).length) setSelected(null); }, [selected, now, preferences.country]);
  const text = { color: colors.text };
  const muted = { color: colors.muted };
  const surface = { backgroundColor: colors.card, borderColor: colors.line };
  function chip(label: string, active: boolean, onPress: () => void) {
    return <MotionPressable key={label} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress} style={[s.chip, { backgroundColor: active ? colors.tint : colors.card, borderColor: active ? colors.accent : colors.line }]}><Text style={{ color: active ? colors.accent : colors.muted, fontSize: 12, fontWeight: '600' }}>{label}</Text></MotionPressable>;
  }
  function button(label: string, onPress: () => void, disabled = false) {
    return <MotionPressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[s.primary, disabled && { opacity: .5 }]}><Text style={s.primaryText}>{label}</Text>{label.includes('official') && <Feather name="external-link" size={20} color="#FFFFFF" />}</MotionPressable>;
  }
  function bookmark(item: Opportunity) {
    const saved = store.saved.includes(item.id);
    return <MotionPressable accessibilityRole="button" accessibilityLabel={`${saved ? 'Unsave' : 'Save'} ${item.title}`} accessibilityState={{ selected: saved, disabled: store.busy }} disabled={store.busy} onPress={() => { if (!signedIn) { onAuthenticate('signup'); return; } void store.save({ preferences: accountPreferences ?? store.preferences, saved: saved ? store.saved.filter(id => id !== item.id) : [...store.saved, item.id] }); }} style={[s.iconButton, { backgroundColor: saved ? colors.tint : colors.card }]}><Feather name={saved ? 'check' : 'bookmark'} size={20} color={colors.accent} /></MotionPressable>;
  }
  if (signedIn && !store.ready) return <View style={[s.center, { backgroundColor: colors.bg }]}>{store.error ? <><Text style={[s.body, muted]}>{store.error}</Text>{button('Retry', store.retry)}</> : <><ActivityIndicator color={colors.accent} /><Text style={muted}>Loading your opportunities…</Text></>}</View>;



  return <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <FlatList data={results} keyExtractor={item => item.id} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" initialNumToRender={6}
      ListHeaderComponent={<View style={{ gap: 12 }}>
        <View style={{ gap: 8, marginBottom: 8 }}><Text accessibilityRole="header" style={[s.pageTitle, text]}>Opportunities</Text><Text style={[s.subtitle, muted]}>Hands-on experiences, programs, and ways to build your skills.</Text></View>
        <View style={[s.tabs, { borderBottomColor: colors.line }]}>{['For You', 'Local', 'Global'].map(name => <MotionPressable key={name} accessibilityRole="tab" accessibilityState={{ selected: tab === name }} onPress={() => { setTab(name); if (name === 'Local') { setTopic('All topics'); setCategory('All'); setQuery(''); setSavedOnly(false); } }} style={[s.tab, { borderBottomColor: tab === name ? colors.accent : 'transparent' }]}><Text style={{ color: tab === name ? colors.accent : colors.muted, fontSize: 16, fontWeight: '700' }}>{name}</Text></MotionPressable>)}</View>
        <View style={[s.search, surface]}><Feather name="search" size={18} color={colors.muted} /><TextInput accessibilityLabel="Search opportunities" value={query} onChangeText={setQuery} placeholder="Search opportunities, majors, places" placeholderTextColor={colors.muted} style={[text, { flex: 1, minHeight: 46, fontSize: 13 }]} />{query ? <MotionPressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setQuery('')} style={s.iconButton}><Feather name="x" size={18} color={colors.muted} /></MotionPressable> : null}</View>
        {tab === 'Local' && <View style={{ gap: 8 }}><Text style={[s.sectionTitle, text]}>{preferences.country ? `In ${preferences.country}` : 'Local opportunities'}</Text>{preferences.country ? <Text style={[s.caption, muted]}>{preferences.city ? `${preferences.city}, ${preferences.country}` : preferences.country}</Text> : <><Text style={[s.caption, muted]}>{signedIn ? 'Your account has no saved location. You can update it in Settings.' : 'Sign in to see opportunities near you.'}</Text><MotionPressable accessibilityRole="button" onPress={() => signedIn ? onOpenSettings?.() : onAuthenticate('login')}><Text style={[s.factText, { color: colors.accent }]}>{signedIn ? 'Open Settings' : 'Sign in'}</Text></MotionPressable></>}</View>}
        {tab === 'Global' && <Text style={[s.caption, muted]}>International and online opportunities available from your country.</Text>}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>{['All', 'Hackathons', 'Research', 'Internships', 'Competitions'].map(value => chip(value, category === value, () => setCategory(value)))}{chip(moreFilters ? 'Less' : 'More +', moreFilters, () => setMoreFilters(value => !value))}</ScrollView>
        {moreFilters && <View style={{ gap: 12 }}><View style={s.wrap}>{opportunityCategories.filter(value => !['Hackathons', 'Research', 'Internships', 'Competitions'].includes(value)).map(value => chip(value, category === value, () => setCategory(value)))}</View><Text style={[s.label, text]}>Major</Text><View style={s.wrap}>{['All topics', ...opportunityInterests].map(value => chip(value, topic === value, () => setTopic(value)))}</View></View>}
        {topic !== 'All topics' && chip(`${topic} ×`, true, () => setTopic('All topics'))}
        <View style={[s.row, { marginTop: 16, marginBottom: 4 }]}><Text style={[s.sectionTitle, text, { flex: 1 }]}>{savedOnly ? 'Your shortlist' : tab === 'For You' ? 'Recommended for you' : `${tab} opportunities`}</Text>{chip(`Saved (${filterOpportunities(catalog, preferences, 'For You', '', 'All', true, store.saved, 'All topics', now).length})`, savedOnly, () => setSavedOnly(!savedOnly))}</View>
        {store.error ? <Text accessibilityRole="alert" style={s.error}>{store.error}</Text> : null}
        {tab === 'Local' && <View style={{ gap: 6 }}><Text accessibilityRole="header" style={[s.sectionTitle, text]}>Near you</Text><Text style={[s.caption, muted]}>Your saved city first, then verified locations within 50 km of its centre.</Text>{!results.some(item => localSection(item, preferences) === 'near') && <Text style={[s.body, muted]}>No verified nearby matches yet. Nationwide options appear below when available.</Text>}</View>}
      </View>}
      renderItem={({ item, index }) => <MotionReveal>{tab === 'Local' && localSection(item, preferences) === 'across' && (index === 0 || localSection(results[index - 1], preferences) !== 'across') && <Text accessibilityRole="header" style={[s.sectionTitle, text]}>{`Across ${preferences.country}`}</Text>}<View style={[s.card, surface]}>
        <View><MotionPressable accessibilityRole="button" accessibilityLabel={`Preview ${item.title}`} onPress={() => { setSelected(item); setLinkError(''); }}><OpportunityImage item={item} /></MotionPressable><View pointerEvents="box-none" style={s.artOverlay}><Text style={[s.categoryBadge, { backgroundColor: colors.card, color: colors.text }]}>{item.category}</Text>{bookmark(item)}</View></View>
        <MotionPressable accessibilityRole="button" accessibilityLabel={`View ${item.title}`} onPress={() => { setSelected(item); setLinkError(''); }} style={s.cardCopy}>
          <Text style={[s.cardTitle, text]}>{item.title}</Text><Text style={[s.subtitle, muted]}>{item.organizer}</Text><Text numberOfLines={2} style={[s.body, muted]}>{item.description}</Text>
          <View style={s.facts}><View style={s.meta}><Feather name={item.mode === 'online' ? 'monitor' : 'map-pin'} size={17} color={colors.muted} /><Text style={[s.factText, muted]}>{item.mode === 'online' ? 'Online' : item.mode === 'mixed' ? 'Hybrid' : 'In person'}</Text></View>{/Intermediate|Advanced|Beginner/i.test(item.eligibility) && <View style={s.meta}><Feather name="bar-chart" size={17} color={colors.muted} /><Text style={[s.factText, muted]}>{item.eligibility.match(/Intermediate|Advanced|Beginner/i)?.[0]}</Text></View>}{item.commitment && <View style={s.meta}><Feather name="clock" size={17} color={colors.muted} /><Text numberOfLines={1} style={[s.factText, muted, { flexShrink: 1 }]}>{item.commitment}</Text></View>}</View>
          <View style={s.wrap}>{item.majors.map(major => <Text key={major} style={[s.tag, { color: colors.accent, backgroundColor: colors.tint }]}>{major}</Text>)}</View>
          <View style={[s.validity, { backgroundColor: colors.tint }]}><Feather name="calendar" size={17} color={colors.accent} /><Text style={[s.factText, { color: colors.accent, fontWeight: '700', flex: 1 }]}>{opportunityValidity(item)}</Text></View><Text style={[s.caption, muted]}>{item.scope === 'local' ? `${[item.city, item.country].filter(Boolean).join(', ')} / ` : ''}{opportunityAvailability(item, now)}</Text>
        </MotionPressable>
      </View></MotionReveal>}
      ListEmptyComponent={<View style={s.center}><Feather name={savedOnly ? 'bookmark' : 'compass'} size={30} color={colors.accent} /><Text style={[s.sectionTitle, text]}>{savedOnly ? 'Build your shortlist' : tab === 'Local' ? localCount ? 'No matches for these filters' : 'No curated local listings yet' : 'No matching opportunities'}</Text><Text style={[s.body, muted, { textAlign: 'center' }]}>{savedOnly ? 'Bookmark listings to compare them later.' : tab === 'Local' ? preferences.country ? localCount ? 'Clear your filters to see local opportunities.' : `We have not added verified, active listings for ${preferences.country} yet. Your saved location is being used.` : signedIn ? 'Add your location in Settings to see local listings.' : 'Sign in to use your saved location.' : 'Clear your filters to see more opportunities.'}</Text>{button('Reset filters', () => { setQuery(''); setCategory('All'); setTopic('All topics'); setSavedOnly(false); })}{tab === 'Local' && button('Browse Global', () => { setTab('Global'); setQuery(''); setCategory('All'); setTopic('All topics'); setSavedOnly(false); })}</View>}
    />
    <Modal visible={!!selected} animationType={reduced ? 'none' : 'slide'} onRequestClose={() => setSelected(null)}><SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>{selected && <ScrollView contentContainerStyle={s.content}>
      <View style={s.row}><MotionPressable accessibilityRole="button" accessibilityLabel="Back to opportunities" onPress={() => setSelected(null)} style={s.iconButton}><Feather name="arrow-left" size={23} color={colors.text} /></MotionPressable><Text style={[s.eyebrow, { color: colors.accent }]}>OPPORTUNITY</Text>{bookmark(selected)}</View>
      <MotionReveal><View style={s.detailHero}><View style={{ flex: 1, gap: 10 }}><Text style={[s.tag, { color: colors.accent, backgroundColor: colors.tint, alignSelf: 'flex-start' }]}>{selected.category}</Text><Text accessibilityRole="header" style={[s.heroTitle, text, { marginTop: 30 }]}>{selected.title}</Text><Text style={[s.subtitle, muted]}>{selected.organizer}</Text></View><View style={{ position: 'absolute', right: 0, top: -8 }}><OpportunityArtwork category={selected.category} detail title={selected.title} /></View></View></MotionReveal>
      {opportunityImages[selected.id] && <OpportunityImage item={selected} detail />}
      <View style={[s.validity, { backgroundColor: colors.tint }]}><Feather name="calendar" size={20} color={colors.accent} /><Text style={[s.factText, { color: colors.accent, fontWeight: '800', flex: 1 }]}>{opportunityValidity(selected)}</Text></View>
      <View style={{ gap: 10 }}><Text style={[s.sectionTitle, text]}>About this opportunity</Text><Text style={[s.detailDescription, text]}>{selected.overview ?? selected.description}</Text></View>
      {!!selected.activities?.length && <View style={[s.workPanel, { backgroundColor: colors.tint }]}><Text style={[s.sectionTitle, text]}>What you’ll actually do</Text>{selected.activities.map((activity, index) => <View key={activity} style={{ flexDirection: 'row', gap: 12 }}><Text style={{ color: colors.accent, fontSize: 19, fontWeight: '800' }}>{index + 1}.</Text><Text style={[s.body, text, { flex: 1 }]}>{activity}</Text></View>)}</View>}
      {selected.deliverable && <View style={{ gap: 8 }}><Text style={[s.sectionTitle, text]}>What you’ll create or contribute</Text><Text style={[s.body, muted]}>{selected.deliverable}</Text></View>}
      <View style={[s.factStrip, { backgroundColor: colors.tint }]}>{[
        ['monitor', selected.mode === 'online' ? 'Online' : selected.mode === 'mixed' ? 'Hybrid' : 'In person'],
        ['bar-chart', selected.eligibility.match(/Intermediate|Advanced|Beginner/i)?.[0]],
        ['clock', selected.commitment], ['dollar-sign', opportunityCostLabel(selected)],
      ].filter(([, value]) => !!value).map(([icon, value]) => <View key={icon} style={s.stripItem}><Feather name={icon as keyof typeof Feather.glyphMap} size={21} color={colors.text} /><Text style={[s.factText, text, { flexShrink: 1 }]}>{value}</Text></View>)}</View>
      {[
        ['book-open', 'Relevant majors', selected.majors.join(', ')], ['users', 'Eligibility', selected.eligibility],
        ['calendar', selected.deadlineLabel ?? 'Deadline', selected.deadline ? deadlineLabel(selected.deadline) : 'No deadline published'],
        ['map-pin', 'Location', [selected.city, selected.country].filter(Boolean).join(', ') || 'International'],
        ['dollar-sign', 'Cost', selected.costDetails],
        ['calendar', 'Program dates', selected.startsAt ? `${dateLabel(selected.startsAt)} to ${dateLabel(selected.endsAt)}` : ''],
      ].filter(([, , value]) => !!value).map(([icon, label, value]) => <View key={label} style={[s.detailRow, { borderBottomColor: colors.line }]}><Feather name={icon as keyof typeof Feather.glyphMap} size={24} color={colors.text} /><View style={{ flex: 1, gap: 5 }}><Text style={[s.label, text]}>{label}</Text><Text style={[s.body, muted]}>{value}</Text></View></View>)}
      <View style={{ gap: 12 }}><Text style={[s.sectionTitle, text]}>How to join</Text>{(selected.applicationSteps ?? [selected.nextStep ?? 'Open the organizer page.']).map((step, index) => <View key={step} style={{ flexDirection: 'row', gap: 12 }}><Text style={{ color: colors.accent, fontWeight: '800', fontSize: 18 }}>{index + 1}.</Text><Text style={[s.body, text, { flex: 1 }]}>{step}</Text></View>)}</View>
      {button(selected.kind === 'directory' ? 'Browse official listings' : opportunityAvailability(selected) === 'Closed' ? 'View organizer archive' : 'Open official opportunity', () => { const url = officialOpportunityUrl(selected); if (url) openUrl(url); }, !officialOpportunityUrl(selected))}
      <Text style={[s.sectionTitle, text]}>Sources & verification</Text>
      <Text style={[s.caption, muted]}>Checked {selected.checkedAt}. {selected.source === 'majormap-aggregator' ? 'Collected from an approved source.' : 'Curated listing, not a live availability feed.'}</Text>
      {selected.verificationNote && <Text style={[s.body, muted]}>{selected.verificationNote}</Text>}
      {opportunityImages[selected.id] && <MotionPressable accessibilityRole="link" onPress={() => openUrl(opportunityImages[selected.id].sourceUrl)} style={s.sourceLink}><Text style={{ color: colors.accent }}>Image: {selected.organizer} / official program page</Text></MotionPressable>}
      {selected.sources?.map((url, index) => <MotionPressable key={url} accessibilityRole="link" onPress={() => openUrl(url)} style={s.sourceLink}><Text style={{ color: colors.accent, fontWeight: '700' }}>{index + 1}. {new URL(url).hostname}</Text></MotionPressable>)}
      {selected.socialUrl && <MotionPressable accessibilityRole="link" onPress={() => openUrl(selected.socialUrl!)} style={s.sourceLink}><Text style={{ color: colors.accent }}>{selected.socialUrl.includes('t.me/') ? 'Organizer post on Telegram' : 'Organizer updates on Instagram'}</Text></MotionPressable>}
      {linkError || store.error ? <Text accessibilityRole="alert" style={s.error}>{linkError || store.error}</Text> : null}
    </ScrollView>}</SafeAreaView></Modal>
  </View>;
}

const s = StyleSheet.create({
  validity: { flexDirection: 'row', alignItems: 'center', gap: 9, padding: 12, borderRadius: 12 },
  pageTitle: { fontSize: 38, lineHeight: 44, fontWeight: '800', letterSpacing: -1.2 }, subtitle: { fontSize: 17, lineHeight: 25 }, cardCopy: { padding: 16, gap: 10 }, artOverlay: { position: 'absolute', top: 12, left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }, categoryBadge: { paddingVertical: 8, paddingHorizontal: 13, borderRadius: 18, fontWeight: '700', fontSize: 13 }, facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginVertical: 4 }, factText: { fontSize: 14, lineHeight: 21 }, detailHero: { flexDirection: 'row', flexWrap: 'wrap', gap: 20, alignItems: 'center' }, detailDescription: { fontSize: 18, lineHeight: 28 }, workPanel: { borderRadius: 20, padding: 24, gap: 12 }, factStrip: { flexDirection: 'row', flexWrap: 'wrap', borderRadius: 18, padding: 18, gap: 22 }, stripItem: { flexDirection: 'row', gap: 10, alignItems: 'center', flexShrink: 1 },
  sourceLink: { minHeight: 44, justifyContent: 'center' },
  content: { width: '100%', maxWidth: 1000, alignSelf: 'center', padding: 24, paddingBottom: 40, gap: 20 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  eyebrow: { fontSize: 10, letterSpacing: 1.3, fontWeight: '700' },
  heroTitle: { fontSize: 36, lineHeight: 41, letterSpacing: -1.1, fontWeight: '800' },
  body: { fontSize: 16, lineHeight: 25 }, caption: { fontSize: 12, lineHeight: 18 },
  sectionTitle: { fontSize: 22, fontWeight: '800', marginBottom: 8 }, label: { fontSize: 20, fontWeight: '800' },
  formCard: { borderWidth: 1, borderRadius: 22, padding: 20 }, input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, minHeight: 48, fontSize: 14 },
  primary: { flexDirection: 'row', gap: 12, minHeight: 60, paddingHorizontal: 20, paddingVertical: 13, borderRadius: 14, backgroundColor: '#4056C6', alignItems: 'center', justifyContent: 'center' }, primaryText: { color: '#FFFFFF', fontWeight: '800', fontSize: 18 },
  chip: { borderWidth: 1, borderRadius: 20, minHeight: 42, paddingHorizontal: 13, paddingVertical: 10, justifyContent: 'center' },
  iconButton: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13, borderRadius: 13 }, search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, borderRadius: 14, borderWidth: 1 },
  tabs: { flexDirection: 'row', borderBottomWidth: 1 }, tab: { flex: 1, alignItems: 'center', paddingVertical: 14, borderBottomWidth: 2 },
  card: { borderWidth: 1, borderRadius: 20, padding: 4, overflow: 'hidden' }, categoryIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 26, lineHeight: 32, fontWeight: '800', letterSpacing: -.6 }, meta: { flexDirection: 'row', gap: 7, alignItems: 'center', flexWrap: 'wrap' }, tag: { fontSize: 13, fontWeight: '600', paddingHorizontal: 13, paddingVertical: 7, borderRadius: 20 },
  cardFooter: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, borderTopWidth: 1, paddingTop: 13 }, detailRow: { borderBottomWidth: 1, paddingVertical: 18, flexDirection: 'row', gap: 18, alignItems: 'flex-start' }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 16 }, error: { color: '#CB475F', fontSize: 13, lineHeight: 20 },
});

