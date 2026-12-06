import {
  AlertTriangle,
  ArrowUpRight,
  Clock,
  Droplets,
  HeartHandshake,
  Milk,
  Moon,
  Package,
  Sparkles,
  Syringe,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { BabyProfile, InventoryState, LogEntry, VaccinationMap } from '../types';
import {
  formatDurationShort,
  formatMinutesShort,
  formatTime,
  formatTimeAgo,
  formatVolume,
  getLocalDateKey,
} from '../utils/format';
import { InsightsGraphs } from './InsightsGraphs';
import {
  getEffectiveReminderHours,
  getPersonalizedFormulaSuggestion,
} from '../utils/formulaGuide';
import { getFormulaPercentLeft, isDiaperLow, isFormulaLow } from '../utils/inventory';
import {
  getAverageFeedIntervalMinutes,
  getDailyTrends,
  getLastFeedInfo,
  getSummaryForDate,
} from '../utils/stats';
import {
  formatVaccineDate,
  getNextDueVaccination,
  getVaccinationScheduleWithStatus,
} from '../utils/vaccinations';

type QuickTab = 'nursing' | 'bottle' | 'diaper' | 'sleep';

interface DashboardViewProps {
  entries: LogEntry[];
  profile: BabyProfile;
  inventory: InventoryState;
  vaccinations?: VaccinationMap;
  nowMs: number;
  onOpenStockSettings: () => void;
  onNavigateTab?: (tab: QuickTab) => void;
  onOpenVaccines?: () => void;
}

export function DashboardView({
  entries,
  profile,
  inventory,
  vaccinations = {},
  nowMs,
  onOpenStockSettings,
  onNavigateTab,
  onOpenVaccines,
}: DashboardViewProps) {
  const activeEntries = entries.filter((e) => !e.deletedAt);
  const todayKey = getLocalDateKey(new Date(nowMs).toISOString());
  const today = getSummaryForDate(activeEntries, todayKey);
  const lastFeed = getLastFeedInfo(activeEntries);
  const suggestion = getPersonalizedFormulaSuggestion(profile, new Date(nowMs));
  const stageGuide = suggestion.stageGuide;
  const effectiveReminderHours = getEffectiveReminderHours(profile);

  const diaperLow = isDiaperLow(inventory);
  const formulaLow = isFormulaLow(inventory);
  const formulaPct = getFormulaPercentLeft(inventory);

  const vaccineItems = getVaccinationScheduleWithStatus(profile.birthDate, vaccinations, new Date(nowMs));
  const vaccineDoneCount = vaccineItems.filter((v) => v.status === 'given').length;
  const nextVaccine = getNextDueVaccination(vaccineItems);

  let lastFeedSummary = 'Tap Nurse or Bottle below to log your first feed';
  let reminderPercent = 0;
  let isDue = false;
  let nextFeedText = '';

  if (lastFeed.entry) {
    const lastMs = new Date(lastFeed.entry.timestamp).getTime();
    const elapsedMs = Math.max(0, nowMs - lastMs);
    const targetMs = Math.max(0.5, effectiveReminderHours) * 3600 * 1000;
    reminderPercent = Math.min(100, Math.round((elapsedMs / targetMs) * 100));
    isDue = elapsedMs >= targetMs;
    const dueAtIso = new Date(lastMs + targetMs).toISOString();
    nextFeedText = isDue
      ? `Feed due now (${effectiveReminderHours}h goal)`
      : `Next feed ~${formatTime(dueAtIso)} (${effectiveReminderHours}h)`;

    if (lastFeed.entry.type === 'nursing') {
      const totalSec = lastFeed.entry.leftSeconds + lastFeed.entry.rightSeconds;
      lastFeedSummary = `Nursing (${formatDurationShort(totalSec)}, ended ${lastFeed.entry.lastSide}) at ${formatTime(lastFeed.entry.timestamp)}`;
    } else {
      const kind = lastFeed.entry.milkType === 'breast_milk' ? 'Breast milk' : 'Formula';
      lastFeedSummary = `${kind} bottle (${formatVolume(lastFeed.entry.amountMl, profile.unit)}) at ${formatTime(lastFeed.entry.timestamp)}`;
    }
  }

  // Combined 7-day insights
  const trends = getDailyTrends(activeEntries, 7, new Date(nowMs));
  const avgInterval = getAverageFeedIntervalMinutes(activeEntries);
  const avgFeeds = (trends.reduce((a, d) => a + d.feedCount, 0) / trends.length).toFixed(1);
  const avgNursingMin = Math.round(
    trends.reduce((a, d) => a + d.nursingMinutes, 0) / trends.length
  );
  const avgBottleMl = trends.reduce((a, d) => a + d.bottleMl, 0) / trends.length;
  const avgSleepMin = Math.round(
    trends.reduce((a, d) => a + d.sleepMinutes, 0) / trends.length
  );
  const avgDiapers = (trends.reduce((a, d) => a + d.diaperCount, 0) / trends.length).toFixed(1);

  const husbandCount = activeEntries.filter((e) => e.createdByRole === 'husband').length;
  const wifeCount = activeEntries.filter((e) => e.createdByRole === 'wife').length;
  const totalParentLogs = husbandCount + wifeCount;
  const husbandPct = totalParentLogs > 0 ? Math.round((husbandCount / totalParentLogs) * 100) : 50;

  const feedsGoalPct = Math.min(
    100,
    Math.round((today.feedCount / Math.max(1, stageGuide.feedsPerDay)) * 100)
  );
  const diaperMeterPct =
    inventory.diaperCount <= 0
      ? 0
      : Math.min(
          100,
          Math.round((inventory.diaperCount / Math.max(20, inventory.diaperLowThreshold * 5)) * 100)
        );
  const formulaMeterPct = inventory.formulaTinGrams > 0 ? Math.min(100, Math.max(0, formulaPct)) : 0;

  return (
    <div className="dashboard-stack">
      {(diaperLow || formulaLow) && (
        <div className="dashboard-alerts">
          {diaperLow && (
            <button
              type="button"
              className="alert-banner danger alert-elevated"
              onClick={onOpenStockSettings}
            >
              <span className="alert-icon-badge">
                <AlertTriangle size={16} />
              </span>
              <span className="alert-copy">
                <strong>Buy Diapers Soon:</strong> Only {inventory.diaperCount} left in stock
                (alert at ≤ {inventory.diaperLowThreshold}). Tap to restock.
              </span>
              <ArrowUpRight size={16} className="alert-arrow" />
            </button>
          )}
          {formulaLow && (
            <button
              type="button"
              className="alert-banner danger alert-elevated"
              onClick={onOpenStockSettings}
            >
              <span className="alert-icon-badge">
                <AlertTriangle size={16} />
              </span>
              <span className="alert-copy">
                <strong>Buy Milk Powder Soon:</strong> Only {formulaPct}% (
                {Math.round(inventory.formulaRemainingGrams)} g) left. Tap to restock.
              </span>
              <ArrowUpRight size={16} className="alert-arrow" />
            </button>
          )}
        </div>
      )}

      {/* Today Status + Age-Based Feed Reminder */}
      <section className="card hero-card hero-premium" aria-label="Today summary">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-top">
          <div style={{ minWidth: 0, flex: '1 1 200px' }}>
            <div className="hero-label-row">
              <span className={`live-dot ${isDue ? 'due' : ''}`} aria-hidden="true" />
              <span className="hero-label">Last Feed</span>
            </div>
            <div className="hero-time hero-time-lg">
              {lastFeed.entry ? formatTimeAgo(lastFeed.entry.timestamp, nowMs) : 'Ready to start'}
            </div>
            <div className="hero-detail">{lastFeedSummary}</div>
          </div>

          <div className="side-pill side-pill-elevated" title="Suggested starting side for next nursing session">
            <HeartHandshake size={15} />
            <span>
              Next side: <strong>{lastFeed.suggestedNextSide === 'left' ? 'Left' : 'Right'}</strong>
            </span>
          </div>
        </div>

        {lastFeed.entry && (
          <div className="reminder-bar-wrap reminder-card">
            <div className="reminder-bar-meta">
              <span className="reminder-label-text">
                <Clock size={13} />
                <span>
                  {nextFeedText}
                  {profile.reminderMode === 'auto' ? ` • Auto (${stageGuide.shortLabel})` : ''}
                </span>
              </span>
              <span className={`reminder-pct-pill ${isDue ? 'due' : ''}`}>{reminderPercent}%</span>
            </div>
            <div className="reminder-track reminder-track-lg">
              <div
                className={`reminder-fill ${isDue ? 'due' : ''}`}
                style={{ width: `${reminderPercent}%` }}
              />
            </div>
          </div>
        )}

        <div className="stats-grid dash-stats-grid">
          <div className="stat-tile stat-tile-rich stat-nursing">
            <div className="stat-tile-head">
              <span className="stat-icon-chip chip-nursing">
                <Sparkles size={14} />
              </span>
              <span className="stat-tile-label">Feeds Today</span>
            </div>
            <div className="stat-tile-value tabular-nums">
              {today.feedCount}{' '}
              <span className="stat-tile-denom">/ {stageGuide.feedsPerDay}</span>
            </div>
            <div className="stat-tile-sub">
              {today.nursingCount} nurse • {today.bottleCount} bottle
            </div>
            <div className="tile-micro-track">
              <div
                className="tile-micro-fill fill-nursing"
                style={{ width: `${feedsGoalPct}%` }}
              />
            </div>
          </div>

          <div className="stat-tile stat-tile-rich stat-nursing-soft">
            <div className="stat-tile-head">
              <span className="stat-icon-chip chip-nursing">
                <HeartHandshake size={14} />
              </span>
              <span className="stat-tile-label">Nursing</span>
            </div>
            <div className="stat-tile-value tabular-nums">
              {formatDurationShort(today.nursingSeconds)}
            </div>
            <div className="stat-tile-sub">
              {today.nursingCount} session{today.nursingCount === 1 ? '' : 's'} today
            </div>
          </div>

          <div className="stat-tile stat-tile-rich stat-bottle">
            <div className="stat-tile-head">
              <span className="stat-icon-chip chip-bottle">
                <Milk size={14} />
              </span>
              <span className="stat-tile-label">Bottle</span>
            </div>
            <div className="stat-tile-value tabular-nums">
              {formatVolume(today.bottleMl, profile.unit)}
            </div>
            <div className="stat-tile-sub">
              Guide:{' '}
              {profile.unit === 'oz'
                ? `${suggestion.suggestedOz} oz`
                : `${suggestion.suggestedMl} ml`}
            </div>
          </div>

          <div className="stat-tile stat-tile-rich stat-care">
            <div className="stat-tile-head">
              <span className="stat-icon-chip chip-diaper">
                <Droplets size={14} />
              </span>
              <span className="stat-tile-label">Care</span>
            </div>
            <div className="stat-tile-value tabular-nums">
              {today.diaperCount} <span className="stat-tile-denom">diapers</span>
            </div>
            <div className="stat-tile-sub">
              <Moon size={11} style={{ verticalAlign: '-1px', marginRight: 3 }} />
              {formatMinutesShort(today.sleepMinutes)} sleep
            </div>
          </div>
        </div>
      </section>

      {/* Quick Log Strip */}
      {onNavigateTab && (
        <section className="quick-log-grid" aria-label="Quick log shortcuts">
          <button
            type="button"
            className="quick-log-btn quick-nursing"
            onClick={() => onNavigateTab('nursing')}
          >
            <span className="quick-log-icon chip-nursing">
              <HeartHandshake size={18} />
            </span>
            <span className="quick-log-title">Nurse</span>
            <span className="quick-log-sub">Timer &amp; side</span>
          </button>

          <button
            type="button"
            className="quick-log-btn quick-bottle"
            onClick={() => onNavigateTab('bottle')}
          >
            <span className="quick-log-icon chip-bottle">
              <Milk size={18} />
            </span>
            <span className="quick-log-title">Bottle</span>
            <span className="quick-log-sub">
              {profile.unit === 'oz'
                ? `${suggestion.suggestedOz} oz`
                : `${suggestion.suggestedMl} ml`}
            </span>
          </button>

          <button
            type="button"
            className="quick-log-btn quick-diaper"
            onClick={() => onNavigateTab('diaper')}
          >
            <span className="quick-log-icon chip-diaper">
              <Droplets size={18} />
            </span>
            <span className="quick-log-title">Diaper</span>
            <span className="quick-log-sub">{inventory.diaperCount} left</span>
          </button>

          <button
            type="button"
            className="quick-log-btn quick-sleep"
            onClick={() => onNavigateTab('sleep')}
          >
            <span className="quick-log-icon chip-sleep">
              <Moon size={18} />
            </span>
            <span className="quick-log-title">Sleep</span>
            <span className="quick-log-sub">Nap &amp; night</span>
          </button>
        </section>
      )}

      {/* Diaper & Milk Powder Stock Snapshot */}
      <section className="card stock-card" aria-label="Stock levels">
        <div className="section-header" style={{ marginBottom: 12 }}>
          <h2 className="section-title section-title-with-icon">
            <span className="section-icon-pill">
              <Package size={16} />
            </span>
            Diaper &amp; Milk Powder Stock
          </h2>
          <button type="button" className="pill-action-btn" onClick={onOpenStockSettings}>
            Manage Stock
          </button>
        </div>

        <div className="form-row-2">
          <div className={`stat-tile stock-tile ${diaperLow ? 'tile-danger' : ''}`}>
            <div className="stock-tile-top">
              <span className="stat-icon-chip chip-diaper">
                <Droplets size={14} />
              </span>
              <span className="stat-tile-label">Diapers Left</span>
              {diaperLow && <span className="stock-status-badge low">Low</span>}
            </div>
            <div className="stat-tile-value tabular-nums">
              {inventory.diaperCount} <span className="stat-tile-denom">pcs</span>
            </div>
            <div className="stock-meter-track">
              <div
                className={`stock-meter-fill ${diaperLow ? 'low' : 'healthy-diaper'}`}
                style={{ width: `${diaperMeterPct}%` }}
              />
            </div>
            <div className="stat-tile-sub">
              {diaperLow
                ? `Low stock (≤ ${inventory.diaperLowThreshold}) — buy diapers!`
                : `Alert when ≤ ${inventory.diaperLowThreshold} left`}
            </div>
          </div>

          <div className={`stat-tile stock-tile ${formulaLow ? 'tile-danger' : ''}`}>
            <div className="stock-tile-top">
              <span className="stat-icon-chip chip-bottle">
                <Milk size={14} />
              </span>
              <span className="stat-tile-label">Milk Powder Left</span>
              {formulaLow && <span className="stock-status-badge low">Low</span>}
            </div>
            <div className="stat-tile-value tabular-nums">
              {inventory.formulaTinGrams > 0 ? `${formulaPct}%` : 'Not set'}
            </div>
            <div className="stock-meter-track">
              <div
                className={`stock-meter-fill ${formulaLow ? 'low' : 'healthy-bottle'}`}
                style={{ width: `${formulaMeterPct}%` }}
              />
            </div>
            <div className="stat-tile-sub">
              {inventory.formulaTinGrams > 0
                ? `${Math.round(inventory.formulaRemainingGrams)} g / ${inventory.formulaTinGrams} g`
                : 'Tap Manage Stock to add tin'}
            </div>
          </div>
        </div>
      </section>

      {/* Vaccination Schedule Snapshot */}
      {onOpenVaccines && (
        <section className="card vax-home-card" aria-label="Vaccination schedule">
          <div className="section-header" style={{ marginBottom: 10 }}>
            <h2 className="section-title section-title-with-icon">
              <span className="section-icon-pill chip-sleep">
                <Syringe size={16} />
              </span>
              Vaccination Chart (0–16y)
            </h2>
            <button type="button" className="pill-action-btn" onClick={onOpenVaccines}>
              View Chart
            </button>
          </div>
          {nextVaccine ? (
            <div className="vax-home-row">
              <div>
                <div className="vax-next-title">
                  Next: <strong>{nextVaccine.milestone.ageLabel}</strong>{' '}
                  {nextVaccine.dueDate ? `• ${formatVaccineDate(nextVaccine.dueDate)}` : ''}
                </div>
                <div className="vax-next-sub">
                  {nextVaccine.milestone.vaccines.slice(0, 3).join(' • ')}
                  {nextVaccine.milestone.vaccines.length > 3 ? '…' : ''}
                </div>
              </div>
              <span className="vax-home-count tabular-nums">
                {vaccineDoneCount}/{vaccineItems.length}
              </span>
            </div>
          ) : (
            <div className="hero-detail">All {vaccineItems.length} vaccination milestones completed!</div>
          )}
        </section>
      )}

      {/* Unified All-in-One 7-Day Insights */}
      <section className="card insights-card" aria-label="All insights together">
        <div className="section-header" style={{ marginBottom: 14 }}>
          <h2 className="section-title section-title-with-icon">
            <span className="section-icon-pill chip-sleep">
              <TrendingUp size={16} />
            </span>
            7-Day All Insights
          </h2>
          <span className="avg-gap-pill">
            <Clock size={12} />
            Avg gap: {avgInterval ? formatMinutesShort(avgInterval) : '—'}
          </span>
        </div>

        <div className="stats-grid dash-stats-grid" style={{ marginBottom: 14 }}>
          <div className="stat-tile insight-pill-tile tone-accent">
            <div className="stat-tile-label">Avg Feeds</div>
            <div className="stat-tile-value tabular-nums">{avgFeeds}/d</div>
          </div>
          <div className="stat-tile insight-pill-tile tone-nursing">
            <div className="stat-tile-label">Avg Nursing</div>
            <div className="stat-tile-value tabular-nums">{avgNursingMin}m</div>
          </div>
          <div className="stat-tile insight-pill-tile tone-bottle">
            <div className="stat-tile-label">Avg Bottle</div>
            <div className="stat-tile-value tabular-nums">
              {formatVolume(avgBottleMl, profile.unit)}
            </div>
          </div>
          <div className="stat-tile insight-pill-tile tone-sleep">
            <div className="stat-tile-label">Avg Sleep / Diaper</div>
            <div className="stat-tile-value tabular-nums">{formatMinutesShort(avgSleepMin)}</div>
            <div className="stat-tile-sub">{avgDiapers} diapers/d</div>
          </div>
        </div>

        {/* Interactive 7-Day Graphs */}
        <InsightsGraphs trends={trends} unit={profile.unit} />

        {totalParentLogs > 0 && (
          <div className="parent-split-card">
            <div className="parent-split-head">
              <span className="parent-split-label">
                <Users size={14} />
                <span>Parent Contributions</span>
              </span>
              <span className="parent-split-counts tabular-nums">
                <strong>Husband {husbandCount}</strong> • <strong>Wife {wifeCount}</strong>
              </span>
            </div>
            <div className="parent-split-track" aria-hidden="true">
              <div className="parent-split-husband" style={{ width: `${husbandPct}%` }} />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
