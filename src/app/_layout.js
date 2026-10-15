import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, Image, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { AuthProvider, useAuth } from '../lib/auth';
import { colors } from '../lib/theme';

function Splash() {
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }]}>
      <Animated.View entering={ZoomIn.springify().damping(12)}>
        <Image source={require('../../assets/logo.png')} style={{ width: 140, height: 140 }} resizeMode="contain" />
      </Animated.View>
      <Animated.Text entering={FadeIn.delay(300)} style={{ color: colors.gold, fontWeight: '900', letterSpacing: 3, marginTop: 16 }}>
        STAFF
      </Animated.Text>
    </View>
  );
}

function RootNavigator() {
  const { user, ready } = useAuth();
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
        <Stack.Screen name="approvals" />
        <Stack.Screen name="task/[id]" />
        <Stack.Screen name="chat/[id]" />
        <Stack.Screen name="chat/new" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack.Protected>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" options={{ animation: 'fade' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
