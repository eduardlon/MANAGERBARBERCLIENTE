import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Spacing } from '@/theme';

interface Props {
  isDark: boolean;
}

const lightLogos = require('@/assets/images/institutional/institutional-logos-light.png');
const darkLogos = require('@/assets/images/institutional/institutional-logos-dark.png');

export function InstitutionalLogos({ isDark }: Props) {
  return (
    <View style={styles.container}>
      <Image
        source={isDark ? darkLogos : lightLogos}
        style={styles.image}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginTop: Spacing.md,
    alignItems: 'center',
  },
  image: {
    width: '100%',
    aspectRatio: 1080 / 190,
    maxHeight: 62,
  },
});
