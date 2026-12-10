import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Switch, Text, View } from 'react-native';
import { Alert } from '../../lib/alert';
import { router } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown, FadeOut, LinearTransition, ZoomIn } from 'react-native-reanimated';
import { api, uploadFile } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { colors, createStyles, font, radius } from '../../lib/theme';
import { daysBetween, todayISO } from '../../lib/format';
import { Button, Card, Header, Input, PressableScale, Screen } from '../../components/ui';
import { DateField } from '../../components/leave';

export default function ApplyLeave() {
  const types = useApi('/leave-type', { status: 'active', limit: 100 });
  const balance = useApi('/leave/my-balance');
  const [typeId, setTypeId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [halfDay, setHalfDay] = useState(false);
  const [reason, setReason] = useState('');
  const [contact, setContact] = useState('');
  const [handover, setHandover] = useState('');
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  const leaveTypes = (types.data?.data || []).filter((t) => t.status !== 'inactive');
  const bal = (balance.data?.data || []).find((b) => b.leaveTypeId === typeId);
  const total = halfDay && from && from === to ? 0.5 : daysBetween(from, to);

  const pick = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], copyToCacheDirectory: true });
    if (res.canceled || !res.assets?.length) return;
    setUploading(true);
    try {
      const up = await uploadFile(res.assets[0], 'leave-attachments');
      if (up?.url) setFiles((f) => [...f, up]);
    } catch (e) {
      Alert.alert('Upload failed', e.message);
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (!typeId || !from || !to || !reason.trim()) {
      Alert.alert('Missing information', 'Choose a leave type, dates and write a reason.');
      return;
    }
    setBusy(true);
    try {
      const res = await api('/leave/apply', {
        method: 'POST',
        body: { leaveTypeId: typeId, fromDate: from, toDate: to, halfDay: halfDay && from === to, reason, contactDuringLeave: contact, handoverTo: handover, attachments: files },
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setDone(res.data);
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      Alert.alert('Could not submit', e.message);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Screen scroll={false}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <Animated.View entering={ZoomIn.springify().damping(10)} style={styles.success}>
            <Ionicons name="checkmark" size={56} color={colors.onGold} />
          </Animated.View>
          <Animated.Text entering={FadeInDown.delay(200)} style={[font.h1, { marginTop: 24, textAlign: 'center' }]}>Application submitted</Animated.Text>
          <Animated.Text entering={FadeInDown.delay(300)} style={[font.small, { textAlign: 'center', marginTop: 8 }]}>
            {done.applicationNo} is now with your Floor / Branch In-Charge for verification. You will see every step here.
          </Animated.Text>
          <Animated.View entering={FadeInDown.delay(400)} style={{ width: '100%', marginTop: 30, gap: 10 }}>
            <Button title="Track application" icon="git-commit-outline" onPress={() => router.replace(`/leave/${done._id}`)} />
            <Button title="Done" variant="ghost" onPress={() => router.back()} />
          </Animated.View>
        </View>
      </Screen>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <Header title="Apply for Leave" subtitle="Attach exam routine / medical paper if needed" onBack={() => router.back()} />

        <Text style={[font.label, { marginBottom: 8 }]}>Leave type</Text>
        <View style={styles.types}>
          {leaveTypes.map((t, i) => {
            const b = (balance.data?.data || []).find((x) => x.leaveTypeId === t._id);
            const active = typeId === t._id;
            return (
              <Animated.View key={t._id} entering={FadeInDown.delay(i * 50)} style={{ width: '48%', flexGrow: 1 }}>
                <PressableScale onPress={() => setTypeId(t._id)} style={[styles.type, active && { borderColor: colors.gold, backgroundColor: `${colors.gold}18` }]}>
                  <Text style={[font.h3, { fontSize: 14 }, active && { color: colors.goldText }]} numberOfLines={1}>{t.name}</Text>
                  <Text style={font.small}>{b ? `${b.remaining} of ${b.allowed} left` : `${t.daysAllowed} days/yr`}{t.isPaid === 'no' ? ' · unpaid' : ''}</Text>
                </PressableScale>
              </Animated.View>
            );
          })}
        </View>

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 6, marginBottom: 14 }}>
          <DateField label="From" value={from} onChange={(d) => { setFrom(d); if (!to || to < d) setTo(d); }} min={todayISO()} />
          <DateField label="To" value={to} onChange={setTo} min={from || todayISO()} />
        </View>

        {from && from === to && (
          <Animated.View entering={FadeInDown} exiting={FadeOut} style={styles.switchRow}>
            <Text style={font.body}>Half day</Text>
            <Switch value={halfDay} onValueChange={setHalfDay} trackColor={{ true: colors.gold, false: colors.border }} thumbColor="#fff" />
          </Animated.View>
        )}

        {total > 0 && (
          <Animated.View entering={FadeInDown} layout={LinearTransition} style={[styles.total, bal && total > bal.remaining && { borderColor: colors.red }]}>
            <Text style={font.h2}>{total} day{total === 1 ? '' : 's'}</Text>
            {bal && total > bal.remaining ? <Text style={{ color: colors.red, fontWeight: '800' }}>Exceeds your balance ({bal.remaining})</Text> : <Text style={font.small}>requested</Text>}
          </Animated.View>
        )}

        <Input label="Reason" multiline value={reason} onChangeText={setReason} placeholder="Why do you need leave?" />
        <Input label="Contact during leave" icon="call-outline" value={contact} onChangeText={setContact} keyboardType="phone-pad" />
        <Input label="Duty handover to" icon="people-outline" value={handover} onChangeText={setHandover} placeholder="Colleague covering your duty" />

        <Text style={[font.label, { marginBottom: 8 }]}>Supporting documents</Text>
        <Card>
          {files.map((f, i) => (
            <Animated.View key={f.url} entering={FadeInDown} exiting={FadeOut} style={styles.file}>
              <Ionicons name="document-attach" size={18} color={colors.gold} />
              <Text style={[font.body, { flex: 1 }]} numberOfLines={1}>{f.name}</Text>
              <PressableScale onPress={() => setFiles(files.filter((_, j) => j !== i))}><Ionicons name="close-circle" size={20} color={colors.dim} /></PressableScale>
            </Animated.View>
          ))}
          <Button title={uploading ? 'Uploading…' : 'Attach PDF / photo'} icon="attach" variant="ghost" loading={uploading} onPress={pick} />
        </Card>

        <Button title="Submit application" icon="send" onPress={submit} loading={busy} style={{ marginTop: 8 }} />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = createStyles(() => ({
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  type: { backgroundColor: colors.card, borderRadius: radius.md, padding: 14, borderWidth: 1.5, borderColor: colors.border, gap: 4 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.card, borderRadius: radius.md, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: colors.border },
  total: { flexDirection: 'row', alignItems: 'baseline', gap: 10, padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: `${colors.gold}55`, backgroundColor: `${colors.gold}10`, marginBottom: 14 },
  file: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, marginBottom: 6 },
  success: { width: 110, height: 110, borderRadius: 40, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', shadowColor: colors.gold, shadowOpacity: 0.6, shadowRadius: 30, elevation: 14 },
}));
