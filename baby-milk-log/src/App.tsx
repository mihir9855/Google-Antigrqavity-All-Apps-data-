import { useCallback, useEffect, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import {
  Droplets,
  HeartHandshake,
  History,
  Home,
  Milk,
  Moon,
  Plus,
  Syringe,
  X,
} from 'lucide-react';
import { BottlePanel } from './components/BottlePanel';
import { DiaperPanel, SleepPanel } from './components/CareQuickPanels';
import { DashboardView } from './components/DashboardView';
import { EditEntryModal } from './components/EditEntryModal';
import { Header } from './components/Header';
import { NotificationCenterModal } from './components/NotificationCenterModal';
import { NursingPanel } from './components/NursingPanel';
import { SettingsModal, type SettingsTab } from './components/SettingsModal';
import { Timeline } from './components/Timeline';
import { VaccinationView } from './components/VaccinationView';
import { WelcomeSplash } from './components/WelcomeSplash';
import type {
  ActiveNursingTimer,
  ActiveSleepTimer,
  AdminConfig,
  AppNotificationItem,
  AppNotificationKind,
  BabyProfile,
  DeviceIdentity,
  FamilySyncConfig,
  InventoryState,
  LogEntry,
  SyncOperation,
  SyncStatus,
  VaccinationMap,
} from './types';
import {
  deriveRoomKey,
  fetchFamilyRoom,
  getActiveEntries,
  isProfileEmpty,
  mergeEntries,
  pushSyncOperation,
  pushWholeRoomSnapshot,
  subscribeFamilyRoom,
  type RemoteFamilyPayload,
} from './utils/firebaseSync';
import {
  addDiaperPurchase,
  addFormulaPurchase,
  deductDiaperFromInventory,
  deductFormulaFromInventory,
  getBottlePowderGrams,
  getFormulaPercentLeft,
  isDiaperLow,
  isFormulaLow,
  mergeInventory,
} from './utils/inventory';
import {
  ensureNotificationPermission,
  formatEntryNotificationText,
  getNotificationPermissionState,
  postSystemNotification,
  scheduleNextFeedReminder,
  scheduleNextVaccinationReminder,
} from './utils/notifications';
import { getLastFeedInfo } from './utils/stats';
import {
  getNextDueVaccination,
  getVaccinationScheduleWithStatus,
} from './utils/vaccinations';
import {
  createId,
  DEFAULT_INVENTORY,
  DEFAULT_NURSING_TIMER,
  DEFAULT_PROFILE,
  DEFAULT_SLEEP_TIMER,
  DEFAULT_SYNC_CONFIG,
  loadAdminConfig,
  loadAutoUpdate,
  loadDeviceIdentity,
  loadEntries,
  loadInventory,
  loadNotifications,
  loadNursingTimer,
  loadProfile,
  loadSleepTimer,
  loadSyncConfig,
  loadSyncQueue,
  loadVaccinations,
  saveAdminConfig,
  saveAutoUpdate,
  saveDeviceIdentity,
  saveEntries,
  saveInventory,
  saveNotifications,
  saveNursingTimer,
  saveProfile,
  saveSleepTimer,
  saveSyncConfig,
  saveSyncQueue,
  saveVaccinations,
} from './utils/storage';
import {
  applyOtaBundleNow,
  checkForAppUpdate,
  downloadAndQueueOtaUpdate,
  notifyOtaAppReady,
  type AppUpdateInfo,
} from './utils/updateCheck';

type PrimaryTab = 'home' | 'nursing' | 'bottle' | 'diaper' | 'sleep' | 'history' | 'vaccines';

export function App() {
  const [entries, setEntries] = useState<LogEntry[]>(() => loadEntries());
  const [profile, setProfile] = useState<BabyProfile>(() => loadProfile());
  const [deviceIdentity, setDeviceIdentity] = useState<DeviceIdentity>(() => loadDeviceIdentity());
  const [adminConfig, setAdminConfig] = useState<AdminConfig>(() => loadAdminConfig());
  const [inventory, setInventory] = useState<InventoryState>(() => loadInventory());
  const [vaccinations, setVaccinations] = useState<VaccinationMap>(() => loadVaccinations());
  const [notifications, setNotifications] = useState<AppNotificationItem[]>(() =>
    loadNotifications()
  );
  const [notifPerm, setNotifPerm] = useState<'granted' | 'denied' | 'prompt'>('prompt');

  const [nursingTimer, setNursingTimer] = useState<ActiveNursingTimer>(() => loadNursingTimer());
  const [sleepTimer, setSleepTimer] = useState<ActiveSleepTimer>(() => loadSleepTimer());

  const [syncConfig, setSyncConfig] = useState<FamilySyncConfig>(() => loadSyncConfig());
  const [syncQueue, setSyncQueue] = useState<SyncOperation[]>(() => loadSyncQueue());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    loadSyncConfig().enabled ? 'connecting' : 'off'
  );
  const [syncError, setSyncError] = useState<string | null>(null);

  // Home (Dashboard + Insights) is the 1st default view!
  const [activeTab, setActiveTab] = useState<PrimaryTab>('home');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<LogEntry | null>(null);
  const [settingsModalTab, setSettingsModalTab] = useState<SettingsTab | null>(null);
  const [showNotificationCenter, setShowNotificationCenter] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [readyOtaBundleId, setReadyOtaBundleId] = useState<string | null>(null);
  const [autoUpdateEnabled, setAutoUpdateEnabled] = useState<boolean>(() => loadAutoUpdate());
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const entriesRef = useRef(entries);
  entriesRef.current = entries;
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const inventoryRef = useRef(inventory);
  inventoryRef.current = inventory;
  const identityRef = useRef(deviceIdentity);
  identityRef.current = deviceIdentity;
  const queueRef = useRef(syncQueue);
  queueRef.current = syncQueue;
  const syncConfigRef = useRef(syncConfig);
  syncConfigRef.current = syncConfig;
  const initialSyncSeededRef = useRef(false);
  const uiStateRef = useRef({
    activeTab,
    quickAddOpen,
    editingEntry,
    settingsModalTab,
    showNotificationCenter,
  });
  uiStateRef.current = {
    activeTab,
    quickAddOpen,
    editingEntry,
    settingsModalTab,
    showNotificationCenter,
  };

  // Android hardware back button / swipe-back navigation
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let removeListener: (() => void) | undefined;
    void CapacitorApp.addListener('backButton', () => {
      const ui = uiStateRef.current;
      if (ui.quickAddOpen) {
        setQuickAddOpen(false);
        return;
      }
      if (ui.editingEntry) {
        setEditingEntry(null);
        return;
      }
      if (ui.settingsModalTab) {
        setSettingsModalTab(null);
        return;
      }
      if (ui.showNotificationCenter) {
        setShowNotificationCenter(false);
        return;
      }
      if (ui.activeTab !== 'home') {
        setActiveTab('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      void CapacitorApp.exitApp();
    }).then((handle) => {
      removeListener = () => {
        void handle.remove();
      };
    });
    return () => {
      removeListener?.();
    };
  }, []);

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
    saveDeviceIdentity(deviceIdentity);
  }, [deviceIdentity]);

  useEffect(() => {
    saveAdminConfig(adminConfig);
  }, [adminConfig]);

  useEffect(() => {
    saveInventory(inventory);
  }, [inventory]);

  useEffect(() => {
    saveNotifications(notifications);
  }, [notifications]);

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

  useEffect(() => {
    void getNotificationPermissionState().then(setNotifPerm);
  }, []);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  const pushAppAlert = useCallback(
    (kind: AppNotificationKind, title: string, body: string, alsoSystem = true) => {
      const item: AppNotificationItem = {
        id: createId(),
        kind,
        title,
        body,
        timestamp: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => [item, ...prev].slice(0, 60));
      if (alsoSystem) {
        void postSystemNotification(title, body);
      }
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Confirm OTA bundle booted cleanly & quietly auto-download any newer OTA bundle
  useEffect(() => {
    void notifyOtaAppReady();
    if (!autoUpdateEnabled) return;
    const timer = window.setTimeout(() => {
      void checkForAppUpdate().then(async (info) => {
        if (!info?.hasUpdate) return;
        setUpdateInfo(info);
        const downloaded = await downloadAndQueueOtaUpdate(info);
        if (downloaded) {
          setReadyOtaBundleId(downloaded.bundleId);
        }
      });
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [autoUpdateEnabled]);

  useEffect(() => {
    saveAutoUpdate(autoUpdateEnabled);
  }, [autoUpdateEnabled]);

  // Keep scheduled next-feed notification synced with last feed & baby age
  useEffect(() => {
    const last = getLastFeedInfo(entries);
    void scheduleNextFeedReminder(last.entry?.timestamp ?? null, profile);
  }, [entries, profile]);

  // Persist vaccinations and schedule/trigger vaccination day reminder notifications
  const alertedVaccineDayRef = useRef<string>('');
  useEffect(() => {
    saveVaccinations(vaccinations);
    if (!profile.birthDate) {
      void scheduleNextVaccinationReminder(profile.name, '', [], null);
      return;
    }

    const now = new Date(nowMs);
    const items = getVaccinationScheduleWithStatus(profile.birthDate, vaccinations, now);
    const nextDue = getNextDueVaccination(items);
    if (nextDue) {
      void scheduleNextVaccinationReminder(
        profile.name,
        nextDue.milestone.ageLabel,
        nextDue.milestone.vaccines,
        nextDue.dueDate
      );
    }

    const dueTodayItems = items.filter((item) => item.status === 'due_today');
    if (dueTodayItems.length > 0) {
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const key = `${dueTodayItems.map((i) => i.milestone.id).join(',')}_${todayStr}`;
      if (alertedVaccineDayRef.current !== key) {
        alertedVaccineDayRef.current = key;
        const first = dueTodayItems[0];
        const childLabel = profile.name.trim() || 'Baby';
        pushAppAlert(
          'vaccine_reminder',
          `Vaccination Due Today (${first.milestone.ageLabel})`,
          `${childLabel}: ${first.milestone.vaccines.slice(0, 3).join(', ')}`,
          true
        );
      }
    }
  }, [vaccinations, profile.birthDate, profile.name, nowMs, pushAppAlert]);

  const applyRemotePayload = useCallback(
    (remote: RemoteFamilyPayload, notifyOnNewPartnerEntries: boolean) => {
      const pendingUpserts = new Map<string, LogEntry>();
      for (const op of queueRef.current) {
        if (op.kind === 'upsert_entry') pendingUpserts.set(op.entry.id, op.entry);
      }

      const prevKnownIds = new Set(entriesRef.current.map((e) => e.id));
      const merged = mergeEntries(entriesRef.current, remote.entries, pendingUpserts);

      if (notifyOnNewPartnerEntries && remote.entries) {
        const myRole = identityRef.current.role;
        const newlyAddedFromPartner = merged.filter(
          (e) =>
            !e.deletedAt &&
            !prevKnownIds.has(e.id) &&
            e.createdByRole &&
            e.createdByRole !== myRole
        );
        for (const item of newlyAddedFromPartner.slice(0, 3)) {
          const msg = formatEntryNotificationText(item, profileRef.current);
          pushAppAlert('partner_activity', msg.title, msg.body, true);
        }
      }

      setEntries(merged);

      if (remote.profile && typeof remote.profile === 'object') {
        const remoteTs = remote.profile.updatedAt
          ? new Date(remote.profile.updatedAt).getTime()
          : 0;
        const localTs = profileRef.current.updatedAt
          ? new Date(profileRef.current.updatedAt).getTime()
          : 0;
        if (remoteTs >= localTs || isProfileEmpty(profileRef.current)) {
          setProfile((prev) => ({
            ...prev,
            ...remote.profile,
            nightMode: prev.nightMode,
          }));
        }
      }

      if (remote.inventory) {
        setInventory((prev) => mergeInventory(prev, remote.inventory));
      }
    },
    [pushAppAlert]
  );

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

  const pullLatestFromRemote = useCallback(
    async (notifyOnNew: boolean) => {
      const cfg = syncConfigRef.current;
      if (!cfg.enabled || !cfg.databaseUrl || !cfg.familyCode) return;
      const roomKey = await deriveRoomKey(cfg.familyCode, cfg.pin);
      if (!roomKey) return;

      try {
        await flushPendingQueue();
        const remote = await fetchFamilyRoom(cfg.databaseUrl, roomKey);
        if (remote) {
          applyRemotePayload(remote, notifyOnNew);
        }
        setSyncError(null);
        setSyncStatus('synced');
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Sync failed');
        setSyncStatus(navigator.onLine ? 'error' : 'offline');
      }
    },
    [applyRemotePayload, flushPendingQueue]
  );

  // Subscribe to SSE stream + reliable 5s polling + resume catch-up so Husband & Wife stay 100% synced
  useEffect(() => {
    if (!syncConfig.enabled || !syncConfig.databaseUrl || !syncConfig.familyCode) {
      setSyncStatus('off');
      setSyncError(null);
      initialSyncSeededRef.current = false;
      return;
    }

    let cancelled = false;
    let unsubscribeSse = () => {};
    let pollTimerId: number | undefined;
    let appListenerRemove: (() => void) | undefined;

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
            profileRef.current,
            inventoryRef.current
          );
        } else {
          applyRemotePayload(remote, initialSyncSeededRef.current);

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
            const merged = mergeEntries(entriesRef.current, remote.entries, pendingUpserts);
            const mergedProfile =
              remoteProfileEmpty && !isProfileEmpty(profileRef.current)
                ? profileRef.current
                : { ...profileRef.current, ...(remote.profile ?? {}) };
            const mergedInv = mergeInventory(inventoryRef.current, remote.inventory);
            await pushWholeRoomSnapshot(
              syncConfig.databaseUrl,
              roomKey,
              merged,
              mergedProfile,
              mergedInv
            );
          }
        }

        if (cancelled) return;
        initialSyncSeededRef.current = true;
        setSyncStatus('synced');

        unsubscribeSse = subscribeFamilyRoom(
          syncConfig.databaseUrl,
          roomKey,
          remote?.entries ?? {},
          (payload) => {
            if (cancelled) return;
            applyRemotePayload(payload, true);
            setSyncStatus('synced');
            setSyncError(null);
          },
          () => {
            if (cancelled) return;
            // Fallback poll handles updates even if SSE sleeps on mobile
            setSyncStatus(navigator.onLine ? 'synced' : 'offline');
          }
        );

        // Reliable 5s fallback poll while app is open
        pollTimerId = window.setInterval(() => {
          if (document.visibilityState === 'visible') {
            void pullLatestFromRemote(true);
          }
        }, 5000);
      } catch (err) {
        if (cancelled) return;
        setSyncError(err instanceof Error ? err.message : 'Unable to reach Firebase');
        setSyncStatus(navigator.onLine ? 'error' : 'offline');
      }
    };

    void startSync();

    const handleResumeOrOnline = () => {
      if (document.visibilityState === 'visible') {
        void pullLatestFromRemote(true);
      }
    };
    window.addEventListener('online', handleResumeOrOnline);
    window.addEventListener('focus', handleResumeOrOnline);
    document.addEventListener('visibilitychange', handleResumeOrOnline);

    if (Capacitor.isNativePlatform()) {
      void CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          void pullLatestFromRemote(true);
        }
      }).then((handle) => {
        appListenerRemove = () => {
          void handle.remove();
        };
      });
    }

    return () => {
      cancelled = true;
      unsubscribeSse();
      if (pollTimerId) window.clearInterval(pollTimerId);
      window.removeEventListener('online', handleResumeOrOnline);
      window.removeEventListener('focus', handleResumeOrOnline);
      document.removeEventListener('visibilitychange', handleResumeOrOnline);
      appListenerRemove?.();
    };
  }, [
    syncConfig.enabled,
    syncConfig.databaseUrl,
    syncConfig.familyCode,
    syncConfig.pin,
    applyRemotePayload,
    flushPendingQueue,
    pullLatestFromRemote,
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
    await pullLatestFromRemote(true);
    notify('Synced with family room');
  };

  const handleUpdateProfile = (next: BabyProfile) => {
    const prev = profileRef.current;
    const withTs: BabyProfile = { ...next, updatedAt: new Date().toISOString() };
    setProfile(withTs);

    const sharedChanged =
      prev.name !== next.name ||
      prev.gender !== next.gender ||
      prev.birthDate !== next.birthDate ||
      prev.weightKg !== next.weightKg ||
      prev.ageStage !== next.ageStage ||
      prev.unit !== next.unit ||
      prev.reminderMode !== next.reminderMode ||
      prev.reminderHours !== next.reminderHours;

    if (sharedChanged) {
      const { nightMode: _nightMode, ...shared } = withTs;
      enqueueAndPush({ kind: 'set_profile', profile: shared });
    }
  };

  const handleUpdateInventory = (next: InventoryState) => {
    setInventory(next);
    enqueueAndPush({ kind: 'set_inventory', inventory: next });
  };

  const handleBuyDiapers = (quantity: number, note: string) => {
    const next = addDiaperPurchase(
      inventoryRef.current,
      quantity,
      note,
      deviceIdentity.parentName
    );
    handleUpdateInventory(next);
    notify(`Added +${quantity} diapers (${next.diaperCount} in stock)`);
  };

  const handleBuyFormula = (tinGrams: number, replaceRemaining: boolean, note: string) => {
    const next = addFormulaPurchase(
      inventoryRef.current,
      tinGrams,
      replaceRemaining,
      note,
      deviceIdentity.parentName
    );
    handleUpdateInventory(next);
    notify(`Milk powder stock updated (${Math.round(next.formulaRemainingGrams)} g)`);
  };

  const addEntry = (rawEntry: LogEntry, label: string) => {
    const nowIso = new Date().toISOString();
    const stampedEntry: LogEntry = {
      ...rawEntry,
      createdBy: deviceIdentity.parentName.trim() || (deviceIdentity.role === 'husband' ? 'Husband' : 'Wife'),
      createdByRole: deviceIdentity.role,
      updatedAt: nowIso,
    };

    setEntries((prev) => [stampedEntry, ...prev]);
    setNowMs(Date.now()); // Ensure "Just now" updates immediately!
    enqueueAndPush({ kind: 'upsert_entry', entry: stampedEntry });

    // Auto-deduct stock & fire low-stock notification alerts
    if (stampedEntry.type === 'diaper') {
      const nextInv = deductDiaperFromInventory(inventoryRef.current, 1);
      handleUpdateInventory(nextInv);
      if (isDiaperLow(nextInv)) {
        pushAppAlert(
          'low_diaper',
          'Buy Diapers Soon',
          `Only ${nextInv.diaperCount} diaper${nextInv.diaperCount === 1 ? '' : 's'} left in stock!`,
          true
        );
      }
    } else if (stampedEntry.type === 'bottle' && stampedEntry.milkType === 'formula') {
      const gramsUsed = getBottlePowderGrams(stampedEntry);
      if (gramsUsed > 0 && inventoryRef.current.formulaTinGrams > 0) {
        const nextInv = deductFormulaFromInventory(inventoryRef.current, gramsUsed);
        handleUpdateInventory(nextInv);
        if (isFormulaLow(nextInv)) {
          const pct = getFormulaPercentLeft(nextInv);
          pushAppAlert(
            'low_formula',
            'Buy Milk Powder Soon',
            `Only ${pct}% (${Math.round(nextInv.formulaRemainingGrams)} g) milk powder left!`,
            true
          );
        }
      }
    }

    notify(label);
  };

  const updateEntry = (updated: LogEntry) => {
    const stamped: LogEntry = {
      ...updated,
      updatedAt: new Date().toISOString(),
    };
    setEntries((prev) => prev.map((e) => (e.id === stamped.id ? stamped : e)));
    setEditingEntry(null);
    enqueueAndPush({ kind: 'upsert_entry', entry: stamped });
    notify('Log updated');
  };

  const deleteEntry = (id: string) => {
    const nowIso = new Date().toISOString();
    let deletedEntry: LogEntry | null = null;
    setEntries((prev) =>
      prev.map((e) => {
        if (e.id === id) {
          deletedEntry = { ...e, deletedAt: nowIso, updatedAt: nowIso };
          return deletedEntry;
        }
        return e;
      })
    );
    if (deletedEntry) {
      enqueueAndPush({ kind: 'upsert_entry', entry: deletedEntry });
    }
    notify('Log deleted');
  };

  const handleClearAll = () => {
    const nowIso = new Date().toISOString();
    const oldEntries = entriesRef.current;
    setEntries([]);
    setProfile(DEFAULT_PROFILE);
    setInventory(DEFAULT_INVENTORY);
    setNursingTimer(DEFAULT_NURSING_TIMER);
    setSleepTimer(DEFAULT_SLEEP_TIMER);

    if (syncConfigRef.current.enabled) {
      for (const e of oldEntries) {
        if (!e.deletedAt) {
          enqueueAndPush({
            kind: 'upsert_entry',
            entry: { ...e, deletedAt: nowIso, updatedAt: nowIso },
          });
        }
      }
      const { nightMode: _nightMode, ...shared } = { ...DEFAULT_PROFILE, updatedAt: nowIso };
      enqueueAndPush({ kind: 'set_profile', profile: shared });
      enqueueAndPush({
        kind: 'set_inventory',
        inventory: { ...DEFAULT_INVENTORY, updatedAt: nowIso },
      });
    }
    notify('All data cleared');
  };

  const activeEntries = getActiveEntries(entries);
  const lastFeed = getLastFeedInfo(activeEntries);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="app-shell">
      {showWelcome && (
        <WelcomeSplash profile={profile} onDone={() => setShowWelcome(false)} />
      )}
      <div className="container">
        <Header
          profile={profile}
          deviceIdentity={deviceIdentity}
          adminConfig={adminConfig}
          syncStatus={syncStatus}
          unreadNotifications={unreadCount}
          onOpenNotifications={() => setShowNotificationCenter(true)}
          onOpenSettings={() => setSettingsModalTab('profile')}
        />

        {updateInfo?.hasUpdate && !updateDismissed && (
          <div className="update-banner" role="status">
            <div>
              <strong>
                {readyOtaBundleId
                  ? `Update v${updateInfo.latestVersion} ready!`
                  : `Update available (v${updateInfo.latestVersion})`}
              </strong>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {readyOtaBundleId
                  ? 'Downloaded automatically — tap Apply Now (no APK reinstall needed).'
                  : 'Install over current app to keep all logs & sync.'}
              </div>
            </div>
            <div className="update-banner-actions">
              {readyOtaBundleId ? (
                <button
                  type="button"
                  className="btn btn-bottle"
                  style={{ width: 'auto', padding: '7px 12px', fontSize: '0.8rem' }}
                  onClick={() => void applyOtaBundleNow(readyOtaBundleId)}
                >
                  Apply Now
                </button>
              ) : (
                <a
                  href={updateInfo.apkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-bottle"
                  style={{ width: 'auto', padding: '7px 12px', fontSize: '0.8rem', textDecoration: 'none' }}
                >
                  Update
                </a>
              )}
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

        {activeTab === 'home' && (
          <DashboardView
            entries={activeEntries}
            profile={profile}
            inventory={inventory}
            vaccinations={vaccinations}
            nowMs={nowMs}
            onOpenStockSettings={() => setSettingsModalTab('stock')}
            onNavigateTab={setActiveTab}
            onOpenVaccines={() => setActiveTab('vaccines')}
          />
        )}

        {activeTab === 'vaccines' && (
          <VaccinationView
            profile={profile}
            vaccinations={vaccinations}
            nowMs={nowMs}
            onMarkGiven={(milestoneId, givenDate) => {
              setVaccinations((prev) => ({
                ...prev,
                [milestoneId]: {
                  milestoneId,
                  givenDate,
                  updatedAt: new Date().toISOString(),
                },
              }));
              notify('Vaccination marked as given');
            }}
            onClearGiven={(milestoneId) => {
              setVaccinations((prev) => {
                const next = { ...prev };
                delete next[milestoneId];
                return next;
              });
              notify('Vaccination record cleared');
            }}
            onOpenProfileSettings={() => setSettingsModalTab('profile')}
          />
        )}

        {activeTab === 'nursing' && (
          <NursingPanel
            timer={nursingTimer}
            suggestedSide={lastFeed.suggestedNextSide}
            nowMs={nowMs}
            onUpdateTimer={setNursingTimer}
            onResetTimer={() => setNursingTimer(DEFAULT_NURSING_TIMER)}
            onSaveEntry={(entry) => addEntry(entry, 'Nursing session saved')}
          />
        )}

        {activeTab === 'bottle' && (
          <BottlePanel
            profile={profile}
            inventory={inventory}
            onChangeAgeStage={(ageStage) =>
              handleUpdateProfile({ ...profile, ageStage })
            }
            onOpenSettings={() => setSettingsModalTab('profile')}
            onOpenStock={() => setSettingsModalTab('stock')}
            onSaveEntry={(entry) => addEntry(entry, 'Bottle feeding logged')}
          />
        )}

        {activeTab === 'diaper' && (
          <DiaperPanel
            inventory={inventory}
            canManageStock={adminConfig.isAdmin}
            onBuyDiapers={handleBuyDiapers}
            onSaveEntry={(entry) => addEntry(entry, 'Diaper change logged')}
          />
        )}

        {activeTab === 'sleep' && (
          <SleepPanel
            timer={sleepTimer}
            nowMs={nowMs}
            onUpdateTimer={setSleepTimer}
            onResetTimer={() => setSleepTimer(DEFAULT_SLEEP_TIMER)}
            onSaveEntry={(entry) => addEntry(entry, 'Sleep session saved')}
          />
        )}

        {activeTab === 'history' && (
          <Timeline
            entries={activeEntries}
            unit={profile.unit}
            isAdmin={adminConfig.isAdmin}
            onEdit={setEditingEntry}
            onDelete={deleteEntry}
          />
        )}
      </div>

      {/* Floating Quick Add (+) Speed-Dial */}
      {!editingEntry && !settingsModalTab && !showNotificationCenter && (
        <>
          {quickAddOpen && (
            <div
              className="fab-backdrop"
              aria-hidden="true"
              onClick={() => setQuickAddOpen(false)}
            />
          )}
          <div className="fab-container">
            {quickAddOpen && (
              <div className="fab-menu" role="menu" aria-label="Quick add log">
                <button
                  type="button"
                  role="menuitem"
                  className="fab-action fab-nursing"
                  onClick={() => {
                    setActiveTab('nursing');
                    setQuickAddOpen(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <span>Nursing</span>
                  <span className="fab-action-icon chip-nursing">
                    <HeartHandshake size={16} />
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="fab-action fab-bottle"
                  onClick={() => {
                    setActiveTab('bottle');
                    setQuickAddOpen(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <span>Bottle</span>
                  <span className="fab-action-icon chip-bottle">
                    <Milk size={16} />
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="fab-action fab-diaper"
                  onClick={() => {
                    setActiveTab('diaper');
                    setQuickAddOpen(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <span>Diaper</span>
                  <span className="fab-action-icon chip-diaper">
                    <Droplets size={16} />
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="fab-action fab-sleep"
                  onClick={() => {
                    setActiveTab('sleep');
                    setQuickAddOpen(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <span>Sleep</span>
                  <span className="fab-action-icon chip-sleep">
                    <Moon size={16} />
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="fab-action"
                  onClick={() => {
                    setActiveTab('vaccines');
                    setQuickAddOpen(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <span>Vaccines</span>
                  <span className="fab-action-icon chip-sleep">
                    <Syringe size={16} />
                  </span>
                </button>
              </div>
            )}

            <button
              type="button"
              className={`fab-main-btn ${quickAddOpen ? 'open' : ''}`}
              aria-label={quickAddOpen ? 'Close quick add menu' : 'Quick add log'}
              aria-expanded={quickAddOpen}
              onClick={() => setQuickAddOpen((prev) => !prev)}
            >
              {quickAddOpen ? <X size={24} /> : <Plus size={25} strokeWidth={2.6} />}
            </button>
          </div>
        </>
      )}

      {/* Fixed Bottom Tab Bar: Home, Nursing, Bottle, Diaper, Sleep, History */}
      <nav className="bottom-nav" aria-label="Main sections">
        <div className="bottom-nav-inner">
          <button
            type="button"
            className={`bottom-tab-btn ${activeTab === 'home' ? 'active' : ''}`}
            onClick={() => setActiveTab('home')}
          >
            <Home size={18} />
            <span>Home</span>
          </button>
          <button
            type="button"
            className={`bottom-tab-btn ${activeTab === 'nursing' ? 'active' : ''}`}
            data-kind="nursing"
            onClick={() => setActiveTab('nursing')}
          >
            <HeartHandshake size={18} />
            <span>Nursing</span>
          </button>
          <button
            type="button"
            className={`bottom-tab-btn ${activeTab === 'bottle' ? 'active' : ''}`}
            data-kind="bottle"
            onClick={() => setActiveTab('bottle')}
          >
            <Milk size={18} />
            <span>Bottle</span>
          </button>
          <button
            type="button"
            className={`bottom-tab-btn ${activeTab === 'diaper' ? 'active' : ''}`}
            data-kind="diaper"
            onClick={() => setActiveTab('diaper')}
          >
            <Droplets size={18} />
            <span>Diaper</span>
          </button>
          <button
            type="button"
            className={`bottom-tab-btn ${activeTab === 'sleep' ? 'active' : ''}`}
            data-kind="sleep"
            onClick={() => setActiveTab('sleep')}
          >
            <Moon size={18} />
            <span>Sleep</span>
          </button>
          <button
            type="button"
            className={`bottom-tab-btn ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            <History size={18} />
            <span>History</span>
          </button>
        </div>
      </nav>

      {editingEntry && (
        <EditEntryModal
          entry={editingEntry}
          unit={profile.unit}
          onClose={() => setEditingEntry(null)}
          onSave={updateEntry}
        />
      )}

      {showNotificationCenter && (
        <NotificationCenterModal
          notifications={notifications}
          permissionState={notifPerm}
          onRequestPermission={async () => {
            await ensureNotificationPermission();
            setNotifPerm(await getNotificationPermissionState());
          }}
          onSendTestNotification={async () => {
            await ensureNotificationPermission();
            setNotifPerm(await getNotificationPermissionState());
            pushAppAlert(
              'system',
              'MilkBloom Notification Ready',
              'Age-based feed reminders, partner logs, and low diaper/milk powder alerts will appear here.',
              true
            );
            notify('Test notification sent');
          }}
          onMarkAllRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
          }
          onClearAll={() => setNotifications([])}
          onClose={() => setShowNotificationCenter(false)}
        />
      )}

      {settingsModalTab && (
        <SettingsModal
          initialTab={settingsModalTab}
          profile={profile}
          deviceIdentity={deviceIdentity}
          adminConfig={adminConfig}
          inventory={inventory}
          entries={activeEntries}
          syncConfig={syncConfig}
          syncStatus={syncStatus}
          syncError={syncError}
          autoUpdateEnabled={autoUpdateEnabled}
          onToggleAutoUpdate={setAutoUpdateEnabled}
          onUpdateProfile={handleUpdateProfile}
          onUpdateDeviceIdentity={setDeviceIdentity}
          onUpdateAdminConfig={setAdminConfig}
          onUpdateInventory={handleUpdateInventory}
          onBuyDiapers={handleBuyDiapers}
          onBuyFormula={handleBuyFormula}
          onConnectSync={handleConnectSync}
          onDisconnectSync={handleDisconnectSync}
          onManualSyncNow={handleManualSyncNow}
          onImportEntries={(imported, importedProfile, importedInventory) => {
            const stamped = imported.map((e) => ({
              ...e,
              updatedAt: e.updatedAt ?? new Date().toISOString(),
            }));
            setEntries(stamped);
            if (importedProfile) {
              handleUpdateProfile({ ...profile, ...importedProfile });
            }
            if (importedInventory) {
              handleUpdateInventory(importedInventory);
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
