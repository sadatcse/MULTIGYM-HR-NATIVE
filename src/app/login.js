import { useEffect, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown, FadeInUp, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { router } from 'expo-router';
import { useAuth } from '../lib/auth';
import { getRememberedEmail } from '../lib/api';
import { colors, createStyles, font } from '../lib/theme';
import { Button, Input, PressableScale } from '../components/ui';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [remember, setRemember] = useState(false);

  // Pre-fill the email saved by "Remember me" on a previous sign-in.
  useEffect(() => {
    getRememberedEmail()
      .then((saved) => {
        if (saved) {
          setEmail((cur) => cur || saved);
          setRemember(true);
        }
      })
      .catch(() => {});
  }, []);

  // Floating glow behind the logo + shake on error.
  const float = useSharedValue(0);
  const shake = useSharedValue(0);
  useEffect(() => {
    float.value = withRepeat(withSequence(withTiming(-10, { duration: 2200 }), withTiming(0, { duration: 2200 })), -1);
  }, [float]);
  const floatStyle = useAnimatedStyle(() => ({ transform: [{ translateY: float.value }] }));
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  const submit = async () => {
    if (!email || !password) {
      setError('Enter your email or mobile number, and your password');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await login(email, password, { remember });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (e) {
      setError(e.message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      shake.set(withSequence(withTiming(-10, { duration: 50 }), withTiming(10, { duration: 50 }), withTiming(-6, { duration: 50 }), withTiming(0, { duration: 50 })));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <LinearGradient colors={[colors.authA, colors.authB, colors.bg]} style={StyleSheet.absoluteFill} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
          {/* Entrance animation on the outer view, looping float on the inner
              one — Reanimated must not animate transform on both. */}
          <Animated.View entering={FadeInUp.duration(700)}>
            <Animated.View style={[styles.logoWrap, floatStyle]}>
              <View style={styles.glow} />
              <Image source={require('../../assets/logo.png')} style={{ width: 120, height: 120 }} resizeMode="contain" />
            </Animated.View>
          </Animated.View>
          <Animated.Text entering={FadeInDown.delay(150)} style={[font.h1, { textAlign: 'center' }]}>
            Welcome back
          </Animated.Text>
          <Animated.Text entering={FadeInDown.delay(250)} style={[font.small, { textAlign: 'center', marginTop: 6, marginBottom: 28 }]}>
            Sign in to your Multigym staff account
          </Animated.Text>

          <Animated.View entering={FadeInDown.delay(350).springify()}>
          <Animated.View style={[styles.card, shakeStyle]}>
            <Input label="Email or mobile number" icon="person-outline" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="username" placeholder="you@multigym.com or 01XXXXXXXXX" />
            <View>
              <Input label="Password" icon="lock-closed-outline" value={password} onChangeText={setPassword} secureTextEntry={!show} placeholder="••••••••" onSubmitEditing={submit} style={{ marginRight: 30 }} />
              {/* Absolute positioning lives on a plain wrapper: PressableScale
                  applies its style to the inner animated view, not the touch target. */}
              <View style={styles.eye}>
                <PressableScale onPress={() => setShow(!show)} style={{ padding: 4 }}>
                  <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.dim} />
                </PressableScale>
              </View>
            </View>
            {error ? (
              <Animated.View entering={FadeInDown} style={styles.error}>
                <Ionicons name="alert-circle" size={16} color={colors.red} />
                <Text style={{ color: colors.red, fontWeight: '700', flex: 1 }}>{error}</Text>
              </Animated.View>
            ) : null}
            <View style={styles.row}>
              <PressableScale onPress={() => setRemember(!remember)} disabled={busy} style={styles.remember} accessibilityRole="checkbox" accessibilityState={{ checked: remember }}>
                <View style={[styles.box, remember && styles.boxOn]}>
                  {remember && <Ionicons name="checkmark" size={14} color={colors.onGold} />}
                </View>
                <Text style={styles.rowText}>Remember me</Text>
              </PressableScale>
              <PressableScale onPress={() => router.push({ pathname: '/forgot-password', params: { email: email.includes('@') ? email.trim() : '' } })} disabled={busy}>
                <Text style={[styles.rowText, { color: colors.goldText }]}>Forgot password?</Text>
              </PressableScale>
            </View>
            <Button title={busy ? 'Signing in…' : 'Sign in'} icon="arrow-forward" onPress={submit} loading={busy} style={{ marginTop: 6 }} />
          </Animated.View>
          </Animated.View>

        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = createStyles(() => ({
  wrap: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  logoWrap: { alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  glow: { position: 'absolute', width: 170, height: 170, borderRadius: 85, backgroundColor: `${colors.gold}22` },
  card: { backgroundColor: `${colors.card}EE`, borderRadius: 28, padding: 20, borderWidth: 1, borderColor: colors.border },
  eye: { position: 'absolute', right: 10, top: 30, height: 52, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, marginTop: -2 },
  remember: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  box: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: colors.dim, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  rowText: { color: colors.muted, fontWeight: '700', fontSize: 13 },
  error: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: `${colors.red}15`, padding: 12, borderRadius: 14, marginBottom: 10 },
}));
