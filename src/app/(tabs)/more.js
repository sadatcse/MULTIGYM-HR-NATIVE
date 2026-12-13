import { useCallback } from 'react';
import { Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useAuth } from '../../lib/auth';
import { useApi } from '../../lib/useApi';
import { colors, createStyles, font, radius } from '../../lib/theme';
import { Avatar, Header, PressableScale, Screen } from '../../components/ui';

// Everything that doesn't have its own tab.
export default function More() {
  const { user } = useAuth();
  const notices = useApi('/notice/my-notices');
  const approvals = useApi('/leave/pending-for-me');
  useFocusEffect(
    useCallback(() => {
      notices.reload();
      approvals.reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  const unread = notices.data?.data?.stats?.unread || 0;
  const pendingAck = notices.data?.data?.stats?.pendingAck || 0;
  const toApprove = approvals.data?.data?.length || 0;
  const isApprover = (approvals.data?.stages || []).length > 0;

  const items = [
    { icon: 'notifications', color: colors.blue, title: 'Notices', sub: pendingAck ? `${pendingAck} to acknowledge` : 'Announcements from management', go: '/notices', badge: unread },
    { icon: 'calendar', color: colors.purple, title: 'Duty Roster', sub: 'Your upcoming duties', go: '/roster' },
    { icon: 'wallet', color: colors.green, title: 'My Payslips', sub: 'Monthly salary statements', go: '/payslips' },
    { icon: 'cube', color: colors.blue, title: 'My Assets', sub: 'Uniforms, keys and equipment issued to you', go: '/my-assets' },
    { icon: 'construct', color: colors.amber, title: 'Maintenance', sub: 'Report a broken asset — scan its sticker', go: '/maintenance' },
    { icon: 'document-text', color: colors.goldText, title: 'My Letters', sub: 'Official letters from HR — view, print, share PDF', go: '/letters' },
    isApprover && { icon: 'checkmark-done', color: colors.goldText, title: 'Approvals', sub: toApprove ? `${toApprove} leave waiting for you` : 'Nothing waiting', go: '/approvals', badge: toApprove },
    { icon: 'person-circle', color: colors.cyan, title: 'My Profile', sub: 'Details, career history, password', go: '/profile' },
  ].filter(Boolean);

  return (
    <Screen>
      <Header title="More" />
      <PressableScale onPress={() => router.push('/profile')} style={styles.me}>
        <Avatar name={user?.name} photo={user?.photo} size={56} />
        <View style={{ flex: 1 }}>
          <Text style={font.h2} numberOfLines={1}>{user?.name}</Text>
          <Text style={[font.small, { color: colors.goldText }]} numberOfLines={1}>{user?.jobPosition || 'Staff'} · {user?.branches?.[0] || '—'}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.dim} />
      </PressableScale>
      {items.map((it, i) => (
        <Animated.View key={it.title} entering={FadeInDown.delay(i * 60).springify().damping(18)}>
          <PressableScale onPress={() => router.push(it.go)} style={styles.row}>
            <View style={[styles.icon, { backgroundColor: `${it.color}22` }]}>
              <Ionicons name={it.icon} size={22} color={it.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={font.h3}>{it.title}</Text>
              <Text style={font.small}>{it.sub}</Text>
            </View>
            {it.badge ? (
              <View style={styles.badge}><Text style={{ color: '#fff', fontWeight: '900', fontSize: 11 }}>{it.badge > 99 ? '99+' : it.badge}</Text></View>
            ) : null}
            <Ionicons name="chevron-forward" size={18} color={colors.dim} />
          </PressableScale>
        </Animated.View>
      ))}
    </Screen>
  );
}

const styles = createStyles(() => ({
  me: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: radius.xl, backgroundColor: colors.card, borderWidth: 1, borderColor: `${colors.gold}44`, marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, marginBottom: 10 },
  icon: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  badge: { minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
}));
