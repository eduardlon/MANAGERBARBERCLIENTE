import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Device from 'expo-device';
import Constants, { AppOwnership } from 'expo-constants';
import { supabase } from '@/lib/supabase';

// Check if we are running in Expo Go
const isExpoGo = Constants.appOwnership === 'expo' || Constants.appOwnership === AppOwnership.Expo;

let Notifications: any = null;

// Only require expo-notifications on native platforms. It causes issues on web without specific setup and breaks Node SSR.
if (!isExpoGo && Platform.OS !== 'web') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    Notifications = require('expo-notifications');
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowInForeground: true,
      } as any),
    });
  } catch (e) {
    console.warn('Push notifications module not found', e);
  }
}

async function registerForPushNotificationsAsync(): Promise<string | null> {
  // Push notifications shouldn't run on the web without specific setup,
  // and they break Node SSR with localStorage errors.
  if (Platform.OS === 'web') {
    return null;
  }

  if (isExpoGo || !Notifications) {
    console.log('Push notifications are not supported in Expo Go.');
    return null;
  }

  if (!Device.isDevice) {
    console.log('Push notifications require a physical device');
    return null;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Manager Barber',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return null;
  }

  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  const token = (await Notifications.getExpoPushTokenAsync({
    projectId: projectId || undefined,
  })).data;

  return token;
}

export function usePushNotifications(userId?: string) {
  const notificationListener = useRef<any>(null);
  const responseListener = useRef<any>(null);

  useEffect(() => {
    if (!userId) return;

    registerForPushNotificationsAsync().then(async (token) => {
      if (token) {
        // Save token to profile
        await supabase
          .from('profiles')
          .update({ push_token: token })
          .eq('id', userId);
      }
    });

    if (Notifications) {
      notificationListener.current = Notifications.addNotificationReceivedListener((notification: any) => {
        console.log('Notification received:', notification);
      });

      responseListener.current = Notifications.addNotificationResponseReceivedListener((response: any) => {
        console.log('Notification response:', response);
      });
    }

    return () => {
      if (notificationListener.current) {
        notificationListener.current.remove();
      }
      if (responseListener.current) {
        responseListener.current.remove();
      }
    };
  }, [userId]);
}
