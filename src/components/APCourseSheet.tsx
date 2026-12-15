import { MotionPressable } from './MotionPressable';
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, Animated, Easing, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from './Typography';
import { useTheme } from '../lib/theme';
import { demandLevels, resolveAPCourses } from '../data/apCourses';

export type APCourseSheetHandle = { close: () => void };
export const APCourseSheet = forwardRef<APCourseSheetHandle, { label: string; onClose: () => void }>(function APCourseSheet({ label, onClose }, ref) {
  const { isDark } = useTheme();
  const options = resolveAPCourses(label);
  const [index, setIndex] = useState(0);
  const course = options[index];
  const progress = useRef(new Animated.Value(0)).current;
  const variant = useRef(new Animated.Value(1)).current;
  const reducedMotion = useRef(true);
  const closing = useRef(false);
  const sheet = useRef<View>(null);
  const scroll = useRef<ScrollView>(null);
  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    Animated.timing(progress, { toValue: 0, duration: reducedMotion.current ? 0 : 180, easing: Easing.in(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start(({ finished }) => { if (finished) onClose(); });
  }, [onClose, progress]);
  useImperativeHandle(ref, () => ({ close }), [close]);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().catch(() => true).then(reduce => {
      if (!alive || closing.current) return;
      reducedMotion.current = reduce;
      Animated.timing(progress, { toValue: 1, duration: reduce ? 0 : 280, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', reduce => { reducedMotion.current = reduce; });
    return () => { alive = false; subscription.remove(); progress.stopAnimation(); variant.stopAnimation(); };
  }, [progress, variant]);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const previous = document.activeElement as HTMLElement | null;
    const root = sheet.current as unknown as HTMLElement | null;
    const focusables = () => Array.from(root?.querySelectorAll<HTMLElement>('button, [tabindex="0"], a[href]') ?? []);
    focusables()[0]?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
      if (event.key === 'Tab') {
        const nodes = focusables();
        const first = nodes[0], last = nodes[nodes.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', keydown, true);
    return () => { document.removeEventListener('keydown', keydown, true); previous?.focus(); };
  }, [close]);
  const text = { color: isDark ? '#F1F0E9' : '#263250' };
  const muted = { color: isDark ? '#AFB8CF' : '#69758B' };
  const accent = isDark ? '#B4BFFF' : '#4056C6';
  const rule = { borderColor: isDark ? '#35405C' : '#DDE2EF' };
  return <View style={s.overlay} accessibilityViewIsModal onAccessibilityEscape={close}>
    <Animated.View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#080D18', opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0, .5] }) }]} />
    <Pressable style={StyleSheet.absoluteFillObject} accessibilityRole="button" accessibilityLabel="Dismiss AP course details" onPress={close} />
    <Animated.View style={[s.sheet, { backgroundColor: isDark ? '#191E30' : '#FAFBFF', opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }] }]}>
      <View ref={sheet} style={s.inner} accessibilityViewIsModal>
        <View style={[s.handle, { backgroundColor: isDark ? '#43516C' : '#DCE2F2' }]} />
        <View style={s.top}><MotionPressable accessibilityRole="button" accessibilityLabel="Close AP course details" onPress={close} style={s.close}><Feather name="x" size={22} color={accent} /></MotionPressable></View>
        <ScrollView ref={scroll} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
          {options.length > 1 && <View style={[s.options, rule]}>{options.map((option, i) => <MotionPressable key={option.id} accessibilityRole="button" accessibilityState={{ selected: index === i }} onPress={() => { if (i === index) return; variant.stopAnimation(); variant.setValue(reducedMotion.current ? 1 : 0); setIndex(i); scroll.current?.scrollTo({ y: 0, animated: false }); if (!reducedMotion.current) Animated.timing(variant, { toValue: 1, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web', isInteraction: false }).start(); }} style={[s.option, { backgroundColor: index === i ? (isDark ? '#303B60' : '#E3E8FC') : 'transparent' }]}><Text style={[s.optionText, index === i ? text : muted]}>{option.title.replace('AP ', '')}</Text></MotionPressable>)}</View>}
          <Animated.View style={{ opacity: variant.interpolate({ inputRange: [0, 1], outputRange: [.3, 1] }), transform: [{ translateY: variant.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>
          <Text accessibilityRole="header" style={[s.title, text]}>{course?.title ?? label}</Text>
          <Text style={[s.body, muted]}>{course?.summary ?? 'Course details are not available yet. Check the official AP course directory for guidance.'}</Text>
          {course && <>
            <View style={[s.demandPanel, rule, { backgroundColor: isDark ? '#232B42' : '#EEF1FA' }]}>
              <View style={s.profileHeading}><Text accessibilityRole="header" style={[s.heading, text]}>The commitment</Text></View>
              <View style={s.ratings}>{(['difficulty', 'workload', 'math'] as const).map(metric => {
                const grade = course.ratings[metric];
                const level = demandLevels[grade];
                const filled = { C: 1, B: 2, A: 3, 'A+': 4 }[grade];
                const name = metric === 'math' ? 'Math demand' : metric === 'workload' ? 'Workload' : 'Difficulty';
                return <View key={metric} style={s.rating} accessibilityLabel={`${name}: ${level.label}, ${filled} of 4`}>
                  <View style={s.ratingLabels}><Text style={[s.metric, muted]}>{name}</Text><Text style={[s.level, text]}>{level.label}</Text></View>
                  <View style={s.meter}>{[0, 1, 2, 3].map(step => <View key={step} style={[s.segment, { backgroundColor: step < filled ? accent : isDark ? '#3C4762' : '#D8DEEF' }]} />)}</View>
                </View>;
              })}</View>
              <Text style={[s.reason, text]}>{course.reason}</Text>
              <Text style={[s.small, muted]}>MajorMap estimates, not College Board ratings.</Text>
            </View>
            <View style={[s.section, rule]}>
              <View style={s.sectionHeading}><Text style={[s.sectionIndex, { color: accent }]}>01</Text><Text accessibilityRole="header" style={[s.heading, text]}>What you'll explore</Text></View>
              {course.topics.map((topic, i) => <View key={topic} style={[s.topic, i > 0 && { borderTopWidth: 1 }, rule]}><Text style={[s.topicNumber, muted]}>{String(i + 1).padStart(2, '0')}</Text><Text style={[s.topicText, text]}>{topic}</Text><Feather name="arrow-up-right" size={15} color={accent} /></View>)}
            </View>
            <View style={[s.section, rule]}>
              <View style={s.sectionHeading}><Text style={[s.sectionIndex, { color: accent }]}>02</Text><Text accessibilityRole="header" style={[s.heading, text]}>Before you take it</Text></View>
              <Text style={[s.body, text]}>{course.preparation}</Text>
              <Text style={[s.small, muted]}>Recommended by College Board. Check your school's enrollment rules.</Text>
            </View>
          </>}
          </Animated.View>
          {(label === 'AP Art and Design' || label === 'AP Studio Art') && <Text style={[s.small, muted]}>Showing the 2-D option. AP Art and Design also offers 3-D Art and Design and Drawing.</Text>}
          <MotionPressable accessibilityRole="link" onPress={() => { void Linking.openURL(course?.source ?? 'https://apstudents.collegeboard.org/courses').catch(() => Alert.alert('Could not open the guide', 'Please try again when your browser is available.')); }} style={[s.source, rule]}><Text style={[s.sourceText, { color: accent }]}>View official College Board guide</Text><Feather name="external-link" size={16} color={accent} /></MotionPressable>

        </ScrollView>
      </View>
    </Animated.View>
  </View>;
});
const s = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end', alignItems: 'center', zIndex: 100 },
  sheet: { width: '100%', maxWidth: 620, maxHeight: '88%', borderTopLeftRadius: 20, borderTopRightRadius: 20, overflow: 'hidden' },
  inner: { flexShrink: 1 },
  handle: { width: 30, height: 3, borderRadius: 2, alignSelf: 'center', marginTop: 10 },
  top: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', paddingLeft: 24, paddingRight: 12, paddingTop: 6, paddingBottom: 12 },
  eyebrow: { fontSize: 10, fontWeight: '600', letterSpacing: 1.8 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 24, paddingBottom: 40 },
  title: { fontSize: 34, lineHeight: 40, fontWeight: '600', letterSpacing: -1.1, marginBottom: 14 },
  body: { fontSize: 15, lineHeight: 24, flexShrink: 1 },
  small: { fontSize: 12, lineHeight: 19, marginTop: 10 },
  titleAccent: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  courseLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  labelDot: { width: 6, height: 6, borderRadius: 3 },
  demandPanel: { borderWidth: 1, borderRadius: 8, padding: 20, marginTop: 28, marginBottom: 28 },
  profileHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 18 },
  profileLabel: { fontSize: 9, fontWeight: '600', letterSpacing: 1.2 },
  ratings: { gap: 16 },
  rating: { gap: 7 },
  ratingLabels: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  meter: { flexDirection: 'row', gap: 4 },
  segment: { flex: 1, height: 4, borderRadius: 1 },
  metric: { fontSize: 12, lineHeight: 18 },
  level: { fontSize: 12, fontWeight: '600', lineHeight: 18 },
  reason: { fontSize: 14, lineHeight: 22, marginTop: 22 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  sectionIndex: { fontSize: 11, fontWeight: '600', letterSpacing: 1 },
  section: { borderTopWidth: 1, paddingTop: 22, paddingBottom: 26, gap: 12 },
  heading: { fontSize: 17, fontWeight: '600', lineHeight: 24, marginBottom: 2 },
  topic: { flexDirection: 'row', gap: 16, alignItems: 'center', paddingVertical: 14 },
  topicText: { flex: 1, fontSize: 16, lineHeight: 23, fontWeight: '500' },
  topicNumber: { fontSize: 12, lineHeight: 24, width: 22 },
  source: { borderTopWidth: 1, minHeight: 58, paddingTop: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  sourceText: { fontSize: 14, lineHeight: 22, fontWeight: '500', flexShrink: 1 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 4, marginBottom: 24 },
  option: { minHeight: 44, justifyContent: 'center', borderRadius: 5, paddingHorizontal: 12, paddingVertical: 10 },
  optionText: { fontSize: 13, lineHeight: 20, fontWeight: '500' },
});
