export type VolumeUnit = 'ml' | 'oz';

export type LogType = 'nursing' | 'bottle' | 'diaper' | 'sleep';

export type NursingSide = 'left' | 'right';

export type BottleMilkType = 'breast_milk' | 'formula';

export type DiaperKind = 'wet' | 'dirty' | 'both';

export type ParentRole = 'husband' | 'wife';

export interface BaseLogEntry {
  id: string;
  type: LogType;
  timestamp: string; // ISO 8601
  notes?: string;
  createdBy?: string; // e.g., "Husband" / "Wife" / custom parent name
  createdByRole?: ParentRole;
  updatedAt?: string; // ISO 8601
  deletedAt?: string; // ISO 8601 tombstone for reliable multi-device sync
}

export interface NursingEntry extends BaseLogEntry {
  type: 'nursing';
  leftSeconds: number;
  rightSeconds: number;
  lastSide: NursingSide;
}

export interface BottleEntry extends BaseLogEntry {
  type: 'bottle';
  milkType: BottleMilkType;
  amountMl: number;
  scoops?: number;
}

export interface DiaperEntry extends BaseLogEntry {
  type: 'diaper';
  diaperType: DiaperKind;
}

export interface SleepEntry extends BaseLogEntry {
  type: 'sleep';
  durationMinutes: number;
  endTimestamp?: string; // ISO 8601
}

export type LogEntry = NursingEntry | BottleEntry | DiaperEntry | SleepEntry;

export type FormulaStageId =
  | 'week_1_2'
  | 'week_3_4'
  | 'month_2'
  | 'month_3_4'
  | 'month_5_6'
  | 'month_6_plus';

export type BabyGender = 'girl' | 'boy' | 'unspecified';

export type ReminderMode = 'auto' | 'manual';

export interface BabyProfile {
  name: string;
  gender: BabyGender;
  birthDate: string; // YYYY-MM-DD or empty
  weightKg: string; // numeric string in kg or empty
  ageStage: FormulaStageId;
  unit: VolumeUnit;
  reminderMode: ReminderMode;
  reminderHours: number;
  nightMode: boolean;
  updatedAt?: string;
}

export interface DeviceIdentity {
  role: ParentRole;
  parentName: string; // e.g., "Husband" or "Wife"
}

export interface AdminConfig {
  isAdmin: boolean;
  adminPin: string; // optional 4-digit lock
  updatedAt?: string;
}

export interface StockPurchase {
  id: string;
  timestamp: string;
  quantity: number; // pieces for diapers, grams for formula
  note?: string;
  addedBy?: string;
}

export interface InventoryState {
  diaperCount: number;
  diaperLowThreshold: number; // default 4
  diaperPurchases: StockPurchase[];
  formulaRemainingGrams: number;
  formulaTinGrams: number; // e.g. 400 g
  formulaLowPercent: number; // default 20%
  formulaPurchases: StockPurchase[];
  updatedAt: string;
}

export type AppNotificationKind =
  | 'feed_reminder'
  | 'partner_activity'
  | 'low_diaper'
  | 'low_formula'
  | 'vaccine_reminder'
  | 'system';

export interface VaccinationRecord {
  milestoneId: string;
  givenDate?: string; // YYYY-MM-DD
  notes?: string;
  updatedAt: string;
}

export type VaccinationMap = Record<string, VaccinationRecord>;

export interface AppNotificationItem {
  id: string;
  kind: AppNotificationKind;
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
}

export interface ActiveNursingTimer {
  isRunning: boolean;
  hasStarted: boolean;
  activeSide: NursingSide;
  startedAt: string;
  segmentStartedAt: number | null;
  leftSeconds: number;
  rightSeconds: number;
  notes: string;
}

export interface ActiveSleepTimer {
  isRunning: boolean;
  hasStarted: boolean;
  startedAt: string;
  segmentStartedAt: number | null;
  accumulatedSeconds: number;
  notes: string;
}

export interface AppDataBackup {
  version: 2 | 1;
  exportedAt: string;
  profile: BabyProfile;
  entries: LogEntry[];
  inventory?: InventoryState;
}

export interface FamilySyncConfig {
  enabled: boolean;
  databaseUrl: string;
  familyCode: string;
  pin: string;
}

export type SyncStatus = 'off' | 'connecting' | 'synced' | 'syncing' | 'offline' | 'error';

export type SyncOperation =
  | { kind: 'upsert_entry'; entry: LogEntry }
  | { kind: 'set_profile'; profile: Omit<BabyProfile, 'nightMode'> }
  | { kind: 'set_inventory'; inventory: InventoryState };
