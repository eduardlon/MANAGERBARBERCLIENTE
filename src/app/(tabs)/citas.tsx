import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, Alert, ActivityIndicator, Dimensions, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown, SlideInRight, SlideOutLeft, Layout } from 'react-native-reanimated';
import { useTheme } from '@/contexts/ThemeContext';
import { useAppointments } from '@/hooks/useAppointments';
import { useServices } from '@/hooks/useServices';
import { useStaff } from '@/hooks/useStaff';
import { useAvailability } from '@/hooks/useAvailability';
import { Header } from '@/components/ui/Header';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { BackgroundGlow } from '../../components/ui/BackgroundGlow';
import { ShootingStars } from '../../components/ui/ShootingStars';
import { Spacing, Typography } from '@/theme';
import type { Service } from '@/lib/types';

const { height: SH } = Dimensions.get('window');
const isWeb = Platform.OS === 'web';
const WEEK_DAYS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getMonthDays(monthDate: Date) {
  const firstDay = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const startOffset = firstDay.getDay();
  const cursor = new Date(firstDay);
  cursor.setDate(firstDay.getDate() - startOffset);

  return Array.from({ length: 42 }, () => {
    const value = new Date(cursor);
    cursor.setDate(cursor.getDate() + 1);
    return value;
  });
}

