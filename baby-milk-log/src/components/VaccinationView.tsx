import { useState } from 'react';
import {
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  RotateCcw,
  Syringe,
} from 'lucide-react';
import type { BabyProfile, VaccinationMap } from '../types';
import {
  formatVaccineDate,
  getNextDueVaccination,
  getVaccinationScheduleWithStatus,
  type VaccineMilestoneWithStatus,
  type VaccineTrackFilter,
} from '../utils/vaccinations';

type VaccineFilter = 'all' | 'pending' | 'given';

interface VaccinationViewProps {
  profile: BabyProfile;
  vaccinations: VaccinationMap;
  nowMs: number;
  onMarkGiven: (milestoneId: string, givenDate: string) => void;
  onClearGiven: (milestoneId: string) => void;
  onOpenProfileSettings: () => void;
}

function getTodayYmd(nowMs: number): string {
  const d = new Date(nowMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getCountdownLabel(item: VaccineMilestoneWithStatus): string {
  if (item.status === 'given') {
    return `Given on ${formatVaccineDate(item.record?.givenDate)}`;
  }
  if (item.daysUntilDue === null) {
    return 'Set baby DOB to calculate due date';
  }
  if (item.daysUntilDue === 0) return 'Due Today!';
  if (item.daysUntilDue < 0) return `Overdue by ${Math.abs(item.daysUntilDue)}d`;
  if (item.daysUntilDue === 1) return 'Due tomorrow';
  if (item.daysUntilDue < 30) return `Due in ${item.daysUntilDue}d`;
  const months = Math.round(item.daysUntilDue / 30.4);
  if (months < 12) return `Due in ~${months}m`;
  const years = (item.daysUntilDue / 365.25).toFixed(1);
  return `Due in ~${years}y`;
}

export function VaccinationView({
  profile,
  vaccinations,
  nowMs,
  onMarkGiven,
  onClearGiven,
  onOpenProfileSettings,
}: VaccinationViewProps) {
  const [trackFilter, setTrackFilter] = useState<VaccineTrackFilter>('both');
  const [filter, setFilter] = useState<VaccineFilter>('all');
  const [customDates, setCustomDates] = useState<Record<string, string>>({});

  const now = new Date(nowMs);
  const todayYmd = getTodayYmd(nowMs);
  const items = getVaccinationScheduleWithStatus(profile.birthDate, vaccinations, now, trackFilter);
  const completedCount = items.filter((i) => i.status === 'given').length;
  const nextDue = getNextDueVaccination(items);
  const progressPct = Math.round((completedCount / Math.max(1, items.length)) * 100);

  const visibleItems = items.filter((item) => {
    if (filter === 'pending') return item.status !== 'given';
    if (filter === 'given') return item.status === 'given';
    return true;
  });

  return (
    <div className="dashboard-stack">
      {/* Header Summary Card */}
      <section className="card hero-card hero-premium" aria-label="Vaccination summary">
        <div className="hero-top">
          <div style={{ minWidth: 0, flex: '1 1 200px' }}>
            <div className="hero-label-row">
              <span
                className={`live-dot ${
                  nextDue?.status === 'due_today' || nextDue?.status === 'overdue' ? 'due' : ''
                }`}
                aria-hidden="true"
              />
              <span className="hero-label">Vaccination Chart (Govt Mamta + IAP)</span>
            </div>
            <div className="hero-time hero-time-lg tabular-nums">
              {completedCount} / {items.length}{' '}
              <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                Completed
              </span>
            </div>
            <div className="hero-detail">
              {profile.birthDate ? (
                <>
                  Child: <strong>{profile.name.trim() || 'Baby'}</strong> • DOB:{' '}
                  <strong>{formatVaccineDate(profile.birthDate)}</strong>
                </>
              ) : (
                'Set baby Date of Birth to auto-calculate every vaccine due date'
              )}
            </div>
          </div>

          <button
            type="button"
            className="pill-action-btn"
            onClick={onOpenProfileSettings}
          >
            <Calendar size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />
            {profile.birthDate ? 'Edit DOB' : 'Set DOB'}
          </button>
        </div>

        <div className="reminder-bar-wrap reminder-card" style={{ marginBottom: nextDue ? 12 : 0 }}>
          <div className="reminder-bar-meta">
            <span className="reminder-label-text">
              <Syringe size={13} />
              <span>Overall Vaccination Progress</span>
            </span>
            <span className="reminder-pct-pill">{progressPct}%</span>
          </div>
          <div className="reminder-track reminder-track-lg">
            <div className="reminder-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        {nextDue && (
          <div className="vax-next-banner">
            <div className="vax-next-left">
              <span className="stat-icon-chip chip-sleep">
                <Bell size={14} />
              </span>
              <div>
                <div className="vax-next-title">
                  Next: <strong>{nextDue.milestone.ageLabel}</strong>{' '}
                  {nextDue.dueDate ? `• Due ${formatVaccineDate(nextDue.dueDate)}` : ''}
                </div>
                <div className="vax-next-sub">
                  {(trackFilter === 'govt' && nextDue.milestone.govtVaccines
                    ? nextDue.milestone.govtVaccines
                    : trackFilter === 'iap' && nextDue.milestone.iapVaccines
                      ? nextDue.milestone.iapVaccines
                      : nextDue.milestone.vaccines
                  ).join(' • ')}
                </div>
              </div>
            </div>
            <span className={`vax-status-pill ${nextDue.status}`}>
              {getCountdownLabel(nextDue)}
            </span>
          </div>
        )}
      </section>

      {/* Schedule Track Switcher (Matched Both / Govt Mamta Card / Private IAP) */}
      <div className="graph-filter-row" role="tablist" aria-label="Vaccination schedule source">
        {(
          [
            { id: 'both', label: 'Matched (Both)' },
            { id: 'govt', label: 'Govt (Mamta Card)' },
            { id: 'iap', label: 'Private (IAP)' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={trackFilter === tab.id}
            className={`graph-filter-pill ${trackFilter === tab.id ? 'active' : ''}`}
            onClick={() => setTrackFilter(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Status Filter Pills */}
      <div className="graph-filter-row" role="tablist" aria-label="Filter vaccinations">
        {(
          [
            { id: 'all', label: `All (${items.length})` },
            { id: 'pending', label: `Due / Upcoming (${items.length - completedCount})` },
            { id: 'given', label: `Completed (${completedCount})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={filter === tab.id}
            className={`graph-filter-pill ${filter === tab.id ? 'active' : ''}`}
            onClick={() => setFilter(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Milestone List */}
      <div className="vax-list">
        {visibleItems.map((item) => {
          const m = item.milestone;
          const isGiven = item.status === 'given';
          const inputDate = customDates[m.id] ?? item.record?.givenDate ?? todayYmd;
          const displayVaccines =
            trackFilter === 'govt' && m.govtVaccines
              ? m.govtVaccines
              : trackFilter === 'iap' && m.iapVaccines
                ? m.iapVaccines
                : m.vaccines;

          return (
            <article
              key={m.id}
              className={`card vax-card ${isGiven ? 'is-given' : ''} ${
                item.status === 'due_today' || item.status === 'overdue' ? 'is-alert' : ''
              }`}
            >
              <div className="vax-card-head">
                <div>
                  <div className="vax-age-row">
                    <span className="vax-age-title">{m.ageLabel}</span>
                    {m.ageSubLabel && <span className="vax-age-sub">({m.ageSubLabel})</span>}
                    <span className={`vax-track-tag track-${m.track}`}>
                      {m.track === 'both' ? 'Govt + IAP' : m.track === 'govt' ? 'Govt' : 'IAP'}
                    </span>
                  </div>
                  <div className="vax-due-meta">
                    <Clock size={12} />
                    <span>
                      Due On: <strong>{formatVaccineDate(item.dueDate)}</strong>
                    </span>
                  </div>
                </div>

                <span className={`vax-status-pill ${item.status}`}>
                  {isGiven && <CheckCircle2 size={12} />}
                  <span>{getCountdownLabel(item)}</span>
                </span>
              </div>

              <div className="vax-chips">
                {displayVaccines.map((v) => (
                  <span key={v} className={`vax-chip ${isGiven ? 'given' : ''}`}>
                    {v}
                  </span>
                ))}
              </div>

              <div className="vax-card-actions">
                {!isGiven ? (
                  <>
                    <input
                      type="date"
                      className="vax-date-input"
                      aria-label={`Given date for ${m.ageLabel}`}
                      value={inputDate}
                      onChange={(e) =>
                        setCustomDates((prev) => ({ ...prev, [m.id]: e.target.value }))
                      }
                    />
                    <button
                      type="button"
                      className="vax-mark-btn"
                      onClick={() => onMarkGiven(m.id, inputDate || todayYmd)}
                    >
                      <CheckCircle2 size={14} />
                      <span>Mark Given</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="pill-action-btn"
                    onClick={() => onClearGiven(m.id)}
                  >
                    <RotateCcw size={12} style={{ verticalAlign: '-1px', marginRight: 5 }} />
                    Undo Given
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
