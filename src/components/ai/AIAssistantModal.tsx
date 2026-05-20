import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ActivityIndicator, ScrollView, Alert, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { type SharedValue, useSharedValue, useAnimatedStyle, withRepeat, withTiming, withSequence, cancelAnimation } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { AudioModule, useAudioRecorder, useAudioRecorderState, RecordingPresets, setAudioModeAsync } from 'expo-audio';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useAppointments } from '@/hooks/useAppointments';
import { transcribeAudio, chatWithAssistant } from '@/lib/groq';
import {
  fetchAssistantSnapshot,
  formatLocalDateTime,
  scheduleAppointmentFromAssistant,
  type AssistantSnapshot,
} from '@/lib/assistantData';

interface Props { visible: boolean; onClose: () => void; }
interface Msg { role: 'user' | 'assistant'; text: string; }
type FastIntent = 'appointments' | 'availability' | null;

const recordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  isMeteringEnabled: true,
};

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectFastIntent(text: string): FastIntent {
  const normalized = normalizeText(text);
  const asksAppointment = /(proxima|siguiente|tengo|mis|ver|consultar).*(cita|agenda|reserva)|cita.*(proxima|siguiente|tengo|agendada)/.test(normalized);
  if (asksAppointment && !/(agenda|agendar|reservar|programar|crear|separar)/.test(normalized)) {
    return 'appointments';
  }

  if (/(disponible|disponibilidad|horario|hora|cupo|turno|cuando puedo|que horas)/.test(normalized)) {
    return 'availability';
  }

  return null;
}

function hasScheduleIntent(text: string) {
  return /(agenda|agendar|reservar|programar|crear|separar|quiero una cita|hacer una cita)/.test(normalizeText(text));
}

function shouldIgnoreTranscript(text: string, durationMillis: number, hadVoice: boolean) {
  const normalized = normalizeText(text);
  if (!normalized) return true;
  if (!hadVoice && durationMillis < 2500) return true;
  if (durationMillis < 900) return true;

  const noisePhrases = new Set([
    'gracias',
    'muchas gracias',
    'ok',
    'okay',
    'si',
    'no',
    'bueno',
    'listo',
  ]);

  return durationMillis < 2600 && noisePhrases.has(normalized);
}

function buildAppointmentsAnswer(snapshot: AssistantSnapshot) {
  const appointment = snapshot.upcomingAppointments[0];
  if (!appointment) {
    return 'No tienes citas proximas agendadas. Puedo revisar los horarios disponibles cuando quieras agendar.';
  }

  const service = appointment.service?.name || 'tu servicio';
  const professional = appointment.staff?.full_name || 'el profesional';
  const date = formatLocalDateTime(new Date(appointment.start_at));
  return `Tu proxima cita es ${date} para ${service} con ${professional}.`;
}

function buildAvailabilityAnswer(snapshot: AssistantSnapshot) {
  const slots = snapshot.nextAvailableSlots.slice(0, 4);
  if (!slots.length) {
    return 'No encontre cupos disponibles en los proximos dias para este segmento. Intenta con otro profesional o fecha.';
  }

  return `Los cupos mas cercanos son: ${slots.map((slot) => `${slot.date} a las ${slot.time} con ${slot.staff_name}`).join('; ')}.`;
}

