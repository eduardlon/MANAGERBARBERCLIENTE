import React, { useEffect } from 'react';
import { Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import Animated, {
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';

interface RadialMenuProps {
  visible: boolean;
  onClose: () => void;
  activeIndex?: number | null;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const RADIUS = 112;
const CENTER_X = SCREEN_WIDTH / 2;

const MENU_ITEMS = [
  { id: 'resumen', title: 'Resumen', icon: 'grid-outline', route: '/(tabs)', angle: -154 },
  { id: 'citas', title: 'Citas', icon: 'calendar-outline', route: '/(tabs)/citas', angle: -116 },
  { id: 'galeria', title: 'Galeria', icon: 'images-outline', route: '/(tabs)/galeria', angle: -64 },
  { id: 'ajustes', title: 'Ajustes', icon: 'settings-outline', route: '/(tabs)/ajustes', angle: -26 },
] as const;

export function RadialMenu({ visible, onClose, activeIndex = null }: RadialMenuProps) {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const progress = useSharedValue(0);
  const bottomOffset = 70 + insets.bottom;

  useEffect(() => {
    progress.value = visible
      ? withSpring(1, { damping: 16, stiffness: 130 })
      : withTiming(0, { duration: 180 });
  }, [progress, visible]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  if (!visible) return null;

  const handleNavigate = (route: string) => {
    onClose();
    setTimeout(() => {
      router.push(route as any);
    }, 120);
  };

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.overlay, overlayStyle, { backgroundColor: 'rgba(0,0,0,0.16)' }]}>
      <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />

      {MENU_ITEMS.map((item, index) => (
        <RadialMenuItem
          key={item.id}
          item={item}
          index={index}
          progress={progress}
          bottomOffset={bottomOffset}
          colors={colors}
          active={activeIndex === index}
          onPress={() => handleNavigate(item.route)}
        />
      ))}
    </Animated.View>
  );
}

function RadialMenuItem({ item, index, progress, bottomOffset, colors, active, onPress }: {
  item: (typeof MENU_ITEMS)[number];
  index: number;
  progress: SharedValue<number>;
  bottomOffset: number;
  colors: any;
  active: boolean;
  onPress: () => void;
}) {
  const angleRad = (item.angle * Math.PI) / 180;
  const style = useAnimatedStyle(() => {
    const eased = Math.max(0, progress.value - index * 0.035);
    const currentRadius = RADIUS * eased;
    return {
      opacity: progress.value,
      transform: [
        { translateX: Math.cos(angleRad) * currentRadius },
        { translateY: Math.sin(angleRad) * currentRadius },
        { scale: 0.55 + 0.45 * progress.value },
      ],
    };
  });

  return (
    <Animated.View style={[styles.itemContainer, style, { bottom: bottomOffset }]}>
      <TouchableOpacity
        onPress={onPress}
        style={[
          styles.itemButton,
          {
            backgroundColor: active ? colors.primary : colors.surfaceElevated + 'D9',
            borderColor: active ? colors.primary : colors.surfaceBorder,
            shadowColor: colors.primary,
            transform: [{ scale: active ? 1.08 : 1 }],
          },
        ]}
        activeOpacity={0.78}
      >
        <Ionicons name={item.icon as any} size={24} color={active ? '#1A1A2E' : colors.primary} />
      </TouchableOpacity>
      <Text style={[styles.itemText, { color: active ? colors.primary : colors.text }]}>{item.title}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    zIndex: 1000,
    elevation: 10,
  },
  itemContainer: {
    position: 'absolute',
    left: CENTER_X - 32,
    alignItems: 'center',
    width: 64,
  },
  itemButton: {
    width: 60,
    height: 60,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    marginBottom: 8,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 5,
  },
  itemText: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
});
