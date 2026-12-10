import { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { Alert } from '../../lib/alert';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInLeft } from 'react-native-reanimated';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useApi } from '../../lib/useApi';
import { colors, createStyles, font } from '../../lib/theme';
import { fmtDate, fmtDateTime, titleCase } from '../../lib/format';
import { Button, Card, ErrorBox, Header, PressableScale, Screen, SectionTitle, Skeleton } from '../../components/ui';
import { LeaveBadge, LeaveStepper } from '../../components/leave';
import { LeaveDecision } from '../../components/decision';

const STAGE = { branch: 'Floor / Branch In-Charge', hr: 'Manager (Admin & HR)', director: 'Director' };

export default function LeaveDetail() {
  const { id } = useLocalSearchParams();
  const { user } = useAuth();
  const { data, loading, error, reload, refresh, refreshing } = useApi(`/leave/${id}`);
  const [busy, setBusy] = useState(false);
  const a = data?.data;

  const withdraw = () =>
    Alert.alert('Withdraw application?', 'This cannot be undone.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Withdraw',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await api(`/leave/${id}/cancel`, { method: 'POST', body: { reason: 'Withdrawn by employee (app)' } });
            reload();
          } catch (e) {
            Alert.alert('Failed', e.message);
          } finally {
            setBusy(false);
          }
        },
      },
    ]);

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Header title={a?.canAct ? 'Leave Approval' : 'Leave Status'} subtitle={a ? `${a.applicationNo}${String(a.employee) !== String(user?._id) ? ` · ${a.employeeName}` : ''}` : ''} onBack={() => router.back()} />
      {error ? <ErrorBox message={error} onRetry={reload} /> : loading || !a ? <Skeleton rows={4} height={100} /> : (
        <>
          <Card index={0} glow>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <Text style={font.h2}>{a.leaveTypeName}</Text>
              <LeaveBadge app={a} />
            </View>
            <Text style={font.small}>{fmtDate(a.fromDate)} → {fmtDate(a.toDate)} · {a.totalDays} day{a.totalDays === 1 ? '' : 's'}{a.halfDay ? ' (half)' : ''}</Text>
            {a.status === 'approved' && (
              <Text style={{ color: colors.green, fontWeight: '800', marginTop: 8 }}>
                Approved {a.approvedDays} day(s): {fmtDate(a.approvedFromDate)} → {fmtDate(a.approvedToDate)}
              </Text>
            )}
            <View style={{ marginTop: 18 }}>
              <LeaveStepper app={a} />
            </View>
          </Card>

          <Card index={1}>
            <Text style={font.label}>Reason</Text>
            <Text style={[font.body, { marginTop: 4 }]}>{a.reason}</Text>
            {a.contactDuringLeave ? <Text style={[font.small, { marginTop: 10 }]}>Contact: {a.contactDuringLeave}</Text> : null}
            {a.handoverTo ? <Text style={font.small}>Handover: {a.handoverTo}</Text> : null}
            {a.attachments?.map((f) => (
              <PressableScale key={f.url} onPress={() => Linking.openURL(f.url)} style={styles.file}>
                <Ionicons name="document-attach" size={16} color={colors.gold} />
                <Text style={{ color: colors.goldText, fontWeight: '700', flex: 1 }} numberOfLines={1}>{f.name}</Text>
              </PressableScale>
            ))}
          </Card>

          {a.canAct && <LeaveDecision app={a} onDone={reload} />}

          <SectionTitle title="Remarks & recommendations" />
          {a.actions?.length ? (
            a.actions.map((x, i) => {
              const neg = /not_|rejected/.test(x.decision);
              const c = neg ? colors.red : x.decision.startsWith('partially') ? colors.amber : colors.green;
              return (
                <Animated.View key={i} entering={FadeInLeft.delay(i * 120).springify()}>
                  <Card style={{ borderLeftWidth: 4, borderLeftColor: c }}>
                    <Text style={font.label}>{x.stepLabel ? `${x.stepLabel} · ${x.final ? 'final decision' : 'recommendation'}` : STAGE[x.stage]}</Text>
                    <Text style={[font.h3, { color: c, marginTop: 4 }]}>
                      {titleCase(x.decision)}
                      {x.decision.startsWith('partially') && x.recommendedDays ? ` · ${x.recommendedDays} days` : ''}
                    </Text>
                    {x.remarks ? <Text style={[font.body, { marginTop: 6 }]}>“{x.remarks}”</Text> : null}
                    <Text style={[font.small, { marginTop: 6 }]}>{x.actorName} · {fmtDateTime(x.actedAt)}</Text>
                  </Card>
                </Animated.View>
              );
            })
          ) : (
            <Card><Text style={font.small}>Waiting for your In-Charge to verify.</Text></Card>
          )}

          {a.status?.startsWith('pending') && String(a.employee) === String(user?._id) && <Button title="Withdraw application" variant="ghost" icon="close-circle-outline" onPress={withdraw} loading={busy} style={{ marginTop: 10 }} />}
        </>
      )}
    </Screen>
  );
}

const styles = createStyles(() => ({
  file: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, padding: 10, borderRadius: 12, backgroundColor: colors.bg2 },
}));
