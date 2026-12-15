import { matchLabel } from '../lib/matchLabel';
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Text, TextInput } from './Typography';
import { MotionPressable } from './MotionPressable';
import { useTheme } from '../lib/theme';
import { Answers, dimensions } from '../lib/matching';
import { DetailPreferences, detailMatch, emptyDetailPreferences, parseDetailPreferences } from '../lib/majorDetailModel';
import { Major } from '../types';

export function MajorMatchSection({ major, answers, interests = [], owner = 'guest', onAssessment, onMatchChange }: { major: Major; answers?: Answers; interests?: string[]; owner?: string; onAssessment?: () => void; onMatchChange?: (majorId: string, score: number | null, complete: boolean) => void }) {
  const { isDark } = useTheme();
  const [preferences, setPreferences] = useState<DetailPreferences>(emptyDetailPreferences);
  const [draft, setDraft] = useState<DetailPreferences>(emptyDetailPreferences);
  const [showMethod, setShowMethod] = useState(false);
  const [otherStrengths, setOtherStrengths] = useState('');
  const [editing, setEditing] = useState(false);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const currentOwner = useRef(owner); currentOwner.current = owner;
  const key = `majormap.detail-preferences.v1:${owner}`;
  useEffect(() => {
    let alive = true; setReady(false); setSaving(false); setEditing(false); setError(''); setPreferences(emptyDetailPreferences);
    AsyncStorage.getItem(key).then(raw => { if (alive) { setPreferences(parseDetailPreferences(raw)); setReady(true); } }).catch(() => { if (alive) setError('Could not load your preferences. Retry before editing.'); });
    return () => { alive = false; };
  }, [key, revision]);
  const match = detailMatch(major, answers, preferences, interests);
  useEffect(() => { onMatchChange?.(major.id, ready ? match.score : null, ready && match.complete); }, [major.id, ready, match.score, match.complete, onMatchChange]);
  const ink = { color: isDark ? '#F4F7FC' : '#26334D' }, muted = { color: isDark ? '#A7B2C7' : '#6B768B' };
  const accent = { color: isDark ? '#B5BFFF' : '#4056C6' };
  async function save() {
    if (!ready || saving) return;
    setSaving(true); setError(''); const requestedOwner = owner;
    try { await AsyncStorage.setItem(key, JSON.stringify({ ...draft, strengths: [...new Set([...draft.strengths, ...otherStrengths.split(',').map(x => x.trim()).filter(Boolean)])] })); if (currentOwner.current === requestedOwner) { setPreferences({ ...draft, strengths: [...new Set([...draft.strengths, ...otherStrengths.split(',').map(x => x.trim()).filter(Boolean)])] }); setEditing(false); } }
    catch { if (currentOwner.current === requestedOwner) setError('Could not save preferences. Try again.'); }
    finally { if (currentOwner.current === requestedOwner) setSaving(false); }
  }
  function toggle(field: keyof DetailPreferences, value: string) { setDraft(previous => ({ ...previous, [field]: previous[field].includes(value) ? previous[field].filter(x => x !== value) : [...previous[field], value] })); }
  function choices(field: keyof DetailPreferences, options: [string, string][]) { return <View style={s.choices}>{options.map(([value, label]) => <MotionPressable key={value} accessibilityRole="checkbox" accessibilityState={{ checked: draft[field].includes(value) }} onPress={() => toggle(field, value)} style={[s.choice, { borderColor: isDark ? '#34415A' : '#DCE2EF' }, draft[field].includes(value) && { borderColor: '#6A7DD4', backgroundColor: isDark ? '#202C49' : '#EFF2FF' }]}><Text style={[s.small, ink]}>{label}</Text></MotionPressable>)}</View>; }
  return <View style={s.container}>
    {ready && match.score != null ? <View style={s.summary}><View style={{ flex: 1, minWidth: 150 }}><Text style={[s.label, ink]}>{matchLabel(match.score)}</Text><Text style={[s.small, muted]}>{match.complete ? 'Based on your assessment and profile choices.' : 'Based on available answers. Add profile details to refine it.'}</Text></View></View> : <Text style={[s.body, muted]}>{ready ? 'Complete your profile and assessment to see how this major fits you.' : 'Loading your preferences...'}</Text>}
    {ready && <View style={s.breakdown}>{match.breakdown.map(row => <View key={row.label} style={s.metric}><View style={s.metricTop}><Text style={[s.small, ink, { flex: 1 }]}>{row.label}</Text><Text style={[s.small, muted, { minWidth: 60, textAlign: 'right' }]}>{row.score == null ? 'Not added' : `${row.score}/100`}</Text></View><View accessibilityLabel={`${row.label}: ${row.score == null ? 'not added' : row.score + ' out of 100'}`} style={[s.track, { backgroundColor: isDark ? '#29354C' : '#E9EDF5' }]}>{row.score != null && <View style={[s.fill, { width: `${row.score}%` }]} />}</View></View>)}</View>}
    {ready && match.assessment?.reasons.slice(0, 2).map(reason => <Text key={reason} style={[s.small, muted]}>{reason}</Text>)}
    {ready && match.profileInterest && <Text style={[s.small, muted]}>This field also appears in your saved profile interests.</Text>}
    <View style={s.actions}>{onAssessment && <MotionPressable accessibilityRole="button" onPress={onAssessment} style={s.link}><Text style={[s.linkText, accent]}>{answers ? 'Review assessment' : 'Take assessment'}</Text></MotionPressable>}{ready && <MotionPressable accessibilityRole="button" onPress={() => { setDraft(preferences); setOtherStrengths(''); setEditing(!editing); }} style={s.link}><Text style={[s.linkText, accent]}>{editing ? 'Cancel editing' : match.complete ? 'Edit match profile' : 'Complete your profile'}</Text></MotionPressable>}</View>
    {editing && <View style={[s.editor, { borderColor: isDark ? '#34415A' : '#DCE2EF' }]}>
      <Text style={[s.label, ink]}>Strengths you recognize in yourself</Text>
      {choices('strengths', [...new Set([...major.skills, ...draft.strengths])].map(value => [value, value]))}
      <Text style={[s.small, muted]}>Other strengths (comma-separated)</Text><TextInput accessibilityLabel="Other strengths" style={[s.input, ink, { borderColor: isDark ? '#34415A' : '#DCE2EF' }]} value={otherStrengths} onChangeText={setOtherStrengths} />
      <Text style={[s.label, ink]}>Academic activities you prefer</Text>{choices('academics', dimensions.map(([id, label]) => [id, label]))}
      <Text style={[s.label, ink]}>Careers you want to explore</Text>{choices('careers', [...new Set([...major.careers, ...draft.careers])].map(value => [value, value]))}
      <Text style={[s.small, muted]}>Saved on this device for your account. Leaving a category empty keeps it unmeasured.</Text>
      <MotionPressable accessibilityRole="button" disabled={saving} onPress={() => void save()} style={s.save}><Text style={{ color: '#FFFFFF', fontWeight: '600' }}>{saving ? 'Saving...' : 'Save match profile'}</Text></MotionPressable>
    </View>}
    {!!error && <View><Text accessibilityRole="alert" style={{ color: '#BA425B' }}>{error}</Text>{!ready && <MotionPressable accessibilityRole="button" onPress={() => setRevision(x => x + 1)} style={s.link}><Text style={accent}>Retry</Text></MotionPressable>}</View>}
    {ready && <MotionPressable accessibilityRole="button" accessibilityState={{ expanded: showMethod }} onPress={() => setShowMethod(!showMethod)} style={s.link}><Text style={[s.small, accent]}>How is this calculated?</Text></MotionPressable>}
    {ready && showMethod && <Text style={[s.method, muted]}>How it works: interests 50%, strengths 20%, academic preferences 15%, career goals 15%. Missing categories are excluded and remaining weights rescaled. Strengths and goals use exact overlaps; academic preferences use this field's activity profile. This is guidance, not an admission or success prediction.</Text>}
  </View>;
}
const s = StyleSheet.create({ container: { gap: 10 }, summary: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 20 }, score: { fontSize: 44, fontWeight: '700', letterSpacing: -1 }, outOf: { fontSize: 15 }, label: { fontSize: 15, fontWeight: '600', lineHeight: 22 }, body: { fontSize: 15, lineHeight: 24 }, small: { fontSize: 12, lineHeight: 19 }, breakdown: { flexDirection: 'row', flexWrap: 'wrap', gap: 18, marginVertical: 8 }, metric: { flexBasis: '43%', flexGrow: 1, minWidth: 130 }, metricTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 7 }, track: { height: 5, borderRadius: 3, overflow: 'hidden' }, fill: { height: 5, backgroundColor: '#6A7DD4' }, actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 }, link: { minHeight: 44, justifyContent: 'center' }, linkText: { fontSize: 13, fontWeight: '600' }, method: { fontSize: 11, lineHeight: 17 }, editor: { borderTopWidth: 1, paddingTop: 18, gap: 12 }, choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, choice: { borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, minHeight: 44, justifyContent: 'center' }, input: { borderWidth: 1, borderRadius: 8, padding: 10, minHeight: 44 }, save: { backgroundColor: '#4056C6', alignSelf: 'flex-start', borderRadius: 10, padding: 13 } });
