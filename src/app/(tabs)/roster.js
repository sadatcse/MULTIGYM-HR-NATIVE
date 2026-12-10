import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { useApi } from '../../lib/useApi';
import { colors, createStyles, font, radius } from '../../lib/theme';
import { addDays, fmtShort, todayISO, weekday } from '../../lib/format';
import { Badge, Empty, ErrorBox, Header, PulseDot, Screen, Skeleton } from '../../components/ui';
import { DUTY } from '../../components/duty';

export default function Roster() {
  const from = todayISO();
  const { data, loading, refreshing, refresh, error, reload } = useApi('/roster/my', { from, to: addDays(from, 20) });
  const byDate = useMemo(() => {
    const m = {};
    for (const r of data?.data || []) (m[r.date] ||= []).push(r);
    return m;
  }, [data]);
  const dates = Array.from({ length: 21 }, (_, i) => addDays(from, i));
  const hasAny = (data?.data || []).length > 0;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Header title="Duty Roster" subtitle="Your duties for the next 3 weeks" />
      {error ? <ErrorBox message={error} onRetry={reload} /> : loading ? <Skeleton rows={6} height={64} /> : !hasAny ? (
        <Empty icon="calendar-outline" title="No roster yet" text="Your branch in-charge hasn't published duties for these dates." />
      ) : (
        <View style={styles.timeline}>
          {dates.map((d, i) => {
            const items = byDate[d] || [];
            const isToday = d === from;
            const isFri = weekday(d) === 'Fri';
            return (
              <Animated.View key={d} entering={FadeInRight.delay(Math.min(i, 14) * 45).springify().damping(18)} style={styles.row}>
                <View style={styles.rail}>
                  {isToday ? <PulseDot color={colors.gold} size={8} /> : <View style={[styles.dot, items.length && { backgroundColor: colors.gold }]} />}
                  {i < dates.length - 1 && <View style={styles.line} />}
                </View>
                <View style={[styles.dateCol]}>
                  <Text style={[styles.wd, isFri && { color: '#0D9488' }, isToday && { color: colors.goldText }]}>{isToday ? 'TODAY' : weekday(d).toUpperCase()}</Text>
                  <Text style={styles.dn}>{fmtShort(d)}</Text>
                </View>
                <View style={{ flex: 1, gap: 8, paddingBottom: 14 }}>
                  {items.length ? (
                    items.map((r) => {
                      const meta = DUTY[r.dutyType] || DUTY.full_day;
                      return (
                        <View key={r._id} style={[styles.duty, { borderLeftColor: meta.color, backgroundColor: `${meta.color}14` }]}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <Ionicons name={meta.icon} size={16} color={meta.color} />
                            <Text style={[font.h3, { color: meta.color, flex: 1 }]}>{meta.label}</Text>
                            {r.isTemporary && <Badge label="Changed" color={colors.amber} />}
                          </View>
                          {r.dutyType !== 'off' && <Text style={[font.body, { fontWeight: '800', marginTop: 4 }]}>{r.startTime} – {r.endTime}</Text>}
                          <Text style={font.small}>{r.branch}{r.note ? ` · ${r.note}` : ''}</Text>
                        </View>
                      );
                    })
                  ) : (
                    <Text style={[font.small, { color: colors.dim, paddingTop: 6 }]}>No duty assigned</Text>
                  )}
                </View>
              </Animated.View>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = createStyles(() => ({
  timeline: { marginTop: 4 },
  row: { flexDirection: 'row' },
  rail: { width: 22, alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.border, marginTop: 5 },
  line: { flex: 1, width: 2, backgroundColor: colors.border, marginTop: 2 },
  dateCol: { width: 64, paddingLeft: 6 },
  wd: { color: colors.muted, fontSize: 11, fontWeight: '900' },
  dn: { color: colors.text, fontSize: 14, fontWeight: '800' },
  duty: { borderRadius: radius.md, padding: 12, borderLeftWidth: 4 },
}));
