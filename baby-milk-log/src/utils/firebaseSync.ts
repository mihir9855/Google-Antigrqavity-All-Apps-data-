import type { BabyProfile, FamilySyncConfig, InventoryState, LogEntry, SyncOperation } from '../types';

export interface RemoteFamilyPayload {
  entries?: Record<string, LogEntry> | null;
  profile?: Partial<Omit<BabyProfile, 'nightMode'>> | null;
  inventory?: InventoryState | null;
  updatedAt?: string;
}

export function normalizeDatabaseUrl(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';

  const configMatch = trimmed.match(/databaseURL\s*[:=]\s*['"`]([^'"`]+)['"`]/i);
  const candidate = (configMatch ? configMatch[1] : trimmed).trim();

  const withProtocol = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`;
  try {
    const url = new URL(withProtocol);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    return url.origin;
  } catch {
    return '';
  }
}

export async function deriveRoomKey(familyCode: string, pin: string): Promise<string> {
  const cleanCode = familyCode.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
  const cleanPin = pin.trim();
  if (!cleanCode) return '';

  const secret = `${cleanCode}::${cleanPin}`;
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const bytes = new TextEncoder().encode(secret);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `room_${hex.slice(0, 24)}`;
  }

  let hash = 5381;
  for (let i = 0; i < secret.length; i++) {
    hash = (hash * 33) ^ secret.charCodeAt(i);
  }
  return `room_${cleanCode.slice(0, 12)}_${(hash >>> 0).toString(16)}`;
}

export function buildInviteCode(config: FamilySyncConfig): string {
  const payload = {
    d: normalizeDatabaseUrl(config.databaseUrl),
    c: config.familyCode.trim(),
    p: config.pin.trim(),
  };
  const json = JSON.stringify(payload);
  const encoded = btoa(unescape(encodeURIComponent(json)));
  return `milkbloom-sync:${encoded}`;
}

export function parseInviteCode(raw: string): Partial<FamilySyncConfig> | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('milkbloom-sync:')) return null;
  try {
    const encoded = trimmed.slice('milkbloom-sync:'.length).trim();
    const json = decodeURIComponent(escape(atob(encoded)));
    const parsed = JSON.parse(json) as { d?: string; c?: string; p?: string };
    if (!parsed.d || !parsed.c) return null;
    return {
      databaseUrl: normalizeDatabaseUrl(parsed.d),
      familyCode: String(parsed.c),
      pin: parsed.p ? String(parsed.p) : '',
    };
  } catch {
    return null;
  }
}

function entryRevisionMs(entry: LogEntry): number {
  const t = entry.deletedAt ?? entry.updatedAt ?? entry.timestamp;
  const ms = new Date(t).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

export function getActiveEntries(entries: LogEntry[]): LogEntry[] {
  return entries.filter((e) => !e.deletedAt);
}

/**
 * Merges local entries, remote entries, and pending local upserts using
 * per-entry revision timestamps & deletion tombstones so deletes and edits
 * propagate cleanly across Husband & Wife phones.
 */
export function mergeEntries(
  localEntries: LogEntry[],
  remoteMap: Record<string, LogEntry> | null | undefined,
  pendingUpserts: Map<string, LogEntry>,
  pendingDeletes: Set<string> = new Set()
): LogEntry[] {
  const byId = new Map<string, LogEntry>();

  for (const entry of localEntries) {
    if (entry && typeof entry.id === 'string') {
      byId.set(entry.id, entry);
    }
  }

  if (remoteMap && typeof remoteMap === 'object') {
    for (const [id, remoteEntry] of Object.entries(remoteMap)) {
      if (!remoteEntry || typeof remoteEntry.id !== 'string' || typeof remoteEntry.timestamp !== 'string') {
        continue;
      }
      if (pendingDeletes.has(id)) continue;

      const existing = byId.get(id);
      if (!existing || entryRevisionMs(remoteEntry) >= entryRevisionMs(existing)) {
        byId.set(id, remoteEntry);
      }
    }
  }

  for (const [id, pendingEntry] of pendingUpserts.entries()) {
    byId.set(id, pendingEntry);
  }

  for (const deletedId of pendingDeletes) {
    const existing = byId.get(deletedId);
    if (existing && !existing.deletedAt) {
      byId.set(deletedId, { ...existing, deletedAt: new Date().toISOString() });
    }
  }

  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

export function isProfileEmpty(profile: BabyProfile): boolean {
  return (
    !profile.name.trim() &&
    profile.gender === 'unspecified' &&
    !profile.birthDate &&
    !profile.weightKg.trim()
  );
}

export async function fetchFamilyRoom(
  baseUrl: string,
  roomKey: string
): Promise<RemoteFamilyPayload | null> {
  const res = await fetch(`${baseUrl}/families/${roomKey}.json`, {
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Firebase error (${res.status}). Check Realtime Database Rules.`);
  }
  const data = (await res.json()) as RemoteFamilyPayload | null;
  return data;
}

export async function testFamilyRoomWrite(baseUrl: string, roomKey: string): Promise<void> {
  const res = await fetch(`${baseUrl}/families/${roomKey}/ping.json`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(new Date().toISOString()),
  });
  if (!res.ok) {
    throw new Error(`Firebase write blocked (${res.status}). Publish Realtime Database Rules.`);
  }
}

export async function pushSyncOperation(
  baseUrl: string,
  roomKey: string,
  op: SyncOperation
): Promise<void> {
  const root = `${baseUrl}/families/${roomKey}`;
  if (op.kind === 'upsert_entry') {
    const res = await fetch(`${root}/entries/${encodeURIComponent(op.entry.id)}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(op.entry),
    });
    if (!res.ok) throw new Error(`Sync write failed (${res.status})`);
    return;
  }

  if (op.kind === 'set_profile') {
    const res = await fetch(`${root}/profile.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(op.profile),
    });
    if (!res.ok) throw new Error(`Profile sync failed (${res.status})`);
    return;
  }

  if (op.kind === 'set_inventory') {
    const res = await fetch(`${root}/inventory.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(op.inventory),
    });
    if (!res.ok) throw new Error(`Stock sync failed (${res.status})`);
  }
}

