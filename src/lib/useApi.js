import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';

// GET hook with pull-to-refresh support. `query` is serialized into the
// dependency key so callers can pass inline objects.
export function useApi(path, query, { enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(enabled);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const key = JSON.stringify(query || {});
  const alive = useRef(true);

  const load = useCallback(
    async (isRefresh = false) => {
      if (!enabled || !path) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const res = await api(path, { query: JSON.parse(key) });
        if (alive.current) {
          setData(res);
          setError(null);
        }
      } catch (e) {
        if (alive.current) setError(e.message);
      } finally {
        if (alive.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [path, key, enabled],
  );

  useEffect(() => {
    alive.current = true;
    // Data fetch on mount / param change; setState inside is intentional.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    return () => {
      alive.current = false;
    };
  }, [load]);

  return { data, loading, refreshing, error, reload: load, refresh: () => load(true) };
}