export function AIAssistantModal({ visible, onClose }: Props) {
  const { colors, toggleTheme, setTheme } = useTheme();
  const { profile, user } = useAuth();
  const { completedCount, loyaltyInfo, refresh } = useAppointments();
  const router = useRouter();
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [autoListen, setAutoListen] = useState(true);
  const scrollRef = useRef<ScrollView>(null);
  const audioRecorder = useAudioRecorder(recordingOptions);
  const recorderState = useAudioRecorderState(audioRecorder, 250);
  const hasHeardVoiceRef = useRef(false);
  const silenceStartedAtRef = useRef<number | null>(null);
  const stoppingRef = useRef(false);

  const wave1 = useSharedValue(1);
  const wave2 = useSharedValue(1);
  const wave3 = useSharedValue(1);
  const wave4 = useSharedValue(1);
  const wave5 = useSharedValue(1);
  const waves = useMemo(() => [wave1, wave2, wave3, wave4, wave5], [wave1, wave2, wave3, wave4, wave5]);

  useEffect(() => {
    if (isRecording) {
      waves.forEach((w, i) => {
        w.value = withRepeat(withSequence(withTiming(2.6, { duration: 280 + i * 35 }), withTiming(0.55, { duration: 280 + i * 35 }), withTiming(1, { duration: 230 })), -1, true);
      });
    } else {
      waves.forEach(w => { cancelAnimation(w); w.value = withTiming(1, { duration: 200 }); });
    }
  }, [isRecording, waves]);

  const runAssistant = useCallback(async (text: string) => {
    if (!user?.id) {
      setMessages(p => [...p, { role: 'assistant', text: 'Necesito que inicies sesion para consultar tus citas.' }]);
      return;
    }

    setMessages(p => [...p, { role: 'user', text }]);
    const fastIntent = detectFastIntent(text);
    const scheduleIntent = hasScheduleIntent(text);
    const snapshot = await fetchAssistantSnapshot(user.id, profile?.customer_segment, {
      includeAvailability: fastIntent === 'availability' || scheduleIntent,
    });

    if (fastIntent === 'appointments') {
      setMessages(p => [...p, { role: 'assistant', text: buildAppointmentsAnswer(snapshot) }]);
      return;
    }

    if (fastIntent === 'availability') {
      setMessages(p => [...p, { role: 'assistant', text: buildAvailabilityAnswer(snapshot) }]);
      return;
    }

    const response = await chatWithAssistant(text, {
      userName: profile?.full_name || user.email || 'Cliente',
      segment: profile?.customer_segment || snapshot.segment,
      currentTab: 'asistente',
      completedServices: completedCount,
      freeServicesAvailable: loyaltyInfo.freeServicesAvailable,
      snapshot,
    });

    if (response.action === 'schedule') {
      const scheduleResult = await scheduleAppointmentFromAssistant(user.id, snapshot, response.params || {});
      setMessages(p => [...p, { role: 'assistant', text: scheduleResult.text }]);
      if (scheduleResult.ok) {
        await refresh();
      }
      return;
    }

    setMessages(p => [...p, { role: 'assistant', text: response.text }]);

    if (response.action === 'navigate' && response.params?.tab) {
      const map: Record<string, string> = { resumen: '/(tabs)', citas: '/(tabs)/citas', galeria: '/(tabs)/galeria', ajustes: '/(tabs)/ajustes' };
      const route = map[response.params.tab];
      if (route) setTimeout(() => { onClose(); router.push(route as any); }, 900);
    } else if (response.action === 'theme') {
      if (response.params?.theme === 'toggle') toggleTheme();
      else if (response.params?.theme === 'dark' || response.params?.theme === 'light') setTheme(response.params.theme);
    }
  }, [completedCount, loyaltyInfo.freeServicesAvailable, onClose, profile?.customer_segment, profile?.full_name, refresh, router, setTheme, toggleTheme, user?.email, user?.id]);

  const stopRecording = useCallback(async (shouldProcess = true) => {
    if (stoppingRef.current || !isRecording) return;
    stoppingRef.current = true;
    setIsRecording(false);
    const hadVoice = hasHeardVoiceRef.current;
    const durationMillis = recorderState.durationMillis || 0;
    hasHeardVoiceRef.current = false;
    silenceStartedAtRef.current = null;

    try {
      await audioRecorder.stop();
      const uri = audioRecorder.uri;
      if (shouldProcess && uri && hadVoice && durationMillis >= 900) {
        setIsProcessing(true);
        const text = await transcribeAudio(uri);
        const cleanText = text.trim();
        if (!shouldIgnoreTranscript(cleanText, durationMillis, hadVoice)) {
          await runAssistant(cleanText);
        }
      }
    } catch {
      if (shouldProcess) {
        setMessages(p => [...p, { role: 'assistant', text: 'No pude procesar el audio. Intenta hablar de nuevo.' }]);
      }
    } finally {
      setIsProcessing(false);
      stoppingRef.current = false;
    }
  }, [audioRecorder, isRecording, recorderState.durationMillis, runAssistant]);

  const startRecording = useCallback(async () => {
    if (Platform.OS === 'web') {
      Alert.alert('Funcionalidad limitada', 'El asistente de voz no esta disponible en web.');
      return;
    }
    if (isRecording || isProcessing) return;

    const status = await AudioModule.requestRecordingPermissionsAsync();
    if (!status.granted) {
      Alert.alert('Permiso requerido', 'Se necesita el microfono');
      return;
    }

    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true, shouldPlayInBackground: false });
    await audioRecorder.prepareToRecordAsync(recordingOptions);
    audioRecorder.record();
    hasHeardVoiceRef.current = false;
    silenceStartedAtRef.current = null;
    setIsRecording(true);
  }, [audioRecorder, isProcessing, isRecording]);

  useEffect(() => {
    if (!visible) {
      setMessages([]);
      setAutoListen(true);
      void stopRecording(false);
      return;
    }

    if (autoListen && !isRecording && !isProcessing) {
      const timer = setTimeout(() => {
        void startRecording();
      }, 450);
      return () => clearTimeout(timer);
    }
  }, [autoListen, isProcessing, isRecording, startRecording, stopRecording, visible]);

  useEffect(() => {
    if (!isRecording || isProcessing) return;

    const now = Date.now();
    const metering = recorderState.metering;
    const duration = recorderState.durationMillis || 0;

    if (duration > 12000) {
      void stopRecording(true);
      return;
    }

    if (typeof metering !== 'number') return;

    const heardVoice = metering > -40;
    if (heardVoice && duration > 350) {
      hasHeardVoiceRef.current = true;
      silenceStartedAtRef.current = null;
      return;
    }

    if (hasHeardVoiceRef.current && metering < -55) {
      if (!silenceStartedAtRef.current) {
        silenceStartedAtRef.current = now;
      }

      if (now - silenceStartedAtRef.current > 900 && duration > 1100) {
        void stopRecording(true);
      }
    }
  }, [isProcessing, isRecording, recorderState.durationMillis, recorderState.metering, stopRecording]);

  useEffect(() => {
    if (visible && autoListen && !isProcessing && !isRecording && messages.length > 0) {
      const last = messages[messages.length - 1];
      if (last.role === 'assistant') {
        const timer = setTimeout(() => {
          void startRecording();
        }, 900);
        return () => clearTimeout(timer);
      }
    }
  }, [autoListen, isProcessing, isRecording, messages, startRecording, visible]);

  useEffect(() => { scrollRef.current?.scrollToEnd({ animated: true }); }, [messages]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <View style={[styles.modal, { backgroundColor: colors.background, borderColor: colors.surfaceBorder }]}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={[styles.aiIcon, { backgroundColor: colors.primaryLight }]}><Ionicons name="sparkles" size={20} color={colors.primary} /></View>
              <View>
                <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>Manager AI</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>{autoListen ? 'Escucha automatica activa' : 'Escucha pausada'}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose}><Ionicons name="close" size={24} color={colors.textSecondary} /></TouchableOpacity>
          </View>

          <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={styles.messagesContent}>
            {messages.length === 0 && !isProcessing && (
              <View style={styles.emptyState}>
                <Ionicons name="mic-outline" size={48} color={colors.primary} />
                <Text style={{ color: colors.textSecondary, fontSize: 15, textAlign: 'center' }}>Habla cuando aparezca escuchando</Text>
                <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: 'center' }}>Puedes preguntar por tus citas, disponibilidad o pedir que agende por voz.</Text>
              </View>
            )}
            {messages.map((m, i) => (
              <View key={`${m.role}-${i}`} style={[styles.bubble, m.role === 'user' ? { alignSelf: 'flex-end', backgroundColor: colors.primary } : { alignSelf: 'flex-start', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.surfaceBorder }]}>
                <Text style={{ color: m.role === 'user' ? '#1A1A2E' : colors.text, fontSize: 14 }}>{m.text}</Text>
              </View>
            ))}
            {isProcessing && <ActivityIndicator color={colors.primary} style={{ marginTop: 12 }} />}
          </ScrollView>

          <View style={styles.footer}>
            {isRecording && (
              <View style={styles.waveRow}>
                {waves.map((w, i) => (
                  <WaveBar key={i} progress={w} color={colors.primary} />
                ))}
              </View>
            )}
            <TouchableOpacity
              onPress={() => {
                if (isRecording) {
                  void stopRecording(true);
                } else {
                  setAutoListen(true);
                  void startRecording();
                }
              }}
              disabled={isProcessing}
              style={[styles.recBtn, { backgroundColor: isRecording ? colors.danger : colors.primary, shadowColor: isRecording ? colors.danger : colors.primary }]}
            >
              <Ionicons name={isRecording ? 'stop' : 'mic'} size={28} color={isRecording ? '#FFF' : '#1A1A2E'} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setAutoListen((value) => !value)} style={styles.modeButton}>
              <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '700' }}>
                {isProcessing ? 'Procesando...' : isRecording ? 'Escuchando, envia al hacer silencio' : autoListen ? 'Escucha automatica' : 'Toca para hablar'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function WaveBar({ progress, color }: { progress: SharedValue<number>; color: string }) {
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: progress.value }] }));
  return <Animated.View style={[styles.waveBar, { backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  modal: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderBottomWidth: 0, maxHeight: '84%', minHeight: '58%' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  aiIcon: { width: 38, height: 38, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  messagesContent: { padding: 20, gap: 12 },
  emptyState: { alignItems: 'center', paddingVertical: 40, gap: 12 },
  bubble: { padding: 12, borderRadius: 16, maxWidth: '86%' },
  footer: { alignItems: 'center', paddingVertical: 20, gap: 10 },
  waveRow: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 40 },
  waveBar: { width: 4, height: 20, borderRadius: 2 },
  recBtn: { width: 64, height: 64, borderRadius: 24, justifyContent: 'center', alignItems: 'center', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8 },
  modeButton: { paddingHorizontal: 12, paddingVertical: 6 },
});
