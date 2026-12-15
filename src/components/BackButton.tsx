import React from 'react';
import { Text } from './Typography';
import { MotionPressable } from './MotionPressable';
import { useTheme } from '../lib/theme';

export function BackButton({ onPress, label = 'Back', disabled = false }: { onPress: () => void; label?: string; disabled?: boolean }) {
  const { isDark } = useTheme();
  return <MotionPressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: disabled ? .45 : 1 }}>
    <Text accessible={false} style={{ fontSize: 36, lineHeight: 40, color: isDark ? '#B5BFFF' : '#253552' }}>{'\u2039'}</Text>
  </MotionPressable>;
}
