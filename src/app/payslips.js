import { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { useApi } from '../lib/useApi';
import { colors, createStyles, font, radius } from '../lib/theme';
import { monthLabel } from '../lib/format';
import { Card, Empty, ErrorBox, Header, PressableScale, Screen, Skeleton } from '../components/ui';

const tk = (n) => `৳${(Number(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

function Line({ label, value, negative }) {
  if (!value) return null;
  return (
    <View style={styles.line}>
      <Text style={font.small}>{label}</Text>
      <Text style={{ color: negative ? colors.red : colors.text, fontWeight: '800' }}>{negative ? '− ' : ''}{tk(value)}</Text>
    </View>
  );
}

// Finalized monthly payslips with an expandable breakdown.
export default function Payslips() {
  const { data, loading, refreshing, refresh, reload, error } = useApi('/payroll/my-payslips');
  const [open, setOpen] = useState(null);
  const slips = data?.data || [];
  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Header title="My Payslips" subtitle="Finalized salary statements" onBack={() => router.back()} />
      {error ? <ErrorBox message={error} onRetry={reload} /> : loading ? <Skeleton rows={3} height={90} /> : !slips.length ? (
        <Empty icon="wallet-outline" title="No payslips yet" text="Payslips appear here once HR finalizes the month's payroll." />
      ) : (
        slips.map((p, i) => {
          const expanded = open === p._id;
          const a = p.attendance || {};
          return (
            <Card key={p._id} index={i}>
              <PressableScale onPress={() => setOpen(expanded ? null : p._id)} style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={font.h3}>{monthLabel(p.month)}</Text>
                  <Text style={font.small}>Gross {tk(p.gross)} · Deductions {tk(p.totalDeductions)}</Text>
                </View>
                <Text style={styles.net}>{tk(p.netSalary)}</Text>
                <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors.dim} style={{ marginLeft: 8 }} />
              </PressableScale>
              {expanded && (
                <Animated.View entering={FadeIn} layout={LinearTransition} style={{ marginTop: 14 }}>
                  <View style={styles.att}>
                    {[['Present', a.present], ['Absent', (a.absent || 0) + (a.unpaidLeave || 0)], ['Late', a.late], ['Leave', a.leave], ['OT h', a.overtimeHours]].map(([l, v]) => (
                      <View key={l} style={{ alignItems: 'center', flex: 1 }}>
                        <Text style={{ color: colors.text, fontWeight: '900' }}>{v ?? 0}</Text>
                        <Text style={{ color: colors.muted, fontSize: 9, fontWeight: '800' }}>{l}</Text>
                      </View>
                    ))}
                  </View>
                  <Text style={[font.label, { marginTop: 12 }]}>Earnings</Text>
                  <Line label="Basic" value={p.basic} />
                  <Line label="House rent" value={p.houseRent} />
                  <Line label="Medical" value={p.medical} />
                  <Line label="Conveyance" value={p.conveyance} />
                  <Line label="Other allowances" value={p.otherAllowances} />
                  <Line label="Overtime" value={p.overtimePay} />
                  <Line label="Allowances & duty pay" value={p.allowancePay} />
                  <Line label="Commission" value={p.commission} />
                  <Line label="Bonus" value={p.bonus} />
                  <Line label="Other earnings" value={p.otherEarnings} />
                  <Text style={[font.label, { marginTop: 12 }]}>Deductions</Text>
                  <Line label="Late / early exit" value={p.lateDeduction} negative />
                  <Line label="Absent / unpaid" value={p.absentDeduction} negative />
                  <Line label="Advance" value={p.advanceDeduction} negative />
                  <Line label="Loan" value={p.loanDeduction} negative />
                  <Line label="Fixed (PF etc.)" value={p.fixedDeductions} negative />
                  <Line label="Other" value={p.otherDeductions} negative />
                  <View style={[styles.line, { borderTopWidth: 1, borderTopColor: colors.border, marginTop: 8, paddingTop: 10 }]}>
                    <Text style={font.h3}>Net salary</Text>
                    <Text style={styles.net}>{tk(p.netSalary)}</Text>
                  </View>
                  {p.remarks ? <Text style={[font.small, { marginTop: 6 }]}>{p.remarks}</Text> : null}
                </Animated.View>
              )}
            </Card>
          );
        })
      )}
    </Screen>
  );
}

const styles = createStyles(() => ({
  net: { color: colors.green, fontSize: 18, fontWeight: '900' },
  att: { flexDirection: 'row', backgroundColor: colors.bg2, borderRadius: radius.md, paddingVertical: 10 },
  line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 },
}));
