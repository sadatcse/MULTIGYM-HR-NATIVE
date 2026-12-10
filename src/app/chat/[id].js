import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { clockTime, usePolling } from '../../lib/usePolling';
import { colors, createStyles, font, radius } from '../../lib/theme';
import { Avatar, PressableScale } from '../../components/ui';

const dayKey = (v) => new Date(v).toDateString();
const dayLabel = (v) => {
  const d = new Date(v);
  const today = new Date();
  const y = new Date(Date.now() - 86400000);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

// One-to-one conversation. Messages are fetched every 4 s while open and
// marked seen; sending shows the message immediately (optimistic).
export default function Conversation() {
  const { id, name, photo } = useLocalSearchParams();
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef(null);
  const lastCount = useRef(0);

  const load = useCallback(async () => {
    try {
      const res = await api(`/chat/messages/${id}`, { query: { limit: 60 } });
      const list = res?.data || [];
      setMessages((prev) => {
        const pending = prev.filter((m) => m._pending);
        return [...list, ...pending.filter((p) => !list.some((m) => m.content === p.content && String(m.sender) === String(user?._id)))];
      });
      setError('');
      if (list.some((m) => String(m.receiver) === String(user?._id) && !m.seen)) {
        api(`/chat/messages/seen/${id}`, { method: 'PUT' }).catch(() => {});
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoaded(true);
    }
  }, [id, user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  usePolling(load, 4000);

  // Scroll to the newest message when the count grows.
  useEffect(() => {
    if (messages.length > lastCount.current) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: lastCount.current > 0 }), 60);
    }
    lastCount.current = messages.length;
  }, [messages.length]);

  const send = async () => {
    const content = text.trim();
    if (!content || sending) return;
    setText('');
    setSending(true);
    const temp = { _id: `tmp-${Date.now()}`, content, sender: user?._id, receiver: id, createdAt: new Date().toISOString(), _pending: true };
    setMessages((m) => [...m, temp]);
    Haptics.selectionAsync().catch(() => {});
    try {
      const res = await api('/chat/messages', { method: 'POST', body: { receiverId: id, content } });
      setMessages((m) => m.map((x) => (x._id === temp._id ? res.data : x)));
    } catch (e) {
      setMessages((m) => m.map((x) => (x._id === temp._id ? { ...x, _failed: true, _pending: false } : x)));
      setError(e.message);
    } finally {
      setSending(false);
    }
  };

  const renderItem = ({ item: m, index }) => {
    const mine = String(m.sender) === String(user?._id);
    const prev = messages[index - 1];
    const showDay = !prev || dayKey(prev.createdAt) !== dayKey(m.createdAt);
    return (
      <View>
        {showDay && <Text style={styles.day}>{dayLabel(m.createdAt)}</Text>}
        <Animated.View entering={m._pending ? FadeInUp.springify().damping(16) : undefined} style={[styles.bubbleRow, mine ? { justifyContent: 'flex-end' } : null]}>
          <View style={[styles.bubble, mine ? styles.mine : styles.theirs, m._failed && { borderColor: colors.red, borderWidth: 1 }]}>
            <Text style={{ color: mine ? colors.onGold : colors.text, fontSize: 15, lineHeight: 20 }}>{m.content}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', gap: 3, marginTop: 3 }}>
              <Text style={{ color: mine ? 'rgba(28,26,23,0.6)' : colors.dim, fontSize: 10, fontWeight: '700' }}>{m._failed ? 'Not sent' : clockTime(m.createdAt)}</Text>
              {mine && !m._failed && <Ionicons name={m._pending ? 'time-outline' : m.seen ? 'checkmark-done' : 'checkmark'} size={13} color={m.seen ? '#1D4ED8' : 'rgba(28,26,23,0.6)'} />}
            </View>
          </View>
        </Animated.View>
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.card }}>
        <View style={styles.top}>
          <PressableScale onPress={() => router.back()} style={styles.back}><Ionicons name="chevron-back" size={22} color={colors.text} /></PressableScale>
          <Avatar name={String(name || '')} photo={photo || undefined} size={40} />
          <Text style={[font.h3, { flex: 1 }]} numberOfLines={1}>{name}</Text>
        </View>
      </SafeAreaView>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={0}>
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => String(m._id)}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 14, paddingBottom: 8, flexGrow: 1 }}
          ListEmptyComponent={
            loaded ? (
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 }}>
                <Ionicons name="chatbubble-ellipses-outline" size={40} color={colors.gold} />
                <Text style={[font.small, { marginTop: 10 }]}>Say hello to {name} 👋</Text>
              </View>
            ) : null
          }
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <SafeAreaView edges={['bottom']} style={styles.composerWrap}>
          <View style={styles.composer}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Type a message"
              placeholderTextColor={colors.dim}
              style={styles.input}
              multiline
              maxLength={5000}
            />
            <PressableScale onPress={send} disabled={!text.trim()} style={[styles.send, !text.trim() && { opacity: 0.4 }]}>
              <Ionicons name="send" size={18} color={colors.onGold} />
            </PressableScale>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = createStyles(() => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  back: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg2 },
  day: { alignSelf: 'center', color: colors.muted, fontSize: 11, fontWeight: '800', backgroundColor: colors.card, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, marginVertical: 10, overflow: 'hidden' },
  bubbleRow: { flexDirection: 'row', marginVertical: 3 },
  bubble: { maxWidth: '80%', paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.lg },
  mine: { backgroundColor: colors.gold, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: colors.card, borderBottomLeftRadius: 6, borderWidth: 1, borderColor: colors.border },
  error: { color: colors.red, fontSize: 12, fontWeight: '700', textAlign: 'center', paddingVertical: 4 },
  composerWrap: { backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 10 },
  input: { flex: 1, maxHeight: 120, minHeight: 44, color: colors.text, fontSize: 15, backgroundColor: colors.bg2, borderRadius: 22, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12 },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
}));
