import { Baby, ChevronDown, Cloud, CloudOff, Moon, Settings, Sun } from 'lucide-react';
import type { BabyProfile, SyncStatus } from '../types';
import { formatBabyAge } from '../utils/format';
import { formatGenderLabel, getFormulaStageGuide } from '../utils/formulaGuide';

interface HeaderProps {
  profile: BabyProfile;
  syncStatus: SyncStatus;
  onToggleNightMode: () => void;
  onOpenSync: () => void;
  onOpenSettings: () => void;
}

export function Header({
  profile,
  syncStatus,
  onToggleNightMode,
  onOpenSync,
  onOpenSettings,
}: HeaderProps) {
  const ageText = formatBabyAge(profile.birthDate) || getFormulaStageGuide(profile.ageStage).shortLabel;
  const genderText = formatGenderLabel(profile.gender);
  const displayName = profile.name.trim() || 'Set Baby Profile';

  const syncLabel =
    syncStatus === 'synced'
      ? 'Synced'
      : syncStatus === 'syncing' || syncStatus === 'connecting'
        ? 'Syncing'
        : syncStatus === 'offline'
          ? 'Offline'
          : syncStatus === 'error'
            ? 'Sync Err'
            : 'Sync';

  return (
    <header className="top-header">
      <div className="brand-group">
        <div className="brand-icon" aria-hidden="true">
          <Baby size={24} />
        </div>
        <div>
          <h1 className="brand-title">MilkBloom</h1>
          <button
            type="button"
            className="age-pill-btn"
            onClick={onOpenSettings}
            title="Change baby name, boy/girl, birth date, or weight"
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
          className={`sync-pill ${syncStatus}`}
          onClick={onOpenSync}
          title="Family Sync (Husband & Wife Phones)"
          aria-label="Family Sync"
        >
          {syncStatus === 'offline' || syncStatus === 'error' ? (
            <CloudOff size={15} />
          ) : (
            <Cloud size={15} />
          )}
          <span>{syncLabel}</span>
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onToggleNightMode}
          title={profile.nightMode ? 'Switch to Day Mode' : 'Switch to Night-Feed Mode'}
          aria-label={profile.nightMode ? 'Switch to Day Mode' : 'Switch to Night-Feed Mode'}
        >
          {profile.nightMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={onOpenSettings}
          title="Settings & Export"
          aria-label="Settings & Export"
        >
          <Settings size={18} />
        </button>
      </div>
    </header>
  );
}
