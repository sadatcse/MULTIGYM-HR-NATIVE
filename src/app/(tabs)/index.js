import { useCallback } from 'react';
import { Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import { useAuth } from '../../lib/auth';
import { useApi } from '../../lib/useApi';
import { colors, createStyles, font, radius, statusColor } from '../../lib/theme';
import { fmtMinutes, fmtShort, greeting, monthISO, todayISO, weekday, titleCase } from '../../lib/format';
import { Avatar, Badge, Card, PressableScale, ProgressBar, PulseDot, Screen, SectionTitle, Skeleton } from '../../components/ui';
import { DUTY } from '../../components/duty';
import { LeaveBadge } from '../../components/leave';

export default function Home() {
  const { user } = useAuth();
  const today = todayISO();
  const att = useApi('/attendance/my', { month: monthISO() });
  const roster = useApi('/roster/my');
  const balance = useApi('/leave/my-balance');
  const notices = useApi('/notice/my-notices');
  const leaves = useApi('/leave/my', { limit: 3 });
  const approvals = useApi('/leave/pending-for-me');
  const tasks = useApi('/task/my-tasks', { limit: 100 });
  const chats = useApi('/chat/conversations');

  const reloadAll = useCallback(() => {
    att.refresh();
    roster.refresh();
    balance.refresh();
    notices.refresh();
    leaves.refresh();
    approvals.refresh();
  }, [att, roster, balance, notices, leaves, approvals]);

  // Refresh silently when returning to Home (e.g. after applying leave).
  useFocusEffect(
    useCallback(() => {
      leaves.reload();
      notices.reload();
      approvals.reload();
      tasks.reload();
      chats.reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const todayRec = (att.data?.data || []).find((r) => r.date === today);
  const s = att.data?.summary || {};
  const nextDuties = (roster.data?.data || []).filter((r) => r.dutyType !== 'off').slice(0, 3);
  const pendingAck = notices.data?.data?.stats?.pendingAck || 0;
  const unread = notices.data?.data?.stats?.unread || 0;
  const firstName = (user?.name || '').split(' ')[0];
  const pendingApprovals = approvals.data?.data?.length || 0;
  const activeTasks = (tasks.data?.data?.assignments || []).filter((a) => ['PENDING', 'IN_PROGRESS', 'REJECTED', 'OVERDUE'].includes(a.status)).length;
  const unreadChats = (chats.data?.data || []).reduce((n, c) => n + (c.unreadCount || 0), 0);

  return (
    <Screen refreshing={att.refreshing} onRefresh={reloadAll}>
      {/* Greeting */}
      <Animated.View entering={FadeInDown.duration(500)} style={styles.top}>
        <View style={{ flex: 1 }}>
          <Text style={font.small}>{greeting()},</Text>
          <Text style={font.h1}>{firstName} 👋</Text>
          <Text style={[font.small, { color: colors.goldText, marginTop: 2 }]}>{user?.jobPosition || 'Staff'} · {user?.branches?.[0] || '—'}</Text>
        </View>
        <PressableScale onPress={() => router.push('/profile')}>
          <Avatar name={user?.name} photo={user?.photo} size={54} />
        </PressableScale>
      </Animated.View>

      {/* Today card */}
      <Animated.View entering={FadeInDown.delay(100).springify().damping(16)}>
        <LinearGradient colors={[colors.heroA, colors.heroB, colors.card]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.today}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={font.label}>Today · {weekday(today)} {fmtShort(today)}</Text>
            {todayRec ? <Badge status={todayRec.status} /> : <Badge label="Not punched" color={colors.dim} />}
          </View>
          <View style={styles.punchRow}>
            <View style={styles.punch}>
              <Ionicons name="log-in-outline" size={20} color={colors.green} />
              <Text style={styles.punchTime}>{todayRec?.inTime || '--:--'}</Text>
              <Text style={font.small}>Check in</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.punch}>
              <Ionicons name="log-out-outline" size={20} color={colors.red} />
              <Text style={styles.punchTime}>{todayRec?.outTime || '--:--'}</Text>
              <Text style={font.small}>Check out</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.punch}>
              <Ionicons name="time-outline" size={20} color={colors.gold} />
              <Text style={styles.punchTime}>{todayRec?.shiftStart ? `${todayRec.shiftStart}` : '—'}</Text>
              <Text style={font.small}>Shift start</Text>
            </View>
          </View>
          {todayRec?.isLate ? (
            <Text style={{ color: colors.amber, fontWeight: '800', marginTop: 10 }}>Late by {fmtMinutes(todayRec.lateMinutes)}</Text>
          ) : todayRec?.inTime && !todayRec?.outTime ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
              <PulseDot />
              <Text style={{ color: colors.green, fontWeight: '800' }}>On duty now</Text>
            </View>
          ) : null}
        </LinearGradient>
      </Animated.View>

      {/* Month stats */}
      <View style={styles.statsRow}>
        {[
          { label: 'Present', value: s.present, color: colors.green, icon: 'checkmark-circle' },
          { label: 'Late', value: s.late, color: colors.amber, icon: 'alarm' },
          { label: 'Absent', value: s.absent, color: colors.red, icon: 'close-circle' },
          { label: 'Leave', value: s.leave, color: colors.blue, icon: 'airplane' },
        ].map((x, i) => (
          <Animated.View key={x.label} entering={FadeInDown.delay(180 + i * 60).springify()} style={styles.stat}>
            <Ionicons name={x.icon} size={18} color={x.color} />
            <Text style={[styles.statValue, { color: x.color }]}>{x.value ?? '–'}</Text>
            <Text style={styles.statLabel}>{x.label}</Text>
          </Animated.View>
        ))}
      </View>

      {/* Leave waiting for this user's decision (in-charge / HR / director) */}
      {pendingApprovals > 0 && (
        <Card index={3} onPress={() => router.push('/approvals')} style={{ borderColor: `${colors.gold}88`, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={[styles.iconBox, { backgroundColor: `${colors.gold}22` }]}>
            <Ionicons name="checkmark-done" size={20} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={font.h3}>{pendingApprovals} leave application{pendingApprovals > 1 ? 's' : ''} to review</Text>
            <Text style={font.small}>Waiting for your recommendation / approval</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.dim} />
        </Card>
      )}

      {/* Notices needing acknowledgement */}
      {pendingAck > 0 && (
        <Card index={4} onPress={() => router.push('/notices')} style={{ borderColor: `${colors.red}66`, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={[styles.iconBox, { backgroundColor: `${colors.red}22` }]}>
            <Ionicons name="megaphone" size={20} color={colors.red} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={font.h3}>{pendingAck} notice{pendingAck > 1 ? 's' : ''} need your acknowledgement</Text>
            <Text style={font.small}>{unread} unread</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.dim} />
        </Card>
      )}

      {/* Quick actions */}
      <SectionTitle title="Quick actions" />
      <View style={styles.actions}>
        {[
          { label: 'Apply Leave', icon: 'add-circle', go: '/leave/apply', color: colors.goldText },
          { label: 'My Tasks', icon: 'checkbox', go: '/tasks', color: colors.blue, badge: activeTasks },
          { label: 'Chat', icon: 'chatbubbles', go: '/chat', color: colors.cyan, badge: unreadChats },
          { label: 'Payslips', icon: 'wallet', go: '/payslips', color: colors.green },
          { label: 'Roster', icon: 'calendar', go: '/roster', color: colors.purple },
          { label: 'Attendance', icon: 'finger-print', go: '/attendance', color: colors.green },
          { label: 'Notices', icon: 'notifications', go: '/notices', color: colors.blue, badge: unread },
          { label: 'Profile', icon: 'person-circle', go: '/profile', color: colors.amber },
        ].map((a, i) => (
          <Animated.View key={a.label} entering={FadeInRight.delay(250 + i * 50).springify()} style={{ width: '23%', flexGrow: 1 }}>
            <PressableScale onPress={() => router.push(a.go)} style={styles.action}>
              <View style={[styles.iconBox, { backgroundColor: `${a.color}22` }]}>
                <Ionicons name={a.icon} size={22} color={a.color} />
                {a.badge ? <View style={styles.badgeDot}><Text style={{ color: '#fff', fontSize: 9, fontWeight: '900' }}>{a.badge > 9 ? '9+' : a.badge}</Text></View> : null}
              </View>
              <Text style={styles.actionLabel} numberOfLines={1}>{a.label}</Text>
            </PressableScale>
          </Animated.View>
        ))}
      </View>

      {/* Upcoming duties */}
      <SectionTitle title="Upcoming duties" action="See all" onAction={() => router.push('/roster')} />
      {roster.loading ? <Skeleton rows={2} height={60} /> : nextDuties.length ? (
        nextDuties.map((d, i) => (
          <Card key={d._id} index={6 + i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
            <View style={[styles.dateBox, d.date === today && { backgroundColor: colors.gold }]}>
              <Text style={[styles.dateDay, d.date === today && { color: colors.onGold }]}>{weekday(d.date)}</Text>
              <Text style={[styles.dateNum, d.date === today && { color: colors.onGold }]}>{d.date.slice(8)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[font.h3, { color: DUTY[d.dutyType]?.color || colors.text }]}>{DUTY[d.dutyType]?.label || titleCase(d.dutyType)}</Text>
              <Text style={font.small}>{d.startTime ? `${d.startTime} – ${d.endTime}` : 'All day'} · {d.branch}</Text>
            </View>
            {d.isTemporary && <Badge label="Changed" color={colors.amber} />}
          </Card>
        ))
      ) : (
        <Card index={6}><Text style={font.small}>No duties published for the next two weeks.</Text></Card>
      )}

      {/* Leave balance */}
      <SectionTitle title="Leave balance" action="Apply" onAction={() => router.push('/leave/apply')} />
      <Card index={9}>
        {balance.loading ? <Skeleton rows={2} height={30} /> : (balance.data?.data || []).slice(0, 4).map((b, i) => (
          <View key={b.leaveTypeId} style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={[font.body, { fontWeight: '800' }]}>{b.leaveTypeName}</Text>
              <Text style={font.small}><Text style={{ color: colors.goldText, fontWeight: '900' }}>{b.remaining}</Text> / {b.allowed} left</Text>
            </View>
            <ProgressBar progress={b.allowed ? b.taken / b.allowed : 0} delay={i * 120} color={b.taken / (b.allowed || 1) > 0.8 ? colors.red : colors.gold} />
          </View>
        ))}
      </Card>

      {/* Latest leave */}
      {(leaves.data?.data || []).length > 0 && (
        <>
          <SectionTitle title="My recent leave" action="All" onAction={() => router.push('/leave')} />
          {leaves.data.data.slice(0, 2).map((l, i) => (
            <Card key={l._id} index={10 + i} onPress={() => router.push(`/leave/${l._id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[styles.iconBox, { backgroundColor: `${statusColor[l.status] || colors.slate}22` }]}>
                <Ionicons name="airplane" size={18} color={statusColor[l.status] || colors.slate} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={font.h3}>{l.leaveTypeName} · {l.totalDays}d</Text>
                <Text style={font.small}>{fmtShort(l.fromDate)} → {fmtShort(l.toDate)}</Text>
              </View>
              <LeaveBadge app={l} />
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = createStyles(() => ({
  top: { flexDirection: 'row', alignItems: 'center', marginBottom: 18, marginTop: 6 },
  today: { borderRadius: radius.xl, padding: 18, borderWidth: 1, borderColor: `${colors.gold}44`, marginBottom: 14 },
  punchRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  punch: { flex: 1, alignItems: 'center', gap: 4 },
  punchTime: { color: colors.text, fontSize: 22, fontWeight: '900' },
  divider: { width: 1, height: 44, backgroundColor: `${colors.gold}33` },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  statValue: { fontSize: 20, fontWeight: '900', marginTop: 4 },
  statLabel: { color: colors.muted, fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 },
  action: { backgroundColor: colors.card, borderRadius: radius.lg, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: colors.border, gap: 8 },
  actionLabel: { color: colors.text, fontSize: 11, fontWeight: '800' },
  iconBox: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  badgeDot: { position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  dateBox: { width: 50, height: 54, borderRadius: 14, backgroundColor: colors.bg2, alignItems: 'center', justifyContent: 'center' },
  dateDay: { color: colors.muted, fontSize: 10, fontWeight: '900', textTransform: 'uppercase' },
  dateNum: { color: colors.text, fontSize: 20, fontWeight: '900' },
}));
