import { useEffect, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown, FadeInUp, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useAuth } from '../lib/auth';
import { DEFAULT_SERVER, getServer, setServer } from '../lib/api';
import { colors, font } from '../lib/theme';
import { Button, Input, PressableScale } from '../components/ui';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [serverOpen, setServerOpen] = useState(false);
  const [server, setServerText] = useState(getServer());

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
      setError('Enter your email and password');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (serverOpen && server) await setServer(server);
      await login(email, password);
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
      <LinearGradient colors={['#2a1f08', '#0d0b06', colors.bg]} style={StyleSheet.absoluteFill} />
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
            <Input label="Email" icon="mail-outline" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="you@multigym.com" />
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
            <Button title="Sign in" icon="arrow-forward" onPress={submit} loading={busy} style={{ marginTop: 6 }} />
          </Animated.View>
          </Animated.View>

          <PressableScale onPress={() => setServerOpen(!serverOpen)} style={{ alignSelf: 'center', marginTop: 22, flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <Ionicons name="server-outline" size={14} color={colors.dim} />
            <Text style={{ color: colors.dim, fontWeight: '700', fontSize: 12 }}>Server settings</Text>
          </PressableScale>
          {serverOpen && (
            <Animated.View entering={FadeInDown} style={{ marginTop: 12 }}>
              <Input label="Backend URL" icon="globe-outline" value={server} onChangeText={setServerText} autoCapitalize="none" placeholder="http://192.168.0.10:8000/api" />
              <PressableScale onPress={() => setServerText(DEFAULT_SERVER)} style={{ alignSelf: 'flex-start', marginTop: -6 }}>
                <Text style={{ color: colors.gold, fontWeight: '800', fontSize: 12 }}>Reset to default ({DEFAULT_SERVER})</Text>
              </PressableScale>
            </Animated.View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  logoWrap: { alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  glow: { position: 'absolute', width: 170, height: 170, borderRadius: 85, backgroundColor: `${colors.gold}22` },
  card: { backgroundColor: `${colors.card}EE`, borderRadius: 28, padding: 20, borderWidth: 1, borderColor: colors.border },
  eye: { position: 'absolute', right: 10, top: 30, height: 52, justifyContent: 'center' },
  error: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: `${colors.red}15`, padding: 12, borderRadius: 14, marginBottom: 10 },
});
