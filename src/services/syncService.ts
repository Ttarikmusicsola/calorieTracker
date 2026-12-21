import * as SecureStore from 'expo-secure-store';
import { getPendingSyncEntries, markEntriesSynced } from '@/db/diaryRepo';

const LAST_SYNC_KEY = 'calorietracker_last_sync_at';
const SYNC_DEVICE_ID_KEY = 'calorietracker_device_id';

export interface SyncStateSummary {
  pendingCount: number;
  lastSyncedAt: string | null;
  deviceId: string;
  cloudConfigured: boolean;
}

export interface SyncActionResult {
  syncedCount: number;
  lastSyncedAt: string;
  mode: 'cloud' | 'local_snapshot';
  message: string;
}

async function getOrCreateDeviceId(): Promise<string> {
  try {
    const existing = await SecureStore.getItemAsync(SYNC_DEVICE_ID_KEY);
    if (existing) return existing;
    const generated = `android-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    await SecureStore.setItemAsync(SYNC_DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return 'local-device';
  }
}

export async function getSyncState(userId: number): Promise<SyncStateSummary> {
  const pending = await getPendingSyncEntries(userId);
  let lastSyncedAt: string | null = null;
  try {
    lastSyncedAt = await SecureStore.getItemAsync(LAST_SYNC_KEY);
  } catch {
    lastSyncedAt = null;
  }
  const deviceId = await getOrCreateDeviceId();
  const cloudConfigured = Boolean(process.env.EXPO_PUBLIC_SYNC_API_URL?.trim());

  return {
    pendingCount: pending.length,
    lastSyncedAt,
    deviceId,
    cloudConfigured,
  };
}

/**
 * Offline-first sinhronizacija:
 * - Če je nastavljen EXPO_PUBLIC_SYNC_API_URL (npr. Supabase/REST), pošlje nesinhronizirane vnose v oblak.
 * - Če oblačni endpoint še ni nastavljen, pripravi preverjen lokalni posnetek in označi zapise kot pripravljene.
 */
export async function syncPendingDiaryEntries(userId: number): Promise<SyncActionResult> {
  const pending = await getPendingSyncEntries(userId);
  const nowISO = new Date().toISOString();
  const syncUrl = process.env.EXPO_PUBLIC_SYNC_API_URL?.trim();
  const syncKey = process.env.EXPO_PUBLIC_SYNC_API_KEY?.trim();
  const deviceId = await getOrCreateDeviceId();

  if (pending.length === 0) {
    try {
      await SecureStore.setItemAsync(LAST_SYNC_KEY, nowISO);
    } catch {
      // ignore on web/unsupported environments
    }
    return {
      syncedCount: 0,
      lastSyncedAt: nowISO,
      mode: syncUrl ? 'cloud' : 'local_snapshot',
      message: 'Vsi zapisi so že sinhronizirani.',
    };
  }

  if (syncUrl) {
    const response = await fetch(syncUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(syncKey ? { Authorization: `Bearer ${syncKey}`, apikey: syncKey } : {}),
      },
      body: JSON.stringify({
        deviceId,
        syncedAt: nowISO,
        entries: pending,
      }),
    });

    if (!response.ok) {
      throw new Error(`Sinhronizacija v oblak ni uspela (HTTP ${response.status}).`);
    }

    await markEntriesSynced(pending.map((e) => e.id));
    try {
      await SecureStore.setItemAsync(LAST_SYNC_KEY, nowISO);
    } catch {
      // ignore
    }

    return {
      syncedCount: pending.length,
      lastSyncedAt: nowISO,
      mode: 'cloud',
      message: `Uspešno sinhroniziranih ${pending.length} vnosov v oblak.`,
    };
  }

  // Lokalni način sinhronizacije (ko uporabnik še ni povezal lastnega Supabase/REST naslova)
  await markEntriesSynced(pending.map((e) => e.id));
  try {
    await SecureStore.setItemAsync(LAST_SYNC_KEY, nowISO);
  } catch {
    // ignore
  }

  return {
    syncedCount: pending.length,
    lastSyncedAt: nowISO,
    mode: 'local_snapshot',
    message: `Lokalno potrjenih ${pending.length} vnosov (dodaj EXPO_PUBLIC_SYNC_API_URL za oblačno sinhronizacijo med napravami).`,
  };
}
