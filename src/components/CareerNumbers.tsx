import React from 'react';
import { View } from 'react-native';
import { Text } from './Typography';
import { useTheme } from '../lib/theme';

export function CareerNumbers({ pay, outlook, occupation }: { pay: string; outlook: string; occupation: string }) {
  const { isDark } = useTheme();
  const ink = { color: isDark ? '#F4F7FC' : '#182343' };
  const muted = { color: isDark ? '#B0BDD0' : '#627089' };
  const salary = Number(pay.replace(/[^0-9.]/g, ''));
  const baseline = 50980;
  const scale = Math.max(salary, baseline);
  return <View style={{ gap: 16, paddingVertical: 4 }}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20 }}>
      <View style={{ flexGrow: 1, minWidth: 150 }}><Text style={[muted, { fontSize: 14, fontWeight: '600' }]}>Median annual salary</Text><Text style={[ink, { fontSize: 38, lineHeight: 46, fontWeight: '800', letterSpacing: -1 }]}>{pay}</Text><Text style={muted}>USD / US / May 2025</Text></View>
      <View style={{ flexGrow: 1, minWidth: 120 }}><Text style={[muted, { fontSize: 14, fontWeight: '600' }]}>Job outlook</Text><Text style={[ink, { fontSize: 34, lineHeight: 46, fontWeight: '800' }]}>{outlook.split(' ')[0]}</Text><Text style={muted}>Employment / 2025–35</Text></View>
    </View>
    <Text style={[muted, { fontSize: 12, lineHeight: 18 }]}>{occupation}{outlook.includes('combined') ? ' · Outlook includes developers, QA analysts and testers.' : ''} · Not starting pay.</Text>
    <View style={{ gap: 12 }} accessibilityLabel={`US median pay: ${occupation} ${pay}; all occupations $50,980. May 2025.`}>
      {[[occupation, salary], ['All US occupations', baseline]].map(([label, value], i) => <View key={String(label)} style={{ gap: 5 }}>
        <Text style={[muted, { fontSize: 12 }]}>{label} · ${Number(value).toLocaleString('en-US')}</Text>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: isDark ? '#26344B' : '#E9EDF5' }}><View style={{ height: 8, borderRadius: 4, width: `${Number(value) / scale * 100}%`, backgroundColor: i ? '#9CAAC5' : '#5269DF' }} /></View>
      </View>)}
    </View>
  </View>;
}
