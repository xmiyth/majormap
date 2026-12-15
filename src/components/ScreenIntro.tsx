import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { useTheme } from '../lib/theme';

export function ScreenIntro({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  const { isDark } = useTheme();
  return <View style={s.block}>
    <Text style={[s.eyebrow, { color: isDark ? '#A9B2FF' : '#4056C6' }]}>{eyebrow}</Text>
    <Text accessibilityRole="header" style={[s.title, { color: isDark ? '#F4F7FC' : '#182343' }]}>{title}</Text>
    <Text style={[s.description, { color: isDark ? '#A7B2C7' : '#667188' }]}>{description}</Text>
  </View>;
}
const s = StyleSheet.create({
  block: { gap: 8, paddingTop: 6, marginBottom: 24 },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 1.7, textTransform: 'uppercase' },
  title: { fontSize: 34, lineHeight: 41, fontWeight: '700', letterSpacing: -.9 },
  description: { fontSize: 14, lineHeight: 22, maxWidth: 490 },
});
