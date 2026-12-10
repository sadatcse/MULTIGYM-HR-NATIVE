import { useEffect } from 'react';
import { ActivityIndicator, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors, createStyles, font, radius, shadow, statusColor, statusLabel } from '../lib/theme';
import { titleCase } from '../lib/format';

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------

export function Screen({ children, scroll = true, refreshing, onRefresh, padded = true, edges = ['top'] }) {
  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[padded && styles.pad, { paddingBottom: 120 }]}
      showsVerticalScrollIndicator={false}
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.gold} colors={[colors.goldDeep]} /> : undefined}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1 }, padded && styles.pad]}>{children}</View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <LinearGradient colors={[colors.screenTop, colors.bg, colors.bg]} locations={[0, 0.3, 1]} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={{ flex: 1 }} edges={edges}>
        {body}
      </SafeAreaView>
    </View>
  );
}

export function Header({ title, subtitle, right, onBack }) {
  return (
    <Animated.View entering={FadeInDown.duration(400)} style={styles.header}>
      {onBack && (
        <PressableScale onPress={onBack} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </PressableScale>
      )}
      <View style={{ flex: 1 }}>
        <Text style={font.h1} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={[font.small, { marginTop: 2 }]}>{subtitle}</Text> : null}
      </View>
      {right}
    </Animated.View>
  );
}

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

// Pressable with spring scale feedback + light haptic.
export function PressableScale({ children, onPress, style, disabled, haptic = true, ...rest }) {
  const scale = useSharedValue(1);
  const aStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      disabled={disabled}
      onPressIn={() => scale.set(withSpring(0.96, { damping: 15, stiffness: 300 }))}
      onPressOut={() => scale.set(withSpring(1, { damping: 12, stiffness: 250 }))}
      onPress={(e) => {
        if (haptic) Haptics.selectionAsync().catch(() => {});
        onPress?.(e);
      }}
      {...rest}
    >
      <Animated.View style={[style, aStyle, disabled && { opacity: 0.5 }]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Card({ children, style, index = 0, onPress, glow }) {
  const content = (
    <View style={[styles.card, glow && { borderColor: `${colors.gold}55` }, style]}>{children}</View>
  );
  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 12) * 60).springify().damping(18)}>
      {onPress ? <PressableScale onPress={onPress}>{content}</PressableScale> : content}
    </Animated.View>
  );
}

export function Button({ title, onPress, variant = 'gold', icon, loading, disabled, style }) {
  const bg = { gold: colors.gold, red: colors.red, ghost: colors.card, green: colors.green, dark: colors.cardHi }[variant];
  const fg = variant === 'gold' || variant === 'red' || variant === 'green' ? colors.onGold : variant === 'dark' ? colors.gold : colors.text;
  return (
    <PressableScale onPress={onPress} disabled={disabled || loading} style={[styles.btn, { backgroundColor: bg }, variant === 'gold' && styles.btnShadow, variant === 'ghost' && { borderWidth: 1, borderColor: colors.border }, style]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={18} color={fg} />}
          <Text style={[styles.btnText, { color: fg }]}>{title}</Text>
        </>
      )}
    </PressableScale>
  );
}

export function Input({ label, icon, style, multiline, ...props }) {
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Text style={[font.label, { marginBottom: 6 }]}>{label}</Text> : null}
      <View style={[styles.inputWrap, multiline && { alignItems: 'flex-start', paddingVertical: 10 }]}>
        {icon && <Ionicons name={icon} size={18} color={colors.dim} style={{ marginRight: 10, marginTop: multiline ? 2 : 0 }} />}
        <TextInput
          placeholderTextColor={colors.dim}
          style={[styles.input, multiline && { minHeight: 80, textAlignVertical: 'top' }, style]}
          multiline={multiline}
          {...props}
        />
      </View>
    </View>
  );
}

export function Badge({ status, label, color }) {
  const c = color || statusColor[status] || colors.slate;
  return (
    <View style={[styles.badge, { backgroundColor: `${c}22`, borderColor: `${c}55` }]}>
      <Text style={[styles.badgeText, { color: c }]}>{label || statusLabel[status] || titleCase(status)}</Text>
    </View>
  );
}

