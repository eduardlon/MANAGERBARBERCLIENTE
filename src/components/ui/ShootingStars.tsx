import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { StyleSheet, View, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSequence,
  withRepeat,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import { useTheme } from '@/contexts/ThemeContext';

const { width: SW, height: SH } = Dimensions.get('window');

function randomConfig(palette: { head: string; tail: string; glow: string }[]) {
  const colorSet = palette[Math.floor(Math.random() * palette.length)];
  return {
    startX: Math.random() * SW * 1.3 - SW * 0.15,
    startY: -10 + Math.random() * SH * 0.45,
    length: 120 + Math.random() * 220,
    angle: 22 + Math.random() * 28,
    duration: 500 + Math.random() * 900,
    delay: 800 + Math.random() * 5000,
    headSize: 2.5 + Math.random() * 1.5,
    tailLength: 60 + Math.random() * 100,
    ...colorSet,
  };
}

function ShootingStar({ id, palette }: { id: number; palette: { head: string; tail: string; glow: string }[] }) {
  const [cycle, setCycle] = useState(0);
  const config = useMemo(() => {
    void cycle;
    return randomConfig(palette);
  }, [cycle, palette]);

  const progress = useSharedValue(0);
  const opacity = useSharedValue(0);

  const nextCycle = useCallback(() => {
    setCycle(c => c + 1);
  }, []);

  useEffect(() => {
    progress.value = 0;
    opacity.value = 0;

    const totalDur = config.duration;
    const initDelay = cycle === 0 ? id * 1100 + config.delay : config.delay;

    opacity.value = withDelay(
      initDelay,
      withSequence(
        withTiming(1, { duration: 60 }),
        withTiming(0.75, { duration: totalDur - 160 }),
        withTiming(0, { duration: 100 })
      )
    );

    progress.value = withDelay(
      initDelay,
      withTiming(1, {
        duration: totalDur,
        easing: Easing.out(Easing.quad),
      }, (finished) => {
        if (finished) runOnJS(nextCycle)();
      })
    );
  }, [config.delay, config.duration, cycle, id, nextCycle, opacity, progress]);

  const angleRad = (config.angle * Math.PI) / 180;
  const endX = config.startX + Math.cos(angleRad) * config.length;
  const endY = config.startY + Math.sin(angleRad) * config.length;

  const animStyle = useAnimatedStyle(() => {
    const t = progress.value;
    return {
      opacity: opacity.value,
      transform: [
        { translateX: config.startX + (endX - config.startX) * t },
        { translateY: config.startY + (endY - config.startY) * t },
        { rotate: `${config.angle}deg` },
      ],
    };
  });

  return (
    <Animated.View style={[styles.starContainer, animStyle]}>
      {/* Fading tail stays behind the moving head */}
      <View style={[styles.starTailFade, {
        width: config.tailLength * 0.6,
        backgroundColor: config.tail.replace(/[\d.]+\)$/, '0.08)'),
      }]} />
      <View style={[styles.starTail, {
        width: config.tailLength,
        backgroundColor: config.tail,
      }]} />
      {/* Glow aura */}
      <View style={[styles.starGlow, {
        width: config.headSize * 6,
        height: config.headSize * 6,
        borderRadius: config.headSize * 3,
        backgroundColor: config.glow,
        shadowColor: config.head,
      }]} />
      {/* Bright head */}
      <View style={[styles.starHead, {
        width: config.headSize,
        height: config.headSize,
        borderRadius: config.headSize / 2,
        backgroundColor: config.head,
        shadowColor: config.head,
      }]} />
    </Animated.View>
  );
}

/* ── Static twinkling stars ─────────────── */
function TwinklingStar({ x, y, size, delay, color }: { x: number; y: number; size: number; delay: number; color: string }) {
  const opac = useSharedValue(0.2);
  const scale = useSharedValue(1);

  useEffect(() => {
    opac.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(0.9, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.18, { duration: 2400, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      )
    );
    scale.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1.45, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.85, { duration: 2400, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      )
    );
  }, [delay, opac, scale]);

  const style = useAnimatedStyle(() => ({ opacity: opac.value, transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={[{
      position: 'absolute', left: x, top: y,
      width: size, height: size, borderRadius: size / 2,
      backgroundColor: color,
    }, style]} />
  );
}

const STATIC_STARS = Array.from({ length: 35 }, () => ({
  x: Math.random() * SW,
  y: Math.random() * SH,
  size: 0.8 + Math.random() * 1.8,
  opacity: 0.15 + Math.random() * 0.5,
  twinkle: Math.random() > 0.55,
  delay: Math.random() * 4000,
}));

export function ShootingStars() {
  const { colors } = useTheme();
  const shootingStars = [0, 1, 2, 3, 4, 5, 6, 7];
  const palette = useMemo(() => [
    { head: '#FFFFFF', tail: 'rgba(255,255,255,0.28)', glow: 'rgba(255,255,255,0.52)' },
    { head: colors.primary, tail: colors.starTrail, glow: colors.star },
    { head: colors.primaryMuted, tail: colors.starTrail, glow: colors.star },
  ], [colors.primary, colors.primaryMuted, colors.star, colors.starTrail]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Static star field */}
      {STATIC_STARS.map((star, i) =>
        star.twinkle ? (
          <TwinklingStar key={`t${i}`} x={star.x} y={star.y} size={star.size} delay={star.delay} color={i % 3 === 0 ? colors.primary : '#FFFFFF'} />
        ) : (
          <View key={`s${i}`} style={{
            position: 'absolute', left: star.x, top: star.y,
            width: star.size, height: star.size, borderRadius: star.size / 2,
            backgroundColor: i % 4 === 0 ? colors.star : `rgba(255,255,255,${star.opacity})`,
          }} />
        )
      )}
      {/* Shooting stars */}
      {shootingStars.map(id => <ShootingStar key={id} id={id} palette={palette} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  starContainer: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    top: 0,
    left: 0,
  },
  starGlow: {
    position: 'absolute',
    right: -8,
    top: -8,
    opacity: 0.4,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },
  starHead: {
    marginLeft: -1,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 5,
    zIndex: 2,
  },
  starTail: {
    height: 1.5,
    borderRadius: 1,
    marginRight: -1,
    zIndex: 1,
  },
  starTailFade: {
    height: 1,
    borderRadius: 0.5,
    marginRight: -1,
  },
});
