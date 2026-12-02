export type VolumeUnit = 'ml' | 'oz';

export type LogType = 'nursing' | 'bottle' | 'diaper' | 'sleep';

export type NursingSide = 'left' | 'right';

export type BottleMilkType = 'breast_milk' | 'formula';

export type DiaperKind = 'wet' | 'dirty' | 'both';

export interface BaseLogEntry {
  id: string;
  type: LogType;
  timestamp: string; // ISO 8601
  notes?: string;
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

export interface BabyProfile {
  name: string;
  gender: BabyGender;
  birthDate: string; // YYYY-MM-DD or empty
  weightKg: string; // numeric string in kg or empty
  ageStage: FormulaStageId;
  unit: VolumeUnit;
  reminderHours: number;
  nightMode: boolean;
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
  version: 1;
  exportedAt: string;
  profile: BabyProfile;
  entries: LogEntry[];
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
  | { kind: 'delete_entry'; id: string }
  | { kind: 'set_profile'; profile: Omit<BabyProfile, 'nightMode'> };
