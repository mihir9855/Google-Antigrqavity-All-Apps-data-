import type { BabyProfile, FamilySyncConfig, LogEntry, SyncOperation } from '../types';

export interface RemoteFamilyPayload {
  entries?: Record<string, LogEntry> | null;
  profile?: Partial<Omit<BabyProfile, 'nightMode'>> | null;
  updatedAt?: string;
}

/**
 * Extracts and normalizes a Firebase Realtime Database URL from either a plain URL
 * or a pasted firebaseConfig snippet.
 */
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

  // Fallback for environments without SubtleCrypto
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

export function mergeEntries(
  localEntries: LogEntry[],
  remoteMap: Record<string, LogEntry> | null | undefined,
  pendingUpserts: Map<string, LogEntry>,
  pendingDeletes: Set<string>
): LogEntry[] {
  const byId = new Map<string, LogEntry>();

  if (remoteMap && typeof remoteMap === 'object') {
    for (const [id, entry] of Object.entries(remoteMap)) {
      if (entry && typeof entry.id === 'string' && typeof entry.timestamp === 'string') {
        if (!pendingDeletes.has(id)) {
          byId.set(id, entry);
        }
      }
    }
  }

  for (const entry of localEntries) {
    if (!pendingDeletes.has(entry.id) && !byId.has(entry.id)) {
      byId.set(entry.id, entry);
    }
  }

  for (const [id, entry] of pendingUpserts.entries()) {
    if (!pendingDeletes.has(id)) {
      byId.set(id, entry);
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
  const res = await fetch(`${baseUrl}/families/${roomKey}.json`);
  if (!res.ok) {
    throw new Error(`Firebase error (${res.status})`);
  }
  const data = (await res.json()) as RemoteFamilyPayload | null;
  return data;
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

  if (op.kind === 'delete_entry') {
    const res = await fetch(`${root}/entries/${encodeURIComponent(op.id)}.json`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error(`Sync delete failed (${res.status})`);
    return;
  }

  if (op.kind === 'set_profile') {
    const res = await fetch(`${root}/profile.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(op.profile),
    });
    if (!res.ok) throw new Error(`Profile sync failed (${res.status})`);
  }
}

export async function pushWholeRoomSnapshot(
  baseUrl: string,
  roomKey: string,
  entries: LogEntry[],
  profile: BabyProfile
): Promise<void> {
  const entriesObj: Record<string, LogEntry> = {};
  for (const entry of entries) {
    entriesObj[entry.id] = entry;
  }
  const { nightMode: _nightMode, ...sharedProfile } = profile;
  const payload: RemoteFamilyPayload = {
    entries: entriesObj,
    profile: sharedProfile,
    updatedAt: new Date().toISOString(),
  };

  const res = await fetch(`${baseUrl}/families/${roomKey}.json`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Initial sync failed (${res.status})`);
  }
}

export function subscribeFamilyRoom(
  baseUrl: string,
  roomKey: string,
  onPayload: (payload: RemoteFamilyPayload) => void,
  onError: () => void
): () => void {
  if (typeof EventSource === 'undefined') {
    return () => {};
  }

  const url = `${baseUrl}/families/${roomKey}.json`;
  const source = new EventSource(url);
  let snapshot: RemoteFamilyPayload = { entries: {}, profile: null };

  const handlePut = (event: MessageEvent) => {
    try {
      const msg = JSON.parse(event.data) as { path: string; data: unknown };
      if (!msg || typeof msg.path !== 'string') return;

      if (msg.path === '/') {
        const root = (msg.data as RemoteFamilyPayload | null) ?? {};
        snapshot = {
          entries: root.entries ?? {},
          profile: root.profile ?? null,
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
