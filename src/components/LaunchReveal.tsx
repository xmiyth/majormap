import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, Text, View } from 'react-native';

const logo = require('../../major.png');

export function LaunchReveal({ reduced, onComplete }: { reduced: boolean; onComplete: () => void }) {
  const progress = useRef(new Animated.Value(0)).current;
  const complete = useRef(onComplete);
  complete.current = onComplete;
  useEffect(() => {
    progress.setValue(0);
    const animation = Animated.timing(progress, { toValue: 1, duration: reduced ? 250 : 2100, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' });
    animation.start(({ finished }) => { if (finished) complete.current(); });
    return () => animation.stop();
  }, [progress, reduced]);
  return <Animated.View accessibilityLabel="Welcome to MajorMap" style={[s.page, { opacity: progress.interpolate({ inputRange: [0, .72, 1], outputRange: [1, 1, 0] }) }]}>
    <Animated.View style={{ transform: [{ translateY: reduced ? 0 : progress.interpolate({ inputRange: [0, .4, .72, 1], outputRange: [18, -5, 0, 0] }) }, { scale: reduced ? 1 : progress.interpolate({ inputRange: [0, .45, 1], outputRange: [.92, 1.04, 1] }) }] }}>
      <Image source={logo} style={s.logo} />
      {!reduced && <Animated.View style={[s.halo, { opacity: progress.interpolate({ inputRange: [0, .2, .5, .75, 1], outputRange: [0, .8, .3, 0, 0] }), transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [.4, 2.2] }) }] }]} />}
    </Animated.View>
    <Text style={s.name}>MajorMap</Text>
    <View style={s.line} />
  </Animated.View>;
}
const s = StyleSheet.create({ page: { flex: 1, backgroundColor: '#0D1735', alignItems: 'center', justifyContent: 'center' }, logo: { width: 240, height: 240, borderRadius: 42 }, halo: { position: 'absolute', left: 125, top: 22, width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: '#F7CF69' }, name: { color: '#FFFFFF', fontSize: 34, fontWeight: '800', letterSpacing: -1, marginTop: 16 }, line: { backgroundColor: '#F7CF69', width: 28, height: 3, marginTop: 18, borderRadius: 2 } });
