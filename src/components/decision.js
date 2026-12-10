import { useState } from 'react';
import { Text, View } from 'react-native';
import { Alert } from '../lib/alert';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { api } from '../lib/api';
import { colors, createStyles, font, radius } from '../lib/theme';
import { daysBetween } from '../lib/format';
import { Button, Card, Input, PressableScale } from './ui';
import { DateField } from './leave';

const STAGE = { branch: 'Floor / Branch In-Charge', hr: 'Manager (Admin & HR)', director: 'Director' };

// Recommend / approve a leave application at the user's stage. Only shown
// when the server marks the application `canAct` for this user; the server
// re-checks the stage role on submit.
export function LeaveDecision({ app, onDone }) {
  const isDirector = app.actingFinal ?? app.actingStage === 'director';
  const options = isDirector
    ? [
        { v: 'approved', l: 'Approve', c: colors.green },
        { v: 'partially_approved', l: 'Partial', c: colors.amber },
        { v: 'rejected', l: 'Reject', c: colors.red },
      ]
    : [
        { v: 'recommended', l: 'Recommend', c: colors.green },
        { v: 'partially_recommended', l: 'Partial', c: colors.amber },
        { v: 'not_recommended', l: 'Not recom.', c: colors.red },
      ];
  const [decision, setDecision] = useState(options[0].v);
  const [remarks, setRemarks] = useState('');
  const [days, setDays] = useState(String(Math.max(1, Math.floor(app.totalDays) - 1)));
  const [from, setFrom] = useState(app.fromDate);
  const [to, setTo] = useState(app.toDate);
  const [busy, setBusy] = useState(false);
  const needsRemarks = !['recommended', 'approved'].includes(decision);

  const submit = async () => {
    if (needsRemarks && !remarks.trim()) {
      Alert.alert('Remarks required', 'Please add remarks for this decision.');
      return;
    }
    const body = { decision, remarks };
    if (decision === 'partially_recommended') body.recommendedDays = Number(days);
    if (decision === 'partially_approved') Object.assign(body, { approvedFromDate: from, approvedToDate: to });
    setBusy(true);
    try {
      await api(`/leave/${app._id}/act`, { method: 'POST', body });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      onDone?.();
    } catch (e) {
      Alert.alert('Could not submit', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Animated.View entering={FadeInDown.springify()}>
      <Card glow>
        <Text style={font.label}>{isDirector ? 'Final decision' : 'Your recommendation'} · {app.actingLabel || STAGE[app.actingStage]}</Text>
        <View style={styles.opts}>
          {options.map((o) => (
            <PressableScale key={o.v} onPress={() => setDecision(o.v)} style={[styles.opt, decision === o.v && { backgroundColor: o.c, borderColor: o.c }]}>
              <Text style={{ color: decision === o.v ? colors.onGold : colors.text, fontWeight: '900', fontSize: 12 }}>{o.l}</Text>
            </PressableScale>
          ))}
        </View>
        {decision === 'partially_recommended' && <Input label="Recommended days" keyboardType="numeric" value={days} onChangeText={setDays} />}
        {decision === 'partially_approved' && (
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
            <DateField label="Approved from" value={from} onChange={setFrom} min={app.fromDate} />
            <DateField label="Approved to" value={to} onChange={setTo} min={from} />
          </View>
        )}
        {decision === 'partially_approved' && <Text style={[font.small, { marginBottom: 10 }]}>{daysBetween(from, to)} day(s) will be approved</Text>}
        <Input label={needsRemarks ? 'Remarks (required)' : 'Remarks'} multiline value={remarks} onChangeText={setRemarks} />
        <Button title="Submit decision" icon="checkmark-done" onPress={submit} loading={busy} />
      </Card>
    </Animated.View>
  );
}

const styles = createStyles(() => ({
  opts: { flexDirection: 'row', gap: 8, marginVertical: 12 },
  opt: { flex: 1, paddingVertical: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center', backgroundColor: colors.bg2 },
}));
