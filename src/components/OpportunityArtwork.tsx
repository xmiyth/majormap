import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';

// Decorative editorial illustrations; no third-party images or tracking requests.
export function OpportunityArtwork({ category, detail = false, title = "" }: { category: string; detail?: boolean; title?: string }) {
  const community = category === 'Volunteering';
  const science = category === 'Research';
  const learning = ['Courses', 'Scholarships', 'Workshops', 'Summer programs'].includes(category);
  const color = community ? '#DDF0E8' : science ? '#DEE5FF' : learning ? '#F6EACD' : '#DCEBFA';
  if (detail) return <View accessible={false} style={{ width: 68, height: 68, borderRadius: 24, backgroundColor: /cyber|security/i.test(title) ? '#E5EDFF' : color, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-6deg' }] }}><Feather name={/cyber|security/i.test(title) ? 'shield' : community ? 'users' : science ? 'globe' : learning ? 'book-open' : 'briefcase'} size={38} color="#233E75" /></View>;
  return <View accessible={false} importantForAccessibility="no-hide-descendants" style={[s.scene, { backgroundColor: color }]}>
    <View style={s.orbit} /><View style={s.horizon} />
    <View style={[s.paper, { transform: [{ rotate: '-9deg' }], left: '23%', top: 28 }]}><View style={s.rule} /><View style={[s.rule, { width: 38 }]} /><View style={[s.rule, { width: 52 }]} /></View>
    <View style={s.focus}><Feather name={community ? 'users' : science ? 'globe' : learning ? 'book-open' : 'terminal'} size={44} color="#233E75" /></View>
    <View style={s.star}><Feather name={community ? 'heart' : 'star'} size={22} color="#876324" /></View>
    <View style={s.dot} />
  </View>;
}
const s = StyleSheet.create({ scene: { height: 132, borderRadius: 14, overflow: 'hidden', width: '100%' }, orbit: { position: 'absolute', width: 230, height: 230, borderWidth: 1, borderColor: '#FFFFFF99', borderRadius: 115, right: -35, top: -85 }, horizon: { position: 'absolute', bottom: -30, left: -15, right: -15, height: 60, backgroundColor: '#FFFFFF55', transform: [{ rotate: '-5deg' }] }, paper: { width: 80, height: 91, padding: 15, backgroundColor: '#FFFFFFAA', borderRadius: 8, position: 'absolute', gap: 9 }, rule: { width: 48, height: 4, borderRadius: 2, backgroundColor: '#738DB84D' }, focus: { position: 'absolute', left: '45%', top: 24, width: 86, height: 86, borderRadius: 22, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '6deg' }] }, star: { position: 'absolute', right: '15%', top: 17, backgroundColor: '#FFDB86', padding: 9, borderRadius: 24 }, dot: { position: 'absolute', left: '14%', top: 21, width: 10, height: 10, borderRadius: 5, backgroundColor: '#6385C2' } });
