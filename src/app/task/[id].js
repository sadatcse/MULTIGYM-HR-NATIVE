import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Text, View } from 'react-native';
import { Alert } from '../../lib/alert';
import { router, useLocalSearchParams } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { api, uploadFile } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { useAuth } from '../../lib/auth';
import { colors, createStyles, font, radius } from '../../lib/theme';
import { fmtDate, fmtDateTime, stripHtml } from '../../lib/format';
import { Avatar, Badge, Button, Card, ErrorBox, Header, Input, PressableScale, ProgressBar, Screen, SectionTitle, Skeleton } from '../../components/ui';
import { DONE, PRIORITY, TASK_STATUS, WAITING } from '../../components/task';

const STEPS = [0, 25, 50, 75, 100];

export default function TaskDetail() {
  const { id } = useLocalSearchParams();
  const { user } = useAuth();
  const { data, loading, error, reload, refresh, refreshing } = useApi(`/task/${id}`);
  const [progress, setProgress] = useState(null);
  const [remark, setRemark] = useState('');
  const [busy, setBusy] = useState('');
  const t = data?.data;
  const mine = (t?.assignees || []).find((a) => String(a.employee?._id || a.employee) === String(user?._id));

  const act = async (key, fn, success) => {
    setBusy(key);
    try {
      await fn();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      if (success) Alert.alert(success);
      setRemark('');
      setProgress(null);
      await reload();
    } catch (e) {
      if (e?.silent) return; // e.g. file picker cancelled
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      Alert.alert('Could not update task', e.message);
    } finally {
      setBusy('');
    }
  };

  const start = () => act('start', () => api(`/task/${id}/start`, { method: 'POST' }));
  const saveProgress = () =>
    act('progress', () => api(`/task/${id}/progress`, { method: 'POST', body: { progress: progress ?? mine?.progress ?? 0, remark: remark || undefined } }), 'Progress updated');
  const addProof = () =>
    act('proof', async () => {
      const res = await DocumentPicker.getDocumentAsync({ type: ['image/*', 'application/pdf'], copyToCacheDirectory: true });
      if (res.canceled || !res.assets?.length) throw Object.assign(new Error('cancelled'), { silent: true });
      const asset = res.assets[0];
      const up = await uploadFile(asset, 'task-proofs');
      await api(`/task/${id}/proof`, { method: 'POST', body: { name: up.name || 'Proof', url: up.url, fileType: asset.mimeType || '', size: asset.size || 0, remark: remark || undefined } });
    }, 'Proof uploaded');
  const submit = () => act('submit', () => api(`/task/${id}/submit`, { method: 'POST', body: { remark: remark || undefined } }), 'Submitted for approval');
  const complete = () =>
    Alert.alert('Mark as complete?', 'This finishes the task.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Complete', onPress: () => act('complete', () => api(`/task/${id}/complete`, { method: 'POST' }), 'Task completed') },
    ]);

  if (error) return <Screen><Header title="Task" onBack={() => router.back()} /><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (loading || !t) return <Screen><Header title="Task" onBack={() => router.back()} /><Skeleton rows={4} height={100} /></Screen>;

  const st = TASK_STATUS[mine?.status] || TASK_STATUS.PENDING;
  const pr = PRIORITY[t.priority] || PRIORITY.MEDIUM;
  const status = mine?.status;
  const finished = DONE.includes(status);
  const waiting = WAITING.includes(status);
  const canWork = mine && !finished && !waiting;
  const shownProgress = progress ?? mine?.progress ?? 0;
  const proofs = mine?.proofs || [];
  const needsProof = t.completionProofRequired || !!t.relatedMaintenanceRequest;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen refreshing={refreshing} onRefresh={refresh}>
        <Header title="Task" subtitle={t.category || undefined} onBack={() => router.back()} />

        <Card index={0} glow style={{ borderLeftWidth: 4, borderLeftColor: pr.color }}>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            <Badge label={st.label} color={st.color} />
            <Badge label={`${pr.label} priority`} color={pr.color} />
            {t.approvalRequired && <Badge label="Needs approval" color={colors.purple} />}
            {needsProof && <Badge label="Proof required" color={colors.amber} />}
          </View>
          <Text style={[font.h2, { marginBottom: 6 }]}>{t.title}</Text>
          {t.description ? <Text style={[font.body, { lineHeight: 21, color: colors.muted }]}>{stripHtml(t.description)}</Text> : null}
          <View style={styles.rows}>
            <Row icon="person-outline" label="Issued by" value={t.issuedBy?.name} />
            <Row icon="calendar-outline" label="Deadline" value={fmtDateTime(t.deadline)} danger={!finished && new Date(t.deadline) < new Date()} />
            <Row icon="business-outline" label="Branch" value={t.branch} />
            <Row icon="git-branch-outline" label="Source" value={t.instructionSourceCustom || t.instructionSource} />
          </View>
          {t.attachments?.length > 0 && (
            <View style={{ marginTop: 10 }}>
              {t.attachments.map((f) => (
                <PressableScale key={f.url} onPress={() => Linking.openURL(f.url)} style={styles.file}>
                  <Ionicons name="document-attach" size={16} color={colors.gold} />
                  <Text style={{ color: colors.goldText, fontWeight: '700', flex: 1 }} numberOfLines={1}>{f.name}</Text>
                </PressableScale>
              ))}
            </View>
          )}
        </Card>

        {!mine ? (
          <Card><Text style={font.small}>You are not an assignee of this task.</Text></Card>
        ) : (
          <>
            {status === 'REJECTED' && mine.rejectionReason ? (
              <Animated.View entering={FadeInDown}>
                <Card style={{ borderColor: `${colors.red}66` }}>
                  <Text style={[font.label, { color: colors.red }]}>Revision requested</Text>
                  <Text style={[font.body, { marginTop: 4 }]}>{mine.rejectionReason}</Text>
                </Card>
              </Animated.View>
            ) : null}

            <SectionTitle title="My progress" />
            <Card index={1}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flex: 1 }}><ProgressBar progress={shownProgress / 100} color={st.color} height={8} /></View>
                <Text style={{ color: colors.text, fontWeight: '900', fontSize: 16 }}>{shownProgress}%</Text>
              </View>
              {canWork && status !== 'PENDING' && (
                <View style={styles.steps}>
                  {STEPS.map((p) => (
                    <PressableScale key={p} onPress={() => setProgress(p)} style={[styles.step, shownProgress === p && { backgroundColor: colors.gold, borderColor: colors.gold }]}>
                      <Text style={{ color: shownProgress === p ? colors.onGold : colors.text, fontWeight: '900', fontSize: 12 }}>{p}%</Text>
                    </PressableScale>
                  ))}
                </View>
              )}
              {mine.latestRemark ? <Text style={[font.small, { marginTop: 10 }]}>Last update: {mine.latestRemark}</Text> : null}
              {waiting && <Text style={{ color: colors.purple, fontWeight: '800', marginTop: 10 }}>Submitted {fmtDateTime(mine.submittedAt)} — waiting for review.</Text>}
              {finished && <Text style={{ color: colors.green, fontWeight: '800', marginTop: 10 }}>Done {mine.completedAt ? fmtDateTime(mine.completedAt) : ''}{mine.approvalComment ? ` · “${mine.approvalComment}”` : ''}</Text>}
            </Card>

            {canWork && (
              <Animated.View entering={FadeInDown.delay(100)}>
                {status === 'PENDING' ? (
                  <Button title="Start task" icon="play" onPress={start} loading={busy === 'start'} />
                ) : (
                  <Card>
                    <Input label="Update / remark" multiline value={remark} onChangeText={setRemark} placeholder="What did you do?" />
                    <View style={{ gap: 10 }}>
                      <Button title="Save progress" icon="trending-up" variant="dark" onPress={saveProgress} loading={busy === 'progress'} />
                      <Button title="Upload proof (photo / PDF)" icon="camera-outline" variant="ghost" onPress={addProof} loading={busy === 'proof'} />
                      {t.approvalRequired ? (
                        <Button title="Submit for approval" icon="send" onPress={submit} loading={busy === 'submit'} disabled={needsProof && !proofs.length} />
                      ) : (
                        <Button title="Mark complete" icon="checkmark-done" variant="green" onPress={complete} loading={busy === 'complete'} disabled={needsProof && !proofs.length} />
                      )}
                      {needsProof && !proofs.length && <Text style={[font.small, { color: colors.amber, textAlign: 'center' }]}>Upload a proof before finishing this task.</Text>}
                    </View>
                  </Card>
                )}
              </Animated.View>
            )}

            {proofs.length > 0 && (
              <>
                <SectionTitle title={`My proofs (${proofs.length})`} />
                <Card>
                  {proofs.map((p, i) => (
                    <PressableScale key={`${p.url}${i}`} onPress={() => Linking.openURL(p.url)} style={styles.file}>
                      <Ionicons name={/image/.test(p.fileType || '') ? 'image' : 'document-text'} size={18} color={colors.gold} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.text, fontWeight: '700' }} numberOfLines={1}>{p.name}</Text>
                        <Text style={{ color: colors.muted, fontSize: 10 }}>{fmtDate(p.uploadedAt)}{p.remark ? ` · ${p.remark}` : ''}</Text>
                      </View>
                      <Ionicons name="open-outline" size={16} color={colors.dim} />
                    </PressableScale>
                  ))}
                </Card>
              </>
            )}

            {(t.assignees || []).length > 1 && (
              <>
                <SectionTitle title="Team on this task" />
                <Card>
                  {t.assignees.map((a) => {
                    const s = TASK_STATUS[a.status] || TASK_STATUS.PENDING;
                    return (
                      <View key={a._id} style={styles.member}>
                        <Avatar name={a.employee?.name} photo={a.employee?.photo} size={32} />
                        <Text style={[font.body, { flex: 1, fontWeight: '700' }]} numberOfLines={1}>{a.employee?.name}</Text>
                        <Text style={{ color: s.color, fontSize: 11, fontWeight: '800' }}>{a.progress || 0}% · {s.label}</Text>
                      </View>
                    );
                  })}
                </Card>
              </>
            )}
          </>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

function Row({ icon, label, value, danger }) {
  if (!value) return null;
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={15} color={danger ? colors.red : colors.gold} />
      <Text style={[font.small, { width: 80 }]}>{label}</Text>
      <Text style={[font.body, { flex: 1, fontWeight: '700' }, danger && { color: colors.red }]}>{value}</Text>
    </View>
  );
}

const styles = createStyles(() => ({
  rows: { marginTop: 12, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  file: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 12, backgroundColor: colors.bg2, marginBottom: 6 },
  steps: { flexDirection: 'row', gap: 6, marginTop: 14 },
  step: { flex: 1, paddingVertical: 10, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, alignItems: 'center', backgroundColor: colors.bg2 },
  member: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
}));
