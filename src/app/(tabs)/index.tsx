import React from 'react';
import { View, Text, StyleSheet, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useAppointments } from '@/hooks/useAppointments';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { Header } from '@/components/ui/Header';
import { Card } from '@/components/ui/Card';
import { BackgroundGlow } from '../../components/ui/BackgroundGlow';
import { ShootingStars } from '../../components/ui/ShootingStars';
import { Spacing, Typography } from '@/theme';

const isWeb = Platform.OS === 'web';

export default function DashboardScreen() {
  const { colors } = useTheme();
  const { profile, user } = useAuth();
  const { upcomingAppointment, completedCount, loyaltyInfo } = useAppointments();
  usePushNotifications(profile?.id);
  const displayName =
    profile?.full_name ||
    profile?.username ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    '';
  const firstName = displayName.trim().split(/\s+/)[0];

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <BackgroundGlow />
      <ShootingStars />
      <Header />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.Text entering={isWeb ? undefined : FadeIn.delay(100)} style={[styles.greeting, { color: colors.text }]}>
          {firstName ? `Hola, ${firstName}` : 'Hola'}
        </Animated.Text>
        <Animated.Text entering={isWeb ? undefined : FadeIn.delay(200)} style={[styles.greetingSub, { color: colors.textSecondary }]}>
          Tu panel de {profile?.customer_segment === 'spa' ? 'Spa' : 'Barbería'} está listo.
        </Animated.Text>

        <View style={styles.statsRow}>
          <Animated.View entering={isWeb ? undefined : FadeInDown.delay(300).springify()} style={styles.statWrapper}>
            <Card style={styles.statCard} variant="glass">
              <View style={styles.statHeader}>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Servicios{'\n'}completados</Text>
                <View style={[styles.statIcon, { backgroundColor: colors.primaryLight }]}>
                  <Ionicons name="cut" size={18} color={colors.primary} />
                </View>
              </View>
              <Text style={[styles.statValue, { color: colors.text }]}>{completedCount}</Text>
              <Text style={[styles.statFooter, { color: colors.textAccent }]}>
                {loyaltyInfo.progressToNext > 0 ? `Faltan ${10 - loyaltyInfo.progressToNext} para gratis` : completedCount === 0 ? 'Agenda tu primera cita' : '¡Gratis disponible!'}
              </Text>
            </Card>
          </Animated.View>

          <Animated.View entering={isWeb ? undefined : FadeInDown.delay(400).springify()} style={styles.statWrapper}>
            <Card style={styles.statCard} variant="glass">
              <View style={styles.statHeader}>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Progreso al{'\n'}gratis</Text>
                <View style={[styles.statIcon, { backgroundColor: colors.primaryLight }]}>
                  <Ionicons name="gift" size={18} color={colors.primary} />
                </View>
              </View>
              <Text style={[styles.statValue, { color: colors.text }]}>{loyaltyInfo.progressToNext}/10</Text>
              <Text style={[styles.statFooter, { color: colors.textAccent }]}>
                {loyaltyInfo.freeServicesAvailable > 0 ? `${loyaltyInfo.freeServicesAvailable} gratis disponible${loyaltyInfo.freeServicesAvailable > 1 ? 's' : ''}` : 'Acumula más visitas'}
              </Text>
            </Card>
          </Animated.View>
        </View>

        <Animated.View entering={isWeb ? undefined : FadeInDown.delay(500).springify()}>
          <Card style={styles.appointmentCard} variant="glass">
            <View style={styles.appointmentHeader}>
              <Text style={[styles.appointmentTitle, { color: colors.text }]}>Próxima cita</Text>
              {!upcomingAppointment && (
                <View style={[styles.badge, { backgroundColor: colors.surfaceElevated, borderColor: colors.surfaceBorder }]}>
                  <Text style={[styles.badgeText, { color: colors.textSecondary }]}>Sin citas</Text>
                </View>
              )}
            </View>
            {upcomingAppointment ? (
              <View style={{ gap: 12 }}>
                <View style={styles.row}><Ionicons name="calendar-outline" size={18} color={colors.primary} /><Text style={{ color: colors.text, fontSize: 15 }}>{formatDate(upcomingAppointment.start_at)}</Text></View>
                {upcomingAppointment.service && <View style={styles.row}><Ionicons name="cut-outline" size={18} color={colors.primary} /><Text style={{ color: colors.text, fontSize: 15 }}>{upcomingAppointment.service.name}</Text></View>}
                {upcomingAppointment.staff && <View style={styles.row}><Ionicons name="person-outline" size={18} color={colors.primary} /><Text style={{ color: colors.text, fontSize: 15 }}>{upcomingAppointment.staff.full_name}</Text></View>}
              </View>
            ) : (
              <View style={{ alignItems: 'center', marginVertical: 12 }}>
                <Ionicons name="calendar-clear-outline" size={32} color={colors.textSecondary} style={{ marginBottom: 8 }} />
                <Text style={{ color: colors.textSecondary, fontSize: 14 }}>Aún no tienes citas próximas agendadas.</Text>
              </View>
            )}
          </Card>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: Spacing.lg, paddingBottom: 100 },
  greeting: { ...Typography.h1, marginBottom: Spacing.xs },
  greetingSub: { ...Typography.subtitle, marginBottom: Spacing.xxl },
  statsRow: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.lg },
  statWrapper: { flex: 1 },
  statCard: { flex: 1 },
  statHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: Spacing.md },
  statLabel: { fontSize: 13, fontWeight: '500', lineHeight: 18 },
  statIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  statValue: { ...Typography.stat, marginBottom: Spacing.xs },
  statFooter: { fontSize: 12, fontWeight: '600' },
  appointmentCard: { marginBottom: Spacing.lg },
  appointmentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md },
  appointmentTitle: { ...Typography.h2, fontSize: 18 },
  badge: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, borderRadius: 12, borderWidth: 1 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
