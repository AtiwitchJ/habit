import type PocketBase from 'pocketbase';
import { createPocketBaseTransport, quote, RECORDS_COLLECTION } from '@habit/core/pocketbase-transport';
import { createSyncEngine, emptySyncState, loadSyncState, saveSyncState } from '@habit/core/sync';
import { versionOf, type HabitRecord, type SyncItem } from '@habit/core/repo';
import { repo, storage } from './repo-local.ts';

export interface SyncStatus {
  state: 'syncing' | 'idle' | 'offline' | 'error';
  lastSyncedAt?: Date;
  error?: string;
}

export interface SyncConflict {
  habitId: string;
  local: HabitRecord;
  remote: HabitRecord;
  localVersion: string;
  remoteVersion: string;
}

const INTERVAL_MS = 30_000;
const DEBOUNCE_MS = 2_000;

// Starts syncing the local repo with PocketBase for `userId`. Returns a function that stops it.
export function startSync(
  pb: PocketBase,
  userId: string,
  onStatus: (status: SyncStatus) => void,
  onConflicts: (conflicts: SyncConflict[]) => void = () => {},
): () => void {
  const key = `habit:sync:${userId}`;
  const lastSyncedKey = `habit:last-synced:${userId}`;
  const engine = createSyncEngine({
    store: repo,
    transport: createPocketBaseTransport(pb, userId),
    state: storage ? loadSyncState(storage, key) : emptySyncState(),
    save: (state) => {
      if (storage) saveSyncState(storage, key, state);
    },
  });

  let stopped = false;
  let lastSyncedAt: Date | undefined;
  try {
    const stored = storage?.getItem(lastSyncedKey);
    if (stored) {
      const parsed = new Date(stored);
      if (!Number.isNaN(parsed.getTime())) lastSyncedAt = parsed;
    }
  } catch { /* Last-sync display is best-effort. */ }
  let debounce: ReturnType<typeof setTimeout> | undefined;

  const findConflicts = async (): Promise<SyncConflict[]> => {
    const snapshot = repo.snapshot();
    const localChanges = snapshot.filter((item): item is SyncItem & { entity: 'habits'; record: HabitRecord } =>
      item.entity === 'habits' && !item.record.deletedAt && !!engine.state.synced[item.record.id] &&
      versionOf(item.record) !== engine.state.synced[item.record.id],
    );
    if (localChanges.length === 0) return [];
    const records = pb.collection(RECORDS_COLLECTION);
    const results = await Promise.all(localChanges.map(async ({ record: local }) => {
      try {
        const remoteRow = await records.getFirstListItem(`entity = ${quote('habits')} && cid = ${quote(local.id)}`);
        const remote = remoteRow.data as HabitRecord;
        if (!remote || remote.id !== local.id || remote.deletedAt) return null;
        const localVersion = versionOf(local);
        const remoteVersion = String(remoteRow.version ?? versionOf(remote));
        const baseVersion = engine.state.synced[local.id];
        if (remoteVersion === baseVersion || JSON.stringify(local) === JSON.stringify(remote)) return null;
        return { habitId: local.id, local: structuredClone(local), remote: structuredClone(remote), localVersion, remoteVersion };
      } catch {
        // Missing server rows are new local records, not conflicts.
        return null;
      }
    }));
    return results.filter((conflict): conflict is SyncConflict => conflict !== null);
  };

  const run = async () => {
    if (stopped) return;
    if (!navigator.onLine) return onStatus({ state: 'offline', lastSyncedAt });
    onStatus({ state: 'syncing', lastSyncedAt });
    try {
      const conflicts = await findConflicts();
      await engine.sync();
      if (conflicts.length > 0) onConflicts(conflicts);
      lastSyncedAt = new Date();
      try { storage?.setItem(lastSyncedKey, lastSyncedAt.toISOString()); } catch { /* Continue syncing if the display cache is unavailable. */ }
      if (!stopped) onStatus({ state: 'idle', lastSyncedAt });
    } catch (e) {
      if (!stopped) onStatus({ state: 'error', lastSyncedAt, error: e instanceof Error ? e.message : String(e) });
    }
  };
  const schedule = () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => void run(), DEBOUNCE_MS);
  };

  const offChange = repo.subscribe(schedule);
  const interval = setInterval(() => void run(), INTERVAL_MS);
  window.addEventListener('online', schedule);
  const onOffline = () => onStatus({ state: 'offline', lastSyncedAt });
  window.addEventListener('offline', onOffline);
  const onVisible = () => { if (document.visibilityState === 'visible') schedule(); };
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('pageshow', schedule);
  const unsubscribe = pb.collection(RECORDS_COLLECTION).subscribe('*', schedule).catch(() => undefined);
  void run();

  return () => {
    stopped = true;
    offChange();
    clearTimeout(debounce);
    clearInterval(interval);
    window.removeEventListener('online', schedule);
    window.removeEventListener('offline', onOffline);
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('pageshow', schedule);
    void unsubscribe.then((off) => off?.());
  };
}
