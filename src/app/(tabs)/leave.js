import { useCallback } from 'react';
import { Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useApi } from '../../lib/useApi';
import { colors, createStyles, font, radius } from '../../lib/theme';
import { fmtShort } from '../../lib/format';
import { Card, Empty, ErrorBox, Header, PressableScale, ProgressBar, Screen, SectionTitle, Skeleton } from '../../components/ui';
import { LeaveBadge, LeaveStepper } from '../../components/leave';

export default function Leave() {
  const balance = useApi('/leave/my-balance');
  const list = useApi('/leave/my', { limit: 50 });
  useFocusEffect(
    useCallback(() => {
      balance.reload();
      list.reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  const apps = list.data?.data || [];

  return (
    <View style={{ flex: 1 }}>
      <Screen refreshing={list.refreshing} onRefresh={() => { balance.refresh(); list.refresh(); }}>
        <Header title="Leave" subtitle="In-Charge → Admin & HR → Director" />

        <View style={styles.balances}>
          {balance.loading ? <Skeleton rows={1} height={110} /> : (balance.data?.data || []).map((b, i) => (
            <Animated.View key={b.leaveTypeId} entering={FadeInDown.delay(i * 70).springify()} style={styles.bal}>
              <Text style={font.label} numberOfLines={1}>{b.leaveTypeName}</Text>
              <Text style={styles.balNum}>{b.remaining}<Text style={{ fontSize: 13, color: colors.muted }}> / {b.allowed}</Text></Text>
              <ProgressBar progress={b.allowed ? b.taken / b.allowed : 0} delay={150 + i * 100} height={5} color={b.isPaid ? colors.gold : colors.red} />
              <Text style={[font.small, { fontSize: 10, marginTop: 6 }]}>Taken {b.taken}{b.pending ? ` · Pending ${b.pending}` : ''}</Text>
            </Animated.View>
          ))}
        </View>

        <SectionTitle title="My applications" />
        {list.error ? <ErrorBox message={list.error} onRetry={list.reload} /> : list.loading ? <Skeleton /> : !apps.length ? (
          <Empty icon="airplane-outline" title="No applications yet" text="Tap the + button to apply for leave." />
        ) : (
          apps.map((a, i) => (
            <Card key={a._id} index={i} onPress={() => router.push(`/leave/${a._id}`)}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                <View style={{ flex: 1 }}>
                  <Text style={font.h3}>{a.leaveTypeName} · {a.totalDays} day{a.totalDays === 1 ? '' : 's'}</Text>
                  <Text style={font.small}>{fmtShort(a.fromDate)} → {fmtShort(a.toDate)} · {a.applicationNo}</Text>
                </View>
                <LeaveBadge app={a} />
              </View>
              <LeaveStepper app={a} />
              {a.status === 'approved' && a.approvedDays !== a.totalDays && (
                <Text style={{ color: colors.amber, fontWeight: '800', fontSize: 12, marginTop: 10 }}>Approved {a.approvedDays} of {a.totalDays} days</Text>
              )}
            </Card>
          ))
        )}
      </Screen>

      <Animated.View entering={ZoomIn.delay(300).springify()} style={styles.fabWrap}>
        <PressableScale onPress={() => router.push('/leave/apply')} style={styles.fab}>
          <Ionicons name="add" size={30} color={colors.onGold} />
        </PressableScale>
      </Animated.View>
    </View>
  );
}

const styles = createStyles(() => ({
  balances: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 6 },
  bal: { width: '48%', flexGrow: 1, backgroundColor: colors.card, borderRadius: radius.lg, padding: 14, borderWidth: 1, borderColor: colors.border },
  balNum: { color: colors.text, fontSize: 28, fontWeight: '900', marginVertical: 6 },
  fabWrap: { position: 'absolute', right: 22, bottom: 104 },
  fab: { width: 62, height: 62, borderRadius: 22, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', shadowColor: colors.gold, shadowOpacity: 0.5, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 10 },
}));
