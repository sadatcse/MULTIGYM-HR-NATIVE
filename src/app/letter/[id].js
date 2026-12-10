import { useEffect, useRef, useState } from 'react';
import { Image, Linking, Platform, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { api } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { Alert } from '../../lib/alert';
import { colors, createStyles, font, radius } from '../../lib/theme';
import { letterHtml, letterStatus, letterType, pdfFileName, signerRows, signersOf } from '../../lib/letters';
import { Badge, Button, ErrorBox, Header, PressableScale, Screen, Skeleton } from '../../components/ui';
import { fmtDate } from '../../lib/format';

const INK = '#111827';
const MUTED = '#475569';
const LINE = '#cbd5e1';
const A4 = { width: 595, height: 842 };
const IOS_MARGINS = { left: 45, right: 45, top: 40, bottom: 45 };

// One letter, shown as a paper page, with Print and Share PDF.
export default function LetterDetail() {
  const { id } = useLocalSearchParams();
  const { data, loading, error, reload } = useApi(`/hr-letters/my/${id}`);
  const [busy, setBusy] = useState(null); // 'pdf' | 'print'
  const viewed = useRef(false);
  const letter = data?.data;

  // Opening the letter records a "viewed" entry for HR's audit trail.
  useEffect(() => {
    if (letter && !viewed.current) {
      viewed.current = true;
      api(`/hr-letters/my/${id}/audit`, { method: 'POST', body: { action: 'viewed' } }).catch(() => {});
    }
  }, [letter, id]);

  const audit = (action) => api(`/hr-letters/my/${id}/audit`, { method: 'POST', body: { action } }).catch(() => {});

  const printWeb = (html) => {
    const w = globalThis.open?.('', '_blank');
    if (!w) throw new Error('Allow pop-ups to print this letter.');
    w.document.write(html);
    w.document.close();
    setTimeout(() => w.print(), 600);
  };

  const sharePdf = async () => {
    if (busy) return;
    setBusy('pdf');
    try {
      const html = letterHtml(letter);
      if (Platform.OS === 'web') {
        printWeb(html); // browser: "Save as PDF" in the print dialog
      } else {
        const { uri } = await Print.printToFileAsync({ html, ...A4, margins: IOS_MARGINS });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: pdfFileName(letter) });
        } else {
          Alert.alert('PDF ready', 'Sharing is not available on this device. Use Print → Save as PDF instead.');
        }
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      audit('downloaded');
    } catch (e) {
      Alert.alert('Could not create the PDF', e.message);
    } finally {
      setBusy(null);
    }
  };

  const print = async () => {
    if (busy) return;
    setBusy('print');
    try {
      const html = letterHtml(letter);
      if (Platform.OS === 'web') printWeb(html);
      else await Print.printAsync({ html, margins: IOS_MARGINS });
      audit('printed');
    } catch (e) {
      // Closing the system print sheet is not an error worth showing.
      if (!/cancel/i.test(e?.message || '')) Alert.alert('Could not print', e.message);
    } finally {
      setBusy(null);
    }
  };

  if (error) {
    return (
      <Screen>
        <Header title="Letter" onBack={() => router.back()} />
        <ErrorBox message={error} onRetry={reload} />
      </Screen>
    );
  }
  if (loading || !letter) {
    return (
      <Screen>
        <Header title="Letter" onBack={() => router.back()} />
        <Skeleton rows={1} height={520} />
      </Screen>
    );
  }

  const s = letter.contentSnapshot || {};
  const meta = s.letterMeta || {};
  const t = letterType(letter.letterType);
  const st = letterStatus(letter.status);
  const sig = s.signatories || {};

  // HR uploaded the signed letter: that file is the employee's copy, and the
  // server no longer sends the unsigned letter body.
  if (letter.signedOnly) {
    const copy = letter.signedCopy || {};
    const isImage = /\.(png|jpe?g|webp|gif)(\?|$)/i.test(copy.url || '') || /\.(png|jpe?g|webp|gif)$/i.test(copy.fileName || '');
    const open = () => Linking.openURL(copy.url).catch(() => Alert.alert('Could not open the file'));
    return (
      <Screen>
        <Header title={t.en} subtitle={letter.letterNumber} onBack={() => router.back()} right={<Badge label={st.label} color={st.color} />} />
        <View style={styles.signedRow}>
          <Ionicons name="checkmark-circle" size={22} color={colors.green} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 14 }}>{meta.titleBangla || t.en}</Text>
            <Text style={[font.small, { fontSize: 11 }]} numberOfLines={1}>
              Signed copy · {copy.fileName || 'Signed letter'}
              {copy.uploadedAt ? ` · ${fmtDate(copy.uploadedAt)}` : ''}
            </Text>
          </View>
        </View>
        {isImage ? (
          <PressableScale onPress={open}>
            <Image source={{ uri: copy.url }} style={styles.signedImage} resizeMode="contain" />
          </PressableScale>
        ) : null}
        <Button title="Open signed copy" icon="open-outline" onPress={open} style={{ marginTop: 12 }} />
        <Text style={[font.small, { textAlign: 'center', marginTop: 14, fontSize: 11 }]}>This is the copy signed by you and HR. It opens in your PDF / image viewer, where you can save or share it.</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <Header title={t.en} subtitle={letter.letterNumber} onBack={() => router.back()} right={<Badge label={st.label} color={st.color} />} />

      <View style={styles.actions}>
        <Button title={busy === 'pdf' ? 'Preparing…' : 'Share PDF'} icon="share-outline" onPress={sharePdf} loading={busy === 'pdf'} style={{ flex: 1 }} />
        <Button title="Print" icon="print-outline" variant="ghost" onPress={print} loading={busy === 'print'} style={{ flex: 1 }} />
      </View>

      {letter.signedCopy?.url ? (
        <PressableScale onPress={() => Linking.openURL(letter.signedCopy.url).catch(() => Alert.alert('Could not open the file'))} style={styles.signedRow}>
          <Ionicons name="checkmark-circle" size={20} color={colors.green} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 13 }}>Your signed copy</Text>
            <Text style={[font.small, { fontSize: 11 }]} numberOfLines={1}>
              {letter.signedCopy.fileName || 'Signed letter'}
              {letter.signedCopy.uploadedAt ? ` · ${fmtDate(letter.signedCopy.uploadedAt)}` : ''}
            </Text>
          </View>
          <Ionicons name="open-outline" size={18} color={colors.dim} />
        </PressableScale>
      ) : null}

      {letter.status === 'cancelled' && (
        <View style={styles.cancelled}>
          <Ionicons name="alert-circle" size={18} color={colors.red} />
          <Text style={{ color: colors.text, fontWeight: '700', flex: 1, fontSize: 12 }}>This letter was cancelled by HR. Copies print with a CANCELLED watermark.</Text>
        </View>
      )}

      {/* Paper view */}
      <View style={styles.paper}>
        <View style={styles.head}>
          {s.company?.logo ? <Image source={{ uri: s.company.logo }} style={styles.logo} resizeMode="contain" /> : null}
          <View style={{ flex: 1 }}>
            <Text style={styles.company}>{s.company?.name}</Text>
            {s.company?.brands || s.company?.tagline ? <Text style={styles.tagline}>{s.company.brands || s.company.tagline}</Text> : null}
          </View>
        </View>
        <View style={styles.goldRule} />

        <View style={{ alignItems: 'center', marginVertical: 14 }}>
          <Text style={styles.titleBox}>{meta.titleBangla}</Text>
          {meta.titleEnglish ? <Text style={styles.titleEn}>{meta.titleEnglish}</Text> : null}
        </View>

        <View style={styles.meta}>
          <Text style={styles.metaText}>
            স্মারক নং: <Text style={styles.bold}>{meta.letterNumber}</Text>
            {letter.version > 1 ? <Text style={{ color: '#b45309' }}> (v{letter.version})</Text> : null}
          </Text>
          <Text style={styles.metaText}>
            {meta.showDate !== false ? 'তারিখ: ' : ''}
            {meta.showDate !== false ? <Text style={styles.bold}>{meta.letterDateDisplay || meta.letterDate}</Text> : null}
          </Text>
        </View>

        {meta.subject ? <Text style={styles.subject}>{meta.subject}</Text> : null}

        {s.infoTable?.length ? (
          <>
            <Text style={styles.h}>১। প্রয়োজনীয় তথ্য বিবরণী</Text>
            <View style={styles.table}>
              {s.infoTable.map((r, i) => (
                <View key={r.key || i} style={[styles.tr, i === s.infoTable.length - 1 && { borderBottomWidth: 0 }]}>
                  <Text style={styles.th}>{r.labelBangla}</Text>
                  <Text style={styles.td}>{r.value}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        {(s.sections || []).map((sec, i) => (
          <View key={i}>
            <Text style={styles.h}>
              {sec.sectionNumber ? `${sec.sectionNumber}। ` : ''}
              {sec.titleBangla}
            </Text>
            {sec.introText ? <Text style={styles.p}>{sec.introText}</Text> : null}
            {sec.details ? (
              <Text style={styles.p}>{sec.details}</Text>
            ) : null}
            {(sec.clauses || []).map((c, j) => (
              <Text key={j} style={[styles.p, { marginBottom: 3 }]}>
                {c}
              </Text>
            ))}
          </View>
        ))}

        {signerRows(signersOf(sig)).map((row, r) => (
          <View key={r} style={styles.signs}>
            {['left', 'center', 'right'].map((col) => {
              const cell = row.find((c) => c.col === col);
              const align = col === 'left' ? 'left' : col === 'center' ? 'center' : 'right';
              const items = col === 'left' ? 'flex-start' : col === 'center' ? 'center' : 'flex-end';
              return (
                <View key={col} style={{ flex: 1, alignItems: items }}>
                  {cell ? (
                    <>
                      <View style={styles.signLine} />
                      {cell.person.name ? <Text style={[styles.bold, { textAlign: align, fontSize: 12 }]}>{cell.person.name}</Text> : null}
                      {(cell.person.lines || []).map((l, j) => (
                        <Text key={j} style={[styles.small, { textAlign: align }, l.bold && { fontWeight: '700', color: INK }]}>
                          {l.text}
                        </Text>
                      ))}
                    </>
                  ) : null}
                </View>
              );
            })}
          </View>
        ))}
      </View>

      <Text style={[font.small, { textAlign: 'center', marginTop: 14, fontSize: 11 }]}>Share PDF saves or sends the official copy. Signatures are added on the printed letter.</Text>
    </Screen>
  );
}

const styles = createStyles(() => ({
  actions: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  signedRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: `${colors.green}14`, borderWidth: 1, borderColor: `${colors.green}55`, borderRadius: radius.md, padding: 12, marginBottom: 12 },
  cancelled: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: `${colors.red}18`, borderRadius: radius.md, padding: 12, marginBottom: 12 },
  paper: { backgroundColor: '#fff', borderRadius: radius.lg, padding: 18 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 8, borderBottomWidth: 2, borderBottomColor: INK },
  goldRule: { height: 2, backgroundColor: colors.gold, marginTop: 2 },
  logo: { width: 52, height: 40 },
  company: { color: INK, fontWeight: '900', fontSize: 15, textTransform: 'uppercase' },
  tagline: { color: MUTED, fontSize: 10, fontWeight: '600', marginTop: 1 },
  titleBox: { color: INK, fontSize: 16, fontWeight: '800', borderWidth: 1.5, borderColor: INK, borderRadius: 4, paddingHorizontal: 14, paddingVertical: 4, backgroundColor: '#f8fafc', textAlign: 'center' },
  titleEn: { color: '#64748b', fontSize: 10, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', marginTop: 5 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6, paddingVertical: 6, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#e2e8f0' },
  metaText: { color: INK, fontSize: 12, fontWeight: '600' },
  bold: { color: INK, fontWeight: '800', fontSize: 13 },
  subject: { color: INK, fontWeight: '800', fontSize: 13.5, marginVertical: 12, lineHeight: 21 },
  h: { color: INK, fontWeight: '800', fontSize: 13.5, marginTop: 14, marginBottom: 6, textDecorationLine: 'underline' },
  table: { borderWidth: 1, borderColor: LINE, borderRadius: 4, overflow: 'hidden' },
  tr: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: LINE },
  th: { width: '42%', backgroundColor: '#f1f5f9', color: '#334155', fontWeight: '600', fontSize: 12, padding: 7, borderRightWidth: 1, borderRightColor: LINE },
  td: { flex: 1, color: INK, fontWeight: '700', fontSize: 12, padding: 7 },
  p: { color: '#1f2937', fontSize: 12.5, lineHeight: 21 },
  signedImage: { width: '100%', aspectRatio: 0.707, borderRadius: radius.md, backgroundColor: '#fff' },
  signs: { flexDirection: 'row', gap: 10, marginTop: 26 },
  signLine: { borderTopWidth: 1, borderTopColor: INK, width: '80%', marginBottom: 5 },
  small: { color: MUTED, fontSize: 11 },
}));
