import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Copy,
  Download,
  FileText,
  Lock,
  Moon,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
  Unlink,
  Upload,
  X,
} from 'lucide-react';
import type {
  AdminConfig,
  BabyGender,
  BabyProfile,
  DeviceIdentity,
  FamilySyncConfig,
  FormulaStageId,
  InventoryState,
  LogEntry,
  ParentRole,
  ReminderMode,
  SyncStatus,
} from '../types';
import {
  createJsonBackup,
  parseJsonBackup,
  saveExportFile,
} from '../utils/export';
import {
  buildInviteCode,
  deriveRoomKey,
  normalizeDatabaseUrl,
  parseInviteCode,
  testFamilyRoomWrite,
} from '../utils/firebaseSync';
import {
  ALL_AGE_STAGES,
  getRecommendedFeedIntervalHours,
  inferStageFromBirthDate,
} from '../utils/formulaGuide';
import { getFormulaPercentLeft } from '../utils/inventory';
import { generateAndSavePdfReport } from '../utils/pdfExport';
import {
  APP_BUILD,
  APP_VERSION,
  applyOtaBundleNow,
  checkForAppUpdate,
  downloadAndQueueOtaUpdate,
  type AppUpdateInfo,
} from '../utils/updateCheck';

export type SettingsTab = 'profile' | 'stock' | 'sync' | 'admin' | 'data' | 'update';

