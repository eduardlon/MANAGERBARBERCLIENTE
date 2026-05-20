import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, ViewStyle, TextStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '@/contexts/ThemeContext';
import { BorderRadius, Spacing } from '@/theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export function Button({ title, onPress, variant = 'primary', size = 'md', loading = false, disabled = false, style, textStyle, icon }: ButtonProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);

  const bg = disabled ? colors.textMuted : variant === 'primary' ? colors.primary : variant === 'secondary' ? colors.surfaceElevated : variant === 'outline' ? 'transparent' : colors.danger;
  const fg = variant === 'primary' ? '#1A1A2E' : variant === 'secondary' ? colors.text : variant === 'outline' ? colors.primary : '#FFFFFF';
  const border = variant === 'outline' ? colors.primary : variant === 'secondary' ? colors.surfaceBorder : 'transparent';
  const heights = { sm: 36, md: 44, lg: 52 };
  const fontSizes = { sm: 13, md: 15, lg: 16 };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[animatedStyle, style]}>
      <TouchableOpacity
        onPress={onPress}
        disabled={disabled || loading}
        activeOpacity={0.86}
        onPressIn={() => { scale.value = withSpring(0.97, { damping: 14, stiffness: 260 }); }}
        onPressOut={() => { scale.value = withSpring(1, { damping: 14, stiffness: 260 }); }}
        style={[styles.button, { backgroundColor: bg, borderColor: border, height: heights[size], shadowColor: variant === 'primary' ? colors.primary : 'transparent' }]}
      >
      {loading ? <ActivityIndicator size="small" color={fg} /> : (
        <>{icon}<Text style={[styles.text, { color: fg, fontSize: fontSizes[size] }, icon ? { marginLeft: 8 } : undefined, textStyle]}>{title}</Text></>
      )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: BorderRadius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 6,
  },
  text: { fontWeight: '800', letterSpacing: 0.1 },
});
