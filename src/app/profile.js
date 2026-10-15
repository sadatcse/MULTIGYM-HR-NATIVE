import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown, FadeInLeft, ZoomIn } from 'react-native-reanimated';
import { useAuth } from '../lib/auth';
import { api, getServer } from '../lib/api';
import { useApi } from '../lib/useApi';
import { colors, font, radius } from '../lib/theme';
import { fmtDate, titleCase } from '../lib/format';
import { Avatar, Badge, Button, Card, Header, Input, PressableScale, Screen, SectionTitle } from '../components/ui';

const EVENT_COLOR = {
  appointment: colors.green, confirmation: colors.green, promotion: colors.gold, promotion_transfer: colors.gold, designation_change: colors.gold,
  transfer: colors.blue, increment: colors.cyan, salary_revision: colors.cyan, warning: colors.amber, show_cause: colors.purple,
  suspension: colors.red, demotion: colors.red, resignation: colors.slate, separation: colors.slate, appreciation: colors.green,
};

function Row({ icon, label, value }) {
  if (!value) return null;
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={18} color={colors.gold} />
      <Text style={[font.small, { width: 110 }]}>{label}</Text>
      <Text style={[font.body, { flex: 1, fontWeight: '700' }]}>{value}</Text>
    </View>
  );
}

