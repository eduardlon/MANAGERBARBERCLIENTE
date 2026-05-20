import React, { useState, useRef } from 'react';
import { View, Pressable, StyleSheet, PanResponder } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/contexts/ThemeContext';
import { AIAssistantModal } from '../../components/ai/AIAssistantModal';
import { RadialMenu } from '../../components/ui/RadialMenu';

const MENU_ROUTES = ['/(tabs)', '/(tabs)/citas', '/(tabs)/galeria', '/(tabs)/ajustes'] as const;

export default function TabLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [aiModalVisible, setAiModalVisible] = useState(false);
  const [radialMenuVisible, setRadialMenuVisible] = useState(false);
  const [fabPressed, setFabPressed] = useState(false);
  const [activeMenuIndex, setActiveMenuIndex] = useState<number | null>(null);
  const activeMenuIndexRef = useRef<number | null>(null);
  const dragMenuActiveRef = useRef(false);

  const updateActiveMenuIndex = (dx: number, dy: number) => {
    if (dy > -30) {
      activeMenuIndexRef.current = null;
      setActiveMenuIndex(null);
      return;
    }

    const index = dx < -74 ? 0 : dx < -18 ? 1 : dx < 54 ? 2 : 3;
    activeMenuIndexRef.current = index;
    setActiveMenuIndex(index);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => gestureState.dy < -8 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx),
      onPanResponderGrant: () => setFabPressed(true),
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy < -34) {
          dragMenuActiveRef.current = true;
          setRadialMenuVisible(true);
          updateActiveMenuIndex(gestureState.dx, gestureState.dy);
        }
      },
      onPanResponderRelease: () => {
        setFabPressed(false);
        const selectedIndex = activeMenuIndexRef.current;
        dragMenuActiveRef.current = false;
        setActiveMenuIndex(null);
        activeMenuIndexRef.current = null;

        if (selectedIndex !== null) {
          setRadialMenuVisible(false);
          router.push(MENU_ROUTES[selectedIndex] as any);
        }
      },
      onPanResponderTerminate: () => {
        setFabPressed(false);
        dragMenuActiveRef.current = false;
        setActiveMenuIndex(null);
        activeMenuIndexRef.current = null;
      },
    })
  ).current;

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.navBarInactive,
          tabBarStyle: {
            backgroundColor: colors.navBar,
            borderTopWidth: 1,
            borderTopColor: colors.navBarBorder,
            height: 70 + insets.bottom,
            paddingBottom: 10 + insets.bottom,
            paddingTop: 8,
            elevation: 0,
            shadowOpacity: 0,
          },
          tabBarLabelStyle: {
            fontSize: 10,
            fontWeight: '600',
            marginTop: 2,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Resumen',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="grid" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="citas"
          options={{
            title: 'Citas',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="calendar" size={size} color={color} />
            ),
          }}
        />
        {/* Placeholder screen for the center FAB - hidden tab */}
        <Tabs.Screen
          name="ai-placeholder"
          options={{
            title: '',
            tabBarIcon: () => null,
            tabBarButton: () => (
              <View style={[styles.fabContainer, { paddingBottom: insets.bottom }]} {...panResponder.panHandlers}>
                <Pressable
                  style={[
                    styles.fab,
                    fabPressed && styles.fabPressed,
                    {
                      backgroundColor: colors.primary,
                      shadowColor: colors.primary,
                    },
                  ]}
                  onLongPress={() => {
                    if (!dragMenuActiveRef.current) {
                      setAiModalVisible(true);
                    }
                  }}
                  delayLongPress={320}
                  onPressIn={() => setFabPressed(true)}
                  onPressOut={() => setFabPressed(false)}
                >
                  <Ionicons name="sparkles" size={24} color="#1A1A2E" />
                </Pressable>
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="galeria"
          options={{
            title: 'Galería',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="images" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="ajustes"
          options={{
            title: 'Ajustes',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="settings" size={size} color={color} />
            ),
          }}
        />
      </Tabs>

      <AIAssistantModal
        visible={aiModalVisible}
        onClose={() => setAiModalVisible(false)}
      />

      <RadialMenu 
        visible={radialMenuVisible} 
        onClose={() => {
          setRadialMenuVisible(false);
          setActiveMenuIndex(null);
          activeMenuIndexRef.current = null;
        }} 
        activeIndex={activeMenuIndex}
      />
    </>
  );
}

const styles = StyleSheet.create({
  fabContainer: {
    width: 60,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -28,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  fabPressed: {
    transform: [{ scale: 0.94 }],
  },
});
