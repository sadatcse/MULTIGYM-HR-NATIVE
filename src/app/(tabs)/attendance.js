import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useApi } from '../../lib/useApi';
import { colors, createStyles, font, radius, statusColor } from '../../lib/theme';
import { fmtMinutes, monthISO, monthLabel, shiftMonth, todayISO, weekday, titleCase } from '../../lib/format';
import { Badge, Card, Empty, ErrorBox, Header, PressableScale, Screen, SectionTitle, Skeleton } from '../../components/ui';

export default function Attendance() {
  const [month, setMonth] = useState(monthISO());
  const [selected, setSelected] = useState(null);
  const { data, loading, refreshing, refresh, error, reload } = useApi('/attendance/my', { month });
  const rows = useMemo(() => data?.data || [], [data]);
  const byDate = useMemo(() => Object.fromEntries(rows.map((r) => [r.date, r])), [rows]);
  const s = data?.summary || {};

  const [y, m] = month.split('-').map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const today = todayISO();
  const list = selected ? rows.filter((r) => r.date === selected) : rows;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Header title="Attendance" subtitle="From the biometric device at your branch" />

      <View style={styles.monthBar}>
        <PressableScale onPress={() => { setMonth(shiftMonth(month, -1)); setSelected(null); }} style={styles.nav}><Ionicons name="chevron-back" size={18} color={colors.text} /></PressableScale>
        <Animated.Text key={month} entering={FadeIn} style={font.h3}>{monthLabel(month)}</Animated.Text>
        <PressableScale disabled={month >= monthISO()} onPress={() => { setMonth(shiftMonth(month, 1)); setSelected(null); }} style={styles.nav}><Ionicons name="chevron-forward" size={18} color={colors.text} /></PressableScale>
      </View>

      <View style={styles.summary}>
        {[
          ['Present', s.present, colors.green],
          ['Late', s.late, colors.amber],
          ['Absent', s.absent, colors.red],
          ['Leave', s.leave, colors.blue],
          ['Missing', s.missingPunch, '#EA580C'],
        ].map(([l, v, c], i) => (
          <Animated.View key={l} entering={FadeInDown.delay(i * 50)} style={styles.sumItem}>
            <Text style={[styles.sumVal, { color: c }]}>{v ?? 0}</Text>
            <Text style={styles.sumLbl}>{l}</Text>
          </Animated.View>
        ))}
      </View>

      <Card>
        <View style={styles.grid}>
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
            <Text key={i} style={[styles.cell, font.label, { textAlign: 'center', aspectRatio: undefined, height: 20 }]}>{d}</Text>
          ))}
          {Array.from({ length: first }).map((_, i) => <View key={`b${i}`} style={styles.cell} />)}
          {Array.from({ length: days }).map((_, i) => {
            const iso = `${month}-${String(i + 1).padStart(2, '0')}`;
            const r = byDate[iso];
            const c = r ? statusColor[r.status] : null;
            const isSel = selected === iso;
            return (
              <Animated.View key={iso} entering={ZoomIn.delay(i * 12)} style={styles.cell}>
                <PressableScale haptic={!!r} onPress={() => setSelected(isSel ? null : iso)} style={[styles.day, c && { backgroundColor: `${c}2A` }, isSel && { borderColor: colors.gold, borderWidth: 2 }, iso === today && !isSel && { borderColor: colors.text, borderWidth: 1 }]}>
                  <Text style={{ color: c || (iso > today ? colors.border : colors.muted), fontWeight: '900', fontSize: 13 }}>{i + 1}</Text>
                  {r?.isLate && <View style={styles.lateDot} />}
                </PressableScale>
              </Animated.View>
            );
          })}
        </View>
        <View style={styles.legend}>
          {['present', 'late', 'absent', 'leave', 'half_day', 'weekend'].map((k) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: statusColor[k] }} />
              <Text style={{ color: colors.muted, fontSize: 10, fontWeight: '700' }}>{titleCase(k)}</Text>
            </View>
          ))}
        </View>
      </Card>

      <SectionTitle title={selected ? `Details · ${selected}` : 'Day by day'} action={selected ? 'Show all' : undefined} onAction={() => setSelected(null)} />
      {error ? <ErrorBox message={error} onRetry={reload} /> : loading ? <Skeleton /> : !list.length ? (
        <Empty icon="finger-print" title="No records" text="Nothing recorded for this period yet." />
      ) : (
        list.map((r, i) => (
          <Card key={r._id} index={i}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View>
                <Text style={font.h3}>{weekday(r.date)}, {r.date.slice(8)}</Text>
                <Text style={font.small}>Shift {r.shiftStart ? `${r.shiftStart} – ${r.shiftEnd}` : '—'}</Text>
              </View>
              <Badge status={r.status} />
            </View>
            {r.inTime || r.outTime ? (
              <View style={styles.times}>
                <Text style={styles.time}><Text style={{ color: colors.green }}>IN </Text>{r.inTime || '--:--'}</Text>
                <Text style={styles.time}><Text style={{ color: colors.red }}>OUT </Text>{r.outTime || '--:--'}</Text>
                <Text style={styles.time}><Text style={{ color: colors.goldText }}>⏱ </Text>{fmtMinutes(r.workedMinutes)}</Text>
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {r.isLate && <Badge label={`Late ${fmtMinutes(r.lateMinutes)}`} color={colors.amber} />}
              {r.isEarlyLeave && <Badge label={`Early ${fmtMinutes(r.earlyLeaveMinutes)}`} color={colors.purple} />}
              {r.overtimeMinutes > 0 && <Badge label={`OT ${fmtMinutes(r.overtimeMinutes)}`} color={colors.cyan} />}
              {r.isManual && <Badge label="Corrected by HR" color={colors.gold} />}
              {r.leaveTypeName ? <Badge label={r.leaveTypeName} color={colors.blue} /> : null}
            </View>
            {r.remarks ? <Text style={[font.small, { marginTop: 6 }]}>{r.remarks}</Text> : null}
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = createStyles(() => ({
  monthBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  nav: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  summary: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  sumItem: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  sumVal: { fontSize: 18, fontWeight: '900' },
  sumLbl: { color: colors.muted, fontSize: 9, fontWeight: '800', textTransform: 'uppercase' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, padding: 3 },
  day: { flex: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg2 },
  lateDot: { position: 'absolute', bottom: 4, width: 4, height: 4, borderRadius: 2, backgroundColor: colors.amber },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
  times: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, backgroundColor: colors.bg2, borderRadius: 12, padding: 10 },
  time: { color: colors.text, fontWeight: '900', fontSize: 14 },
}));
