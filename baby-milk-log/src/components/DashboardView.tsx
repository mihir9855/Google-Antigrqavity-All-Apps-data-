import {
  AlertTriangle,
  Clock,
  Droplets,
  HeartHandshake,
  Milk,
  Moon,
  Package,
  Users,
} from 'lucide-react';
import type { BabyProfile, InventoryState, LogEntry } from '../types';
import {
  formatDurationShort,
  formatMinutesShort,
  formatTime,
  formatTimeAgo,
  formatVolume,
  getLocalDateKey,
  mlToOz,
} from '../utils/format';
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

interface DashboardViewProps {
  entries: LogEntry[];
  profile: BabyProfile;
  inventory: InventoryState;
  nowMs: number;
  onOpenStockSettings: () => void;
}

export function DashboardView({
  entries,
  profile,
  inventory,
  nowMs,
  onOpenStockSettings,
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

  let lastFeedSummary = 'No feeds logged yet';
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

  const maxFeeds = Math.max(1, ...trends.map((t) => t.feedCount));
  const maxNursing = Math.max(1, ...trends.map((t) => t.nursingMinutes));
  const maxBottle = Math.max(1, ...trends.map((t) => t.bottleMl));
  const maxSleep = Math.max(1, ...trends.map((t) => t.sleepMinutes));

  return (
    <div className="form-stack">
      {(diaperLow || formulaLow) && (
        <div className="form-stack" style={{ gap: 8 }}>
          {diaperLow && (
            <button
              type="button"
              className="alert-banner danger"
              onClick={onOpenStockSettings}
            >
              <AlertTriangle size={18} />
              <span>
                <strong>Buy Diapers Soon:</strong> Only {inventory.diaperCount} left in stock
                (alert at ≤ {inventory.diaperLowThreshold}). Tap to restock.
              </span>
            </button>
          )}
          {formulaLow && (
            <button
              type="button"
              className="alert-banner danger"
              onClick={onOpenStockSettings}
            >
              <AlertTriangle size={18} />
              <span>
                <strong>Buy Milk Powder Soon:</strong> Only {formulaPct}% (
                {Math.round(inventory.formulaRemainingGrams)} g) left. Tap to restock.
              </span>
            </button>
          )}
        </div>
      )}

      {/* Today Status + Age-Based Feed Reminder */}
      <section className="card hero-card" aria-label="Today summary">
        <div className="hero-top">
          <div style={{ minWidth: 0 }}>
            <div className="hero-label">Last Feed</div>
            <div className="hero-time">
              {lastFeed.entry ? formatTimeAgo(lastFeed.entry.timestamp, nowMs) : 'Ready to start'}
            </div>
            <div className="hero-detail">{lastFeedSummary}</div>
          </div>

          <div className="side-pill" title="Suggested starting side for next nursing session">
            <HeartHandshake size={15} />
            <span>
              Next side: <strong>{lastFeed.suggestedNextSide === 'left' ? 'Left' : 'Right'}</strong>
            </span>
          </div>
        </div>

        {lastFeed.entry && (
          <div className="reminder-bar-wrap">
            <div className="reminder-bar-meta">
              <span>
                <Clock size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                {nextFeedText}
                {profile.reminderMode === 'auto' ? ` • Auto (${stageGuide.shortLabel})` : ''}
              </span>
              <span>{reminderPercent}%</span>
            </div>
            <div className="reminder-track">
              <div
                className={`reminder-fill ${isDue ? 'due' : ''}`}
                style={{ width: `${reminderPercent}%` }}
              />
            </div>
          </div>
        )}

        <div className="stats-grid">
          <div className="stat-tile">
            <div className="stat-tile-label">
              <Milk size={13} color="var(--nursing)" /> Feeds Today
            </div>
            <div className="stat-tile-value">
              {today.feedCount}{' '}
              <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                / {stageGuide.feedsPerDay}
              </span>
            </div>
            <div className="stat-tile-sub">
              {today.nursingCount} nurse • {today.bottleCount} bottle
            </div>
          </div>

          <div className="stat-tile">
            <div className="stat-tile-label">
              <HeartHandshake size={13} color="var(--nursing)" /> Nursing
            </div>
            <div className="stat-tile-value">{formatDurationShort(today.nursingSeconds)}</div>
            <div className="stat-tile-sub">
              {today.nursingCount} session{today.nursingCount === 1 ? '' : 's'}
            </div>
          </div>

          <div className="stat-tile">
            <div className="stat-tile-label">
              <Milk size={13} color="var(--bottle)" /> Bottle
            </div>
            <div className="stat-tile-value">{formatVolume(today.bottleMl, profile.unit)}</div>
            <div className="stat-tile-sub">
              Guide:{' '}
              {profile.unit === 'oz'
                ? `${suggestion.suggestedOz} oz`
                : `${suggestion.suggestedMl} ml`}
            </div>
          </div>

          <div className="stat-tile">
            <div className="stat-tile-label">
              <Droplets size={13} color="var(--diaper)" /> Care
            </div>
            <div className="stat-tile-value">
              {today.diaperCount}{' '}
              <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>diapers</span>
            </div>
            <div className="stat-tile-sub">
              <Moon size={11} style={{ verticalAlign: '-1px', marginRight: 3 }} />
              {formatMinutesShort(today.sleepMinutes)} sleep
            </div>
          </div>
        </div>
      </section>

      {/* Diaper & Milk Powder Stock Snapshot */}
      <section className="card" aria-label="Stock levels">
        <div className="section-header" style={{ marginBottom: 10 }}>
          <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Package size={18} />
            Diaper &amp; Milk Powder Stock
          </h2>
          <button type="button" className="text-link-btn" onClick={onOpenStockSettings}>
            Manage Stock
          </button>
        </div>

        <div className="form-row-2">
          <div className={`stat-tile ${diaperLow ? 'tile-danger' : ''}`}>
            <div className="stat-tile-label">
              <Droplets size={13} color="var(--diaper)" /> Diapers Left
            </div>
            <div className="stat-tile-value">
              {inventory.diaperCount}{' '}
              <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>pcs</span>
            </div>
            <div className="stat-tile-sub">
              {diaperLow
                ? `Low stock (≤ ${inventory.diaperLowThreshold}) — buy diapers!`
                : `Alert when ≤ ${inventory.diaperLowThreshold} left`}
            </div>
          </div>

          <div className={`stat-tile ${formulaLow ? 'tile-danger' : ''}`}>
            <div className="stat-tile-label">
              <Milk size={13} color="var(--bottle)" /> Milk Powder Left
            </div>
            <div className="stat-tile-value">
              {inventory.formulaTinGrams > 0 ? `${formulaPct}%` : 'Not set'}
            </div>
            <div className="stat-tile-sub">
              {inventory.formulaTinGrams > 0
                ? `${Math.round(inventory.formulaRemainingGrams)} g / ${inventory.formulaTinGrams} g`
                : 'Tap Manage Stock to add tin'}
            </div>
          </div>
        </div>
      </section>

      {/* Unified All-in-One 7-Day Insights */}
      <section className="card" aria-label="All insights together">
        <div className="section-header">
          <h2 className="section-title">7-Day All Insights</h2>
          <span className="hero-detail">
            Avg gap: {avgInterval ? formatMinutesShort(avgInterval) : '—'}
          </span>
        </div>

        <div className="stats-grid" style={{ marginBottom: 12 }}>
          <div className="stat-tile">
            <div className="stat-tile-label">Avg Feeds</div>
            <div className="stat-tile-value">{avgFeeds}/d</div>
          </div>
          <div className="stat-tile">
            <div className="stat-tile-label">Avg Nursing</div>
            <div className="stat-tile-value">{avgNursingMin}m</div>
          </div>
          <div className="stat-tile">
            <div className="stat-tile-label">Avg Bottle</div>
            <div className="stat-tile-value">{formatVolume(avgBottleMl, profile.unit)}</div>
          </div>
          <div className="stat-tile">
            <div className="stat-tile-label">Avg Sleep / Diaper</div>
            <div className="stat-tile-value">{formatMinutesShort(avgSleepMin)}</div>
            <div className="stat-tile-sub">{avgDiapers} diapers/d</div>
          </div>
        </div>

        <div className="guide-table-wrap" style={{ marginTop: 0 }}>
          <table className="guide-table" aria-label="7-day combined baby activity table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Feeds</th>
                <th>Nursing</th>
                <th>Bottle</th>
                <th>Diapers</th>
                <th>Sleep</th>
              </tr>
            </thead>
            <tbody>
              {trends.map((d) => (
                <tr key={d.dateKey} className={d.shortLabel === 'Today' ? 'current-stage' : undefined}>
                  <td>{d.shortLabel}</td>
                  <td>
                    <div className="mini-bar-cell">
                      <span>{d.feedCount}</span>
                      <div className="mini-bar-track">
                        <div
                          className="mini-bar-fill"
                          style={{
                            width: `${Math.round((d.feedCount / maxFeeds) * 100)}%`,
                            backgroundColor: 'var(--accent)',
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="mini-bar-cell">
                      <span>{d.nursingMinutes}m</span>
                      <div className="mini-bar-track">
                        <div
                          className="mini-bar-fill"
                          style={{
                            width: `${Math.round((d.nursingMinutes / maxNursing) * 100)}%`,
                            backgroundColor: 'var(--nursing)',
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="mini-bar-cell">
                      <span>
                        {profile.unit === 'oz' ? `${mlToOz(d.bottleMl)}oz` : `${d.bottleMl}ml`}
                      </span>
                      <div className="mini-bar-track">
                        <div
                          className="mini-bar-fill"
                          style={{
                            width: `${Math.round((d.bottleMl / maxBottle) * 100)}%`,
                            backgroundColor: 'var(--bottle)',
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  <td>{d.diaperCount}</td>
                  <td>
                    <div className="mini-bar-cell">
                      <span>{formatMinutesShort(d.sleepMinutes)}</span>
                      <div className="mini-bar-track">
                        <div
                          className="mini-bar-fill"
                          style={{
                            width: `${Math.round((d.sleepMinutes / maxSleep) * 100)}%`,
                            backgroundColor: 'var(--sleep)',
                          }}
                        />
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {(husbandCount > 0 || wifeCount > 0) && (
          <div
            className="hero-detail"
            style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <Users size={14} />
            <span>
              Logs by parent: <strong>Husband {husbandCount}</strong> •{' '}
              <strong>Wife {wifeCount}</strong>
            </span>
          </div>
        )}
      </section>
    </div>
  );
}
