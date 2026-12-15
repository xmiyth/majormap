import React, { useEffect, useRef } from 'react';
import { Animated, AppState, Easing, Platform, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from '../lib/useReducedMotion';

export function AppLoadingScreen({ dark = false, label = 'Opening MajorMap' }: { dark?: boolean; label?: string }) {
  const reduced = useReducedMotion();
  const travel = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let animation: Animated.CompositeAnimation | undefined;
    const stop = () => { animation?.stop(); travel.setValue(0); };
    const start = () => {
      stop();
      if (reduced || (AppState?.currentState && AppState.currentState !== 'active')) return;
      animation = Animated.loop(Animated.timing(travel, { toValue: 1, duration: 1700, easing: Easing.inOut(Easing.cubic), useNativeDriver: Platform.OS !== 'web', isInteraction: false }));
      animation.start();
    };
    start();
    const subscription = AppState?.addEventListener('change', state => state === 'active' ? start() : stop());
    return () => { stop(); subscription?.remove(); };
  }, [reduced, travel]);
  return <SafeAreaView style={[s.page, { backgroundColor: dark ? '#080D18' : '#F8F9FC' }]}>
    <View style={s.identity}>
      <Text style={[s.wordmark, { color: dark ? '#F3F6FF' : '#22314D' }]}>MajorMap</Text>
      <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityState={{ busy: true }} style={[s.track, { backgroundColor: dark ? '#28344B' : '#E3E8F2' }]}>
        <Animated.View style={[s.indicator, { backgroundColor: dark ? '#A1AFF3' : '#536BC5', opacity: reduced ? .65 : travel.interpolate({ inputRange: [0, .18, .82, 1], outputRange: [0, 1, 1, 0] }), transform: [{ translateX: reduced ? 47 : travel.interpolate({ inputRange: [0, 1], outputRange: [-38, 132] }) }] }]} />
      </View>
      <Text accessibilityLiveRegion="polite" style={[s.caption, { color: dark ? '#A7B2C7' : '#758197' }]}>{label}</Text>
    </View>
  </SafeAreaView>;
}
const s = StyleSheet.create({ page: { flex: 1, justifyContent: 'center', alignItems: 'center' }, identity: { alignItems: 'center', padding: 24 }, wordmark: { fontSize: 28, lineHeight: 36, fontWeight: '600', letterSpacing: -.8, marginBottom: 24 }, track: { width: 132, height: 3, borderRadius: 2, overflow: 'hidden' }, indicator: { width: 38, height: 3, borderRadius: 2 }, caption: { fontSize: 12, lineHeight: 18, marginTop: 16 } });
