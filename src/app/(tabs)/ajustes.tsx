import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { Header } from '@/components/ui/Header';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { BackgroundGlow } from '../../components/ui/BackgroundGlow';
import { ShootingStars } from '../../components/ui/ShootingStars';
import { Spacing, Typography } from '@/theme';

export default function AjustesScreen() {
  const { colors, isDark, toggleTheme } = useTheme();
  const { profile, signOut } = useAuth();

  const handleContactSupport = () => {
    Linking.openURL('https://wa.me/+573000000000?text=Hola,%20necesito%20soporte%20con%20la%20app%20Manager%20Barber').catch(() => {
      Alert.alert('Error', 'No se pudo abrir WhatsApp');
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <BackgroundGlow />
      <ShootingStars />
      <Header />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: colors.text }]}>Ajustes</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Gestiona tu cuenta y preferencias.</Text>

        {/* Profile Section */}
        <Card style={styles.section}>
          <View style={styles.profileRow}>
            <View style={[styles.avatar, { backgroundColor: colors.primaryLight }]}>
              <Ionicons name="person-outline" size={28} color={colors.primary} />
            </View>
            <View style={{ flex: 1, marginLeft: 16 }}>
              <Text style={[styles.profileName, { color: colors.text }]}>{profile?.full_name || 'Cliente'}</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 2 }}>{profile?.email}</Text>
              <View style={styles.segmentRow}>
                <Ionicons name="business-outline" size={14} color={colors.primary} />
                <Text style={{ color: colors.textSecondary, fontSize: 12, marginLeft: 6 }}>
                  Segmento: {profile?.customer_segment === 'spa' ? 'Spa' : 'Barbería'}
                </Text>
              </View>
            </View>
          </View>
        </Card>

        {/* Preferences */}
        <Card style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Preferencias</Text>
          <TouchableOpacity onPress={toggleTheme} style={styles.prefRow} activeOpacity={0.7}>
            <View style={styles.prefLeft}>
              <Ionicons name={isDark ? 'sunny-outline' : 'moon-outline'} size={20} color={colors.primary} />
              <Text style={{ color: colors.text, fontSize: 15, marginLeft: 12 }}>Cambiar tema</Text>
            </View>
            <Text style={{ color: colors.textSecondary, fontSize: 14 }}>{isDark ? 'Oscuro' : 'Claro'}</Text>
          </TouchableOpacity>
        </Card>

        {/* Help */}
        <Card style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Ayuda</Text>
          <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 16, lineHeight: 20 }}>
            Si necesitas soporte con citas o canje de servicios, contacta al equipo de MAS ARTE.
          </Text>
          <Button title="Contactar soporte" onPress={handleContactSupport} variant="primary" size="md"
            icon={<Ionicons name="chatbubble-ellipses-outline" size={18} color="#1A1A2E" />} />
        </Card>

        {/* Logout */}
        <Button title="Cerrar sesión" onPress={() => {
          Alert.alert('Cerrar sesión', '¿Estás seguro?', [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Sí, salir', style: 'destructive', onPress: signOut },
          ]);
        }} variant="danger" size="lg" style={{ marginTop: Spacing.lg }} />

        <Text style={{ color: colors.textMuted, fontSize: 11, textAlign: 'center', marginTop: Spacing.xxl }}>Manager Barber Client v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: 100 },
  title: { ...Typography.h1, marginBottom: Spacing.xs },
  subtitle: { ...Typography.subtitle, marginBottom: Spacing.xxl },
  section: { marginBottom: Spacing.lg },
  sectionTitle: { ...Typography.h2, fontSize: 16, marginBottom: Spacing.lg },
  profileRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center' },
  profileName: { fontSize: 18, fontWeight: '700' },
  segmentRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  prefRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  prefLeft: { flexDirection: 'row', alignItems: 'center' },
});
