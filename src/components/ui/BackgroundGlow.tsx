import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/contexts/ThemeContext';

export function BackgroundGlow() {
  const { colors, isDark } = useTheme();
  const drift = useSharedValue(0);
  const pulse = useSharedValue(0.72);

  useEffect(() => {
    drift.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 9000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 9000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
    pulse.value = withRepeat(
      withSequence(
        withTiming(0.92, { duration: 5000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.66, { duration: 5000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [drift, pulse]);

  const veilStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
    transform: [{ translateY: -18 + drift.value * 36 }],
  }));

  const horizonStyle = useAnimatedStyle(() => ({
    opacity: 0.16 + drift.value * 0.12,
    transform: [{ translateX: -24 + drift.value * 48 }],
  }));

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]} pointerEvents="none">
      <Animated.View style={[styles.veil, { backgroundColor: isDark ? 'rgba(11,18,38,0.9)' : 'rgba(238,242,255,0.62)' }, veilStyle]} />
      <Animated.View style={[styles.horizon, { backgroundColor: colors.primary }, horizonStyle]} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, opacity: isDark ? 0.58 : 0.5 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  veil: {
    position: 'absolute',
    left: -40,
    right: -40,
    top: -80,
    height: '70%',
    borderBottomLeftRadius: 140,
    borderBottomRightRadius: 140,
  },
  horizon: {
    position: 'absolute',
    left: -80,
    right: -80,
    bottom: '14%',
    height: 2,
    opacity: 0.16,
  },
});
