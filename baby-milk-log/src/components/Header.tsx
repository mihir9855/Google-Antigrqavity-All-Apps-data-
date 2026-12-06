import { Baby, Bell, ChevronDown, Settings, ShieldCheck } from 'lucide-react';
import type { AdminConfig, BabyProfile, DeviceIdentity, SyncStatus } from '../types';
import { formatBabyAge } from '../utils/format';
import { formatGenderLabel, getFormulaStageGuide } from '../utils/formulaGuide';

interface HeaderProps {
  profile: BabyProfile;
  deviceIdentity: DeviceIdentity;
  adminConfig: AdminConfig;
  syncStatus: SyncStatus;
  unreadNotifications: number;
  onOpenNotifications: () => void;
  onOpenSettings: () => void;
}

export function Header({
  profile,
  deviceIdentity,
  adminConfig,
  syncStatus,
  unreadNotifications,
  onOpenNotifications,
  onOpenSettings,
}: HeaderProps) {
  const ageText = formatBabyAge(profile.birthDate) || getFormulaStageGuide(profile.ageStage).shortLabel;
  const genderText = formatGenderLabel(profile.gender);
  const displayName = profile.name.trim() || 'Set Baby Profile';

  const syncText =
    syncStatus === 'synced'
      ? 'Synced'
      : syncStatus === 'syncing' || syncStatus === 'connecting'
        ? 'Syncing'
        : syncStatus === 'offline'
          ? 'Offline'
          : syncStatus === 'error'
            ? 'Sync Error'
            : 'Local';

  return (
    <header className="top-header">
      <div className="brand-group">
        <div className="brand-icon" aria-hidden="true">
          <Baby size={22} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <h1 className="brand-title">MilkBloom</h1>
            {adminConfig.isAdmin && (
              <span className="mini-role-pill admin" title="Admin Mode active">
                <ShieldCheck size={11} />
                Admin
              </span>
            )}
            <span className={`mini-role-pill ${syncStatus}`}>
              {deviceIdentity.parentName} • {syncText}
            </span>
          </div>
          <button
            type="button"
            className="age-pill-btn"
            onClick={onOpenSettings}
            title="Open Settings"
          >
            <span>
              {displayName}
              {genderText ? ` • ${genderText}` : ''} • {ageText}
            </span>
            <ChevronDown size={13} />
          </button>
        </div>
      </div>

      <div className="header-actions">
        <button
          type="button"
          className="icon-btn notif-btn"
          onClick={onOpenNotifications}
          title="Notification Center"
          aria-label="Notification Center"
        >
          <Bell size={18} />
          {unreadNotifications > 0 && (
            <span className="notif-badge">{unreadNotifications > 9 ? '9+' : unreadNotifications}</span>
          )}
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onOpenSettings}
          title="All Settings"
          aria-label="All Settings"
        >
          <Settings size={18} />
        </button>
      </div>
    </header>
  );
}
