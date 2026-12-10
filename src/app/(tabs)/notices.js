import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApi } from '../../lib/useApi';
import { colors, createStyles, font } from '../../lib/theme';
import { fmtDateTime, stripHtml, titleCase } from '../../lib/format';
import { Badge, Card, Empty, ErrorBox, Header, PressableScale, Screen, Skeleton } from '../../components/ui';

const PRIORITY_COLOR = { urgent: colors.red, critical: colors.red, high: colors.amber, normal: colors.blue, low: colors.slate };
const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'ack', label: 'To acknowledge' },
];

export default function Notices() {
  const { data, loading, refreshing, refresh, reload, error } = useApi('/notice/my-notices');
  const [filter, setFilter] = useState('all');
  useFocusEffect(
    useCallback(() => {
      reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  const all = data?.data?.notices || [];
  const stats = data?.data?.stats || {};
  const list = all.filter((n) => (filter === 'unread' ? !n.isSeen : filter === 'ack' ? n.requiresAcknowledgement && !n.isAcknowledged : true));

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Header title="Notices" subtitle={`${stats.unread || 0} unread · ${stats.pendingAck || 0} awaiting acknowledgement`} />
      <View style={styles.filters}>
        {FILTERS.map((f) => (
          <PressableScale key={f.key} onPress={() => setFilter(f.key)} style={[styles.chip, filter === f.key && { backgroundColor: colors.gold, borderColor: colors.gold }]}>
            <Text style={{ color: filter === f.key ? colors.onGold : colors.text, fontWeight: '800', fontSize: 12 }}>{f.label}</Text>
          </PressableScale>
        ))}
      </View>
      {error ? <ErrorBox message={error} onRetry={reload} /> : loading ? <Skeleton rows={5} height={90} /> : !list.length ? (
        <Empty icon="notifications-off-outline" title="Nothing here" text="New notices from management will appear here." />
      ) : (
        list.map((n, i) => {
          const pc = PRIORITY_COLOR[n.priority] || colors.blue;
          const needsAck = n.requiresAcknowledgement && !n.isAcknowledged;
          return (
            <Card key={n.recipientId} index={i} onPress={() => router.push({ pathname: '/notice/[id]', params: { id: n.noticeId } })} glow={!n.isSeen} style={{ borderLeftWidth: 4, borderLeftColor: pc }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                {!n.isSeen && <View style={styles.unreadDot} />}
                <Text style={[font.h3, { flex: 1 }]} numberOfLines={2}>{n.title}</Text>
              </View>
              <Text style={[font.small, { color: colors.muted }]} numberOfLines={2}>{stripHtml(n.content)}</Text>
              <View style={styles.meta}>
                <Badge label={titleCase(n.category || 'general')} color={pc} />
                {needsAck ? (
                  <Badge label={n.isPastDeadline ? 'Ack overdue' : 'Acknowledge'} color={n.isPastDeadline ? colors.red : colors.amber} />
                ) : n.isAcknowledged ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Ionicons name="checkmark-done" size={14} color={colors.green} />
                    <Text style={{ color: colors.green, fontSize: 11, fontWeight: '800' }}>Acknowledged</Text>
                  </View>
                ) : null}
                <Text style={[font.small, { fontSize: 10, marginLeft: 'auto' }]}>{fmtDateTime(n.publishedAt)}</Text>
              </View>
            </Card>
          );
        })
      )}
    </Screen>
  );
}

const styles = createStyles(() => ({
  filters: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.gold },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, flexWrap: 'wrap' },
}));
