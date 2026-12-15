import { matchLabel } from '../lib/matchLabel';
import React, { useEffect, useRef } from 'react';
import { Animated, AppState, Easing, Platform, StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { useTheme } from '../lib/theme';
import { useReducedMotion } from '../lib/useReducedMotion';

const segments = Array.from({ length: 100 }, (_, index) => index);
export function MatchRing({ score, complete, active = true }: { score: number | null; complete: boolean; active?: boolean }) {
  const { isDark } = useTheme();
  const reduced = useReducedMotion();
  const fill = useRef(new Animated.Value(0)).current;
  const orbit = useRef(new Animated.Value(0)).current;
  const breath = useRef(new Animated.Value(0)).current;
  const entered = useRef(false);
  const value = score == null ? null : Math.max(0, Math.min(100, score));
  useEffect(() => {
    fill.stopAnimation();
    if (reduced || !active) { fill.setValue(value ?? 0); return; }
    if (!entered.current) { fill.setValue(0); entered.current = true; }
    const entrance = Animated.timing(fill, { toValue: value ?? 0, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web', isInteraction: false });
    entrance.start(); return () => entrance.stop();
  }, [value, reduced, active, fill]);
  useEffect(() => {
    const motion = { useNativeDriver: Platform.OS !== 'web', isInteraction: false };
    let rotation: Animated.CompositeAnimation | undefined, breathing: Animated.CompositeAnimation | undefined;
    const stop = () => { rotation?.stop(); breathing?.stop(); orbit.setValue(0); breath.setValue(0); };
    const start = () => {
      stop();
      if (reduced || !active || (AppState?.currentState && AppState.currentState !== 'active')) return;
      rotation = Animated.loop(Animated.timing(orbit, { toValue: 1, duration: 18000, easing: Easing.linear, ...motion }));
      breathing = Animated.loop(Animated.sequence([Animated.timing(breath, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.sin), ...motion }), Animated.timing(breath, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.sin), ...motion })]));
      rotation.start(); breathing.start();
    };
    start();
    const subscription = AppState?.addEventListener('change', state => state === 'active' ? start() : stop());
    return () => { stop(); subscription?.remove(); };
  }, [reduced, active, orbit, breath]);
  const accent = isDark ? '#9BAAFF' : '#4868EF';
  return <View accessible accessibilityRole="image" accessibilityLabel={value == null ? 'Match not measured. Complete your profile and assessment.' : `${value} out of 100. ${matchLabel(value)}.${complete ? '' : ' Based on available profile data.'}`} style={s.root}>
    <Animated.View pointerEvents="none" style={[s.halo, { borderColor: accent, opacity: breath.interpolate({ inputRange: [0, 1], outputRange: [.035, .1] }), transform: [{ scale: breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.045] }) }] }]} />
    <View pointerEvents="none" style={[s.track, { borderColor: isDark ? '#293650' : '#EAF0FA' }]} />
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={s.arc}>
      {segments.map(index => <Animated.View key={index} style={[s.segmentAnchor, { transform: [{ rotate: `${index * 3.6}deg` }], opacity: fill.interpolate({ inputRange: [index, index + 1], outputRange: [0, 1], extrapolate: 'clamp' }) }]}><View style={[s.segment, { backgroundColor: accent }]} /></Animated.View>)}
    </View>
    {!reduced && active && <Animated.View pointerEvents="none" style={[s.arc, { transform: [{ rotate: orbit.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}><View style={[s.light, { backgroundColor: isDark ? '#D8E0FF' : '#7D96FF', shadowColor: accent }]} /></Animated.View>}
    <View style={s.center}><Text style={[s.score, { color: isDark ? '#F3F6FF' : '#172340' }]}>{value == null ? '--' : `${Math.round(value)}%`}</Text><Text style={[s.label, { color: isDark ? '#B1BED6' : '#68758B' }]}>{matchLabel(value)}</Text>{value == null && <Text style={[s.hint, { color: accent }]}>Add your profile</Text>}</View>
  </View>;
}
const s = StyleSheet.create({ root: { width: 164, height: 164, alignItems: 'center', justifyContent: 'center' }, halo: { position: 'absolute', width: 164, height: 164, borderRadius: 82, borderWidth: 11 }, track: { position: 'absolute', left: 8, top: 8, width: 148, height: 148, borderRadius: 74, borderWidth: 10 }, arc: { position: 'absolute', left: 8, top: 8, width: 148, height: 148 }, segmentAnchor: { position: 'absolute', width: 148, height: 148, alignItems: 'center' }, segment: { width: 5.6, height: 10, borderRadius: 3 }, light: { position: 'absolute', left: 70, top: 1, width: 8, height: 8, borderRadius: 4, opacity: .65, shadowOpacity: .4, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } }, center: { alignItems: 'center', gap: 2 }, score: { fontSize: 35, lineHeight: 43, fontWeight: '700', letterSpacing: -1 }, label: { fontSize: 13, lineHeight: 20 }, hint: { fontSize: 10, lineHeight: 17, marginTop: 3 } });
