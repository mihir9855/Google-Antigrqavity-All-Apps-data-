import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Droplets,
  HeartHandshake,
  History,
  Milk,
  Moon,
  PlusCircle,
} from 'lucide-react';
import { BottlePanel } from './components/BottlePanel';
import { DiaperPanel, SleepPanel } from './components/CareQuickPanels';
import { EditEntryModal } from './components/EditEntryModal';
import { Header } from './components/Header';
import { InsightsView } from './components/InsightsView';
import { NursingPanel } from './components/NursingPanel';
import { SettingsModal, type SettingsTab } from './components/SettingsModal';
import { StatusHero } from './components/StatusHero';
import { Timeline } from './components/Timeline';
import { WelcomeSplash } from './components/WelcomeSplash';
import type {
  ActiveNursingTimer,
  ActiveSleepTimer,
  BabyProfile,
  FamilySyncConfig,
  LogEntry,
  LogType,
  SyncOperation,
  SyncStatus,
} from './types';
import {
  deriveRoomKey,
  fetchFamilyRoom,
  isProfileEmpty,
  mergeEntries,
  pushSyncOperation,
  pushWholeRoomSnapshot,
  subscribeFamilyRoom,
  type RemoteFamilyPayload,
} from './utils/firebaseSync';
import { getLastFeedInfo } from './utils/stats';
import { checkForAppUpdate, type AppUpdateInfo } from './utils/updateCheck';
import {
  DEFAULT_NURSING_TIMER,
  DEFAULT_PROFILE,
  DEFAULT_SLEEP_TIMER,
  DEFAULT_SYNC_CONFIG,
  loadEntries,
  loadNursingTimer,
  loadProfile,
  loadSleepTimer,
  loadSyncConfig,
  loadSyncQueue,
  saveEntries,
  saveNursingTimer,
  saveProfile,
  saveSleepTimer,
  saveSyncConfig,
  saveSyncQueue,
} from './utils/storage';

type PrimaryView = 'log' | 'history' | 'insights';

