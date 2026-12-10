import { useEffect, useRef, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { Alert } from '../../lib/alert';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { api } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { colors, createStyles, font, radius } from '../../lib/theme';
import { fmtDateTime, stripHtml, titleCase } from '../../lib/format';
import { Badge, Button, Card, ErrorBox, Header, PressableScale, Screen, Skeleton } from '../../components/ui';

export default function NoticeDetail() {
  const { id } = useLocalSearchParams();
  const { data, loading, error, reload } = useApi('/notice/my-notices');
  const [busy, setBusy] = useState(false);
  const [ackDone, setAckDone] = useState(false);
  const seenSent = useRef(false);
  const n = (data?.data?.notices || []).find((x) => String(x.noticeId) === String(id));

  // Opening the notice records a "seen" event (read receipt for HR).
  useEffect(() => {
    if (n && !seenSent.current) {
      seenSent.current = true;
      api(`/notice/${id}/seen`, { method: 'POST' }).catch(() => {});
    }
  }, [n, id]);

  const acknowledge = async () => {
    setBusy(true);
    try {
      await api(`/notice/${id}/acknowledge`, { method: 'POST' });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setAckDone(true);
      reload();
    } catch (e) {
      Alert.alert('Could not acknowledge', e.message);
    } finally {
      setBusy(false);
    }
  };

  const acknowledged = ackDone || n?.isAcknowledged;

  return (
    <Screen>
      <Header title="Notice" onBack={() => router.back()} />
      {error ? <ErrorBox message={error} onRetry={reload} /> : loading ? <Skeleton rows={3} height={120} /> : !n ? (
        <Card><Text style={font.small}>This notice is no longer available.</Text></Card>
      ) : (
        <>
          <Animated.View entering={FadeInDown.springify()}>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
              <Badge label={titleCase(n.category || 'general')} color={colors.gold} />
              <Badge label={`${titleCase(n.priority || 'normal')} priority`} color={n.priority === 'urgent' || n.priority === 'high' ? colors.red : colors.blue} />
            </View>
            <Text style={[font.h1, { fontSize: 24 }]}>{n.title}</Text>
            <Text style={[font.small, { marginTop: 6 }]}>{n.author?.name} · {n.author?.title} · {fmtDateTime(n.publishedAt)}</Text>
          </Animated.View>

          <Card index={1} style={{ marginTop: 16 }}>
            <Text style={[font.body, { lineHeight: 22 }]}>{stripHtml(n.content)}</Text>
          </Card>

          {n.attachments?.length > 0 && (
            <Card index={2}>
              <Text style={[font.label, { marginBottom: 8 }]}>Attachments</Text>
              {n.attachments.map((f) => (
                <PressableScale key={f.url} onPress={() => Linking.openURL(f.url)} style={styles.file}>
                  <Ionicons name="document-text" size={18} color={colors.gold} />
                  <Text style={{ color: colors.text, fontWeight: '700', flex: 1 }} numberOfLines={1}>{f.name}</Text>
                  <Ionicons name="open-outline" size={16} color={colors.dim} />
                </PressableScale>
              ))}
            </Card>
          )}

          {n.requiresAcknowledgement && (
            acknowledged ? (
              <Animated.View entering={ZoomIn.springify().damping(12)} style={styles.ackDone}>
                <View style={styles.ackIcon}><Ionicons name="checkmark-done" size={28} color={colors.onGold} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={font.h3}>Acknowledged</Text>
                  <Text style={font.small}>{n.acknowledgedAt ? fmtDateTime(n.acknowledgedAt) : 'Just now'}</Text>
                </View>
              </Animated.View>
            ) : (
              <Animated.View entering={FadeInDown.delay(250)}>
                {n.acknowledgementDeadline && (
                  <Text style={[font.small, { color: n.isPastDeadline ? colors.red : colors.amber, marginBottom: 8, textAlign: 'center' }]}>
                    {n.isPastDeadline ? 'Deadline passed' : 'Acknowledge by'} {fmtDateTime(n.acknowledgementDeadline)}
                  </Text>
                )}
                <Button title="I have read and understood" icon="checkmark-circle" onPress={acknowledge} loading={busy} />
              </Animated.View>
            )
          )}
        </>
      )}
    </Screen>
  );
}

const styles = createStyles(() => ({
  file: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, backgroundColor: colors.bg2, marginBottom: 8 },
  ackDone: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: radius.lg, backgroundColor: `${colors.green}18`, borderWidth: 1, borderColor: `${colors.green}55` },
  ackIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' },
}));
