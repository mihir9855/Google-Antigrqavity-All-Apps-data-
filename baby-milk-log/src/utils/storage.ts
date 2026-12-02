import type {
  ActiveNursingTimer,
  ActiveSleepTimer,
  BabyProfile,
  FamilySyncConfig,
  LogEntry,
  SyncOperation,
} from '../types';

const KEYS = {
  entries: 'milkbloom_entries_v1',
  profile: 'milkbloom_profile_v1',
  nursingTimer: 'milkbloom_nursing_timer_v1',
  sleepTimer: 'milkbloom_sleep_timer_v1',
  syncConfig: 'milkbloom_sync_config_v1',
  syncQueue: 'milkbloom_sync_queue_v1',
} as const;

export const DEFAULT_PROFILE: BabyProfile = {
  name: '',
  gender: 'unspecified',
  birthDate: '',
  weightKg: '',
  ageStage: 'month_2',
  unit: 'ml',
  reminderHours: 3,
  nightMode: false,
};

export const DEFAULT_NURSING_TIMER: ActiveNursingTimer = {
  isRunning: false,
  hasStarted: false,
  activeSide: 'left',
  startedAt: '',
  segmentStartedAt: null,
  leftSeconds: 0,
  rightSeconds: 0,
  notes: '',
};

export const DEFAULT_SLEEP_TIMER: ActiveSleepTimer = {
  isRunning: false,
  hasStarted: false,
  startedAt: '',
  segmentStartedAt: null,
  accumulatedSeconds: 0,
  notes: '',
};

export const DEFAULT_SYNC_CONFIG: FamilySyncConfig = {
  enabled: false,
  databaseUrl: '',
  familyCode: '',
  pin: '',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function loadEntries(): LogEntry[] {
  const loaded = safeRead<LogEntry[]>(KEYS.entries, []);
  return Array.isArray(loaded) ? loaded : [];
}

export function saveEntries(entries: LogEntry[]): void {
  safeWrite(KEYS.entries, entries);
}

export function loadProfile(): BabyProfile {
  return { ...DEFAULT_PROFILE, ...safeRead<Partial<BabyProfile>>(KEYS.profile, {}) };
}

export function saveProfile(profile: BabyProfile): void {
  safeWrite(KEYS.profile, profile);
}

export function loadNursingTimer(): ActiveNursingTimer {
  return { ...DEFAULT_NURSING_TIMER, ...safeRead<Partial<ActiveNursingTimer>>(KEYS.nursingTimer, {}) };
}

export function saveNursingTimer(timer: ActiveNursingTimer): void {
  safeWrite(KEYS.nursingTimer, timer);
}

export function loadSleepTimer(): ActiveSleepTimer {
  return { ...DEFAULT_SLEEP_TIMER, ...safeRead<Partial<ActiveSleepTimer>>(KEYS.sleepTimer, {}) };
}

export function saveSleepTimer(timer: ActiveSleepTimer): void {
  safeWrite(KEYS.sleepTimer, timer);
}

export function loadSyncConfig(): FamilySyncConfig {
  return { ...DEFAULT_SYNC_CONFIG, ...safeRead<Partial<FamilySyncConfig>>(KEYS.syncConfig, {}) };
}

export function saveSyncConfig(config: FamilySyncConfig): void {
  safeWrite(KEYS.syncConfig, config);
}

export function loadSyncQueue(): SyncOperation[] {
  const loaded = safeRead<SyncOperation[]>(KEYS.syncQueue, []);
  return Array.isArray(loaded) ? loaded : [];
}

export function saveSyncQueue(queue: SyncOperation[]): void {
  safeWrite(KEYS.syncQueue, queue);
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
