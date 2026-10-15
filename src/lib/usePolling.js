import { useCallback, useEffect, useRef } from 'react';
import { useFocusEffect } from 'expo-router';

// Calls `fn` every `ms` while the screen is focused (chat uses REST, so
// new messages arrive by polling — the server has no socket push).
export function usePolling(fn, ms) {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  }, [fn]);
  useFocusEffect(
    useCallback(() => {
      const t = setInterval(() => ref.current?.(), ms);
      return () => clearInterval(t);
    }, [ms]),
  );
}

// "5m", "3h", "Yesterday", "12 Oct" — compact chat timestamps.
export function timeAgo(v) {
  if (!v) return '';
  const d = new Date(v);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return 'now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 172800) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

export function clockTime(v) {
  const d = new Date(v);
  const h = d.getHours();
  return `${((h + 11) % 12) + 1}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
