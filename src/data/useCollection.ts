import { useCallback, useEffect, useState } from 'react';
import { StoreName, StoreRecords } from '../domain/types';
import { useToast } from '../shell/Toast';
import { getAll, put, remove } from './db';

const STORAGE_ERROR = 'Storage problem — data may not save. Try a backup export.';

/**
 * Loads one store and re-reads it after every change. save/remove resolve to
 * false on failure so the form can stay open with its input.
 */
export function useCollection<K extends StoreName>(store: K) {
  const [rows, setRows] = useState<StoreRecords[K][]>([]);
  const [loading, setLoading] = useState(true);
  const { error } = useToast();

  const run = useCallback(
    async (change?: () => Promise<void>) => {
      try {
        await change?.();
        setRows(await getAll(store));
        return true;
      } catch {
        error(STORAGE_ERROR, { persistent: true });
        return false;
      } finally {
        setLoading(false);
      }
    },
    [store, error],
  );

  useEffect(() => {
    void run();
  }, [run]);

  return {
    rows,
    loading,
    change: (action: () => Promise<void>) => run(action),
    reload: () => run(),
    save: (record: StoreRecords[K]) => run(() => put(store, record)),
    remove: (id: string) => run(() => remove(store, id)),
  };
}
