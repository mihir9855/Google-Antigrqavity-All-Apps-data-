import { useRef, useState } from 'react';
import { Cloud, Copy, Download, RefreshCw, Trash2, Unlink, Upload, X } from 'lucide-react';
import type {
  BabyGender,
  BabyProfile,
  FamilySyncConfig,
  FormulaStageId,
  LogEntry,
  SyncStatus,
} from '../types';
import {
  createJsonBackup,
  entriesToCsv,
  parseJsonBackup,
  saveExportFile,
} from '../utils/export';
import {
  buildInviteCode,
  normalizeDatabaseUrl,
  parseInviteCode,
} from '../utils/firebaseSync';
import { ALL_AGE_STAGES, inferStageFromBirthDate } from '../utils/formulaGuide';
import {
  APP_BUILD,
  APP_VERSION,
  checkForAppUpdate,
  type AppUpdateInfo,
} from '../utils/updateCheck';

export type SettingsTab = 'profile' | 'sync' | 'data';

interface SettingsModalProps {
  initialTab?: SettingsTab;
  profile: BabyProfile;
  entries: LogEntry[];
  syncConfig: FamilySyncConfig;
  syncStatus: SyncStatus;
  syncError: string | null;
  onUpdateProfile: (next: BabyProfile) => void;
  onConnectSync: (config: FamilySyncConfig) => Promise<void>;
  onDisconnectSync: () => void;
  onManualSyncNow: () => Promise<void>;
  onImportEntries: (entries: LogEntry[], profile?: BabyProfile) => void;
  onClearAll: () => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export function SettingsModal({
  initialTab = 'profile',
  profile,
  entries,
  syncConfig,
  syncStatus,
  syncError,
  onUpdateProfile,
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

  // Family Sync draft state
  const [dbUrlInput, setDbUrlInput] = useState(syncConfig.databaseUrl);
  const [familyCodeInput, setFamilyCodeInput] = useState(syncConfig.familyCode);
  const [pinInput, setPinInput] = useState(syncConfig.pin);
  const [invitePaste, setInvitePaste] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);

  const handleExportCsv = async () => {
    try {
      const csv = entriesToCsv(entries, profile);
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
      const json = createJsonBackup(profile, entries);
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
      onImportEntries(parsed.entries, parsed.profile);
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
      onNotify('Invite code copied! Send it to your wife');
    } catch {
      onNotify('Copy failed — select and copy manually');
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Settings and sync">
      <div className="modal-card">
        <div className="section-header">
          <h2 className="section-title">Settings &amp; Family Sync</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings">
            <X size={18} />
          </button>
        </div>

        <div className="segmented segmented-3" style={{ marginBottom: 14 }}>
          <button
            type="button"
            className={`seg-btn ${tab === 'profile' ? 'active' : ''}`}
            onClick={() => setTab('profile')}
          >
            Baby Profile
          </button>
          <button
            type="button"
            className={`seg-btn ${tab === 'sync' ? 'active' : ''}`}
            onClick={() => setTab('sync')}
          >
            Family Sync
          </button>
          <button
            type="button"
            className={`seg-btn ${tab === 'data' ? 'active' : ''}`}
            onClick={() => setTab('data')}
          >
            Data &amp; Reset
          </button>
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
                <label className="field-label" htmlFor="reminder-hours">
                  Feed Interval Goal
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
                </select>
              </div>
            </div>
          </div>
        )}

        {tab === 'sync' && (
          <div className="form-stack">
            <div className="sync-steps-box">
              <strong>Sync live between you &amp; your wife&apos;s phones (Firebase Free):</strong>
              <ol>
                <li>
                  Open <strong>console.firebase.google.com</strong> → Create a free project →{' '}
                  <strong>Realtime Database</strong> → Create Database (Start in test mode).
                </li>
                <li>Paste the Database URL below, choose a Family Code + PIN, and tap Connect.</li>
                <li>Tap <strong>Copy Invite Code</strong> and send it to your wife to paste on her phone.</li>
              </ol>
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
                    Copy Invite for Wife
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => void onManualSyncNow()}
                  >
                    <RefreshCw size={15} />
                    Sync Now
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-outline"
                    onClick={onDisconnectSync}
                  >
                    <Unlink size={15} />
                    Disconnect
                  </button>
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

              <button type="submit" className="btn btn-primary" disabled={isConnecting}>
                <Cloud size={17} />
                {isConnecting
                  ? 'Connecting...'
                  : syncConfig.enabled
                    ? 'Update Sync Settings'
                    : 'Connect & Sync Phones'}
              </button>
            </form>
          </div>
        )}

        {tab === 'data' && (
          <div className="form-stack">
            <div>
              <div className="field-label">
                Export &amp; Backup ({entries.length} log{entries.length === 1 ? '' : 's'} saved)
              </div>
              <div className="timer-controls">
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  disabled={entries.length === 0}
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
              <div className="guide-note">
                On the Android app, backups save to <strong>Documents/MilkBloom/</strong> on your
                phone.
                {lastBackupPath ? (
                  <>
                    {' '}
                    Last saved: <strong>{lastBackupPath}</strong>
                  </>
                ) : null}
              </div>
            </div>

            <div className="divider" />

            <div>
              <div className="field-label">
                App Updates (Installed: v{APP_VERSION} • Build {APP_BUILD})
              </div>
              <div className="timer-controls">
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  disabled={checkingUpdate}
                  onClick={async () => {
                    setCheckingUpdate(true);
                    const res = await checkForAppUpdate();
                    setCheckingUpdate(false);
                    if (!res) {
                      onNotify('Could not check updates right now');
                      return;
                    }
                    setManualUpdateResult(res);
                    onNotify(
                      res.hasUpdate
                        ? `Update v${res.latestVersion} available!`
                        : 'You are on the latest version'
                    );
                  }}
                >
                  <RefreshCw size={16} />
                  {checkingUpdate ? 'Checking...' : 'Check for Updates'}
                </button>
                {manualUpdateResult?.hasUpdate && (
                  <a
                    href={manualUpdateResult.apkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary"
                    style={{ textDecoration: 'none' }}
                  >
                    <Download size={16} />
                    Update v{manualUpdateResult.latestVersion}
                  </a>
                )}
              </div>
            </div>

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
          </div>
        )}
      </div>
    </div>
  );
}
