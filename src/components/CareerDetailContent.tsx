import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { CareerNumbers } from './CareerNumbers';
import { MotionPressable } from './MotionPressable';
import { useTheme } from '../lib/theme';
import { careerDetail } from '../data/careerDetails';

export function CareerDetailContent({ career, onSource }: { career: ReturnType<typeof careerDetail>; onSource: () => void }) {
  const { isDark } = useTheme();
  const ink = { color: isDark ? '#F4F7FC' : '#13203D' };
  const muted = { color: isDark ? '#BAC5DB' : '#54627B' };
  const line = { borderColor: isDark ? '#293750' : '#E3E8F1' };
  const accent = { color: isDark ? '#A9B9FF' : '#3153C5' };
  return <View style={s.page}>
    <Text accessibilityRole="header" style={[s.title, ink]}>{career.title}</Text>
    {career.verified ? <CareerNumbers pay={career.verified.pay} outlook={career.verified.outlook} occupation={career.verified.occupation} /> : <View style={[s.unavailable, line]}><Text style={[s.label, muted]}>Annual salary</Text><Text style={[s.heading, ink]}>Not yet verified</Text></View>}
    <View style={[s.section, line]}>
      <Text accessibilityRole="header" style={[s.heading, ink]}>Entry requirements</Text>
      <Text style={[s.requirements, ink]}>{career.qualifications}</Text>
    </View>
    <View style={[s.section, line]}>
      <Text accessibilityRole="header" style={[s.heading, ink]}>What you do</Text>
      <Text style={[s.body, muted]}>{career.duties}</Text>
    </View>
    <View style={[s.section, line]}>
      <Text accessibilityRole="header" style={[s.heading, ink]}>Career progression</Text>
      <View style={[s.progression, { borderLeftColor: isDark ? '#A9B9FF' : '#3153C5' }]}><Text style={[s.body, ink]}>{career.progression}</Text></View>
    </View>
    <View style={[s.section, line]}>
      <Text accessibilityRole="header" style={[s.heading, ink]}>Key skills</Text>
      <View style={s.skills}>{career.skills.map(skill => <View key={skill} style={[s.skill, line]}><Text style={[s.skillName, ink]}>{skill}</Text></View>)}</View>
    </View>
    <View style={[s.example, { backgroundColor: isDark ? '#15213A' : '#F0F3FA' }]}>
      <Text accessibilityRole="header" style={[s.heading, ink]}>Example task</Text>
      <Text style={[s.body, muted]}>{career.workSample}</Text>
    </View>
    {career.verified && <MotionPressable accessibilityRole="link" onPress={onSource} style={s.source}><Text style={[s.label, accent]}>View salary & outlook source</Text></MotionPressable>}
  </View>;
}
const s = StyleSheet.create({
  page: { gap: 20 },
  title: { fontSize: 36, lineHeight: 41, letterSpacing: -1, fontWeight: '800' },
  section: { borderTopWidth: 1, paddingTop: 20, gap: 10 },
  heading: { fontSize: 23, lineHeight: 29, fontWeight: '800', letterSpacing: -.4 },
  label: { fontSize: 14, lineHeight: 21, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 25 },
  requirements: { fontSize: 18, lineHeight: 27, fontWeight: '600' },
  progression: { borderLeftWidth: 3, paddingLeft: 14 },
  skills: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 },
  skill: { flexBasis: '44%', flexGrow: 1, paddingVertical: 12, borderBottomWidth: 1 },
  skillName: { fontSize: 17, lineHeight: 24, fontWeight: '700' },
  example: { padding: 18, borderRadius: 12, gap: 10 },
  unavailable: { borderTopWidth: 1, paddingTop: 16, gap: 4 },
  source: { minHeight: 44, justifyContent: 'center' },
});
