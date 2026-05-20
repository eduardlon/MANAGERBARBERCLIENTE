import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { BackgroundGlow } from '../../components/ui/BackgroundGlow';
import { ShootingStars } from '../../components/ui/ShootingStars';
import { InstitutionalLogos } from '@/components/auth/InstitutionalLogos';
import { Spacing, BorderRadius } from '@/theme';

type AuthMode = 'login' | 'register';
type Segment = 'barberia' | 'spa';

export default function LoginScreen() {
  const { colors, isDark, setAccentSegment } = useTheme();
  const { signInWithEmail, signUpWithEmail } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [mode, setMode] = useState<AuthMode>('login');
  const [segment, setSegment] = useState<Segment>('barberia');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setAccentSegment(segment);
  }, [segment, setAccentSegment]);

  const handleSubmit = async () => {
    if (!email || !password || (mode === 'register' && !fullName)) {
      Alert.alert('Error', 'Por favor llena todos los campos');
      return;
    }

    setIsLoading(true);
    let error;

    if (mode === 'login') {
      const res = await signInWithEmail(email, password);
      error = res.error;
    } else {
      const res = await signUpWithEmail(email, password, fullName, segment);
      error = res.error;
      if (!error) {
        Alert.alert('Exito', 'Cuenta creada exitosamente');
      }
    }

    if (error) {
      Alert.alert('Error', error);
    } else if (mode === 'login') {
      router.replace('/(tabs)');
    }
    setIsLoading(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <BackgroundGlow />
      <ShootingStars />

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 18}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: insets.top + Spacing.xl,
              paddingBottom: insets.bottom + 140,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets
        >
          <View style={styles.logoSection}>
            <Image
              source={require('@/assets/images/logo.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
            <Text style={[styles.brandSubtitle, { color: colors.textSecondary }]}>
              {mode === 'login' ? 'Bienvenido de nuevo' : 'Crea tu cuenta'}
            </Text>
            <InstitutionalLogos isDark={isDark} />
          </View>

          <View
            style={[
              styles.formCard,
              {
                backgroundColor: colors.surface + 'E8',
                borderColor: colors.surfaceBorder,
                shadowColor: colors.primary,
              },
            ]}
          >
            <View style={[styles.tabContainer, { backgroundColor: colors.background }]}>
              <TouchableOpacity
                style={[styles.tab, mode === 'login' && [styles.activeTab, { backgroundColor: colors.surfaceElevated }]]}
                onPress={() => setMode('login')}
              >
                <Text style={[styles.tabText, mode === 'login' ? { color: colors.primary } : { color: colors.textSecondary }]}>
                  Ingresar
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, mode === 'register' && [styles.activeTab, { backgroundColor: colors.surfaceElevated }]]}
                onPress={() => setMode('register')}
              >
                <Text style={[styles.tabText, mode === 'register' ? { color: colors.primary } : { color: colors.textSecondary }]}>
                  Registrarse
                </Text>
              </TouchableOpacity>
            </View>

            {mode === 'register' && (
              <View style={styles.segmentContainer}>
                <Text style={[styles.segmentLabel, { color: colors.text }]}>Que servicio prefieres?</Text>
                <View style={styles.segmentRow}>
                  <TouchableOpacity
                    style={[
                      styles.segmentBtn,
                      { borderColor: segment === 'barberia' ? colors.primary : colors.surfaceBorder },
                      segment === 'barberia' && { backgroundColor: colors.primary + '15' },
                    ]}
                    onPress={() => setSegment('barberia')}
                  >
                    <Ionicons name="cut-outline" size={20} color={segment === 'barberia' ? colors.primary : colors.textSecondary} />
                    <Text style={[styles.segmentText, { color: segment === 'barberia' ? colors.primary : colors.textSecondary }]}>
                      Barberia
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.segmentBtn,
                      { borderColor: segment === 'spa' ? colors.primary : colors.surfaceBorder },
                      segment === 'spa' && { backgroundColor: colors.primary + '15' },
                    ]}
                    onPress={() => setSegment('spa')}
                  >
                    <Ionicons name="leaf-outline" size={20} color={segment === 'spa' ? colors.primary : colors.textSecondary} />
                    <Text style={[styles.segmentText, { color: segment === 'spa' ? colors.primary : colors.textSecondary }]}>
                      Spa
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {mode === 'register' && (
              <Input
                label="Nombre completo"
                placeholder="Ej. Juan Perez"
                value={fullName}
                onChangeText={setFullName}
                autoCapitalize="words"
                returnKeyType="next"
              />
            )}

            <Input
              label="Correo electronico"
              placeholder="ejemplo@correo.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
            />

            <Input
              label="Contrasena"
              placeholder="Min. 6 caracteres"
              value={password}
              onChangeText={setPassword}
              isPassword
              autoComplete="password"
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
            />

            {mode === 'login' && (
              <TouchableOpacity style={styles.forgotPassword}>
                <Text style={[styles.forgotText, { color: colors.primary }]}>
                  Olvidaste tu contrasena?
                </Text>
              </TouchableOpacity>
            )}

            <Button
              title={mode === 'login' ? 'Ingresar a mi cuenta' : 'Crear cuenta'}
              onPress={handleSubmit}
              loading={isLoading}
              size="lg"
              style={styles.submitButton}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  keyboardView: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    minHeight: '100%',
    paddingHorizontal: Spacing.xl,
    justifyContent: 'center',
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: Spacing.xxl,
  },
  logoImage: {
    width: 220,
    height: 140,
    marginBottom: Spacing.md,
  },
  brandSubtitle: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  formCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: Spacing.xl,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.18,
    shadowRadius: 26,
    elevation: 10,
  },
  tabContainer: {
    flexDirection: 'row',
    borderRadius: BorderRadius.lg,
    padding: 4,
    marginBottom: Spacing.xl,
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    borderRadius: BorderRadius.md,
  },
  activeTab: {
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '800',
  },
  segmentContainer: {
    marginBottom: Spacing.xl,
  },
  segmentLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: Spacing.sm,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    gap: 8,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '700',
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: Spacing.xl,
    marginTop: -Spacing.sm,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '700',
  },
  submitButton: {
    marginTop: Spacing.md,
    borderRadius: BorderRadius.xl,
  },
});
