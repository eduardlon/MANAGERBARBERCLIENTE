import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { Spacing } from '@/theme';

export function Header({ showLogout = true }: { showLogout?: boolean }) {
  const { colors, toggleTheme, isDark } = useTheme();
  const { profile, signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const segmentLabel = profile?.customer_segment === 'spa' ? 'Spa' : 'Barberia';

  return (
    <View style={[styles.container, { paddingTop: insets.top + Spacing.sm }]}>
      <View style={styles.left}>
        <Image
          source={require('@/assets/images/logo.png')}
          style={styles.logoImage}
          resizeMode="contain"
        />
        <View style={styles.titleBlock}>
          <Text style={[styles.title, { color: colors.text }]}>MANAGER BARBER</Text>
          <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
            {profile?.full_name || 'Cliente'} - {segmentLabel}
          </Text>
        </View>
      </View>
      <View style={styles.right}>
        <TouchableOpacity onPress={toggleTheme} style={[styles.iconBtn, { backgroundColor: colors.surfaceElevated, borderColor: colors.surfaceBorder }]} activeOpacity={0.75}>
          <Ionicons name={isDark ? 'sunny-outline' : 'moon-outline'} size={20} color={colors.primary} />
        </TouchableOpacity>
        {showLogout && (
          <TouchableOpacity onPress={signOut} style={[styles.logoutBtn, { backgroundColor: colors.danger + '18', borderColor: colors.danger + '35' }]} activeOpacity={0.75}>
            <Text style={{ color: colors.danger, fontSize: 12, fontWeight: '700' }}>Salir</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingBottom: Spacing.md },
  left: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  logoImage: { width: 50, height: 50 },
  titleBlock: { marginLeft: 12, flex: 1 },
  title: { fontSize: 16, fontWeight: '900', letterSpacing: 0.2 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { width: 38, height: 38, borderRadius: 14, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  logoutBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, borderWidth: 1 },
});
