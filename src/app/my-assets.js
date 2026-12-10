import { useMemo, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useApi } from '../lib/useApi';
import { useAuth } from '../lib/auth';
import { Alert } from '../lib/alert';
import { colors, createStyles, font, radius } from '../lib/theme';
import { fmtDate, titleCase } from '../lib/format';
import { Badge, Card, Empty, ErrorBox, Header, Input, PressableScale, Screen, Skeleton } from '../components/ui';

const A4 = { width: 595, height: 842 };
const IOS_MARGINS = { left: 36, right: 36, top: 36, bottom: 40 };

const STATUS = {
  active: { label: 'With me', color: colors.blue },
  partially_returned: { label: 'Partly returned', color: colors.amber },
  returned: { label: 'Returned', color: colors.green },
};
const TABS = [
  { key: 'active', label: 'With me' },
  { key: 'returned', label: 'Returned' },
  { key: 'all', label: 'All' },
];
const KEEP = [
  { key: 'all', label: 'All items' },
  { key: 'returnable', label: 'Must return' },
  { key: 'keep', label: 'Mine to keep' },
];

const isActive = (a) => a.status === 'active' || a.status === 'partially_returned';
const isReturnable = (a) => a.returnable !== false && a.asset?.returnable !== false && a.asset?.assetType?.returnable !== false;
const held = (a) => (isActive(a) ? a.quantityPending ?? Math.max((a.quantity || 1) - (a.quantityReturned || 0), 0) : 0);
const nameOf = (a) => a.asset?.description || a.assetName || a.asset?.assetType?.name || a.assetCode || a.asset?.assetCode || 'Asset';
const codeOf = (a) => a.assetCode || a.asset?.assetCode || '';
const typeOf = (a) => [a.asset?.assetType?.name, a.asset?.assetType?.category].filter(Boolean).join(' · ');