export function App() {
  const [entries, setEntries] = useState<LogEntry[]>(() => loadEntries());
  const [profile, setProfile] = useState<BabyProfile>(() => loadProfile());
  const [nursingTimer, setNursingTimer] = useState<ActiveNursingTimer>(() => loadNursingTimer());
  const [sleepTimer, setSleepTimer] = useState<ActiveSleepTimer>(() => loadSleepTimer());

  const [syncConfig, setSyncConfig] = useState<FamilySyncConfig>(() => loadSyncConfig());
  const [syncQueue, setSyncQueue] = useState<SyncOperation[]>(() => loadSyncQueue());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    loadSyncConfig().enabled ? 'connecting' : 'off'
  );
  const [syncError, setSyncError] = useState<string | null>(null);

  const [view, setView] = useState<PrimaryView>('log');
  const [activeTracker, setActiveTracker] = useState<LogType>('nursing');
  const [editingEntry, setEditingEntry] = useState<LogEntry | null>(null);
  const [settingsModalTab, setSettingsModalTab] = useState<SettingsTab | null>(null);
  const [showWelcome, setShowWelcome] = useState(true);
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const entriesRef = useRef(entries);
  entriesRef.current = entries;
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const queueRef = useRef(syncQueue);
  queueRef.current = syncQueue;
  const syncConfigRef = useRef(syncConfig);
  syncConfigRef.current = syncConfig;

  // Keep live timers and "time since last feed" accurate
  useEffect(() => {
    const tickMs = nursingTimer.isRunning || sleepTimer.isRunning ? 1000 : 15000;
    const id = window.setInterval(() => setNowMs(Date.now()), tickMs);
    return () => window.clearInterval(id);
  }, [nursingTimer.isRunning, sleepTimer.isRunning]);

  useEffect(() => {
    saveEntries(entries);
  }, [entries]);

  useEffect(() => {
    saveProfile(profile);
    document.documentElement.setAttribute('data-theme', profile.nightMode ? 'night' : 'day');
  }, [profile]);

  useEffect(() => {
    saveNursingTimer(nursingTimer);
  }, [nursingTimer]);

  useEffect(() => {
    saveSleepTimer(sleepTimer);
  }, [sleepTimer]);

  useEffect(() => {
    saveSyncConfig(syncConfig);
  }, [syncConfig]);

  useEffect(() => {
    saveSyncQueue(syncQueue);
  }, [syncQueue]);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Quietly check GitHub Release for newer APK version on launch
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void checkForAppUpdate().then((info) => {
        if (info?.hasUpdate) {
          setUpdateInfo(info);
        }
      });
    }, 1400);
    return () => window.clearTimeout(timer);
  }, []);

  const applyRemotePayload = useCallback((remote: RemoteFamilyPayload) => {
    const pendingUpserts = new Map<string, LogEntry>();
    const pendingDeletes = new Set<string>();
    for (const op of queueRef.current) {
      if (op.kind === 'upsert_entry') pendingUpserts.set(op.entry.id, op.entry);
      else if (op.kind === 'delete_entry') pendingDeletes.add(op.id);
    }

    setEntries((prev) => mergeEntries(prev, remote.entries, pendingUpserts, pendingDeletes));

    if (remote.profile && typeof remote.profile === 'object') {
      setProfile((prev) => ({
        ...prev,
        ...remote.profile,
        nightMode: prev.nightMode,
      }));
    }
  }, []);

  const flushPendingQueue = useCallback(async () => {
    const cfg = syncConfigRef.current;
    if (!cfg.enabled || !cfg.databaseUrl || !cfg.familyCode) return;

    const queue = queueRef.current;
    if (queue.length === 0) return;

    const roomKey = await deriveRoomKey(cfg.familyCode, cfg.pin);
    if (!roomKey) return;

    setSyncStatus('syncing');
    const remaining: SyncOperation[] = [];
    let failed = false;

    for (let i = 0; i < queue.length; i++) {
      const op = queue[i];
      if (failed) {
        remaining.push(op);
        continue;
      }
      try {
        await pushSyncOperation(cfg.databaseUrl, roomKey, op);
      } catch (err) {
        failed = true;
        remaining.push(op);
        setSyncError(err instanceof Error ? err.message : 'Sync failed');
      }
    }

    setSyncQueue(remaining);
    if (!failed) {
      setSyncError(null);
      setSyncStatus('synced');
    } else {
      setSyncStatus(navigator.onLine ? 'error' : 'offline');
    }
  }, []);

  const enqueueAndPush = useCallback(
    (op: SyncOperation) => {
      if (!syncConfigRef.current.enabled) return;
      setSyncQueue((prev) => {
        const next = [...prev, op];
        queueRef.current = next;
        return next;
      });
      void flushPendingQueue();
    },
    [flushPendingQueue]
  );

  // Subscribe to live Firebase Realtime Database SSE stream when sync is enabled
  useEffect(() => {
    if (!syncConfig.enabled || !syncConfig.databaseUrl || !syncConfig.familyCode) {
      setSyncStatus('off');
      setSyncError(null);
      return;
    }

    let cancelled = false;
    let unsubscribe = () => {};

    const startSync = async () => {
      setSyncStatus('connecting');
      setSyncError(null);
      const roomKey = await deriveRoomKey(syncConfig.familyCode, syncConfig.pin);
      if (cancelled || !roomKey) return;

      try {
        await flushPendingQueue();
        const remote = await fetchFamilyRoom(syncConfig.databaseUrl, roomKey);
        if (cancelled) return;

        if (!remote) {
          await pushWholeRoomSnapshot(
            syncConfig.databaseUrl,
            roomKey,
            entriesRef.current,
            profileRef.current
          );
        } else {
          applyRemotePayload(remote);
          // If local had entries or profile not yet on remote, push merged snapshot
          const hasLocalOnly = entriesRef.current.some(
            (e) => !remote.entries || !remote.entries[e.id]
          );
          const remoteProfileEmpty =
            !remote.profile ||
            (!remote.profile.name &&
              (!remote.profile.gender || remote.profile.gender === 'unspecified') &&
              !remote.profile.birthDate &&
              !remote.profile.weightKg);

          if (hasLocalOnly || (remoteProfileEmpty && !isProfileEmpty(profileRef.current))) {
            const pendingUpserts = new Map<string, LogEntry>();
            const pendingDeletes = new Set<string>();
            const merged = mergeEntries(
              entriesRef.current,
              remote.entries,
              pendingUpserts,
              pendingDeletes
            );
            const mergedProfile =
              remoteProfileEmpty && !isProfileEmpty(profileRef.current)
                ? profileRef.current
                : { ...profileRef.current, ...(remote.profile ?? {}) };
            await pushWholeRoomSnapshot(syncConfig.databaseUrl, roomKey, merged, mergedProfile);
          }
        }

        if (cancelled) return;
        setSyncStatus('synced');

        unsubscribe = subscribeFamilyRoom(
          syncConfig.databaseUrl,
          roomKey,
          (payload) => {
            if (cancelled) return;
            applyRemotePayload(payload);
            setSyncStatus('synced');
            setSyncError(null);
          },
          () => {
            if (cancelled) return;
            setSyncStatus(navigator.onLine ? 'error' : 'offline');
          }
        );
      } catch (err) {
        if (cancelled) return;
        setSyncError(err instanceof Error ? err.message : 'Unable to reach Firebase');
        setSyncStatus(navigator.onLine ? 'error' : 'offline');
      }
    };

    void startSync();

    const handleOnline = () => {
      void flushPendingQueue();
    };
    window.addEventListener('online', handleOnline);

    return () => {
      cancelled = true;
      unsubscribe();
      window.removeEventListener('online', handleOnline);
    };
  }, [
    syncConfig.enabled,
    syncConfig.databaseUrl,
    syncConfig.familyCode,
    syncConfig.pin,
    applyRemotePayload,
    flushPendingQueue,
  ]);

  const handleConnectSync = async (nextConfig: FamilySyncConfig) => {
    setSyncConfig(nextConfig);
    notify('Connecting Family Sync...');
  };

  const handleDisconnectSync = () => {
    setSyncConfig(DEFAULT_SYNC_CONFIG);
    setSyncQueue([]);
    setSyncStatus('off');
    setSyncError(null);
    notify('Family Sync disconnected');
  };

  const handleManualSyncNow = async () => {
    const cfg = syncConfigRef.current;
    if (!cfg.enabled) return;
    const roomKey = await deriveRoomKey(cfg.familyCode, cfg.pin);
    if (!roomKey) return;
    try {
      setSyncStatus('syncing');
      await flushPendingQueue();
      const remote = await fetchFamilyRoom(cfg.databaseUrl, roomKey);
      if (remote) {
        applyRemotePayload(remote);
      }
      setSyncError(null);
      setSyncStatus('synced');
      notify('Synced with family room');
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Sync failed');
      setSyncStatus(navigator.onLine ? 'error' : 'offline');
      notify('Sync failed — check connection & Firebase rules');
    }
  };

  const handleUpdateProfile = (next: BabyProfile) => {
    const prev = profileRef.current;
    setProfile(next);

    const sharedChanged =
      prev.name !== next.name ||
      prev.gender !== next.gender ||
      prev.birthDate !== next.birthDate ||
      prev.weightKg !== next.weightKg ||
      prev.ageStage !== next.ageStage ||
      prev.unit !== next.unit ||
      prev.reminderHours !== next.reminderHours;

    if (sharedChanged) {
      const { nightMode: _nightMode, ...shared } = next;
      enqueueAndPush({ kind: 'set_profile', profile: shared });
    }
  };

  const addEntry = (entry: LogEntry, label: string) => {
    setEntries((prev) => [entry, ...prev]);
    enqueueAndPush({ kind: 'upsert_entry', entry });
    notify(label);
  };

  const updateEntry = (updated: LogEntry) => {
    setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    setEditingEntry(null);
    enqueueAndPush({ kind: 'upsert_entry', entry: updated });
    notify('Log updated');
  };

  const deleteEntry = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    enqueueAndPush({ kind: 'delete_entry', id });
    notify('Log deleted');
  };

  const handleClearAll = () => {
    const oldEntries = entriesRef.current;
    setEntries([]);
    setProfile(DEFAULT_PROFILE);
    setNursingTimer(DEFAULT_NURSING_TIMER);
    setSleepTimer(DEFAULT_SLEEP_TIMER);

    if (syncConfigRef.current.enabled) {
      for (const e of oldEntries) {
        enqueueAndPush({ kind: 'delete_entry', id: e.id });
      }
      const { nightMode: _nightMode, ...shared } = DEFAULT_PROFILE;
      enqueueAndPush({ kind: 'set_profile', profile: shared });
    }
    notify('All data cleared');
  };

  const lastFeed = getLastFeedInfo(entries);

  return (
    <div className="app-shell">
      {showWelcome && (
        <WelcomeSplash profile={profile} onDone={() => setShowWelcome(false)} />
      )}
      <div className="container">
        <Header
          profile={profile}
          syncStatus={syncStatus}
          onToggleNightMode={() =>
            setProfile((p) => ({ ...p, nightMode: !p.nightMode }))
          }
          onOpenSync={() => setSettingsModalTab('sync')}
          onOpenSettings={() => setSettingsModalTab('profile')}
        />

        {updateInfo?.hasUpdate && !updateDismissed && (
          <div className="update-banner" role="status">
            <div>
              <strong>Update ready (v{updateInfo.latestVersion})</strong>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Install over current app to keep all logs &amp; sync.
              </div>
            </div>
            <div className="update-banner-actions">
              <a
                href={updateInfo.apkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-bottle"
                style={{ width: 'auto', padding: '7px 12px', fontSize: '0.8rem', textDecoration: 'none' }}
              >
                Update
              </a>
              <button
                type="button"
                className="mini-btn"
                onClick={() => setUpdateDismissed(true)}
                aria-label="Dismiss update"
              >
                ×
              </button>
            </div>
          </div>
        )}

        <StatusHero entries={entries} profile={profile} nowMs={nowMs} />

        <nav className="view-tabs" aria-label="Main sections">
          <button
            type="button"
            className={`view-tab ${view === 'log' ? 'active' : ''}`}
            onClick={() => setView('log')}
          >
            <PlusCircle size={17} />
            Log
          </button>
          <button
            type="button"
            className={`view-tab ${view === 'history' ? 'active' : ''}`}
            onClick={() => setView('history')}
          >
            <History size={17} />
            History
          </button>
          <button
            type="button"
            className={`view-tab ${view === 'insights' ? 'active' : ''}`}
            onClick={() => setView('insights')}
          >
            <BarChart3 size={17} />
            Insights
          </button>
        </nav>

        {view === 'log' && (
          <>
            <div className="tracker-pills" role="tablist" aria-label="Activity type">
              <button
                type="button"
                className={`tracker-pill ${activeTracker === 'nursing' ? 'active' : ''}`}
                data-kind="nursing"
                onClick={() => setActiveTracker('nursing')}
              >
                <HeartHandshake size={20} />
                Nursing
              </button>
              <button
                type="button"
                className={`tracker-pill ${activeTracker === 'bottle' ? 'active' : ''}`}
                data-kind="bottle"
                onClick={() => setActiveTracker('bottle')}
              >
                <Milk size={20} />
                Bottle
              </button>
              <button
                type="button"
                className={`tracker-pill ${activeTracker === 'diaper' ? 'active' : ''}`}
                data-kind="diaper"
                onClick={() => setActiveTracker('diaper')}
              >
                <Droplets size={20} />
                Diaper
              </button>
              <button
                type="button"
                className={`tracker-pill ${activeTracker === 'sleep' ? 'active' : ''}`}
                data-kind="sleep"
                onClick={() => setActiveTracker('sleep')}
              >
                <Moon size={20} />
                Sleep
              </button>
            </div>

            {activeTracker === 'nursing' && (
              <NursingPanel
                timer={nursingTimer}
                suggestedSide={lastFeed.suggestedNextSide}
                nowMs={nowMs}
                onUpdateTimer={setNursingTimer}
                onResetTimer={() => setNursingTimer(DEFAULT_NURSING_TIMER)}
                onSaveEntry={(entry) => addEntry(entry, 'Nursing session saved')}
              />
            )}

            {activeTracker === 'bottle' && (
              <BottlePanel
                profile={profile}
                onChangeAgeStage={(ageStage) =>
                  handleUpdateProfile({ ...profile, ageStage })
                }
                onOpenSettings={() => setSettingsModalTab('profile')}
                onSaveEntry={(entry) => addEntry(entry, 'Bottle feeding logged')}
              />
            )}

            {activeTracker === 'diaper' && (
              <DiaperPanel onSaveEntry={(entry) => addEntry(entry, 'Diaper change logged')} />
            )}

            {activeTracker === 'sleep' && (
              <SleepPanel
                timer={sleepTimer}
                nowMs={nowMs}
                onUpdateTimer={setSleepTimer}
                onResetTimer={() => setSleepTimer(DEFAULT_SLEEP_TIMER)}
                onSaveEntry={(entry) => addEntry(entry, 'Sleep session saved')}
              />
            )}
          </>
        )}

        {view === 'history' && (
          <Timeline
            entries={entries}
            unit={profile.unit}
            onEdit={setEditingEntry}
            onDelete={deleteEntry}
          />
        )}

        {view === 'insights' && <InsightsView entries={entries} unit={profile.unit} />}
      </div>

      {editingEntry && (
        <EditEntryModal
          entry={editingEntry}
          unit={profile.unit}
          onClose={() => setEditingEntry(null)}
          onSave={updateEntry}
        />
      )}

      {settingsModalTab && (
        <SettingsModal
          initialTab={settingsModalTab}
          profile={profile}
          entries={entries}
          syncConfig={syncConfig}
          syncStatus={syncStatus}
          syncError={syncError}
          onUpdateProfile={handleUpdateProfile}
          onConnectSync={handleConnectSync}
          onDisconnectSync={handleDisconnectSync}
          onManualSyncNow={handleManualSyncNow}
          onImportEntries={(imported, importedProfile) => {
            setEntries(imported);
            if (importedProfile) {
              handleUpdateProfile({ ...profile, ...importedProfile });
            }
          }}
          onClearAll={handleClearAll}
          onNotify={notify}
          onClose={() => setSettingsModalTab(null)}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