export default function Profile() {
  const { user, logout, refreshProfile } = useAuth();
  const history = useApi('/employee-history/my');
  const [pw, setPw] = useState(null);
  const [busy, setBusy] = useState(false);
  const u = user || {};
  const addr = (a) => (a ? [a.addressLine1, a.area, a.city].filter(Boolean).join(', ') : '');
  const events = [...(history.data?.data?.events || [])].reverse();

  const changePassword = async () => {
    if (!pw.oldPassword || !pw.newPassword || pw.newPassword.length < 6) {
      Alert.alert('Check the form', 'New password must be at least 6 characters.');
      return;
    }
    if (pw.newPassword !== pw.confirm) {
      Alert.alert('Passwords do not match');
      return;
    }
    setBusy(true);
    try {
      await api('/employee/change-password', { method: 'PUT', body: { oldPassword: pw.oldPassword, newPassword: pw.newPassword } });
      Alert.alert('Password updated');
      setPw(null);
    } catch (e) {
      Alert.alert('Failed', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen refreshing={history.refreshing} onRefresh={() => { history.refresh(); refreshProfile().catch(() => {}); }}>
      <Header title="My Profile" onBack={() => router.back()} />

      <Animated.View entering={ZoomIn.springify().damping(14)}>
        <LinearGradient colors={['#3a2c0c', colors.card]} style={styles.hero}>
          <Avatar name={u.name} photo={u.photo} size={84} />
          <Text style={[font.h2, { marginTop: 12 }]}>{u.name}</Text>
          <Text style={[font.small, { color: colors.gold }]}>{u.jobPosition || 'Staff'} · {u.department || '—'}</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <Badge label={u.employeeId || 'EMP'} color={colors.gold} />
            <Badge label={titleCase(u.status || 'active')} color={u.status === 'active' ? colors.green : colors.amber} />
          </View>
        </LinearGradient>
      </Animated.View>

      <Card index={1}>
        <Row icon="business-outline" label="Branch" value={(u.branches || []).join(', ')} />
        <Row icon="person-outline" label="Reports to" value={u.reportingAuthorityName} />
        <Row icon="calendar-outline" label="Joined" value={u.joiningDate ? fmtDate(u.joiningDate) : ''} />
        <Row icon="briefcase-outline" label="Employment" value={u.employeeType} />
        <Row icon="time-outline" label="Duty time" value={u.dutyInTime ? `${u.dutyInTime} – ${u.dutyOutTime}` : ''} />
        <Row icon="finger-print-outline" label="Device ID" value={u.deviceUserId} />
      </Card>

      <Card index={2}>
        <Row icon="mail-outline" label="Email" value={u.email} />
        <Row icon="call-outline" label="Mobile" value={u.mobileNumber} />
        <Row icon="card-outline" label="NID" value={u.nidPassport} />
        <Row icon="water-outline" label="Blood group" value={u.bloodGroup} />
        <Row icon="home-outline" label="Present address" value={addr(u.presentAddress)} />
        <Row icon="location-outline" label="Permanent" value={addr(u.permanentAddress)} />
        <Row icon="medkit-outline" label="Emergency" value={u.emergencyContact?.name ? `${u.emergencyContact.name} (${u.emergencyContact.relation || ''}) ${u.emergencyContact.mobileNumber || ''}` : ''} />
      </Card>

      {events.length > 0 && (
        <>
          <SectionTitle title="My career history" />
          <Card index={3}>
            {events.map((e, i) => {
              const c = EVENT_COLOR[e.eventType] || colors.slate;
              return (
                <Animated.View key={e._id} entering={FadeInLeft.delay(i * 80)} style={styles.event}>
                  <View style={{ alignItems: 'center' }}>
                    <View style={[styles.eventDot, { backgroundColor: c }]} />
                    {i < events.length - 1 && <View style={styles.eventLine} />}
                  </View>
                  <View style={{ flex: 1, paddingBottom: 16 }}>
                    <Text style={[font.h3, { color: c }]}>{e.title || titleCase(e.eventType)}</Text>
                    <Text style={font.small}>{fmtDate(e.effectiveDate)}</Text>
                    {e.to?.designation && e.from?.designation !== e.to.designation && <Text style={[font.body, { marginTop: 2 }]}>{e.from?.designation ? `${e.from.designation} → ` : ''}{e.to.designation}</Text>}
                    {e.to?.branches?.length > 0 && (e.from?.branches || []).join() !== e.to.branches.join() && e.eventType !== 'appointment' && <Text style={font.small}>Branch: {e.to.branches.join(', ')}</Text>}
                  </View>
                </Animated.View>
              );
            })}
          </Card>
        </>
      )}

      <SectionTitle title="Salary" />
      <PressableScale onPress={() => router.push('/payslips')} style={[styles.link, { marginBottom: 6 }]}>
        <Ionicons name="wallet-outline" size={20} color={colors.gold} />
        <Text style={[font.body, { flex: 1, fontWeight: '800' }]}>My payslips</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.dim} />
      </PressableScale>

      <SectionTitle title="Security" />
      {pw ? (
        <Animated.View entering={FadeInDown}>
          <Card>
            <Input label="Current password" secureTextEntry value={pw.oldPassword} onChangeText={(v) => setPw({ ...pw, oldPassword: v })} />
            <Input label="New password" secureTextEntry value={pw.newPassword} onChangeText={(v) => setPw({ ...pw, newPassword: v })} />
            <Input label="Confirm new password" secureTextEntry value={pw.confirm} onChangeText={(v) => setPw({ ...pw, confirm: v })} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button title="Cancel" variant="ghost" onPress={() => setPw(null)} style={{ flex: 1 }} />
              <Button title="Update" onPress={changePassword} loading={busy} style={{ flex: 1 }} />
            </View>
          </Card>
        </Animated.View>
      ) : (
        <PressableScale onPress={() => setPw({ oldPassword: '', newPassword: '', confirm: '' })} style={styles.link}>
          <Ionicons name="key-outline" size={20} color={colors.gold} />
          <Text style={[font.body, { flex: 1, fontWeight: '800' }]}>Change password</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.dim} />
        </PressableScale>
      )}

      <Button
        title="Sign out"
        variant="dark"
        icon="log-out-outline"
        style={{ marginTop: 14 }}
        onPress={() => Alert.alert('Sign out?', '', [{ text: 'Cancel', style: 'cancel' }, { text: 'Sign out', style: 'destructive', onPress: logout }])}
      />
      <Text style={[font.small, { textAlign: 'center', marginTop: 16, fontSize: 10, color: colors.dim }]}>Connected to {getServer()}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', padding: 22, borderRadius: radius.xl, borderWidth: 1, borderColor: `${colors.gold}44`, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  event: { flexDirection: 'row', gap: 12 },
  eventDot: { width: 14, height: 14, borderRadius: 7, marginTop: 3 },
  eventLine: { flex: 1, width: 2, backgroundColor: colors.border, marginTop: 2 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.border },
});
