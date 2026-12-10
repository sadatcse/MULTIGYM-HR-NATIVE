import { useCallback } from 'react';
import { Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useApi } from '../lib/useApi';
import { colors, font } from '../lib/theme';
import { fmtShort } from '../lib/format';
import { Avatar, Card, Empty, ErrorBox, Header, Screen, Skeleton } from '../components/ui';
import { LeaveBadge, LeaveStepper } from '../components/leave';

const STAGE = { branch: 'In-Charge', hr: 'Admin & HR', director: 'Director' };

// Leave applications waiting for this user (in-charge / HR / director).
export default function Approvals() {
  const { data, loading, refreshing, refresh, reload, error } = useApi('/leave/pending-for-me');
  useFocusEffect(
    useCallback(() => {
      reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  const items = data?.data || [];
  const stages = data?.stages || [];
  const approvesFor = data?.approvesFor || [];
  const subtitle = approvesFor.length ? `You review: ${approvesFor.join(', ')}` : stages.length ? `You act as: ${stages.map((s) => STAGE[s]).join(', ')}` : 'Leave waiting for your decision';
  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Header title="Approvals" subtitle={subtitle} onBack={() => router.back()} />
      {error ? <ErrorBox message={error} onRetry={reload} /> : loading ? <Skeleton rows={3} height={130} /> : !items.length ? (
        <Empty icon="checkmark-done-circle-outline" title="All caught up" text="No leave applications are waiting for you." />
      ) : (
        items.map((a, i) => (
          <Card key={a._id} index={i} onPress={() => router.push(`/leave/${a._id}`)}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <Avatar name={a.employeeName} photo={a.employeePhoto} size={42} />
              <View style={{ flex: 1 }}>
                <Text style={font.h3}>{a.employeeName}</Text>
                <Text style={font.small}>{a.designation} · {a.branch}</Text>
              </View>
              <LeaveBadge app={a} />
            </View>
            <Text style={[font.body, { fontWeight: '800' }]}>
              {a.leaveTypeName} · <Text style={{ color: colors.goldText }}>{a.totalDays} day{a.totalDays === 1 ? '' : 's'}</Text> · {fmtShort(a.fromDate)} → {fmtShort(a.toDate)}
            </Text>
            <Text style={[font.small, { marginVertical: 6 }]} numberOfLines={2}>{a.reason}</Text>
            <Text style={[font.small, { fontSize: 11, marginBottom: 12 }]}>
              Taken this year: {a.previousLeaveRecord?.totalTakenThisYear ?? 0} days · <Text style={{ color: colors.goldText, fontWeight: '800' }}>{a.actingFinal ? 'Your final decision' : 'Your recommendation'}</Text>
            </Text>
            <LeaveStepper app={a} compact />
          </Card>
        ))
      )}
    </Screen>
  );
}
