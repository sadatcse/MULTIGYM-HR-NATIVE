import { useRef } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, font } from '../lib/theme';
import { Button, PressableScale } from './ui';

// Asset stickers: Code 128 barcode = asset code, QR = link to the asset.
const BARCODE_TYPES = ['code128', 'qr', 'code39', 'ean13'];

/**
 * Full-screen camera that reads one asset sticker and hands its text to
 * `onScan`. `busy` shows a spinner while the asset is looked up; scanning
 * resumes when `busy` goes back to false (e.g. after "not found").
 */
export function AssetScanner({ visible, onClose, onScan, busy, error }) {
  const [permission, requestPermission] = useCameraPermissions();
  const lock = useRef(false);

  const handle = ({ data }) => {
    if (lock.current || busy || !data) return;
    lock.current = true;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    Promise.resolve(onScan(String(data))).finally(() => {
      // Short pause so the same sticker isn't read again straight away.
      setTimeout(() => {
        lock.current = false;
      }, 1200);
    });
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        {!permission ? (
          <ActivityIndicator color={colors.gold} style={{ flex: 1 }} />
        ) : !permission.granted ? (
          <SafeAreaView style={s.center}>
            <Ionicons name="camera-outline" size={48} color={colors.gold} />
            <Text style={[font.h2, { color: '#fff', textAlign: 'center', marginTop: 12 }]}>Camera access needed</Text>
            <Text style={[font.small, { color: '#ccc', textAlign: 'center', marginVertical: 10 }]}>
              Allow the camera to scan the barcode sticker on the asset.
            </Text>
            {permission.canAskAgain ? (
              <Button title="Allow camera" icon="camera" onPress={requestPermission} style={{ alignSelf: 'stretch' }} />
            ) : (
              <Text style={[font.small, { color: '#ccc', textAlign: 'center' }]}>Turn on camera access for this app in your phone settings.</Text>
            )}
            <Button title="Close" variant="ghost" onPress={onClose} style={{ alignSelf: 'stretch', marginTop: 10 }} />
          </SafeAreaView>
        ) : (
          <>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: BARCODE_TYPES }}
              onBarcodeScanned={busy ? undefined : handle}
            />
            <SafeAreaView style={s.overlay} pointerEvents="box-none">
              <View style={s.top}>
                <Text style={[font.h3, { color: '#fff' }]}>Scan asset sticker</Text>
                <PressableScale onPress={onClose} style={s.close}>
                  <Ionicons name="close" size={24} color="#fff" />
                </PressableScale>
              </View>
              <View style={s.frame} />
              <View style={s.bottom}>
                {busy ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <ActivityIndicator color={colors.gold} />
                    <Text style={s.hint}>Finding asset…</Text>
                  </View>
                ) : error ? (
                  <Text style={[s.hint, { color: '#FCA5A5' }]}>{error}{'\n'}Try again or pick from the list.</Text>
                ) : (
                  <Text style={s.hint}>Point at the barcode or QR code on the asset</Text>
                )}
              </View>
            </SafeAreaView>
          </>
        )}
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  overlay: { flex: 1, justifyContent: 'space-between' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 18 },
  close: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  frame: { alignSelf: 'center', width: '80%', aspectRatio: 1.6, borderWidth: 3, borderColor: '#E6BB60', borderRadius: 18 },
  bottom: { padding: 24, alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.55)' },
  hint: { color: '#fff', fontWeight: '700', textAlign: 'center' },
});
