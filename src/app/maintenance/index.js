import { useCallback, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApi } from '../../lib/useApi';
import { colors, createStyles, font, radius } from '../../lib/theme';
import { fmtDate } from '../../lib/format';
import { PRIORITIES, REQ_STATUS } from '../../lib/maintenance';
import { Badge, Button, Card, Empty, ErrorBox, Header, PressableScale, Screen, Skeleton } from '../../components/ui';

const TABS = [
  { key: '', label: 'All' },
  { key: 'open', label: 'Open' },
  { key: 'COMPLETED', label: 'Done' },
];
const OPEN = ['OPEN', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS'];

// Maintenance / repair requests the signed-in employee has reported.
export default function MyMaintenance() {
  const { data, loading, refreshing, refresh, reload, error } = useApi('/maintenance/my-requests', { limit: 100 });
  const [tab, setTab] = useState('');
  const [open, setOpen] = useState(null);
  useFocusEffect(
    useCallback(() => {
      reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const all = data?.data?.requests || [];
  const shown = all.filter((r) => (tab === 'open' ? OPEN.includes(r.status) : tab ? r.status === tab : true));

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Header
        title="Maintenance"
        subtitle="Problems you reported"
        onBack={() => router.back()}
        right={
          <PressableScale onPress={() => router.push({ pathname: '/maintenance/new', params: { mode: 'scan' } })} style={styles.scanBtn}>
            <Ionicons name="scan" size={22} color={colors.onGold} />
          </PressableScale>
        }
      />
      <Button title="Report a problem" icon="add-circle" onPress={() => router.push('/maintenance/new')} style={{ marginBottom: 14 }} />

      <View style={styles.tabs}>
        {TABS.map((t) => (
          <PressableScale key={t.key} onPress={() => setTab(t.key)} style={[styles.tab, tab === t.key && styles.tabOn]}>
            <Text style={[styles.tabText, tab === t.key && { color: colors.onGold }]}>{t.label}</Text>
          </PressableScale>
        ))}
      </View>

      {loading && !data ? (
        <Skeleton rows={4} height={92} />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : shown.length === 0 ? (
        <Empty icon="construct-outline" title="No requests" text="Something broken? Scan the asset sticker or report it here." />
      ) : (
        shown.map((r, i) => {
          const st = REQ_STATUS[r.status] || { label: r.status, color: colors.slate };
          const pr = PRIORITIES.find((p) => p.key === r.priority);
          const isOpen = open === r._id;
          return (
            <Card key={r._id} index={i} onPress={() => setOpen(isOpen ? null : r._id)}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={font.h3} numberOfLines={isOpen ? 4 : 1}>{r.issue}</Text>
                  <Text style={font.small} numberOfLines={1}>
                    {r.assetCode ? `${r.assetName} · ${r.assetCode}` : r.category} · {fmtDate(r.reportedDate || r.createdAt)}
                  </Text>
                </View>
                <Badge label={st.label} color={st.color} />
              </View>
              {isOpen && (
                <View style={styles.more}>
                  <Row label="Category" value={r.category} />
                  {pr && <Row label="Priority" value={pr.label} color={pr.color} />}
                  {r.assetCode ? <Row label="Asset" value={`${r.assetName} (${r.assetCode})`} /> : null}
                  {r.assetLocation ? <Row label="Where" value={r.assetLocation} /> : null}
                  {r.assetMaintenanceId ? <Row label="Repair log" value={r.assetMaintenanceId} /> : null}
                  {r.description ? <Text style={[font.body, { marginTop: 6 }]}>{r.description}</Text> : null}
                  {r.rejectionReason ? <Text style={[font.small, { color: colors.red, marginTop: 6 }]}>Rejected: {r.rejectionReason}</Text> : null}
                  {r.photos?.length ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                      {r.photos.map((p) => {
                        const uri = typeof p === 'string' ? p : p?.url;
                        return uri ? <Image key={uri} source={{ uri }} style={styles.photo} /> : null;
                      })}
                    </View>
                  ) : null}
                </View>
              )}
            </Card>
          );
        })
      )}
    </Screen>
  );
}

function Row({ label, value, color }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 3 }}>
      <Text style={font.small}>{label}</Text>
      <Text style={[font.body, { flexShrink: 1, textAlign: 'right', fontWeight: '700' }, color && { color }]}>{value}</Text>
    </View>
  );
}

const styles = createStyles(() => ({
  scanBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  tabOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  tabText: { fontSize: 13, fontWeight: '800', color: colors.text },
  more: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border },
  photo: { width: 70, height: 70, borderRadius: 12, backgroundColor: colors.bg2 },
}));
