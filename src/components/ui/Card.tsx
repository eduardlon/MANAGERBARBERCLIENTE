import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, { FadeInDown, Layout } from 'react-native-reanimated';
import { useTheme } from '@/contexts/ThemeContext';
import { BorderRadius, Spacing } from '@/theme';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'default' | 'elevated' | 'glass';
}

export function Card({ children, style, variant = 'default' }: CardProps) {
  const { colors } = useTheme();

  const bgColor =
    variant === 'elevated'
      ? colors.surfaceElevated
      : variant === 'glass'
      ? colors.surface + 'CC'
      : colors.surface;

  return (
    <Animated.View
      entering={FadeInDown.duration(420).springify().damping(18)}
      layout={Layout.springify().damping(18).stiffness(140)}
      style={[
        styles.card,
        {
          backgroundColor: bgColor,
          borderColor: colors.surfaceBorder,
          shadowColor: colors.primary,
        },
        style,
      ]}
    >
      {/* Subtle top accent line */}
      <View style={[styles.accentLine, { backgroundColor: colors.decorLine }]} />
      <View style={[styles.innerGlow, { borderColor: colors.primaryLight }]} />
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 22,
    elevation: 7,
    overflow: 'hidden',
  },
  accentLine: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1,
    borderRadius: 1,
  },
  innerGlow: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    opacity: 0.58,
  },
});
