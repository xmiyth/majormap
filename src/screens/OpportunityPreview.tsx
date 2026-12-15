import { ScreenIntro } from '../components/ScreenIntro';
﻿import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from '../components/Typography';
import { MotionPressable } from '../components/MotionPressable';
import { MotionReveal } from '../components/MotionReveal';
import { useTheme } from '../lib/theme';
import { demoOpportunities } from '../lib/opportunities';

const previews = [
  { item: demoOpportunities[0], label: 'Local', icon: 'code' as const, benefit: 'Build a project and practice teamwork.' },
  { item: demoOpportunities[6], label: 'Global', icon: 'globe' as const, benefit: 'Explore a subject beyond the classroom.' },
  { item: demoOpportunities[7], label: 'Online', icon: 'monitor' as const, benefit: 'Learn practical skills from anywhere.' },
];
export function OpportunityPreview({ onAuthenticate }: { onAuthenticate: (mode: 'signup' | 'login') => void }) {
  const { isDark } = useTheme();
  const c = { text: isDark ? '#F4F7FC' : '#182343', muted: isDark ? '#A7B2C7' : '#667188', card: isDark ? '#131B2D' : '#FFF', line: isDark ? '#2A3852' : '#E3E7F0', accent: isDark ? '#A9B2FF' : '#4056C6', tint: isDark ? '#202B50' : '#EEF0FF' };
  return <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
    <ScreenIntro eyebrow="BEYOND THE CLASSROOM" title="Turn interests into experiences." description="Explore events, programs and projects that help you find your direction." />
    <MotionReveal><View style={{ gap: 10 }}>{previews.map(({ item, label, icon, benefit }, index) => <View key={item.id} style={[s.card, { backgroundColor: index === 0 ? c.tint : c.card, borderColor: c.line }]}>
      <View style={s.row}><Feather name={icon} size={18} color={c.accent} /><Text style={[s.category, { color: c.accent }]}>{label} / {item.category}</Text><MotionPressable accessibilityRole="button" accessibilityLabel={`Save ${item.title}`} onPress={() => onAuthenticate('signup')} style={s.iconButton}><Feather name="bookmark" size={18} color={c.accent} /></MotionPressable></View>
      <MotionPressable accessibilityRole="button" accessibilityLabel={`Preview ${item.title}`} onPress={() => onAuthenticate('signup')} style={{ gap: 5 }}><Text style={[s.title, { color: c.text }]}>{item.title}</Text><Text style={[s.caption, { color: c.muted }]}>{benefit}</Text><View style={[s.row, { marginTop: 4 }]}><Text style={[s.meta, { color: c.muted, flex: 1 }]}>{item.city || (item.mode === 'online' ? 'Remote' : 'International')} · {item.cost === 'free' ? 'Free' : 'Paid'} · Demo</Text><Feather name="lock" size={13} color={c.muted} /></View></MotionPressable>
    </View>)}</View></MotionReveal>
    <View style={s.unlock}><Text style={[s.unlockTitle, { color: c.text }]}>More opportunities. Better matches.</Text><Text style={[s.caption, { color: c.muted, textAlign: 'center' }]}>Sign up for local and global events, personalized recommendations, and saved opportunities.</Text><MotionPressable accessibilityRole="button" onPress={() => onAuthenticate('signup')} style={s.primary}><Text style={s.primaryText}>Unlock Opportunities</Text><Feather name="arrow-right" size={18} color="#FFF" /></MotionPressable><MotionPressable accessibilityRole="button" onPress={() => onAuthenticate('login')} style={s.login}><Text style={{ color: c.accent, fontSize: 12, fontWeight: '600' }}>Already have an account? Log in</Text></MotionPressable></View>
    <Text style={[s.disclaimer, { color: c.muted }]}>Fictional previews. No active events or applications yet.</Text>
  </ScrollView>;
}
const s = StyleSheet.create({
  content: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: 24, paddingBottom: 32, gap: 16 },
  subtitle: { fontSize: 14, lineHeight: 21 }, card: { borderWidth: 1, borderRadius: 22, paddingHorizontal: 20, paddingBottom: 14, paddingTop: 6, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 }, category: { flex: 1, fontSize: 11, fontWeight: '600' }, iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 19, lineHeight: 25, fontWeight: '600', letterSpacing: -.4 }, caption: { fontSize: 12, lineHeight: 19 }, meta: { fontSize: 10, lineHeight: 16 },
  unlock: { gap: 9, paddingTop: 3 }, unlockTitle: { fontSize: 17, fontWeight: '600', textAlign: 'center' }, primary: { minHeight: 50, backgroundColor: '#4056C6', borderRadius: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 3 }, primaryText: { color: '#FFF', fontSize: 14, fontWeight: '600' }, login: { minHeight: 44, alignItems: 'center', justifyContent: 'center' }, disclaimer: { fontSize: 10, lineHeight: 15, textAlign: 'center', marginTop: -12 },
});
