import { useCallback, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApi } from '../../lib/useApi';
import { colors, createStyles, font } from '../../lib/theme';
import { fmtDate } from '../../lib/format';
import { Badge, Card, Empty, ErrorBox, Header, PressableScale, ProgressBar, Screen, Skeleton } from '../../components/ui';
import { DONE, PRIORITY, TASK_STATUS, WAITING } from '../../components/task';

const FILTERS = [
  { key: 'active', label: 'To do' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'waiting', label: 'Submitted' },
  { key: 'done', label: 'Done' },
  { key: 'all', label: 'All' },
];

// Tasks / instructions assigned to the signed-in employee.
export default function Tasks() {
  const { data, loading, refreshing, refresh, reload, error } = useApi('/task/my-tasks', { limit: 100 });
  const [filter, setFilter] = useState('active');
  useFocusEffect(
    useCallback(() => {
      reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  const all = useMemo(() => data?.data?.assignments || [], [data]);
  const counts = useMemo(() => {
    const c = { active: 0, overdue: 0, waiting: 0, done: 0, all: all.length };
    for (const a of all) {
      if (DONE.includes(a.status)) c.done++;
      else if (WAITING.includes(a.status)) c.waiting++;
      else c.active++;
      if (a.isOverdue) c.overdue++;
    }
    return c;
  }, [all]);
  const list = all.filter((a) =>
    filter === 'all' ? true : filter === 'done' ? DONE.includes(a.status) : filter === 'waiting' ? WAITING.includes(a.status) : filter === 'overdue' ? a.isOverdue : !DONE.includes(a.status) && !WAITING.includes(a.status),
  );

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Header title="My Tasks" subtitle={`${counts.active} to do${counts.overdue ? ` · ${counts.overdue} overdue` : ''}`} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 14 }}>
        {FILTERS.map((f) => (
          <PressableScale key={f.key} onPress={() => setFilter(f.key)} style={[styles.chip, filter === f.key && { backgroundColor: colors.gold, borderColor: colors.gold }]}>
            <Text style={{ color: filter === f.key ? colors.onGold : f.key === 'overdue' && counts.overdue ? colors.red : colors.text, fontWeight: '800', fontSize: 12 }}>
              {f.label} {counts[f.key] ? `(${counts[f.key]})` : ''}
            </Text>
          </PressableScale>
        ))}
      </ScrollView>

      {error ? <ErrorBox message={error} onRetry={reload} /> : loading ? <Skeleton rows={4} height={110} /> : !list.length ? (
        <Empty icon="checkbox-outline" title={filter === 'active' ? 'Nothing to do' : 'No tasks here'} text="Instructions from management will appear here." />
      ) : (
        list.map((a, i) => {
          const t = a.task || {};
          const st = TASK_STATUS[a.status] || TASK_STATUS.PENDING;
          const pr = PRIORITY[t.priority] || PRIORITY.MEDIUM;
          return (
            <Card key={a._id} index={i} onPress={() => router.push(`/task/${t._id}`)} style={{ borderLeftWidth: 4, borderLeftColor: pr.color }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={font.h3} numberOfLines={2}>{t.title}</Text>
                  <Text style={[font.small, { marginTop: 2 }]} numberOfLines={1}>
                    {t.issuedBy?.name ? `From ${t.issuedBy.name}` : ''}{t.branch ? ` · ${t.branch}` : ''}
                  </Text>
                </View>
                <Badge label={st.label} color={st.color} />
              </View>
              <View style={styles.meta}>
                <View style={styles.metaItem}>
                  <Ionicons name="flag" size={12} color={pr.color} />
                  <Text style={[styles.metaText, { color: pr.color }]}>{pr.label}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Ionicons name="time-outline" size={12} color={a.isOverdue ? colors.red : colors.muted} />
                  <Text style={[styles.metaText, a.isOverdue && { color: colors.red }]}>{DONE.includes(a.status) ? `Due ${fmtDate(t.deadline)}` : a.deadlineText}</Text>
                </View>
                {t.approvalRequired && (
                  <View style={styles.metaItem}>
                    <Ionicons name="shield-checkmark-outline" size={12} color={colors.muted} />
                    <Text style={styles.metaText}>Needs approval</Text>
                  </View>
                )}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
                <View style={{ flex: 1 }}>
                  <ProgressBar progress={(a.progress || 0) / 100} delay={i * 60} color={st.color} />
                </View>
                <Text style={{ color: colors.text, fontWeight: '900', fontSize: 12 }}>{a.progress || 0}%</Text>
              </View>
              {a.status === 'REJECTED' && a.rejectionReason ? (
                <Text style={[font.small, { color: colors.red, marginTop: 8 }]} numberOfLines={2}>↺ {a.rejectionReason}</Text>
              ) : null}
            </Card>
          );
        })
      )}
    </Screen>
  );
}

const styles = createStyles(() => ({
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 10 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { color: colors.muted, fontSize: 11, fontWeight: '700' },
}));
