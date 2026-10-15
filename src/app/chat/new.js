import { useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useApi } from '../../lib/useApi';
import { useAuth } from '../../lib/auth';
import { colors, font } from '../../lib/theme';
import { Avatar, Empty, ErrorBox, Header, Input, PressableScale, Screen, Skeleton } from '../../components/ui';

// Colleague picker for a new conversation (lite directory: name, ID,
// designation, branch — no personal data).
export default function NewChat() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi('/employee/directory');
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (data?.data || [])
      .filter((e) => String(e._id) !== String(user?._id))
      .filter((e) => !s || `${e.name} ${e.employeeId || ''} ${e.jobPosition || ''} ${(e.branches || []).join(' ')}`.toLowerCase().includes(s));
  }, [data, q, user]);

  return (
    <Screen scroll={false}>
      <Header title="New message" onBack={() => router.back()} />
      <Input icon="search" placeholder="Search name, ID, designation, branch" value={q} onChangeText={setQ} autoFocus />
      {error ? <ErrorBox message={error} onRetry={reload} /> : loading ? <Skeleton rows={6} height={56} /> : (
        <FlatList
          data={list}
          keyExtractor={(e) => String(e._id)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 40 }}
          ListEmptyComponent={<Empty icon="people-outline" title="No colleague found" />}
          renderItem={({ item: e }) => (
            <PressableScale
              onPress={() => router.replace({ pathname: '/chat/[id]', params: { id: e._id, name: e.name, photo: e.photo || '' } })}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border }}
            >
              <Avatar name={e.name} photo={e.photo} size={42} />
              <View style={{ flex: 1 }}>
                <Text style={font.h3} numberOfLines={1}>{e.name}</Text>
                <Text style={font.small} numberOfLines={1}>{[e.jobPosition, e.branches?.[0]].filter(Boolean).join(' · ') || e.employeeId}</Text>
              </View>
            </PressableScale>
          )}
        />
      )}
    </Screen>
  );
}
