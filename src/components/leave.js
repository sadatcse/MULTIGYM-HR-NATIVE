import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, SlideInDown, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { colors, font, radius } from '../lib/theme';
import { monthLabel, shiftMonth, titleCase, todayISO } from '../lib/format';
import { PressableScale, PulseDot } from './ui';

export const STAGES = [
  { key: 'applied', label: 'Applied' },
  { key: 'branch', label: 'In-Charge' },
  { key: 'hr', label: 'Admin & HR' },
  { key: 'director', label: 'Director' },
];
const STAGE_INDEX = { pending_branch: 1, pending_hr: 2, pending_director: 3, approved: 4, rejected: 4, cancelled: 4 };

function Connector({ done, index }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withDelay(index * 160, withTiming(done ? 1 : 0, { duration: 500 }));
  }, [done, index, w]);
  const aStyle = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={s.connector}>
      <Animated.View style={[s.connectorFill, aStyle]} />
    </View>
  );
}

// 4-step workflow: Applied → In-Charge → Admin & HR → Director.
export function LeaveStepper({ app, compact }) {
  const current = STAGE_INDEX[app.status] ?? 1;
  const ended = ['approved', 'rejected', 'cancelled'].includes(app.status);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
      {STAGES.map((st, i) => {
        const act = i === 0 ? null : (app.actions || []).find((a) => a.stage === st.key);
        const negative = act && /not_|rejected/.test(act.decision);
        const done = i === 0 || !!act || current > i;
        const isCurrent = !ended && current === i;
        const bg = negative ? colors.red : done ? colors.gold : colors.card;
        return (
          <View key={st.key} style={{ flex: 1, alignItems: 'center' }}>
            {i > 0 && <Connector done={done} index={i} />}
            <View style={[s.node, { backgroundColor: bg, borderColor: done || negative ? bg : isCurrent ? colors.gold : colors.border }]}>
              {isCurrent ? (
                <PulseDot color={colors.gold} size={7} />
              ) : (
                <Ionicons name={negative ? 'close' : done ? 'checkmark' : 'ellipse-outline'} size={13} color={done || negative ? '#000' : colors.dim} />
              )}
            </View>
            {!compact && (
              <>
                <Text style={s.stepLabel} numberOfLines={1}>{st.label}</Text>
                {act && <Text style={[s.stepDecision, { color: negative ? colors.red : act.decision.startsWith('partially') ? colors.amber : colors.green }]} numberOfLines={1}>{titleCase(act.decision)}</Text>}
              </>
            )}
          </View>
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Calendar date picker (bottom sheet)
// ---------------------------------------------------------------------------

export function DateField({ label, value, onChange, min }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ flex: 1 }}>
      <Text style={[font.label, { marginBottom: 6 }]}>{label}</Text>
      <PressableScale onPress={() => setOpen(true)} style={s.dateField}>
        <Ionicons name="calendar-outline" size={18} color={colors.gold} />
        <Text style={{ color: value ? colors.text : colors.dim, fontWeight: '700', fontSize: 14 }}>{value || 'Select'}</Text>
      </PressableScale>
      {open && <CalendarSheet visible value={value} min={min} onClose={() => setOpen(false)} onPick={(d) => { onChange(d); setOpen(false); }} />}
    </View>
  );
}

function CalendarSheet({ visible, value, min, onClose, onPick }) {
  const [month, setMonth] = useState((value || min || todayISO()).slice(0, 7));
  const [y, m] = month.split('-').map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const today = todayISO();
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View entering={FadeIn} style={s.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View entering={SlideInDown.springify().damping(18)} style={s.sheet}>
          <View style={s.sheetHandle} />
          <View style={s.calHead}>
            <PressableScale onPress={() => setMonth(shiftMonth(month, -1))} style={s.calNav}><Ionicons name="chevron-back" size={18} color={colors.text} /></PressableScale>
            <Text style={font.h3}>{monthLabel(month)}</Text>
            <PressableScale onPress={() => setMonth(shiftMonth(month, 1))} style={s.calNav}><Ionicons name="chevron-forward" size={18} color={colors.text} /></PressableScale>
          </View>
          <View style={s.grid}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <Text key={i} style={[s.cell, font.label, { textAlign: 'center' }]}>{d}</Text>
            ))}
            {Array.from({ length: first }).map((_, i) => <View key={`b${i}`} style={s.cell} />)}
            {Array.from({ length: days }).map((_, i) => {
              const iso = `${month}-${String(i + 1).padStart(2, '0')}`;
              const disabled = min && iso < min;
              const selected = iso === value;
              return (
                <Pressable key={iso} disabled={disabled} onPress={() => onPick(iso)} style={s.cell}>
                  <View style={[s.day, selected && { backgroundColor: colors.gold }, iso === today && !selected && { borderWidth: 1, borderColor: colors.gold }]}>
                    <Text style={{ color: disabled ? colors.border : selected ? '#000' : colors.text, fontWeight: '800' }}>{i + 1}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const s = StyleSheet.create({
  connector: { position: 'absolute', top: 13, right: '50%', width: '100%', height: 3, backgroundColor: colors.border, borderRadius: 3 },
  connectorFill: { height: 3, backgroundColor: colors.gold, borderRadius: 3 },
  node: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  stepLabel: { color: colors.text, fontSize: 10, fontWeight: '800', marginTop: 6 },
  stepDecision: { fontSize: 9, fontWeight: '800', marginTop: 1 },
  dateField: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.bg2, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, height: 52 },
  backdrop: { flex: 1, backgroundColor: '#000000AA', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 40, borderWidth: 1, borderColor: colors.border },
  sheetHandle: { width: 44, height: 5, borderRadius: 5, backgroundColor: colors.border, alignSelf: 'center', marginBottom: 14 },
  calHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  calNav: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.bg2, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  day: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