export default function CitasScreen() {
  const { colors, setAccentSegment } = useTheme();
  const { appointments, upcomingAppointment, cancelAppointment, createAppointment } = useAppointments();

  const [showModal, setShowModal] = useState(false);
  const [selectedSegment, setSelectedSegment] = useState<'barberia' | 'spa' | null>(null);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [selectedStaffName, setSelectedStaffName] = useState('');
  const [selectedStaffRole, setSelectedStaffRole] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const { services, isLoading: servicesLoading } = useServices(selectedSegment || undefined);
  const { staff, isLoading: staffLoading } = useStaff(selectedService?.id);
  const { slots, isLoading: slotsLoading } = useAvailability(selectedStaffId || undefined, selectedDate || undefined, selectedSegment, selectedService?.duration_minutes || 30);
  const selectedSlot = useMemo(() => slots.find(s => s.id === selectedSlotId), [selectedSlotId, slots]);
  const calendarDays = useMemo(() => getMonthDays(calendarMonth), [calendarMonth]);
  const todayKey = toDateKey(new Date());

  const statusColors: Record<string, { bg: string; text: string; label: string }> = {
    pending: { bg: colors.warning + '20', text: colors.warning, label: 'Pendiente' },
    confirmed: { bg: colors.success + '20', text: colors.success, label: 'Confirmada' },
    completed: { bg: colors.primary + '20', text: colors.primary, label: 'Completada' },
    cancelled: { bg: colors.danger + '20', text: colors.danger, label: 'Cancelada' },
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  const resetModal = () => {
    setStep(0);
    setSelectedSegment(null);
    setSelectedService(null);
    setSelectedStaffId(null);
    setSelectedStaffName('');
    setSelectedStaffRole('');
    setSelectedDate('');
    setSelectedSlotId(null);
    setCalendarMonth(new Date());
  };

  const handleSelectSegment = (segment: 'barberia' | 'spa') => {
    setAccentSegment(segment);
    setSelectedSegment(segment);
    setSelectedService(null);
    setSelectedStaffId(null);
    setSelectedStaffName('');
    setSelectedStaffRole('');
    setSelectedDate('');
    setSelectedSlotId(null);
    setCalendarMonth(new Date());
    setStep(1);
  };

  const handleSelectService = (service: Service) => {
    setSelectedService(service);
    setSelectedStaffId(null);
    setSelectedStaffName('');
    setSelectedStaffRole('');
    setSelectedDate('');
    setSelectedSlotId(null);
    setCalendarMonth(new Date());
    setStep(2);
  };

  const handleSelectStaff = (staffMember: (typeof staff)[number]) => {
    const role = staffMember.staff_type === 'barber' ? 'Barbero' : staffMember.staff_type === 'spa' ? 'Profesional Spa' : 'Estilista';
    setSelectedStaffId(staffMember.id);
    setSelectedStaffName(staffMember.profile?.full_name || 'Profesional disponible');
    setSelectedStaffRole(role);
    setSelectedDate(toDateKey(new Date()));
    setCalendarMonth(new Date());
    setSelectedSlotId(null);
    setStep(3);
  };

  const handleChangeMonth = (direction: -1 | 1) => {
    setCalendarMonth((current) => new Date(current.getFullYear(), current.getMonth() + direction, 1));
  };

  const handleSelectDate = (dateKey: string) => {
    if (dateKey < todayKey) return;
    setSelectedDate(dateKey);
    setSelectedSlotId(null);
  };

  const handleCancel = (id: string) => {
    Alert.alert('Cancelar cita', 'Estas seguro de cancelar esta cita?', [
      { text: 'No', style: 'cancel' },
      { text: 'Si, cancelar', style: 'destructive', onPress: async () => { await cancelAppointment(id); } },
    ]);
  };

  const handleSchedule = async () => {
    if (!selectedService || !selectedStaffId || !selectedSlot) return;

    setSubmitting(true);
    const endAt = new Date(new Date(selectedSlot.starts_at).getTime() + selectedService.duration_minutes * 60000).toISOString();
    const { error } = await createAppointment({
      staff_id: selectedStaffId,
      service_id: selectedService.id,
      start_at: selectedSlot.starts_at,
      end_at: endAt,
    });
    setSubmitting(false);

    if (error) {
      Alert.alert('Error', error);
    } else {
      setShowModal(false);
      resetModal();
      Alert.alert('Cita agendada', 'Tu cita ha sido confirmada exitosamente.');
    }
  };

  const pendingAppointments = appointments.filter(a => a.status !== 'cancelled');

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <BackgroundGlow />
      <ShootingStars />
      <Header />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.Text entering={isWeb ? undefined : FadeIn.delay(100)} style={[styles.title, { color: colors.text }]}>Mis Citas</Animated.Text>
        <Animated.Text entering={isWeb ? undefined : FadeIn.delay(200)} style={[styles.subtitle, { color: colors.textSecondary }]}>Agenda barberia o spa en unos pasos.</Animated.Text>

        <Animated.View entering={isWeb ? undefined : FadeInDown.delay(250).springify()}>
          <Card style={styles.section} variant="glass">
            <View style={styles.sectionHeader}>
              <View style={[styles.iconBox, { backgroundColor: colors.primaryLight }]}>
                <Ionicons name="calendar" size={20} color={colors.primary} />
              </View>
              <View style={styles.sectionHeaderText}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Tu cita agendada</Text>
                <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                  {upcomingAppointment ? formatDate(upcomingAppointment.start_at) : 'No tienes citas proximas'}
                </Text>
              </View>
            </View>

            {upcomingAppointment && (
              <View style={[styles.upcomingDetails, { backgroundColor: colors.surface, borderColor: colors.surfaceBorder }]}>
                <View style={styles.detailRow}>
                  <Ionicons name="cut-outline" size={16} color={colors.primary} />
                  <Text style={[styles.detailText, { color: colors.text }]}>{upcomingAppointment.service?.name}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="person-outline" size={16} color={colors.primary} />
                  <Text style={[styles.detailText, { color: colors.textSecondary }]}>Con {upcomingAppointment.staff?.full_name || 'profesional'}</Text>
                </View>
                <TouchableOpacity onPress={() => handleCancel(upcomingAppointment.id)} style={styles.cancelBtn}>
                  <Text style={{ color: colors.danger, fontSize: 13, fontWeight: '600' }}>Cancelar cita</Text>
                </TouchableOpacity>
              </View>
            )}

            <Button
              title="Agendar nueva cita"
              onPress={() => { resetModal(); setShowModal(true); }}
              variant="primary"
              style={{ marginTop: Spacing.lg }}
              icon={<Ionicons name="add" size={20} color="#1A1A2E" />}
            />
          </Card>
        </Animated.View>

        <Animated.View entering={isWeb ? undefined : FadeInDown.delay(350).springify()}>
          <Card style={styles.section} variant="glass">
            <View style={styles.sectionHeader}>
              <View style={[styles.iconBox, { backgroundColor: colors.primaryLight }]}>
                <Ionicons name="list" size={20} color={colors.primary} />
              </View>
              <View style={styles.sectionHeaderText}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Historial de citas</Text>
                <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{pendingAppointments.length} registros</Text>
              </View>
            </View>

            {pendingAppointments.length === 0 ? (
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No hay historial de citas.</Text>
            ) : (
              <View style={styles.appointmentList}>
                {pendingAppointments.slice(0, 5).map((apt) => {
                  const st = statusColors[apt.status] || statusColors.pending;
                  return (
                    <View key={apt.id} style={[styles.aptItem, { backgroundColor: colors.surface, borderColor: colors.surfaceBorder }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>{apt.service?.name || 'Servicio'}</Text>
                        <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 4 }}>{formatDate(apt.start_at)}</Text>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: st.bg }]}>
                        <Text style={[styles.statusText, { color: st.text }]}>{st.label}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </Card>
        </Animated.View>
      </ScrollView>

      <Modal visible={showModal} transparent animationType="fade" onRequestClose={() => { setShowModal(false); resetModal(); }}>
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modal, { backgroundColor: colors.background, borderColor: colors.surfaceBorder }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.surfaceBorder }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  {step === 0 ? 'Que quieres reservar?' : step === 1 ? 'Selecciona servicio' : step === 2 ? 'Elige tu profesional' : step === 3 ? 'Fecha y hora' : 'Confirmacion'}
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 4 }}>
                  {selectedSegment ? (selectedSegment === 'spa' ? 'Spa' : 'Barberia') : 'Primero elige Barberia o Spa'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => { setShowModal(false); resetModal(); }} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.progressContainer}>
              <View style={[styles.progressBar, { width: `${((step + 1) / 5) * 100}%`, backgroundColor: colors.primary }]} />
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false}>
              {step === 0 && (
                <Animated.View entering={SlideInRight} exiting={SlideOutLeft} layout={Layout}>
                  <Text style={{ color: colors.textSecondary, marginBottom: 16 }}>Selecciona el tipo de experiencia que quieres agendar.</Text>

                  <TouchableOpacity onPress={() => handleSelectSegment('barberia')} activeOpacity={0.8}
                    style={[styles.segmentCard, { borderColor: selectedSegment === 'barberia' ? colors.primary : colors.surfaceBorder, backgroundColor: colors.surface }]}>
                    <View style={[styles.segmentIcon, { backgroundColor: colors.primaryLight }]}>
                      <Ionicons name="cut" size={28} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontWeight: '800', fontSize: 18, marginBottom: 4 }}>Barberia</Text>
                      <Text style={{ color: colors.textSecondary, fontSize: 13, lineHeight: 18 }}>Cortes, barba, perfilado y tratamientos capilares.</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => handleSelectSegment('spa')} activeOpacity={0.8}
                    style={[styles.segmentCard, { borderColor: selectedSegment === 'spa' ? colors.primary : colors.surfaceBorder, backgroundColor: colors.surface }]}>
                    <View style={[styles.segmentIcon, { backgroundColor: colors.primaryLight }]}>
                      <Ionicons name="leaf" size={28} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontWeight: '800', fontSize: 18, marginBottom: 4 }}>Spa</Text>
                      <Text style={{ color: colors.textSecondary, fontSize: 13, lineHeight: 18 }}>Masajes, limpieza facial, terapias y bienestar integral.</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
                  </TouchableOpacity>
                </Animated.View>
              )}

              {step === 1 && (
                <Animated.View entering={SlideInRight} exiting={SlideOutLeft} layout={Layout} style={{ gap: 12 }}>
                  {servicesLoading ? (
                    <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
                  ) : services.length === 0 ? (
                    <Text style={{ color: colors.textSecondary, textAlign: 'center', marginTop: 20 }}>No hay servicios disponibles para esta categoria.</Text>
                  ) : (
                    services.map(s => (
                      <TouchableOpacity key={s.id} onPress={() => handleSelectService(s)} activeOpacity={0.8}
                        style={[styles.optionItem, { borderColor: selectedService?.id === s.id ? colors.primary : colors.surfaceBorder, backgroundColor: colors.surface }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>{s.name}</Text>
                          {s.description && <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 4 }} numberOfLines={2}>{s.description}</Text>}
                          <View style={styles.metaRow}>
                            <Text style={{ color: colors.textMuted, fontSize: 12 }}><Ionicons name="time-outline" size={12} /> {s.duration_minutes} min</Text>
                            <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>${(s.price_cents / 100).toFixed(0)}</Text>
                          </View>
                        </View>
                      </TouchableOpacity>
                    ))
                  )}
                </Animated.View>
              )}

              {step === 2 && (
                <Animated.View entering={SlideInRight} exiting={SlideOutLeft} layout={Layout} style={{ gap: 12 }}>
                  {staffLoading ? (
                    <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
                  ) : staff.length === 0 ? (
                    <Text style={{ color: colors.textSecondary, textAlign: 'center', marginTop: 40 }}>No hay profesionales disponibles para este servicio.</Text>
                  ) : (
                    staff.map(s => {
                      const role = s.staff_type === 'barber' ? 'Barbero' : s.staff_type === 'spa' ? 'Profesional Spa' : 'Estilista';
                      return (
                        <TouchableOpacity key={s.id} onPress={() => handleSelectStaff(s)} activeOpacity={0.8}
                          style={[styles.professionalItem, { borderColor: selectedStaffId === s.id ? colors.primary : colors.surfaceBorder, backgroundColor: colors.surface }]}>
                          <View style={[styles.avatarBox, { backgroundColor: colors.primaryLight }]}>
                            <Ionicons name={s.staff_type === 'spa' ? 'leaf-outline' : 'person'} size={24} color={colors.primary} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>{s.profile?.full_name || 'Profesional disponible'}</Text>
                            <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 2 }}>{role}</Text>
                            <View style={styles.ratingRow}>
                              <Ionicons name="star" size={14} color={colors.warning} />
                              <Text style={{ color: colors.textMuted, fontSize: 12 }}>{Number(s.rating || 5).toFixed(1)}</Text>
                            </View>
                          </View>
                        </TouchableOpacity>
                      );
                    })
                  )}
                </Animated.View>
              )}

              {step === 3 && (
                <Animated.View entering={SlideInRight} exiting={SlideOutLeft} layout={Layout}>
                  <View style={styles.calendarHeader}>
                    <TouchableOpacity onPress={() => handleChangeMonth(-1)} style={[styles.calendarNav, { borderColor: colors.surfaceBorder, backgroundColor: colors.surface }]}>
                      <Ionicons name="chevron-back" size={18} color={colors.text} />
                    </TouchableOpacity>
                    <Text style={[styles.calendarTitle, { color: colors.text }]}>
                      {calendarMonth.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })}
                    </Text>
                    <TouchableOpacity onPress={() => handleChangeMonth(1)} style={[styles.calendarNav, { borderColor: colors.surfaceBorder, backgroundColor: colors.surface }]}>
                      <Ionicons name="chevron-forward" size={18} color={colors.text} />
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.calendar, { borderColor: colors.surfaceBorder, backgroundColor: colors.surface }]}>
                    <View style={styles.weekRow}>
                      {WEEK_DAYS.map((day, index) => (
                        <Text key={`${day}-${index}`} style={[styles.weekDay, { color: colors.textMuted }]}>{day}</Text>
                      ))}
                    </View>

                    <View style={styles.calendarGrid}>
                      {calendarDays.map((day) => {
                        const dateKey = toDateKey(day);
                        const isCurrentMonth = day.getMonth() === calendarMonth.getMonth();
                        const isSelected = selectedDate === dateKey;
                        const isPast = dateKey < todayKey;
                        return (
                          <TouchableOpacity
                            key={dateKey}
                            disabled={isPast}
                            onPress={() => handleSelectDate(dateKey)}
                            activeOpacity={0.82}
                            style={[
                              styles.calendarDay,
                              {
                                backgroundColor: isSelected ? colors.primary : 'transparent',
                                opacity: isCurrentMonth ? 1 : 0.28,
                              },
                              isPast && styles.calendarDayDisabled,
                            ]}
                          >
                            <Text style={{
                              color: isSelected ? '#1A1A2E' : isPast ? colors.textMuted : colors.text,
                              fontWeight: isSelected ? '900' : '700',
                            }}>
                              {day.getDate()}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 12 }}>Horarios disponibles</Text>
                  {slotsLoading ? (
                    <ActivityIndicator color={colors.primary} style={{ marginTop: 20 }} />
                  ) : slots.length === 0 && selectedDate ? (
                    <View style={[styles.emptySlot, { backgroundColor: colors.surface, borderColor: colors.surfaceBorder }]}>
                      <Ionicons name="calendar-clear-outline" size={32} color={colors.textSecondary} style={{ marginBottom: 8 }} />
                      <Text style={{ color: colors.textSecondary, textAlign: 'center' }}>No hay horarios disponibles para este dia. Selecciona otra fecha.</Text>
                    </View>
                  ) : (
                    <View style={styles.slotsGrid}>
                      {slots.map(sl => (
                        <TouchableOpacity key={sl.id} onPress={() => { setSelectedSlotId(sl.id); setStep(4); }} activeOpacity={0.8}
                          style={[styles.slotItem, {
                            backgroundColor: selectedSlotId === sl.id ? colors.primaryLight : colors.surface,
                            borderColor: selectedSlotId === sl.id ? colors.primary : colors.surfaceBorder,
                          }]}>
                          <Text style={{
                            color: selectedSlotId === sl.id ? colors.primary : colors.text,
                            fontWeight: selectedSlotId === sl.id ? '800' : '600',
                          }}>
                            {new Date(sl.starts_at).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </Animated.View>
              )}

              {step === 4 && (
                <Animated.View entering={SlideInRight} exiting={SlideOutLeft} layout={Layout} style={{ gap: 16 }}>
                  <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.surfaceBorder }]}>
                    <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 16, textAlign: 'center' }}>Resumen de tu cita</Text>

                    <SummaryRow icon="business-outline" label="Linea" value={selectedSegment === 'spa' ? 'Spa' : 'Barberia'} colors={colors} />
                    <View style={styles.summaryDivider} />
                    <SummaryRow icon="cut-outline" label="Servicio" value={selectedService?.name || ''} right={`$${((selectedService?.price_cents || 0) / 100).toFixed(0)}`} colors={colors} />
                    <View style={styles.summaryDivider} />
                    <SummaryRow icon="person-outline" label="Profesional" value={selectedStaffName || 'Profesional disponible'} detail={selectedStaffRole} colors={colors} />
                    <View style={styles.summaryDivider} />
                    <SummaryRow icon="calendar-outline" label="Fecha y hora" value={selectedSlot ? formatDate(selectedSlot.starts_at) : ''} colors={colors} />
                  </View>

                  <Button title="Confirmar cita" onPress={handleSchedule} loading={submitting} size="lg" />
                </Animated.View>
              )}
            </ScrollView>

            {step > 0 && (
              <View style={[styles.modalFooter, { borderTopColor: colors.surfaceBorder }]}>
                <TouchableOpacity onPress={() => setStep(step - 1)} style={styles.backBtn}>
                  <Ionicons name="arrow-back" size={20} color={colors.textSecondary} />
                  <Text style={{ color: colors.textSecondary, fontWeight: '700', marginLeft: 8 }}>Paso anterior</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function SummaryRow({ icon, label, value, detail, right, colors }: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  detail?: string;
  right?: string;
  colors: any;
}) {
  return (
    <View style={styles.summaryRow}>
      <Ionicons name={icon} size={20} color={colors.primary} />
      <View style={{ marginLeft: 12, flex: 1 }}>
        <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{label}</Text>
        <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15, marginTop: 2 }}>{value}</Text>
        {!!detail && <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>{detail}</Text>}
      </View>
      {!!right && <Text style={{ color: colors.primary, fontWeight: '800' }}>{right}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: 120 },
  title: { ...Typography.h1, marginBottom: Spacing.xs },
  subtitle: { ...Typography.subtitle, marginBottom: Spacing.xxl },
  section: { marginBottom: Spacing.lg },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  sectionHeaderText: { marginLeft: 12, flex: 1 },
  iconBox: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: '800' },
  emptyText: { fontSize: 14, marginTop: 16, textAlign: 'center' },
  upcomingDetails: { padding: 16, borderRadius: 14, borderWidth: 1, gap: 12 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  detailText: { fontSize: 15, fontWeight: '600' },
  cancelBtn: { marginTop: 4, alignSelf: 'flex-start', paddingVertical: 4 },
  appointmentList: { marginTop: 16, gap: 12 },
  aptItem: { padding: 16, borderRadius: 14, borderWidth: 1, flexDirection: 'row', alignItems: 'center' },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  statusText: { fontSize: 12, fontWeight: '700' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modal: { borderTopLeftRadius: 30, borderTopRightRadius: 30, borderWidth: 1, borderBottomWidth: 0, height: SH * 0.86 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24, borderBottomWidth: 1 },
  modalTitle: { fontSize: 20, fontWeight: '900' },
  closeBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.06)', justifyContent: 'center', alignItems: 'center' },
  progressContainer: { height: 3, width: '100%', backgroundColor: 'rgba(255,255,255,0.05)' },
  progressBar: { height: '100%' },
  modalContent: { padding: Spacing.xl, gap: Spacing.md, paddingBottom: Spacing.xxl },
  segmentCard: { padding: 20, borderRadius: 20, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 16 },
  segmentIcon: { width: 56, height: 56, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  optionItem: { padding: 20, borderRadius: 16, borderWidth: 1 },
  professionalItem: { padding: 18, borderRadius: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatarBox: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  metaRow: { flexDirection: 'row', marginTop: 8, gap: 12 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 4 },
  calendarHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  calendarTitle: { fontSize: 17, fontWeight: '900', textTransform: 'capitalize' },
  calendarNav: { width: 38, height: 38, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  calendar: { borderRadius: 18, borderWidth: 1, padding: 12, marginBottom: 24 },
  weekRow: { flexDirection: 'row', marginBottom: 8 },
  weekDay: { width: `${100 / 7}%`, textAlign: 'center', fontSize: 12, fontWeight: '800' },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calendarDay: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  calendarDayDisabled: { opacity: 0.22 },
  slotsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  slotItem: { paddingVertical: 14, paddingHorizontal: 20, borderRadius: 12, borderWidth: 1, minWidth: '30%', alignItems: 'center' },
  emptySlot: { alignItems: 'center', marginTop: 20, padding: 20, borderRadius: 14, borderWidth: 1 },
  summaryCard: { padding: 24, borderRadius: 22, borderWidth: 1 },
  summaryRow: { flexDirection: 'row', alignItems: 'center' },
  summaryDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginVertical: 16 },
  modalFooter: { padding: 20, borderTopWidth: 1 },
  backBtn: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingVertical: 8, paddingHorizontal: 12 },
});
