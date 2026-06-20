import { useCallback, useState } from 'react';

/**
 * Pull-to-refresh helper. Wraps a screen's async reload in a `refreshing` flag so
 * a <RefreshControl> can be dropped onto its ScrollView/FlatList with two lines.
 *
 *   const { refreshing, onRefresh } = usePullRefresh(load);
 *   <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
 *
 * `reload` should be a stable callback (wrap it in useCallback).
 */
export function usePullRefresh(reload: () => Promise<void> | void) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await reload();
    } finally {
      setRefreshing(false);
    }
  }, [reload]);
  return { refreshing, onRefresh };
}
