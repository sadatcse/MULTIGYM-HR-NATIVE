import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View, Image, StyleSheet, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { AuthProvider, useAuth } from '../lib/auth';
import { usePushNavigation } from '../lib/push';
import { applyScheme, colors, currentScheme } from '../lib/theme';

function Splash() {
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }]}>
      <Animated.View entering={ZoomIn.springify().damping(12)}>
        <Image source={require('../../assets/logo.png')} style={{ width: 140, height: 140 }} resizeMode="contain" />
      </Animated.View>
      <Animated.Text entering={FadeIn.delay(300)} style={{ color: colors.goldText, fontWeight: '900', letterSpacing: 3, marginTop: 16 }}>
        STAFF
      </Animated.Text>
      <Animated.View entering={FadeIn.delay(500)} style={{ position: 'absolute', bottom: 80, alignItems: 'center', gap: 10 }}>
        <ActivityIndicator size="small" color={colors.gold} />
        <Animated.Text style={{ color: colors.dim, fontWeight: '700', fontSize: 12 }}>Loading…</Animated.Text>
      </Animated.View>
    </View>
  );
}

function RootNavigator() {
  const { user, ready } = useAuth();
  usePushNavigation(ready && !!user);
  if (!ready) return <Splash />;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'slide_from_right' }}>
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="leave/apply" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="leave/[id]" />
        <Stack.Screen name="notice/[id]" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="payslips" />
        <Stack.Screen name="my-assets" />
        <Stack.Screen name="maintenance/index" />
        <Stack.Screen name="maintenance/new" />
        <Stack.Screen name="letters" />
        <Stack.Screen name="letter/[id]" />
        <Stack.Screen name="approvals" />
        <Stack.Screen name="task/[id]" />
        <Stack.Screen name="chat/[id]" />
        <Stack.Screen name="chat/new" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack.Protected>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" options={{ animation: 'fade' }} />
        <Stack.Screen name="forgot-password" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  // Light or dark, following the phone's system setting. Switching rebuilds the
  // screens (key) so every style picks up the new colours; the session is kept.
  applyScheme(useColorScheme());
  const scheme = currentScheme();
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <View key={scheme} style={{ flex: 1, backgroundColor: colors.bg }}>
          <RootNavigator />
        </View>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