const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Printable A4 statement of the listed items. */
function statementHtml(user, items, kpis) {
  const rows = items
    .map(
      (a, i) => `<tr><td>${i + 1}</td><td><b>${esc(nameOf(a))}</b><br/><span>${esc(codeOf(a))}${typeOf(a) ? ` · ${esc(typeOf(a))}` : ''}</span></td>
<td>${esc(a.size || '—')}</td><td class="n">${a.quantity || 1}</td><td class="n">${held(a)}</td><td>${esc(fmtDate(a.issueDate))}</td>
<td>${esc(a.issueCondition || '—')}</td><td>${esc(STATUS[a.status]?.label || titleCase(a.status))}</td><td>${isReturnable(a) ? 'Yes' : 'No'}</td></tr>`,
    )
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@page { size: A4; margin: 12mm; }
body { font-family: -apple-system, Roboto, "Segoe UI", Arial, sans-serif; color: #18181B; font-size: 10.5px; margin: 0; }
.head { display: flex; justify-content: space-between; border-bottom: 3px solid #C9A227; padding-bottom: 8px; }
h1 { font-size: 17px; margin: 0; } .sub { color: #52525B; margin-top: 2px; }
.kpis { display: flex; gap: 8px; margin: 12px 0; }
.kpi { flex: 1; border: 1px solid #E4E4E7; border-left: 3px solid #C9A227; border-radius: 6px; padding: 6px 9px; background: #FBF6E7; }
.kpi span { display: block; font-size: 8.5px; color: #52525B; font-weight: 700; text-transform: uppercase; }
.kpi b { font-size: 14px; }
table { width: 100%; border-collapse: collapse; }
th { background: #18181B; color: #F0D494; font-size: 8.5px; text-transform: uppercase; text-align: left; padding: 6px; }
td { padding: 5px 6px; border-bottom: 1px solid #E4E4E7; vertical-align: top; }
td span { color: #71717A; font-size: 9px; } .n { text-align: right; }
tr { page-break-inside: avoid; }
.sign { display: flex; gap: 24px; margin-top: 40px; } .sign div { flex: 1; border-top: 1px solid #18181B; text-align: center; padding-top: 4px; color: #52525B; }
.foot { margin-top: 12px; text-align: center; color: #8A8A93; font-size: 8.5px; }
</style></head><body>
<div class="head"><div><h1>My Asset Statement</h1><div class="sub">${esc(user?.name)}${user?.employeeId ? ` (${esc(user.employeeId)})` : ''}${user?.jobPosition ? ` · ${esc(user.jobPosition)}` : ''}${user?.branches?.[0] ? ` · ${esc(user.branches[0])}` : ''}</div></div>
<div class="sub" style="text-align:right">Generated<br/><b>${esc(new Date().toLocaleString('en-GB'))}</b></div></div>
<div class="kpis"><div class="kpi"><span>Items with me</span><b>${kpis.active}</b></div><div class="kpi"><span>Units held</span><b>${kpis.units}</b></div><div class="kpi"><span>Must return</span><b>${kpis.returnable}</b></div><div class="kpi"><span>Returned</span><b>${kpis.returned}</b></div></div>
<table><thead><tr><th>#</th><th>Item</th><th>Size</th><th class="n">Issued</th><th class="n">Held</th><th>Issue date</th><th>Condition</th><th>Status</th><th>Returnable</th></tr></thead><tbody>${rows}</tbody></table>
<div class="sign"><div>Employee signature</div><div>Store / HR</div></div>
<div class="foot">${items.length} item${items.length === 1 ? '' : 's'} · computer-generated statement</div>
</body></html>`;
}

function Detail({ label, value }) {
  if (value === undefined || value === null || value === '') return null;
  return (
    <View style={styles.detail}>
      <Text style={font.small}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

// Company assets, uniforms and keys issued to the signed-in employee.
export default function MyAssets() {
  const { user } = useAuth();
  const { data, loading, refreshing, refresh, reload, error } = useApi(user?._id ? `/asset-assignment/employee/${user._id}` : null, null, { enabled: !!user?._id });
  const [tab, setTab] = useState('active');
  const [keep, setKeep] = useState('all');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState(false);
  const all = useMemo(() => data?.data || [], [data]);

  const kpis = useMemo(() => {
    const active = all.filter(isActive);
    return {
      active: active.length,
      units: active.reduce((s, a) => s + held(a), 0),
      returnable: active.filter(isReturnable).length,
      returned: all.filter((a) => a.status === 'returned').length,
    };
  }, [all]);

  const shown = useMemo(() => {
    const s = search.trim().toLowerCase();
    return all.filter((a) => {
      if (tab === 'active' && !isActive(a)) return false;
      if (tab === 'returned' && a.status !== 'returned') return false;
      if (keep === 'returnable' && !isReturnable(a)) return false;
      if (keep === 'keep' && isReturnable(a)) return false;
      return !s || `${nameOf(a)} ${codeOf(a)} ${typeOf(a)} ${a.size || ''}`.toLowerCase().includes(s);
    });
  }, [all, tab, keep, search]);

  const sharePdf = async () => {
    if (busy || !shown.length) return;
    setBusy(true);
    try {
      const html = statementHtml(user, shown, kpis);
      if (Platform.OS === 'web') {
        const w = globalThis.open?.('', '_blank');
        if (!w) throw new Error('Allow pop-ups to print the statement.');
        w.document.write(html);
        w.document.close();
        setTimeout(() => w.print(), 600);
      } else {
        const { uri } = await Print.printToFileAsync({ html, ...A4, margins: IOS_MARGINS });
        if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'My asset statement' });
        else await Print.printAsync({ html, margins: IOS_MARGINS });
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (e) {
      if (!/cancel/i.test(e?.message || '')) Alert.alert('Could not create the statement', e.message);
    } finally {
      setBusy(false);
    }
  };

  const chips = (list, value, set) => (
    <View style={styles.chips}>
      {list.map((c) => (
        <PressableScale key={c.key} onPress={() => set(c.key)} style={[styles.chip, value === c.key && styles.chipOn]}>
          <Text style={[styles.chipText, value === c.key && { color: colors.onGold }]}>{c.label}</Text>
        </PressableScale>
      ))}
    </View>
  );

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Header
        title="My Assets"
        subtitle="Uniforms, keys and equipment issued to you"
        onBack={() => router.back()}
        right={
          <PressableScale onPress={sharePdf} disabled={busy || !shown.length} style={[styles.pdfBtn, (busy || !shown.length) && { opacity: 0.5 }]}>
            <Ionicons name={busy ? 'hourglass-outline' : 'share-outline'} size={18} color={colors.gold} />
          </PressableScale>
        }
      />

      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : loading ? (
        <Skeleton rows={4} height={90} />
      ) : (
        <>
          <View style={styles.kpis}>
            {[
              ['With me', kpis.active, colors.blue, 'cube'],
              ['Units held', kpis.units, colors.gold, 'layers'],
              ['Must return', kpis.returnable, colors.amber, 'repeat'],
              ['Returned', kpis.returned, colors.green, 'checkmark-circle'],
            ].map(([label, value, color, icon]) => (
              <View key={label} style={styles.kpi}>
                <Ionicons name={icon} size={16} color={color} />
                <Text style={[styles.kpiValue, { color }]}>{value}</Text>
                <Text style={styles.kpiLabel}>{label}</Text>
              </View>
            ))}
          </View>

          {chips(TABS, tab, setTab)}
          {chips(KEEP, keep, setKeep)}
          {all.length > 5 && <Input icon="search" value={search} onChangeText={setSearch} placeholder="Search name, code, size…" autoCapitalize="none" />}

          {!all.length ? (
            <Empty icon="cube-outline" title="No assets issued to you" text="When HR or the store issues you a uniform, key or equipment, it shows up here." />
          ) : !shown.length ? (
            <Empty icon="search-outline" title="Nothing matches" text="Try another tab, filter or search." />
          ) : (
            shown.map((a, i) => {
              const expanded = open === a._id;
              const st = STATUS[a.status] || { label: titleCase(a.status), color: colors.slate };
              const returnable = isReturnable(a);
              return (
                <Card key={a._id} index={i}>
                  <PressableScale onPress={() => setOpen(expanded ? null : a._id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={[styles.icon, { backgroundColor: `${st.color}22` }]}>
                      <Ionicons name="cube" size={20} color={st.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={font.h3} numberOfLines={2}>{nameOf(a)}</Text>
                      <Text style={font.small} numberOfLines={1}>
                        {[codeOf(a), a.size && `Size ${a.size}`, `Issued ${fmtDate(a.issueDate)}`].filter(Boolean).join(' · ')}
                      </Text>
                      <View style={styles.badges}>
                        <Badge label={st.label} color={st.color} />
                        <Badge label={returnable ? 'Must return' : 'Yours to keep'} color={returnable ? colors.amber : colors.slate} />
                      </View>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.qty}>{isActive(a) ? held(a) : a.quantity || 1}</Text>
                      <Text style={font.small}>{isActive(a) ? 'held' : 'qty'}</Text>
                    </View>
                    <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors.dim} />
                  </PressableScale>
                  {expanded && (
                    <Animated.View entering={FadeIn} layout={LinearTransition} style={styles.details}>
                      <Detail label="Type" value={typeOf(a)} />
                      <Detail label="Quantity issued" value={a.quantity || 1} />
                      <Detail label="Returned so far" value={a.quantityReturned || 0} />
                      <Detail label="Condition when issued" value={a.issueCondition} />
                      <Detail label="Issued by" value={a.issuedBy} />
                      <Detail label="Notes" value={a.issueNotes} />
                      {a.returnDate ? <Detail label="Returned on" value={fmtDate(a.returnDate)} /> : null}
                      <Detail label="Condition when returned" value={a.returnCondition} />
                      <Detail label="Returned to" value={a.returnedTo} />
                      {a.damageOrLoss && a.damageOrLoss !== 'none' ? <Detail label="Damage / loss" value={titleCase(a.damageOrLoss)} /> : null}
                      <Detail label="Return notes" value={a.returnNotes} />
                    </Animated.View>
                  )}
                </Card>
              );
            })
          )}
          {all.length > 0 && <Text style={styles.hint}>Tap the share icon at the top for a PDF statement of the items shown.</Text>}
        </>
      )}
    </Screen>
  );
}

const styles = createStyles(() => ({
  kpis: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  kpi: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingVertical: 10, alignItems: 'center' },
  kpiValue: { fontSize: 20, fontWeight: '900', marginTop: 2 },
  kpiLabel: { color: colors.muted, fontSize: 9, fontWeight: '800', textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  chipText: { color: colors.muted, fontWeight: '800', fontSize: 12 },
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  qty: { color: colors.text, fontSize: 20, fontWeight: '900' },
  details: { marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border },
  detail: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 4 },
  detailValue: { color: colors.text, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
  pdfBtn: { width: 40, height: 40, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  hint: { color: colors.dim, fontSize: 11, fontWeight: '600', textAlign: 'center', marginTop: 6, marginBottom: 20 },
}));
