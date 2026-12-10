import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApi } from '../lib/useApi';
import { colors, createStyles, font, radius } from '../lib/theme';
import { fmtDate } from '../lib/format';
import { letterStatus, letterType } from '../lib/letters';
import { Badge, Card, Empty, ErrorBox, Header, Screen, Skeleton } from '../components/ui';

// My Letters: official letters HR has issued to the signed-in employee.
export default function MyLetters() {
  const { data, loading, refreshing, refresh, reload, error } = useApi('/hr-letters/my');
  const letters = data?.data || [];

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Header title="My Letters" subtitle="Official letters from HR, incl. asset receive / return" onBack={() => router.back()} />
      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : loading ? (
        <Skeleton rows={4} height={96} />
      ) : !letters.length ? (
        <Empty icon="document-text-outline" title="No letters yet" text="When HR issues you a letter — appointment, confirmation, promotion and more — it appears here." />
      ) : (
        letters.map((l, i) => {
          const t = letterType(l.letterType);
          const s = letterStatus(l.status);
          const meta = l.contentSnapshot?.letterMeta || {};
          return (
            <Card key={l._id} index={i} onPress={() => router.push(`/letter/${l._id}`)}>
              <View style={styles.row}>
                <View style={[styles.icon, { backgroundColor: `${t.color}22` }]}>
                  <Ionicons name={t.icon} size={22} color={t.color} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={font.h3} numberOfLines={1}>{meta.titleBangla || t.en}</Text>
                  <Text style={font.small} numberOfLines={1}>{t.en}</Text>
                </View>
                <Badge label={`${s.label}${l.version > 1 ? ` · v${l.version}` : ''}`} color={s.color} />
              </View>
              {meta.subject ? <Text style={[font.small, { marginTop: 10 }]} numberOfLines={2}>{meta.subject}</Text> : null}
              {l.signedCopy?.url ? (
                <View style={styles.signed}>
                  <Ionicons name="checkmark-circle" size={13} color={colors.green} />
                  <Text style={styles.signedText}>Signed copy on file</Text>
                </View>
              ) : null}
              <View style={styles.foot}>
                <Text style={styles.memo} numberOfLines={1}>{l.letterNumber}</Text>
                <Text style={font.small}>{fmtDate(l.letterDate)}</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.dim} />
              </View>
            </Card>
          );
        })
      )}
    </Screen>
  );
}

const styles = createStyles(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 46, height: 46, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border },
  signed: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', marginTop: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm, backgroundColor: `${colors.green}1f` },
  signedText: { color: colors.green, fontSize: 11, fontWeight: '800' },
  memo: { flex: 1, color: colors.goldLight, fontWeight: '800', fontSize: 12, fontFamily: 'monospace' },
}));
