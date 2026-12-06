import type {
  ActiveNursingTimer,
  ActiveSleepTimer,
  AdminConfig,
  AppNotificationItem,
  BabyProfile,
  DeviceIdentity,
  FamilySyncConfig,
  InventoryState,
  LogEntry,
  SyncOperation,
  VaccinationMap,
} from '../types';

const KEYS = {
  entries: 'milkbloom_entries_v1',
  profile: 'milkbloom_profile_v1',
  nursingTimer: 'milkbloom_nursing_timer_v1',
  sleepTimer: 'milkbloom_sleep_timer_v1',
  syncConfig: 'milkbloom_sync_config_v1',
  syncQueue: 'milkbloom_sync_queue_v1',
  deviceIdentity: 'milkbloom_device_identity_v1',
  adminConfig: 'milkbloom_admin_config_v1',
  inventory: 'milkbloom_inventory_v1',
  notifications: 'milkbloom_notifications_v1',
  vaccinations: 'milkbloom_vaccinations_v1',
  autoUpdate: 'milkbloom_auto_update_v1',
} as const;

export const DEFAULT_PROFILE: BabyProfile = {
  name: '',
  gender: 'unspecified',
  birthDate: '',
  weightKg: '',
  ageStage: 'month_2',
  unit: 'ml',
  reminderMode: 'auto',
  reminderHours: 3.5,
  nightMode: false,
};

export const DEFAULT_DEVICE_IDENTITY: DeviceIdentity = {
  role: 'husband',
  parentName: 'Husband',
};

export const DEFAULT_ADMIN_CONFIG: AdminConfig = {
  isAdmin: true,
  adminPin: '',
};

export const DEFAULT_INVENTORY: InventoryState = {
  diaperCount: 0,
  diaperLowThreshold: 4,
  diaperPurchases: [],
  formulaRemainingGrams: 0,
  formulaTinGrams: 400,
  formulaLowPercent: 20,
  formulaPurchases: [],
  updatedAt: '',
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

export function loadDeviceIdentity(): DeviceIdentity {
  return {
    ...DEFAULT_DEVICE_IDENTITY,
    ...safeRead<Partial<DeviceIdentity>>(KEYS.deviceIdentity, {}),
  };
}

export function saveDeviceIdentity(identity: DeviceIdentity): void {
  safeWrite(KEYS.deviceIdentity, identity);
}

export function loadAdminConfig(): AdminConfig {
  return { ...DEFAULT_ADMIN_CONFIG, ...safeRead<Partial<AdminConfig>>(KEYS.adminConfig, {}) };
}

export function saveAdminConfig(config: AdminConfig): void {
  safeWrite(KEYS.adminConfig, config);
}

export function loadInventory(): InventoryState {
  return { ...DEFAULT_INVENTORY, ...safeRead<Partial<InventoryState>>(KEYS.inventory, {}) };
}

export function saveInventory(inventory: InventoryState): void {
  safeWrite(KEYS.inventory, inventory);
}

export function loadNotifications(): AppNotificationItem[] {
  const loaded = safeRead<AppNotificationItem[]>(KEYS.notifications, []);
  return Array.isArray(loaded) ? loaded : [];
}

export function saveNotifications(items: AppNotificationItem[]): void {
  safeWrite(KEYS.notifications, items.slice(0, 60));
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

export function loadVaccinations(): VaccinationMap {
  const loaded = safeRead<VaccinationMap>(KEYS.vaccinations, {});
  return loaded && typeof loaded === 'object' ? loaded : {};
}

export function saveVaccinations(map: VaccinationMap): void {
  safeWrite(KEYS.vaccinations, map);
}

export function loadAutoUpdate(): boolean {
  return safeRead<boolean>(KEYS.autoUpdate, true);
}

export function saveAutoUpdate(enabled: boolean): void {
  safeWrite(KEYS.autoUpdate, enabled);
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
