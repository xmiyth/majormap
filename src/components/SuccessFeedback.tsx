import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform } from 'react-native';
import { Text } from './Typography';
import { useReducedMotion } from '../lib/useReducedMotion';

export function SuccessFeedback({ children }: { children: React.ReactNode }) {
  const scale = useRef(new Animated.Value(1)).current;
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) { scale.setValue(1); return; }
    scale.setValue(.88);
    const pop = Animated.sequence([
      Animated.timing(scale, { toValue: 1.045, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(scale, { toValue: 1, duration: 140, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
    ]);
    pop.start(); return () => pop.stop();
  }, [reduced, scale]);
  return <Animated.View accessibilityLiveRegion="polite" style={{ transform: [{ scale }], backgroundColor: '#E5F6EA', borderColor: '#92CFA5', borderWidth: 1, borderRadius: 16, padding: 18, marginTop: 16, gap: 8 }}>
    <Text style={{ fontSize: 23, fontWeight: '800', color: '#176638' }}>{'\u2713'} Correct!</Text>
    {children}
  </Animated.View>;
}
