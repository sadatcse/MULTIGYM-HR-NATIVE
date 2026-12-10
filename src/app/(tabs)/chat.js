import { useCallback } from 'react';
import { Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useApi } from '../../lib/useApi';
import { useAuth } from '../../lib/auth';
import { usePolling, timeAgo } from '../../lib/usePolling';
import { colors, createStyles, font } from '../../lib/theme';
import { Avatar, Card, Empty, ErrorBox, Header, PressableScale, Screen, Skeleton } from '../../components/ui';

// Conversation list (REST + polling every 10 s while open).
export default function Chat() {
  const { user } = useAuth();
  const { data, loading, refreshing, refresh, reload, error } = useApi('/chat/conversations');
  useFocusEffect(
    useCallback(() => {
      reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  usePolling(reload, 10_000);
  const convs = data?.data || [];
  const open = (p) => router.push({ pathname: '/chat/[id]', params: { id: p._id, name: p.name, photo: p.photo || '' } });

  return (
    <View style={{ flex: 1 }}>
      <Screen refreshing={refreshing} onRefresh={refresh}>
        <Header title="Chat" subtitle="Message any colleague" />
        {error ? <ErrorBox message={error} onRetry={reload} /> : loading ? <Skeleton rows={5} height={70} /> : !convs.length ? (
          <Empty icon="chatbubbles-outline" title="No conversations yet" text="Tap the pencil button to message a colleague." />
        ) : (
          convs.map((c, i) => {
            const mineLast = String(c.lastMessage?.sender) === String(user?._id);
            const unread = c.unreadCount || 0;
            return (
              <Card key={c.conversationId} index={i} onPress={() => open(c.partner)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
                <Avatar name={c.partner?.name} photo={c.partner?.photo} size={48} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={[font.h3, { flex: 1 }]} numberOfLines={1}>{c.partner?.name}</Text>
                    <Text style={[font.small, { fontSize: 11 }, unread && { color: colors.goldText }]}>{timeAgo(c.lastMessage?.createdAt)}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 }}>
                    {mineLast && <Ionicons name={c.lastMessage?.seen ? 'checkmark-done' : 'checkmark'} size={14} color={c.lastMessage?.seen ? colors.blue : colors.dim} />}
                    <Text style={[font.small, { flex: 1 }, unread && { color: colors.text, fontWeight: '800' }]} numberOfLines={1}>{c.lastMessage?.content}</Text>
                    {unread > 0 && (
                      <View style={styles.badge}><Text style={styles.badgeText}>{unread > 99 ? '99+' : unread}</Text></View>
                    )}
                  </View>
                </View>
              </Card>
            );
          })
        )}
      </Screen>
      <Animated.View entering={ZoomIn.delay(250).springify()} style={styles.fabWrap}>
        <PressableScale onPress={() => router.push('/chat/new')} style={styles.fab}>
          <Ionicons name="create" size={26} color={colors.onGold} />
        </PressableScale>
      </Animated.View>
    </View>
  );
}

const styles = createStyles(() => ({
  badge: { minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeText: { color: colors.onGold, fontWeight: '900', fontSize: 11 },
  fabWrap: { position: 'absolute', right: 22, bottom: 104 },
  fab: { width: 60, height: 60, borderRadius: 22, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', elevation: 10, shadowColor: colors.gold, shadowOpacity: 0.5, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
}));