export async function pushWholeRoomSnapshot(
  baseUrl: string,
  roomKey: string,
  entries: LogEntry[],
  profile: BabyProfile,
  inventory?: InventoryState
): Promise<void> {
  const entriesObj: Record<string, LogEntry> = {};
  for (const entry of entries) {
    entriesObj[entry.id] = entry;
  }
  const { nightMode: _nightMode, ...sharedProfile } = profile;
  const payload: RemoteFamilyPayload = {
    entries: entriesObj,
    profile: sharedProfile,
    inventory: inventory ?? null,
    updatedAt: new Date().toISOString(),
  };

  const res = await fetch(`${baseUrl}/families/${roomKey}.json`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Initial sync failed (${res.status}). Check Firebase Rules.`);
  }
}

export function subscribeFamilyRoom(
  baseUrl: string,
  roomKey: string,
  initialEntries: Record<string, LogEntry>,
  onPayload: (payload: RemoteFamilyPayload) => void,
  onError: () => void
): () => void {
  if (typeof EventSource === 'undefined') {
    return () => {};
  }

  const url = `${baseUrl}/families/${roomKey}.json`;
  const source = new EventSource(url);
  let snapshot: RemoteFamilyPayload = {
    entries: { ...initialEntries },
    profile: null,
    inventory: null,
  };

  const handlePut = (event: MessageEvent) => {
    try {
      const msg = JSON.parse(event.data) as { path: string; data: unknown };
      if (!msg || typeof msg.path !== 'string') return;

      if (msg.path === '/') {
        const root = (msg.data as RemoteFamilyPayload | null) ?? {};
        snapshot = {
          entries: root.entries ?? {},
          profile: root.profile ?? null,
          inventory: root.inventory ?? null,
        };
        onPayload(snapshot);
        return;
      }

      if (msg.path === '/profile') {
        snapshot = {
          ...snapshot,
          profile: (msg.data as RemoteFamilyPayload['profile']) ?? null,
        };
        onPayload(snapshot);
        return;
      }

      if (msg.path === '/inventory') {
        snapshot = {
          ...snapshot,
          inventory: (msg.data as InventoryState | null) ?? null,
        };
        onPayload(snapshot);
        return;
      }

      if (msg.path === '/entries') {
        snapshot = {
          ...snapshot,
          entries: (msg.data as Record<string, LogEntry> | null) ?? {},
        };
        onPayload(snapshot);
        return;
      }

      if (msg.path.startsWith('/entries/')) {
        const id = decodeURIComponent(msg.path.slice('/entries/'.length));
        const nextEntries = { ...(snapshot.entries ?? {}) };
        if (msg.data === null) {
          delete nextEntries[id];
        } else {
          nextEntries[id] = msg.data as LogEntry;
        }
        snapshot = { ...snapshot, entries: nextEntries };
        onPayload(snapshot);
      }
    } catch {
      // Ignore malformed SSE event
    }
  };

  const handlePatch = (event: MessageEvent) => {
    try {
      const msg = JSON.parse(event.data) as { path: string; data: Record<string, unknown> };
      if (!msg || typeof msg.path !== 'string' || !msg.data) return;

      if (msg.path === '/entries') {
        const nextEntries = { ...(snapshot.entries ?? {}) };
        for (const [k, v] of Object.entries(msg.data)) {
          if (v === null) delete nextEntries[k];
          else nextEntries[k] = v as LogEntry;
        }
        snapshot = { ...snapshot, entries: nextEntries };
        onPayload(snapshot);
      } else if (msg.path === '/profile') {
        snapshot = {
          ...snapshot,
          profile: { ...(snapshot.profile ?? {}), ...msg.data } as RemoteFamilyPayload['profile'],
        };
        onPayload(snapshot);
      } else if (msg.path === '/inventory') {
        snapshot = {
          ...snapshot,
          inventory: { ...(snapshot.inventory ?? {}), ...msg.data } as InventoryState,
        };
        onPayload(snapshot);
      }
    } catch {
      // Ignore malformed SSE patch
    }
  };

  source.addEventListener('put', handlePut as EventListener);
  source.addEventListener('patch', handlePatch as EventListener);
  source.onerror = () => {
    onError();
  };

  return () => {
    source.close();
  };
}
