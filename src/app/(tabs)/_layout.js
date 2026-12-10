import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { colors } from '../../lib/theme';
import { useApi } from '../../lib/useApi';

function TabIcon({ name, focused, color }) {
  const s = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    s.value = withSpring(focused ? 1 : 0, { damping: 14 });
  }, [focused, s]);
  const pill = useAnimatedStyle(() => ({ opacity: s.value, transform: [{ scaleX: 0.6 + s.value * 0.4 }] }));
  const icon = useAnimatedStyle(() => ({ transform: [{ translateY: -s.value * 2 }, { scale: 1 + s.value * 0.1 }] }));
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', width: 48, height: 32 }}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: `${colors.gold}22`, borderRadius: 16 }, pill]} />
      <Animated.View style={icon}>
        <Ionicons name={focused ? name : `${name}-outline`} size={22} color={color} />
      </Animated.View>
    </View>
  );
}

export default function TabsLayout() {
  // Badges: unread notices (on More) and unread chat messages (on Chat),
  // refreshed every minute and whenever the tab is tapped.
  const notices = useApi('/notice/my-notices');
  const chats = useApi('/chat/conversations');
  const reloadNotices = notices.reload;
  const reloadChats = chats.reload;
  useEffect(() => {
    const t = setInterval(() => {
      reloadNotices();
      reloadChats();
    }, 60_000);
    return () => clearInterval(t);
  }, [reloadNotices, reloadChats]);
  const unreadNotices = notices.data?.data?.stats?.unread || 0;
  const unreadChats = (chats.data?.data || []).reduce((s, c) => s + (c.unreadCount || 0), 0);
  const badge = (n) => (n ? (n > 9 ? '9+' : n) : undefined);
  const badgeStyle = { backgroundColor: colors.red, color: '#fff', fontSize: 10, fontWeight: '900' };
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.goldText,
        tabBarInactiveTintColor: colors.dim,
        tabBarLabelStyle: { fontSize: 9, fontWeight: '800', marginTop: 2 },
        tabBarStyle: {
          position: 'absolute',
          left: 10,
          right: 10,
          bottom: Platform.OS === 'ios' ? 24 : 14,
          height: 68,
          paddingTop: 8,
          paddingBottom: 10,
          borderRadius: 26,
          backgroundColor: colors.tabBar,
          borderTopWidth: 0,
          borderWidth: 1,
          borderColor: colors.border,
          elevation: 12,
          shadowColor: colors.shadow,
          shadowOpacity: colors.shadowOpacity * 1.6,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 8 },
        },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: (p) => <TabIcon name="home" {...p} /> }} />
      <Tabs.Screen name="attendance" options={{ title: 'Attendance', tabBarIcon: (p) => <TabIcon name="finger-print" {...p} /> }} />
      <Tabs.Screen name="tasks" options={{ title: 'Tasks', tabBarIcon: (p) => <TabIcon name="checkbox" {...p} /> }} />
      <Tabs.Screen
        name="chat"
        options={{ title: 'Chat', tabBarIcon: (p) => <TabIcon name="chatbubbles" {...p} />, tabBarBadge: badge(unreadChats), tabBarBadgeStyle: badgeStyle }}
        listeners={{ tabPress: () => reloadChats() }}
      />
      <Tabs.Screen name="leave" options={{ title: 'Leave', tabBarIcon: (p) => <TabIcon name="airplane" {...p} /> }} />
      <Tabs.Screen
        name="more"
        options={{ title: 'More', tabBarIcon: (p) => <TabIcon name="grid" {...p} />, tabBarBadge: badge(unreadNotices), tabBarBadgeStyle: badgeStyle }}
        listeners={{ tabPress: () => reloadNotices() }}
      />
      {/* Still tab routes (tab bar stays visible), reached from Home / More. */}
      <Tabs.Screen name="roster" options={{ href: null, title: 'Roster' }} />
      <Tabs.Screen name="notices" options={{ href: null, title: 'Notices' }} listeners={{ focus: () => reloadNotices() }} />
    </Tabs>
  );
}