export function Avatar({ name = '', photo, size = 44 }) {
  if (photo) return <Image source={{ uri: photo }} style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: colors.card }} />;
  const initials = name.split(' ').map((p) => p[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
  return (
    <LinearGradient colors={[colors.goldLight, colors.gold, colors.goldDeep]} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontWeight: '800', color: colors.onGold, fontSize: size * 0.36 }}>{initials || '?'}</Text>
    </LinearGradient>
  );
}

// Horizontal bar that animates to `progress` (0..1).
export function ProgressBar({ progress = 0, color = colors.gold, height = 6, delay = 0 }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withDelay(delay, withTiming(Math.max(0, Math.min(1, progress)), { duration: 900 }));
  }, [progress, delay, w]);
  const aStyle = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={{ height, borderRadius: height, backgroundColor: colors.border, overflow: 'hidden' }}>
      <Animated.View style={[{ height, borderRadius: height, backgroundColor: color }, aStyle]} />
    </View>
  );
}

// Softly pulsing dot for "live" / "current step" indicators.
export function PulseDot({ color = colors.green, size = 10 }) {
  const s = useSharedValue(1);
  useEffect(() => {
    s.value = withRepeat(withSequence(withTiming(1.8, { duration: 900 }), withTiming(1, { duration: 900 })), -1);
  }, [s]);
  const ring = useAnimatedStyle(() => ({ transform: [{ scale: s.value }], opacity: 2 - s.value }));
  return (
    <View style={{ width: size * 2, height: size * 2, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', width: size, height: size, borderRadius: size, backgroundColor: color }, ring]} />
      <View style={{ width: size, height: size, borderRadius: size, backgroundColor: color }} />
    </View>
  );
}

export function SectionTitle({ title, action, onAction }) {
  return (
    <View style={styles.section}>
      <Text style={font.h3}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction}>
          <Text style={{ color: colors.goldText, fontWeight: '800', fontSize: 13 }}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Empty({ icon = 'file-tray-outline', title, text }) {
  return (
    <Animated.View entering={FadeInDown} style={{ alignItems: 'center', paddingVertical: 40 }}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={30} color={colors.gold} />
      </View>
      <Text style={[font.h3, { marginTop: 14 }]}>{title}</Text>
      {text ? <Text style={[font.small, { textAlign: 'center', marginTop: 6, maxWidth: 260 }]}>{text}</Text> : null}
    </Animated.View>
  );
}

// Shimmering placeholder blocks while loading.
export function Skeleton({ rows = 4, height = 70 }) {
  const o = useSharedValue(0.4);
  useEffect(() => {
    o.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
  }, [o]);
  const aStyle = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <View style={{ gap: 12 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <Animated.View key={i} style={[{ height, borderRadius: radius.lg, backgroundColor: colors.card }, aStyle]} />
      ))}
    </View>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <View style={[styles.card, { borderColor: `${colors.red}55`, alignItems: 'center' }]}>
      <Ionicons name="cloud-offline-outline" size={26} color={colors.red} />
      <Text style={[font.small, { color: colors.text, textAlign: 'center', marginVertical: 8 }]}>{message}</Text>
      {onRetry && <Button title="Try again" variant="ghost" onPress={onRetry} />}
    </View>
  );
}

export const styles = createStyles(() => ({
  pad: { paddingHorizontal: 18, paddingTop: 8 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18, marginTop: 4 },
  backBtn: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, ...shadow },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 12, ...shadow },
  btn: { height: 52, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 18 },
  btnShadow: { shadowColor: colors.gold, shadowOpacity: 0.28, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  btnText: { fontWeight: '800', fontSize: 15 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bg2, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14 },
  input: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '600', paddingVertical: 14 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1, alignSelf: 'flex-start' },
  badgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.2 },
  section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, marginBottom: 12 },
  emptyIcon: { width: 64, height: 64, borderRadius: 22, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
}));
