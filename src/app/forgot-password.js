import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import { api } from '../lib/api';
import { colors, createStyles, font } from '../lib/theme';
import { Button, Input, PressableScale } from '../components/ui';

// Forgot password: email → 6-digit code sent by email → verify → new password.
const STEPS = {
  email: { icon: 'mail-unread-outline', title: 'Forgot password?', text: 'Enter your account email and we will send you a 6-digit code.' },
  code: { icon: 'keypad-outline', title: 'Check your email', text: 'Enter the 6-digit code we sent to' },
  password: { icon: 'lock-open-outline', title: 'Set a new password', text: 'Choose a password with at least 6 characters.' },
  done: { icon: 'checkmark-circle-outline', title: 'Password updated', text: 'You can now sign in with your new password.' },
};

export default function ForgotPassword() {
  const params = useLocalSearchParams();
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState(typeof params.email === 'string' ? params.email : '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e.message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    } finally {
      setBusy(false);
    }
  };

  const cleanEmail = email.trim().toLowerCase();

  const sendCode = () =>
    run(async () => {
      if (!/\S+@\S+\.\S+/.test(cleanEmail)) throw new Error('Enter a valid email address');
      const res = await api('/employee/forgot-password', { method: 'POST', body: { email: cleanEmail } });
      setInfo(res?.message || 'Code sent');
      setCode('');
      setCooldown(60);
      setStep('code');
    });

  const verify = () =>
    run(async () => {
      if (!/^\d{6}$/.test(code)) throw new Error('Enter the 6-digit code');
      await api('/employee/verify-reset-code', { method: 'POST', body: { email: cleanEmail, code } });
      setInfo('');
      setStep('password');
    });

  const reset = () =>
    run(async () => {
      if (password.length < 6) throw new Error('Password must be at least 6 characters');
      if (password !== confirm) throw new Error('Passwords do not match');
      await api('/employee/reset-password', { method: 'POST', body: { email: cleanEmail, code, newPassword: password } });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setStep('done');
    });

  const meta = STEPS[step];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <LinearGradient colors={[colors.authA, colors.authB, colors.bg]} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={{ paddingHorizontal: 18, paddingTop: 8 }}>
          <PressableScale onPress={() => (step === 'code' || step === 'password' ? setStep(step === 'code' ? 'email' : 'code') : router.back())} style={styles.back}>
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </PressableScale>
        </View>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
            <Animated.View key={step} entering={FadeInRight.duration(300)}>
              <View style={styles.iconWrap}>
                <Ionicons name={meta.icon} size={34} color={step === 'done' ? colors.green : colors.gold} />
              </View>
              <Text style={[font.h1, { textAlign: 'center' }]}>{meta.title}</Text>
              <Text style={[font.small, { textAlign: 'center', marginTop: 6, marginBottom: 24 }]}>
                {meta.text}
                {step === 'code' ? <Text style={{ color: colors.goldText }}>{`\n${cleanEmail}`}</Text> : null}
              </Text>

              <View style={styles.card}>
                {step === 'email' && (
                  <>
                    <Input label="Email" icon="mail-outline" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="you@multigym.com" onSubmitEditing={sendCode} />
                    <Button title="Send code" icon="send" onPress={sendCode} loading={busy} />
                  </>
                )}

                {step === 'code' && (
                  <>
                    {info ? <Text style={styles.info}>{info}</Text> : null}
                    <Input label="Verification code" icon="keypad-outline" value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" placeholder="••••••" maxLength={6} style={{ letterSpacing: 8, fontSize: 20 }} onSubmitEditing={verify} />
                    <Button title="Verify code" icon="shield-checkmark-outline" onPress={verify} loading={busy} />
                    <PressableScale onPress={sendCode} disabled={busy || cooldown > 0} style={{ alignSelf: 'center', marginTop: 16 }}>
                      <Text style={{ color: cooldown > 0 ? colors.dim : colors.gold, fontWeight: '800', fontSize: 13 }}>
                        {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
                      </Text>
                    </PressableScale>
                  </>
                )}

                {step === 'password' && (
                  <>
                    <View>
                      <Input label="New password" icon="lock-closed-outline" value={password} onChangeText={setPassword} secureTextEntry={!show} placeholder="••••••••" style={{ marginRight: 30 }} />
                      <View style={styles.eye}>
                        <PressableScale onPress={() => setShow(!show)} style={{ padding: 4 }}>
                          <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.dim} />
                        </PressableScale>
                      </View>
                    </View>
                    <Input label="Confirm password" icon="lock-closed-outline" value={confirm} onChangeText={setConfirm} secureTextEntry={!show} placeholder="••••••••" onSubmitEditing={reset} />
                    <Button title="Update password" icon="checkmark" onPress={reset} loading={busy} />
                  </>
                )}

                {step === 'done' && <Button title="Back to sign in" icon="log-in-outline" onPress={() => router.back()} />}

                {error ? (
                  <Animated.View entering={FadeInDown} style={styles.error}>
                    <Ionicons name="alert-circle" size={16} color={colors.red} />
                    <Text style={{ color: colors.red, fontWeight: '700', flex: 1 }}>{error}</Text>
                  </Animated.View>
                ) : null}
              </View>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = createStyles(() => ({
  wrap: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  back: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  iconWrap: { alignSelf: 'center', width: 76, height: 76, borderRadius: 26, backgroundColor: `${colors.gold}18`, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  card: { backgroundColor: `${colors.card}EE`, borderRadius: 28, padding: 20, borderWidth: 1, borderColor: colors.border },
  eye: { position: 'absolute', right: 10, top: 30, height: 52, justifyContent: 'center' },
  info: { color: colors.muted, fontWeight: '600', fontSize: 12, marginBottom: 12, lineHeight: 18 },
  error: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: `${colors.red}15`, padding: 12, borderRadius: 14, marginTop: 12 },
}));
