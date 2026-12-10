import { useEffect } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { api } from './api';
import { storage } from './storage';

// Phone notifications (HR letters, reply deadlines, reminders) through the
// Expo push service. Push works in a development / store build; Expo Go on
// Android cannot receive it (SDK 53+), so failures here are silent.

const TOKEN_KEY = 'push_token';

// Show alerts while the app is open, too.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

/** Asks for permission (once) and registers this phone for the signed-in employee. */
export async function registerForPush() {
  if (Platform.OS === 'web') return null;
  try {
    // Android 13+ only shows the permission prompt once a channel exists.
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'HR alerts',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#E6BB60',
      });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') ({ status } = await Notifications.requestPermissionsAsync());
    if (status !== 'granted') return null;

    const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    if (!token) return null;
    await api('/push/token', { method: 'POST', body: { token } });
    await storage.setItem(TOKEN_KEY, token);
    return token;
  } catch {
    return null;
  }
}

/** Stops notifications to this phone (call while still signed in). */
export async function unregisterFromPush() {
  try {
    const token = await storage.getItem(TOKEN_KEY);
    if (!token) return;
    await storage.removeItem(TOKEN_KEY);
    await api('/push/token', { method: 'DELETE', body: { token } });
  } catch {
    // signing out must not fail because of this
  }
}

// Opens the screen a notification points to (data.url, e.g. "/letter/<id>"
// or "/task/<id>") when the employee taps it — also when the tap started the app.
export function usePushNavigation(enabled) {
  const last = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!enabled || !last) return;
    const url = last.notification?.request?.content?.data?.url;
    if (typeof url === 'string' && url.startsWith('/')) {
      router.push(url);
      Notifications.clearLastNotificationResponseAsync?.().catch(() => {});
    }
  }, [enabled, last]);
}
