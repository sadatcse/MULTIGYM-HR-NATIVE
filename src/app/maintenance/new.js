import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown, FadeOut, ZoomIn } from 'react-native-reanimated';
import { api, uploadFile } from '../../lib/api';
import { Alert } from '../../lib/alert';
import { colors, createStyles, font, radius } from '../../lib/theme';
import { CATEGORIES, CONDITION, PRIORITIES, assetWhere } from '../../lib/maintenance';
import { Badge, Button, Card, Header, Input, PressableScale, Screen } from '../../components/ui';
import { AssetScanner } from '../../components/assetScanner';

const MODES = [
  { key: 'scan', icon: 'scan', title: 'Scan sticker', sub: 'Camera reads the barcode / QR' },
  { key: 'list', icon: 'list', title: 'Pick from list', sub: 'Search by code or name' },
  { key: 'none', icon: 'construct', title: 'No asset', sub: 'AC, plumbing, room issue…' },
];

function AssetRow({ asset, onPress, selected, onClear }) {
  const c = CONDITION[asset.condition];
  const body = (
    <View style={[styles.asset, selected && { borderColor: colors.gold, backgroundColor: `${colors.gold}12` }]}>
      {asset.image ? (
        <Image source={{ uri: asset.image }} style={styles.thumb} />
      ) : (
        <View style={[styles.thumb, { alignItems: 'center', justifyContent: 'center' }]}>
          <Ionicons name="barbell" size={20} color={colors.dim} />
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={font.h3} numberOfLines={selected ? 3 : 1}>{asset.name}</Text>
        <Text style={[font.small, { color: colors.goldText }]} numberOfLines={1}>
          {asset.assetCode}
          {asset.brand ? ` · ${[asset.brand, asset.modelNumber].filter(Boolean).join(' ')}` : ''}
        </Text>
        <Text style={font.small} numberOfLines={1}>{assetWhere(asset) || '—'}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
          {c && <Badge label={c.label} color={c.color} />}
          {asset.openRequest && <Badge label="Already reported" color={colors.amber} />}
        </View>
      </View>
      {onClear && (
        <PressableScale onPress={onClear} style={{ padding: 4 }}>
          <Ionicons name="close-circle" size={22} color={colors.dim} />
        </PressableScale>
      )}
    </View>
  );
  return onPress ? <PressableScale onPress={onPress}>{body}</PressableScale> : body;
}

// Report a maintenance problem. Scan the asset's sticker, pick it from the
// list, or send a general request without an asset. A request about an asset
// is also added to that asset's repair log on the web dashboard.
export default function NewMaintenanceRequest() {
  const params = useLocalSearchParams();
  const [mode, setMode] = useState(params.mode === 'scan' ? 'scan' : null);
  const [asset, setAsset] = useState(null);
  const [scanOpen, setScanOpen] = useState(params.mode === 'scan');
  const [scanBusy, setScanBusy] = useState(false);
  const [scanError, setScanError] = useState('');
  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const [listLoading, setListLoading] = useState(false);

  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [issue, setIssue] = useState('');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  // Asset search for "Pick from list".
  useEffect(() => {
    if (mode !== 'list' || asset) return undefined;
    let alive = true;
    const t = setTimeout(async () => {
      setListLoading(true);
      try {
        const res = await api('/maintenance/assets', { query: { search: search.trim(), limit: 30 } });
        if (alive) setResults(res?.data?.assets || []);
      } catch (e) {
        if (alive) {
          setResults([]);
          Alert.alert('Could not load assets', e.message);
        }
      } finally {
        if (alive) setListLoading(false);
      }
    }, 350);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [mode, search, asset]);

  const choose = (a) => {
    setAsset(a);
    if (!category) setCategory('Equipment');
    if (a.openRequest) {
      Alert.alert('Already reported', `"${a.openRequest.issue}" is already open for ${a.assetCode}. Management is working on it.`);
    }
  };

  const onScan = async (code) => {
    setScanBusy(true);
    setScanError('');
    try {
      const res = await api('/maintenance/assets/lookup', { query: { code } });
      setScanOpen(false);
      setMode('scan');
      choose(res.data);
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setScanError(e.message || 'No asset found for this sticker');
    } finally {
      setScanBusy(false);
    }
  };

  const pickMode = (key) => {
    setMode(key);
    setAsset(null);
    if (key === 'scan') {
      setScanError('');
      setScanOpen(true);
    }
  };

  const addPhoto = async () => {
    if (photos.length >= 5) return;
    const res = await DocumentPicker.getDocumentAsync({ type: ['image/*'], copyToCacheDirectory: true });
    if (res.canceled || !res.assets?.length) return;
    setUploading(true);
    try {
      const up = await uploadFile(res.assets[0], 'maintenance');
      if (up?.url) setPhotos((p) => [...p, up.url]);
    } catch (e) {
      Alert.alert('Upload failed', e.message);
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (mode !== 'none' && !asset) {
      Alert.alert('Choose the asset', 'Scan its sticker or pick it from the list — or choose "No asset".');
      return;
    }
    if (!category || !issue.trim()) {
      Alert.alert('Missing information', 'Choose a category and describe the problem.');
      return;
    }
    setBusy(true);
    try {
      const res = await api('/maintenance', {
        method: 'POST',
        body: { category, priority, issue: issue.trim(), description: description.trim(), photos, ...(asset ? { gymAsset: asset._id } : {}) },
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setDone(res?.data || {});
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      Alert.alert('Could not submit', e.message);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Screen scroll={false}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <Animated.View entering={ZoomIn.springify().damping(10)} style={styles.success}>
            <Ionicons name="checkmark" size={56} color={colors.onGold} />
          </Animated.View>
          <Animated.Text entering={FadeInDown.delay(200)} style={[font.h1, { marginTop: 24, textAlign: 'center' }]}>Request submitted</Animated.Text>
          <Animated.Text entering={FadeInDown.delay(300)} style={[font.small, { textAlign: 'center', marginTop: 8 }]}>
            {asset
              ? `${asset.assetCode} is now in the repair log${done.assetMaintenanceId ? ` (${done.assetMaintenanceId})` : ''}. Management will review and assign it.`
              : 'Management will review and assign it. You can follow it in My Maintenance.'}
          </Animated.Text>
          <Animated.View entering={FadeInDown.delay(400)} style={{ width: '100%', marginTop: 30, gap: 10 }}>
            <Button title="My requests" icon="list" onPress={() => router.replace('/maintenance')} />
            <Button title="Report another" variant="ghost" icon="add" onPress={() => router.replace('/maintenance/new')} />
          </Animated.View>
        </View>
      </Screen>
    );
  }

  const blocked = !!asset?.openRequest;
  const showForm = mode === 'none' || !!asset;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <Header title="Report a Problem" subtitle="Maintenance / repair request" onBack={() => router.back()} />

        <Text style={[font.label, { marginBottom: 8 }]}>Which asset?</Text>
        <View style={styles.modes}>
          {MODES.map((m, i) => {
            const on = mode === m.key;
            return (
              <Animated.View key={m.key} entering={FadeInDown.delay(i * 60)} style={{ flex: 1 }}>
                <PressableScale onPress={() => pickMode(m.key)} style={[styles.mode, on && { borderColor: colors.gold, backgroundColor: `${colors.gold}18` }]}>
                  <Ionicons name={m.icon} size={24} color={on ? colors.goldText : colors.dim} />
                  <Text style={[font.h3, { fontSize: 13, textAlign: 'center' }, on && { color: colors.goldText }]}>{m.title}</Text>
                  <Text style={[font.small, { fontSize: 10, textAlign: 'center' }]} numberOfLines={2}>{m.sub}</Text>
                </PressableScale>
              </Animated.View>
            );
          })}
        </View>

        {asset ? (
          <Animated.View entering={FadeInDown} style={{ marginBottom: 14 }}>
            <AssetRow asset={asset} selected onClear={() => setAsset(null)} />
            {mode === 'scan' && (
              <Button title="Scan a different sticker" icon="scan" variant="ghost" onPress={() => pickMode('scan')} style={{ marginTop: 8 }} />
            )}
          </Animated.View>
        ) : mode === 'scan' ? (
          <Button title="Open scanner" icon="scan" onPress={() => { setScanError(''); setScanOpen(true); }} style={{ marginBottom: 14 }} />
        ) : mode === 'list' ? (
          <View style={{ marginBottom: 6 }}>
            <Input icon="search" value={search} onChangeText={setSearch} placeholder="Asset code, name, serial…" autoCapitalize="none" autoCorrect={false} />
            {listLoading && !results.length ? (
              <ActivityIndicator color={colors.gold} style={{ marginVertical: 20 }} />
            ) : results.length === 0 ? (
              <Text style={[font.small, { textAlign: 'center', marginVertical: 20 }]}>No assets match.</Text>
            ) : (
              results.map((a) => (
                <View key={a._id} style={{ marginBottom: 8 }}>
                  <AssetRow asset={a} onPress={() => choose(a)} />
                </View>
              ))
            )}
          </View>
        ) : null}

        {showForm && (
          <Animated.View entering={FadeInDown}>
            {blocked ? (
              <Card style={{ borderColor: `${colors.amber}66` }}>
                <Text style={[font.h3, { color: colors.amber }]}>Already reported</Text>
                <Text style={[font.small, { marginTop: 4 }]}>
                  “{asset.openRequest.issue}” is open for this asset. A new request can be sent once it is closed.
                </Text>
              </Card>
            ) : (
              <>
                <Text style={[font.label, { marginBottom: 8 }]}>Category</Text>
                <View style={styles.chips}>
                  {CATEGORIES.map((c) => (
                    <PressableScale key={c} onPress={() => setCategory(c)} style={[styles.chip, category === c && styles.chipOn]}>
                      <Text style={[styles.chipText, category === c && { color: colors.onGold }]}>{c}</Text>
                    </PressableScale>
                  ))}
                </View>

                <Text style={[font.label, { marginBottom: 8 }]}>Priority</Text>
                <View style={[styles.chips, { flexWrap: 'nowrap' }]}>
                  {PRIORITIES.map((p) => {
                    const on = priority === p.key;
                    return (
                      <PressableScale key={p.key} onPress={() => setPriority(p.key)} style={[styles.chip, { flex: 1, alignItems: 'center' }, on && { backgroundColor: p.color, borderColor: p.color }]}>
                        <Text style={[styles.chipText, on && { color: '#fff' }]}>{p.label}</Text>
                      </PressableScale>
                    );
                  })}
                </View>

                <Input label="Problem" value={issue} onChangeText={setIssue} placeholder={asset ? 'e.g. Belt slipping, display not working' : 'e.g. AC not cooling in Cardio zone'} />
                <Input label="Details (optional)" multiline value={description} onChangeText={setDescription} placeholder="Anything that helps the technician" />

                <Text style={[font.label, { marginBottom: 8 }]}>Photos (optional)</Text>
                <View style={styles.photos}>
                  {photos.map((url) => (
                    <Animated.View key={url} entering={ZoomIn} exiting={FadeOut}>
                      <Image source={{ uri: url }} style={styles.photo} />
                      <PressableScale onPress={() => setPhotos((p) => p.filter((x) => x !== url))} style={styles.photoX}>
                        <Ionicons name="close" size={14} color="#fff" />
                      </PressableScale>
                    </Animated.View>
                  ))}
                  {photos.length < 5 && (
                    <PressableScale onPress={addPhoto} disabled={uploading} style={[styles.photo, styles.addPhoto]}>
                      {uploading ? <ActivityIndicator color={colors.gold} /> : <Ionicons name="camera" size={24} color={colors.gold} />}
                    </PressableScale>
                  )}
                </View>

                {asset && (
                  <Text style={[font.small, { marginBottom: 10 }]}>This request is also added to {asset.assetCode}&apos;s repair log.</Text>
                )}
                <Button title="Submit request" icon="send" onPress={submit} loading={busy} disabled={uploading} style={{ marginTop: 4 }} />
              </>
            )}
          </Animated.View>
        )}

        <AssetScanner visible={scanOpen} busy={scanBusy} error={scanError} onScan={onScan} onClose={() => setScanOpen(false)} />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = createStyles(() => ({
  modes: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  mode: { backgroundColor: colors.card, borderRadius: radius.md, paddingVertical: 14, paddingHorizontal: 6, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', gap: 4, minHeight: 112 },
  asset: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border, alignItems: 'flex-start' },
  thumb: { width: 54, height: 54, borderRadius: 14, backgroundColor: colors.bg2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chip: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 999, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  chipOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  chipText: { fontSize: 12, fontWeight: '800', color: colors.text },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  photo: { width: 76, height: 76, borderRadius: 14, backgroundColor: colors.bg2 },
  addPhoto: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: `${colors.gold}88` },
  photoX: { position: 'absolute', top: -6, right: -6, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' },
  success: { width: 110, height: 110, borderRadius: 40, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', shadowColor: colors.gold, shadowOpacity: 0.6, shadowRadius: 30, elevation: 14 },
}));
