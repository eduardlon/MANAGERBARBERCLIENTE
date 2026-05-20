import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GluestackUIProvider } from '@gluestack-ui/themed';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider, useTheme } from '@/contexts/ThemeContext';

function RootLayoutContent() {
  const { isDark } = useTheme();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <GluestackRoot>
        <AuthProvider>
          <RootLayoutContent />
        </AuthProvider>
      </GluestackRoot>
    </ThemeProvider>
  );
}

function GluestackRoot({ children }: { children: React.ReactNode }) {
  const { mode } = useTheme();

  return (
    <GluestackUIProvider colorMode={mode}>
      {children}
    </GluestackUIProvider>
  );
}