interface SettingsModalProps {
  initialTab?: SettingsTab;
  profile: BabyProfile;
  deviceIdentity: DeviceIdentity;
  adminConfig: AdminConfig;
  inventory: InventoryState;
  entries: LogEntry[];
  syncConfig: FamilySyncConfig;
  syncStatus: SyncStatus;
  syncError: string | null;
  autoUpdateEnabled: boolean;
  onToggleAutoUpdate: (enabled: boolean) => void;
  onUpdateProfile: (next: BabyProfile) => void;
  onUpdateDeviceIdentity: (next: DeviceIdentity) => void;
  onUpdateAdminConfig: (next: AdminConfig) => void;
  onUpdateInventory: (next: InventoryState) => void;
  onBuyDiapers: (quantity: number, note: string) => void;
  onBuyFormula: (tinGrams: number, replaceRemaining: boolean, note: string) => void;
  onConnectSync: (config: FamilySyncConfig) => Promise<void>;
  onDisconnectSync: () => void;
  onManualSyncNow: () => Promise<void>;
  onImportEntries: (
    entries: LogEntry[],
    profile?: BabyProfile,
    inventory?: InventoryState
  ) => void;
  onClearAll: () => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export function SettingsModal({
  initialTab = 'profile',
  profile,
  deviceIdentity,
  adminConfig,
  inventory,
  entries,
  syncConfig,
  syncStatus,
  syncError,
  autoUpdateEnabled,
  onToggleAutoUpdate,
  onUpdateProfile,
  onUpdateDeviceIdentity,
  onUpdateAdminConfig,
  onUpdateInventory,
  onBuyDiapers,
  onBuyFormula,
  onConnectSync,
  onDisconnectSync,
  onManualSyncNow,
  onImportEntries,
  onClearAll,
  onNotify,
  onClose,
}: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [lastBackupPath, setLastBackupPath] = useState<string | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [manualUpdateResult, setManualUpdateResult] = useState<AppUpdateInfo | null>(null);
  const [manualOtaBundleId, setManualOtaBundleId] = useState<string | null>(null);

  // Stock purchase inputs
  const [diaperBuyQty, setDiaperBuyQty] = useState('30');
  const [diaperBuyNote, setDiaperBuyNote] = useState('');
  const [formulaBuyGrams, setFormulaBuyGrams] = useState('400');
  const [formulaBuyMode, setFormulaBuyMode] = useState<'replace' | 'add'>('replace');
  const [formulaBuyNote, setFormulaBuyNote] = useState('');

  // Family Sync draft state
  const [dbUrlInput, setDbUrlInput] = useState(syncConfig.databaseUrl);
  const [familyCodeInput, setFamilyCodeInput] = useState(syncConfig.familyCode);
  const [pinInput, setPinInput] = useState(syncConfig.pin);
  const [invitePaste, setInvitePaste] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [testingSync, setTestingSync] = useState(false);

  // Admin unlock
  const [adminUnlockPin, setAdminUnlockPin] = useState('');
  const [newAdminPin, setNewAdminPin] = useState(adminConfig.adminPin);

  const activeEntries = entries.filter((e) => !e.deletedAt);
  const husbandCount = activeEntries.filter((e) => e.createdByRole === 'husband').length;
  const wifeCount = activeEntries.filter((e) => e.createdByRole === 'wife').length;
  const formulaPct = getFormulaPercentLeft(inventory);
  const autoHours = getRecommendedFeedIntervalHours(profile.ageStage);

  const handleExportPdf = async () => {
    try {
      const { locationLabel } = await generateAndSavePdfReport(
        activeEntries,
        profile,
        inventory
      );
      setLastBackupPath(locationLabel);
      onNotify(`PDF saved: ${locationLabel}`);
    } catch {
      onNotify('Could not generate PDF report');
    }
  };

  const handleExportCsv = async () => {
    try {
      const { entriesToCsv } = await import('../utils/export');
      const csv = entriesToCsv(activeEntries, profile);
      const dateStamp = new Date().toISOString().slice(0, 10);
      const { locationLabel } = await saveExportFile(
        `milkbloom-log-${dateStamp}.csv`,
        csv,
        'text/csv;charset=utf-8'
      );
      setLastBackupPath(locationLabel);
      onNotify(`Saved: ${locationLabel}`);
    } catch {
      onNotify('Could not save CSV file');
    }
  };

  const handleExportJson = async () => {
    try {
      const json = createJsonBackup(profile, activeEntries, inventory);
      const dateStamp = new Date().toISOString().slice(0, 10);
      const { locationLabel } = await saveExportFile(
        `milkbloom-backup-${dateStamp}.json`,
        json,
        'application/json'
      );
      setLastBackupPath(locationLabel);
      onNotify(`Saved: ${locationLabel}`);
    } catch {
      onNotify('Could not save backup file');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseJsonBackup(text);
      onImportEntries(parsed.entries, parsed.profile, parsed.inventory);
      onNotify(`Imported ${parsed.entries.length} logs`);
    } catch {
      onNotify('Could not read backup file');
    } finally {
      e.target.value = '';
    }
  };

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeDatabaseUrl(dbUrlInput);
    const cleanCode = familyCodeInput.trim();
    if (!normalized) {
      onNotify('Enter a valid Firebase Realtime Database URL');
      return;
    }
    if (!cleanCode) {
      onNotify('Enter a shared Family Code');
      return;
    }

    setIsConnecting(true);
    try {
      await onConnectSync({
        enabled: true,
        databaseUrl: normalized,
        familyCode: cleanCode,
        pin: pinInput.trim(),
      });
      setDbUrlInput(normalized);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleTestFirebase = async () => {
    const normalized = normalizeDatabaseUrl(dbUrlInput);
    const cleanCode = familyCodeInput.trim();
    if (!normalized || !cleanCode) {
      onNotify('Enter Database URL and Family Code first');
      return;
    }
    setTestingSync(true);
    try {
      const roomKey = await deriveRoomKey(cleanCode, pinInput.trim());
      await testFamilyRoomWrite(normalized, roomKey);
      onNotify('Firebase connection OK! Read & write succeeded.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Firebase test failed');
    } finally {
      setTestingSync(false);
    }
  };

  const handleApplyInvite = async () => {
    const parsed = parseInviteCode(invitePaste);
    if (!parsed || !parsed.databaseUrl || !parsed.familyCode) {
      onNotify('Invalid invite code. Paste the full milkbloom-sync:... code.');
      return;
    }
    setDbUrlInput(parsed.databaseUrl);
    setFamilyCodeInput(parsed.familyCode);
    setPinInput(parsed.pin ?? '');
    setIsConnecting(true);
    try {
      await onConnectSync({
        enabled: true,
        databaseUrl: parsed.databaseUrl,
        familyCode: parsed.familyCode,
        pin: parsed.pin ?? '',
      });
      setInvitePaste('');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleCopyInvite = async () => {
    const code = buildInviteCode(syncConfig);
    try {
      await navigator.clipboard.writeText(code);
      onNotify('Invite code copied! Send it to your partner');
    } catch {
      onNotify('Copy failed — select and copy manually');
    }
  };

  const handleSwitchRole = (role: ParentRole) => {
    const prevName = deviceIdentity.parentName.trim();
    const shouldAutoRename =
      !prevName || prevName === 'Husband' || prevName === 'Wife';
    onUpdateDeviceIdentity({
      role,
      parentName: shouldAutoRename ? (role === 'husband' ? 'Husband' : 'Wife') : prevName,
    });
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="All Settings">
      <div className="modal-card">
        <div className="section-header">
          <h2 className="section-title">All Settings</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings">
            <X size={18} />
          </button>
        </div>

        <div className="settings-tabs-grid" role="tablist" aria-label="Settings sections">
          {(
            [
              { id: 'profile', label: 'Profile' },
              { id: 'stock', label: 'Stock' },
              { id: 'sync', label: 'Sync' },
              { id: 'admin', label: 'Admin' },
              { id: 'data', label: 'Data' },
              { id: 'update', label: 'Update' },
            ] as { id: SettingsTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              className={`seg-btn ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'profile' && (
          <div className="form-stack">
            <div className="form-row-2">
              <div>
                <label className="field-label" htmlFor="baby-name">
                  Baby&apos;s Name
                </label>
                <input
                  id="baby-name"
                  className="input"
                  type="text"
                  value={profile.name}
                  onChange={(e) => onUpdateProfile({ ...profile, name: e.target.value })}
                  placeholder="Enter baby's name"
                />
              </div>

              <div>
                <label className="field-label">Boy or Girl</label>
                <div className="segmented segmented-3">
                  {(
                    [
                      { id: 'girl', label: 'Girl' },
                      { id: 'boy', label: 'Boy' },
                      { id: 'unspecified', label: 'Not set' },
                    ] as { id: BabyGender; label: string }[]
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      className={`seg-btn ${profile.gender === g.id ? 'active' : ''}`}
                      onClick={() => onUpdateProfile({ ...profile, gender: g.id })}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="form-row-2">
              <div>
                <label className="field-label" htmlFor="baby-birth">
                  Birth Date (optional)
                </label>
                <input
                  id="baby-birth"
                  className="input"
                  type="date"
                  value={profile.birthDate}
                  onChange={(e) => {
                    const birthDate = e.target.value;
                    const inferred = inferStageFromBirthDate(birthDate);
                    onUpdateProfile({
                      ...profile,
                      birthDate,
                      ageStage: inferred ?? profile.ageStage,
                    });
                  }}
                />
              </div>

              <div>
                <label className="field-label" htmlFor="baby-weight">
                  Weight (kg, optional)
                </label>
                <input
                  id="baby-weight"
                  className="input"
                  type="number"
                  min="1.5"
                  max="20"
                  step="0.1"
                  placeholder="e.g. 4.8"
                  value={profile.weightKg}
                  onChange={(e) => onUpdateProfile({ ...profile, weightKg: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="field-label" htmlFor="age-stage">
                Baby Age / Feeding Stage
              </label>
              <select
                id="age-stage"
                className="select"
                value={profile.ageStage}
                onChange={(e) =>
                  onUpdateProfile({ ...profile, ageStage: e.target.value as FormulaStageId })
                }
              >
                {ALL_AGE_STAGES.map((stage) => (
                  <option key={stage.id} value={stage.id}>
                    {stage.ageLabel} — {stage.waterMl} ml ({stage.waterOz} oz), {stage.scoops}{' '}
                    scoops, {stage.feedsPerDay} feeds/day
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row-2">
              <div>
                <label className="field-label">Bottle Unit</label>
                <div className="segmented">
                  <button
                    type="button"
                    className={`seg-btn ${profile.unit === 'ml' ? 'active' : ''}`}
                    onClick={() => onUpdateProfile({ ...profile, unit: 'ml' })}
                  >
                    Milliliters (ml)
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${profile.unit === 'oz' ? 'active' : ''}`}
                    onClick={() => onUpdateProfile({ ...profile, unit: 'oz' })}
                  >
                    Ounces (oz)
                  </button>
                </div>
              </div>

              <div>
                <label className="field-label">Theme (This Phone)</label>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ width: '100%' }}
                  onClick={() => onUpdateProfile({ ...profile, nightMode: !profile.nightMode })}
                >
                  {profile.nightMode ? <Sun size={16} /> : <Moon size={16} />}
                  {profile.nightMode ? 'Night-Feed Mode On' : 'Day Mode On'}
                </button>
              </div>
            </div>

            <div className="form-row-2">
              <div>
                <label className="field-label">Milk Reminder Mode</label>
                <div className="segmented">
                  {(
                    [
                      { id: 'auto', label: `Auto (${autoHours}h)` },
                      { id: 'manual', label: 'Custom' },
                    ] as { id: ReminderMode; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`seg-btn ${profile.reminderMode === m.id ? 'active' : ''}`}
                      onClick={() => onUpdateProfile({ ...profile, reminderMode: m.id })}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {profile.reminderMode === 'manual' && (
                <div>
                  <label className="field-label" htmlFor="reminder-hours">
                    Custom Feed Goal
                  </label>
                  <select
                    id="reminder-hours"
                    className="select"
                    value={profile.reminderHours}
                    onChange={(e) =>
                      onUpdateProfile({ ...profile, reminderHours: Number(e.target.value) })
                    }
                  >
                    <option value={2}>Every 2 hours</option>
                    <option value={2.5}>Every 2.5 hours</option>
                    <option value={3}>Every 3 hours</option>
                    <option value={3.5}>Every 3.5 hours</option>
                    <option value={4}>Every 4 hours</option>
                    <option value={4.5}>Every 4.5 hours</option>
                  </select>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'stock' && (
          <div className="form-stack">
            {!adminConfig.isAdmin && (
              <div className="alert-banner warning">
                <Lock size={15} />
                <span>Unlock Admin mode in the Admin tab to edit stock &amp; purchases.</span>
              </div>
            )}

            {/* Diaper Stock */}
            <div className="sync-steps-box form-stack">
              <div className="section-header" style={{ marginBottom: 0 }}>
                <strong style={{ color: 'var(--text)' }}>
                  Diaper Stock ({inventory.diaperCount} pcs left)
                </strong>
                <span style={{ fontSize: '0.76rem' }}>
                  Alert at ≤ {inventory.diaperLowThreshold}
                </span>
              </div>

              <div className="form-row-2">
                <div>
                  <label className="field-label" htmlFor="diaper-stock-now">
                    Current Diapers Left
                  </label>
                  <input
                    id="diaper-stock-now"
                    className="input"
                    type="number"
                    min="0"
                    disabled={!adminConfig.isAdmin}
                    value={inventory.diaperCount}
                    onChange={(e) =>
                      onUpdateInventory({
                        ...inventory,
                        diaperCount: Math.max(0, Math.round(Number(e.target.value) || 0)),
                        updatedAt: new Date().toISOString(),
                      })
                    }
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="diaper-threshold">
                    Low Alert Threshold
                  </label>
                  <input
                    id="diaper-threshold"
                    className="input"
                    type="number"
                    min="1"
                    max="50"
                    disabled={!adminConfig.isAdmin}
                    value={inventory.diaperLowThreshold}
                    onChange={(e) =>
                      onUpdateInventory({
                        ...inventory,
                        diaperLowThreshold: Math.max(1, Math.round(Number(e.target.value) || 4)),
                        updatedAt: new Date().toISOString(),
                      })
                    }
                  />
                </div>
              </div>

              {adminConfig.isAdmin && (
                <>
                  <div className="form-row-2">
                    <div>
                      <label className="field-label" htmlFor="stock-buy-diaper-qty">
                        Bought Diapers (pcs)
                      </label>
                      <input
                        id="stock-buy-diaper-qty"
                        className="input"
                        type="number"
                        min="1"
                        value={diaperBuyQty}
                        onChange={(e) => setDiaperBuyQty(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="stock-buy-diaper-note">
                        Purchase Note
                      </label>
                      <input
                        id="stock-buy-diaper-note"
                        className="input"
                        type="text"
                        placeholder="Brand / pack..."
                        value={diaperBuyNote}
                        onChange={(e) => setDiaperBuyNote(e.target.value)}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-diaper"
                    onClick={() => {
                      const q = Math.round(Number(diaperBuyQty) || 0);
                      if (q <= 0) return;
                      onBuyDiapers(q, diaperBuyNote);
                      setDiaperBuyNote('');
                    }}
                  >
                    <Plus size={16} />
                    Add +{Number(diaperBuyQty) || 0} Diapers Purchased
                  </button>
                </>
              )}
            </div>

            {/* Milk Powder Stock */}
            <div className="sync-steps-box form-stack">
              <div className="section-header" style={{ marginBottom: 0 }}>
                <strong style={{ color: 'var(--text)' }}>
                  Milk Powder ({Math.round(inventory.formulaRemainingGrams)} g /{' '}
                  {inventory.formulaTinGrams} g • {formulaPct}%)
                </strong>
                <span style={{ fontSize: '0.76rem' }}>
                  Alert at ≤ {inventory.formulaLowPercent}%
                </span>
              </div>

              <div className="form-row-2">
                <div>
                  <label className="field-label" htmlFor="formula-rem">
                    Remaining Powder (g)
                  </label>
                  <input
                    id="formula-rem"
                    className="input"
                    type="number"
                    min="0"
                    step="5"
                    disabled={!adminConfig.isAdmin}
                    value={inventory.formulaRemainingGrams}
                    onChange={(e) =>
                      onUpdateInventory({
                        ...inventory,
                        formulaRemainingGrams: Math.max(0, Number(e.target.value) || 0),
                        updatedAt: new Date().toISOString(),
                      })
                    }
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="formula-low-pct">
                    Low Alert (%)
                  </label>
                  <input
                    id="formula-low-pct"
                    className="input"
                    type="number"
                    min="5"
                    max="80"
                    disabled={!adminConfig.isAdmin}
                    value={inventory.formulaLowPercent}
                    onChange={(e) =>
                      onUpdateInventory({
                        ...inventory,
                        formulaLowPercent: Math.max(5, Math.min(80, Number(e.target.value) || 20)),
                        updatedAt: new Date().toISOString(),
                      })
                    }
                  />
                </div>
              </div>

              {adminConfig.isAdmin && (
                <>
                  <div className="form-row-2">
                    <div>
                      <label className="field-label" htmlFor="buy-formula-g">
                        Bought Tin / Pack (grams)
                      </label>
                      <input
                        id="buy-formula-g"
                        className="input"
                        type="number"
                        min="50"
                        step="50"
                        value={formulaBuyGrams}
                        onChange={(e) => setFormulaBuyGrams(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="field-label">Stock Mode</label>
                      <div className="segmented">
                        <button
                          type="button"
                          className={`seg-btn ${formulaBuyMode === 'replace' ? 'active' : ''}`}
                          onClick={() => setFormulaBuyMode('replace')}
                        >
                          New Tin
                        </button>
                        <button
                          type="button"
                          className={`seg-btn ${formulaBuyMode === 'add' ? 'active' : ''}`}
                          onClick={() => setFormulaBuyMode('add')}
                        >
                          Add to Stock
                        </button>
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="field-label" htmlFor="buy-formula-note">
                      Formula Note (optional)
                    </label>
                    <input
                      id="buy-formula-note"
                      className="input"
                      type="text"
                      placeholder="NAN PRO 1 400g tin..."
                      value={formulaBuyNote}
                      onChange={(e) => setFormulaBuyNote(e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-bottle"
                    onClick={() => {
                      const g = Math.round(Number(formulaBuyGrams) || 0);
                      if (g <= 0) return;
                      onBuyFormula(g, formulaBuyMode === 'replace', formulaBuyNote);
                      setFormulaBuyNote('');
                    }}
                  >
                    <Plus size={16} />
                    Save {Number(formulaBuyGrams) || 0} g Milk Powder
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {tab === 'sync' && (
          <div className="form-stack">
            <div className="sync-steps-box form-stack">
              <strong style={{ color: 'var(--text)' }}>Who is using this phone?</strong>
              <div className="segmented">
                <button
                  type="button"
                  className={`seg-btn ${deviceIdentity.role === 'husband' ? 'active' : ''}`}
                  onClick={() => handleSwitchRole('husband')}
                >
                  Husband (Dad)
                </button>
                <button
                  type="button"
                  className={`seg-btn ${deviceIdentity.role === 'wife' ? 'active' : ''}`}
                  onClick={() => handleSwitchRole('wife')}
                >
                  Wife (Mom)
                </button>
              </div>
              <div>
                <label className="field-label" htmlFor="parent-name">
                  Display Name on Logs (e.g., Husband, Wife, Mihir)
                </label>
                <input
                  id="parent-name"
                  className="input"
                  type="text"
                  value={deviceIdentity.parentName}
                  onChange={(e) =>
                    onUpdateDeviceIdentity({ ...deviceIdentity, parentName: e.target.value })
                  }
                  placeholder="Husband / Wife"
                />
              </div>
            </div>

            {syncConfig.enabled && (
              <div className="guide-box">
                <div className="guide-header">
                  <span className="guide-title">
                    <Cloud size={15} />
                    Status: {syncStatus.toUpperCase()}
                  </span>
                  <span className="hero-detail">Code: {syncConfig.familyCode}</span>
                </div>
                {syncError && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--danger)', marginBottom: 8 }}>
                    {syncError}
                  </div>
                )}
                <div className="timer-controls">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ flex: 1 }}
                    onClick={handleCopyInvite}
                  >
                    <Copy size={15} />
                    Copy Invite for Partner
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => void onManualSyncNow()}
                  >
                    <RefreshCw size={15} />
                    Sync Now
                  </button>
                  {adminConfig.isAdmin && (
                    <button
                      type="button"
                      className="btn btn-danger-outline"
                      onClick={onDisconnectSync}
                    >
                      <Unlink size={15} />
                      Disconnect
                    </button>
                  )}
                </div>
              </div>
            )}

            {!syncConfig.enabled && (
              <>
                <div>
                  <label className="field-label" htmlFor="invite-paste">
                    Joining your partner? Paste Invite Code
                  </label>
                  <div className="timer-controls">
                    <input
                      id="invite-paste"
                      className="input"
                      style={{ flex: 1 }}
                      type="text"
                      placeholder="milkbloom-sync:..."
                      value={invitePaste}
                      onChange={(e) => setInvitePaste(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={!invitePaste.trim() || isConnecting}
                      onClick={() => void handleApplyInvite()}
                    >
                      Join
                    </button>
                  </div>
                </div>
                <div className="divider" />
              </>
            )}

            <form className="form-stack" onSubmit={(e) => void handleConnect(e)}>
              <div>
                <label className="field-label" htmlFor="firebase-url">
                  Firebase Realtime Database URL
                </label>
                <input
                  id="firebase-url"
                  className="input"
                  type="text"
                  placeholder="https://your-project-default-rtdb.firebaseio.com"
                  value={dbUrlInput}
                  onChange={(e) => setDbUrlInput(e.target.value)}
                />
              </div>

              <div className="form-row-2">
                <div>
                  <label className="field-label" htmlFor="family-code">
                    Family Code
                  </label>
                  <input
                    id="family-code"
                    className="input"
                    type="text"
                    placeholder="e.g. mihika-home"
                    value={familyCodeInput}
                    onChange={(e) => setFamilyCodeInput(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="family-pin">
                    Passcode / PIN (optional)
                  </label>
                  <input
                    id="family-pin"
                    className="input"
                    type="password"
                    placeholder="e.g. 2026"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                  />
                </div>
              </div>

              <div className="timer-controls">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={testingSync}
                  onClick={() => void handleTestFirebase()}
                >
                  <CheckCircle2 size={16} />
                  {testingSync ? 'Testing...' : 'Test Connection'}
                </button>
                <button type="submit" className="btn btn-primary" disabled={isConnecting}>
                  <Cloud size={17} />
                  {isConnecting
                    ? 'Connecting...'
                    : syncConfig.enabled
                      ? 'Update Sync'
                      : 'Connect & Sync'}
                </button>
              </div>
            </form>
          </div>
        )}

        {tab === 'admin' && (
          <div className="form-stack">
            <div className="guide-box">
              <div className="guide-header">
                <span className="guide-title">
                  <ShieldCheck size={16} />
                  Admin Status: {adminConfig.isAdmin ? 'ADMIN ENABLED' : 'MEMBER MODE'}
                </span>
              </div>
              <div className="guide-summary">
                {adminConfig.isAdmin
                  ? 'Full access: edit/delete logs, manage diaper & formula stock purchases, sync settings, and reset app.'
                  : 'Member mode: can log Nursing, Bottle, Diaper, Sleep, and view Dashboard/History safely without deleting data.'}
              </div>
            </div>

            {adminConfig.isAdmin ? (
              <>
                <div>
                  <label className="field-label" htmlFor="set-admin-pin">
                    Admin PIN (optional — protects Admin Mode)
                  </label>
                  <div className="timer-controls">
                    <input
                      id="set-admin-pin"
                      className="input"
                      style={{ flex: 1 }}
                      type="password"
                      placeholder="e.g. 1234 (optional)"
                      value={newAdminPin}
                      onChange={(e) => setNewAdminPin(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        onUpdateAdminConfig({
                          ...adminConfig,
                          adminPin: newAdminPin.trim(),
                        });
                        onNotify('Admin PIN saved');
                      }}
                    >
                      Save PIN
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    onUpdateAdminConfig({ ...adminConfig, isAdmin: false });
                    onNotify('Switched to Member Mode');
                  }}
                >
                  <Lock size={16} />
                  Lock to Member Mode
                </button>
              </>
            ) : (
              <div className="form-stack">
                {adminConfig.adminPin && (
                  <div>
                    <label className="field-label" htmlFor="unlock-admin-pin">
                      Enter Admin PIN to Unlock
                    </label>
                    <input
                      id="unlock-admin-pin"
                      className="input"
                      type="password"
                      placeholder="Enter Admin PIN"
                      value={adminUnlockPin}
                      onChange={(e) => setAdminUnlockPin(e.target.value)}
                    />
                  </div>
                )}
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    if (adminConfig.adminPin && adminUnlockPin.trim() !== adminConfig.adminPin) {
                      onNotify('Incorrect Admin PIN');
                      return;
                    }
                    setAdminUnlockPin('');
                    onUpdateAdminConfig({ ...adminConfig, isAdmin: true });
                    onNotify('Admin Mode unlocked');
                  }}
                >
                  <ShieldCheck size={16} />
                  Unlock Admin Mode
                </button>
              </div>
            )}

            <div className="divider" />

            <div className="sync-steps-box">
              <strong style={{ color: 'var(--text)' }}>Parent Activity Overview</strong>
              <div style={{ marginTop: 6 }}>
                Husband logs: <strong>{husbandCount}</strong> • Wife logs:{' '}
                <strong>{wifeCount}</strong> • Total active logs:{' '}
                <strong>{activeEntries.length}</strong>
              </div>
            </div>
          </div>
        )}

        {tab === 'data' && (
          <div className="form-stack">
            <div>
              <div className="field-label">
                Detailed PDF Report &amp; Backups ({activeEntries.length} logs)
              </div>
              <div className="form-stack" style={{ gap: 9 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void handleExportPdf()}
                >
                  <FileText size={17} />
                  Download Detailed PDF Report
                </button>
                <div className="timer-controls">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ flex: 1 }}
                    disabled={activeEntries.length === 0}
                    onClick={() => void handleExportCsv()}
                  >
                    <Download size={16} />
                    Export CSV
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ flex: 1 }}
                    onClick={() => void handleExportJson()}
                  >
                    <Download size={16} />
                    Backup JSON
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ flex: 1 }}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={16} />
                    Restore JSON
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    style={{ display: 'none' }}
                    onChange={handleImportFile}
                  />
                </div>
              </div>
              <div className="guide-note">
                On Android, PDF/CSV/JSON files save directly into{' '}
                <strong>Documents/MilkBloom/</strong> on your phone.
                {lastBackupPath ? (
                  <>
                    {' '}
                    Last saved: <strong>{lastBackupPath}</strong>
                  </>
                ) : null}
              </div>
            </div>

            {adminConfig.isAdmin && (
              <>
                <div className="divider" />
                <div>
                  <div className="field-label">Fresh Start (Delete All Local Logs &amp; Profile)</div>
                  {!confirmClear ? (
                    <button
                      type="button"
                      className="btn btn-danger-outline"
                      style={{ width: '100%' }}
                      onClick={() => setConfirmClear(true)}
                    >
                      <Trash2 size={16} />
                      Delete All Data &amp; Reset App
                    </button>
                  ) : (
                    <div className="timer-controls">
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => setConfirmClear(false)}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ background: 'var(--danger)', color: '#fff' }}
                        onClick={() => {
                          onClearAll();
                          setConfirmClear(false);
                          onClose();
                        }}
                      >
                        Confirm Delete Everything
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {tab === 'update' && (
          <div className="form-stack">
            <div className="alert-banner info">
              <RefreshCw size={16} />
              <span>
                Installed: <strong>v{APP_VERSION}</strong> (Build {APP_BUILD})
              </span>
            </div>

            <div>
              <div className="field-label">Auto-Update (OTA)</div>
              <div className="segmented segmented-2">
                <button
                  type="button"
                  className={`seg-btn ${autoUpdateEnabled ? 'active' : ''}`}
                  onClick={() => {
                    onToggleAutoUpdate(true);
                    onNotify('Auto-Update turned ON');
                  }}
                >
                  Auto-Update ON
                </button>
                <button
                  type="button"
                  className={`seg-btn ${!autoUpdateEnabled ? 'active' : ''}`}
                  onClick={() => {
                    onToggleAutoUpdate(false);
                    onNotify('Auto-Update turned OFF');
                  }}
                >
                  Manual Only
                </button>
              </div>
              <div className="guide-note">
                When Auto-Update is ON, MilkBloom automatically checks and downloads new updates on
                launch and applies them without reinstalling the APK.
              </div>
            </div>

            <div className="divider" />

            <div>
              <div className="field-label">Check Now</div>
              <div className="timer-controls">
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  disabled={checkingUpdate}
                  onClick={async () => {
                    setCheckingUpdate(true);
                    const res = await checkForAppUpdate();
                    if (!res) {
                      setCheckingUpdate(false);
                      onNotify('Could not check updates right now');
                      return;
                    }
                    setManualUpdateResult(res);
                    if (res.hasUpdate) {
                      const dl = await downloadAndQueueOtaUpdate(res);
                      if (dl) {
                        setManualOtaBundleId(dl.bundleId);
                        onNotify(`Update v${res.latestVersion} downloaded — tap Apply!`);
                      } else {
                        onNotify(`Update v${res.latestVersion} available!`);
                      }
                    } else {
                      onNotify('You are on the latest version');
                    }
                    setCheckingUpdate(false);
                  }}
                >
                  <RefreshCw size={16} />
                  {checkingUpdate ? 'Checking...' : 'Check for Updates'}
                </button>
                {manualUpdateResult?.hasUpdate &&
                  (manualOtaBundleId ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => void applyOtaBundleNow(manualOtaBundleId)}
                    >
                      <RefreshCw size={16} />
                      Apply v{manualUpdateResult.latestVersion}
                    </button>
                  ) : (
                    <a
                      href={manualUpdateResult.apkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary"
                      style={{ textDecoration: 'none' }}
                    >
                      <Download size={16} />
                      Download v{manualUpdateResult.latestVersion}
                    </a>
                  ))}
              </div>
              {manualUpdateResult && !manualUpdateResult.hasUpdate && (
                <div className="guide-note" style={{ color: 'var(--diaper)', fontWeight: 700 }}>
                  You are on the latest version (v{manualUpdateResult.latestVersion}).
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
