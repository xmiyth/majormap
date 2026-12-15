import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text, TextInput } from './Typography';
import { MotionPressable } from './MotionPressable';
import { useTheme } from '../lib/theme';
import { countries, countryForName, countryOnly, matchingLocations } from '../lib/locations';

type Props = { country: string; city: string; onChange: (value: { country: string; city: string }) => void; light?: boolean };
export function LocationPicker({ country, city, onChange, light = false }: Props) {
  const { isDark } = useTheme();
  const dark = isDark && !light;
  const c = { text: dark ? '#F4F7FC' : '#34415E', muted: dark ? '#A7B2C7' : '#667188', line: dark ? '#2A3852' : '#E1E5EE', bg: dark ? '#131B2D' : '#FCFCFE', accent: dark ? '#A9B2FF' : '#4056C6' };
  const [open, setOpen] = useState<'Country' | 'City' | null>(null);
  const [query, setQuery] = useState('');
  const entry = countryForName(country);
  const results = useMemo(() => matchingLocations(open === 'Country' ? countries.map(item => item.name) : entry?.cities ?? [], query), [open, entry, query]);
  const begin = (field: 'Country' | 'City') => { setQuery(''); setOpen(field); };
  const choose = (value: string) => {
    onChange(open === 'Country' ? { country: value, city: '' } : { country, city: value });
    setOpen(null); setQuery('');
  };
  return <View style={{ gap: 8, marginBottom: 14 }}>{(['Country', 'City'] as const).map(field => <View key={field}>
    <Text style={[s.label, { color: c.text }]}>{field}</Text>
    <MotionPressable accessibilityRole="button" accessibilityLabel={`Choose ${field.toLowerCase()}`} accessibilityState={{ disabled: field === 'City' && !entry, expanded: open === field }} disabled={field === 'City' && !entry} onPress={() => open === field ? setOpen(null) : begin(field)} style={[s.field, { backgroundColor: c.bg, borderColor: c.line, opacity: field === 'City' && !entry ? .55 : 1 }]}><Text style={{ flex: 1, color: c.text, fontSize: 14 }}>{field === 'Country' ? country || 'Select a country' : city === countryOnly ? 'Country only' : city || (entry ? 'Select a city' : 'Choose a country first')}</Text><Feather name={open === field ? 'chevron-up' : 'chevron-down'} size={17} color={c.muted} /></MotionPressable>
    {open === field && <View style={[s.panel, { borderColor: c.line, backgroundColor: c.bg }]}>
      <TextInput autoFocus accessibilityLabel={`Search ${field.toLowerCase()}`} value={query} onChangeText={setQuery} placeholder={`Search ${field === 'Country' ? 'countries' : 'cities'}`} placeholderTextColor={c.muted} autoCorrect={false} style={[s.search, { color: c.text, borderBottomColor: c.line }]} />
      <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={{ maxHeight: 220 }}>{results.slice(0, 40).map(value => <MotionPressable key={value} accessibilityRole="button" accessibilityLabel={`Select ${field.toLowerCase()} ${value}`} onPress={() => choose(value)} style={[s.option, { borderBottomColor: c.line }]}><Text style={{ color: c.text, fontSize: 14 }}>{value}</Text></MotionPressable>)}
        {!results.length && <Text style={[s.hint, { color: c.muted }]}>No matches. Try a different spelling.</Text>}
      </ScrollView>
      {results.length > 40 && <Text style={[s.hint, { color: c.muted }]}>Showing 40 of {results.length}. Type to narrow the list.</Text>}
      {field === 'City' && query.trim().length >= 2 && query.trim().length <= 100 && !/[\u0000-\u001f<>]/.test(query) && !entry?.cities.includes(query.trim()) && <MotionPressable accessibilityRole="button" accessibilityLabel={`Use city ${query.trim()}`} onPress={() => choose(query.trim())} style={s.option}><Text style={{ color: c.accent, fontSize: 14, fontWeight: '700' }}>Use {query.trim()}</Text></MotionPressable>}
      {field === 'City' && <MotionPressable accessibilityRole="button" onPress={() => choose(countryOnly)} style={s.option}><Text style={{ color: c.accent, fontSize: 12 }}>City not listed? Use country only</Text></MotionPressable>}
    </View>}
  </View>)}<Text style={[s.hint, { color: c.muted }]}>Choose a country, then select or type your city.</Text></View>;
}
const s = StyleSheet.create({
  label: { fontSize: 12, fontWeight: '600', marginTop: 8, marginBottom: 7 }, field: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  panel: { marginTop: 6, borderWidth: 1, borderRadius: 12, overflow: 'hidden' }, search: { padding: 13, minHeight: 48, borderBottomWidth: 1, fontSize: 14 }, option: { minHeight: 44, paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth }, hint: { paddingHorizontal: 4, paddingVertical: 7, fontSize: 11, lineHeight: 16 },
});
