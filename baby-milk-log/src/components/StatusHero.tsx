import { Clock, Droplets, HeartHandshake, Milk, Moon } from 'lucide-react';
import type { BabyProfile, LogEntry } from '../types';
import {
  formatDurationShort,
  formatMinutesShort,
  formatTime,
  formatTimeAgo,
  formatVolume,
  getLocalDateKey,
} from '../utils/format';
import { getPersonalizedFormulaSuggestion } from '../utils/formulaGuide';
import { getLastFeedInfo, getSummaryForDate } from '../utils/stats';

interface StatusHeroProps {
  entries: LogEntry[];
  profile: BabyProfile;
  nowMs: number;
}

export function StatusHero({ entries, profile, nowMs }: StatusHeroProps) {
  const todayKey = getLocalDateKey(new Date(nowMs).toISOString());
  const today = getSummaryForDate(entries, todayKey);
  const lastFeed = getLastFeedInfo(entries);
  const suggestion = getPersonalizedFormulaSuggestion(profile, new Date(nowMs));
  const stageGuide = suggestion.stageGuide;

  let lastFeedSummary = 'No feeds logged yet';
  let reminderPercent = 0;
  let isDue = false;

  if (lastFeed.entry) {
    const elapsedMs = Math.max(0, nowMs - new Date(lastFeed.entry.timestamp).getTime());
    const targetMs = Math.max(1, profile.reminderHours) * 3600 * 1000;
    reminderPercent = Math.min(100, Math.round((elapsedMs / targetMs) * 100));
    isDue = elapsedMs >= targetMs;

    if (lastFeed.entry.type === 'nursing') {
      const totalSec = lastFeed.entry.leftSeconds + lastFeed.entry.rightSeconds;
      lastFeedSummary = `Nursing (${formatDurationShort(totalSec)}, ended ${lastFeed.entry.lastSide}) at ${formatTime(lastFeed.entry.timestamp)}`;
    } else {
      const kind = lastFeed.entry.milkType === 'breast_milk' ? 'Breast milk' : 'Formula';
      lastFeedSummary = `${kind} bottle (${formatVolume(lastFeed.entry.amountMl, profile.unit)}) at ${formatTime(lastFeed.entry.timestamp)}`;
    }
  }

  return (
    <section className="card hero-card" aria-label="Today summary">
      <div className="hero-top">
        <div>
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
              {isDue
                ? `Past ${profile.reminderHours}h feeding goal`
                : `Feeding interval (${profile.reminderHours}h goal)`}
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
          <div className="stat-tile-sub">{today.nursingCount} session{today.nursingCount === 1 ? '' : 's'}</div>
        </div>

        <div className="stat-tile">
          <div className="stat-tile-label">
            <Milk size={13} color="var(--bottle)" /> Bottle
          </div>
          <div className="stat-tile-value">{formatVolume(today.bottleMl, profile.unit)}</div>
          <div className="stat-tile-sub">
            {today.bottleCount} bottle{today.bottleCount === 1 ? '' : 's'} • Guide:{' '}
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
            {today.diaperCount} <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>diapers</span>
          </div>
          <div className="stat-tile-sub">
            <Moon size={11} style={{ verticalAlign: '-1px', marginRight: 3 }} />
            {formatMinutesShort(today.sleepMinutes)} sleep
          </div>
        </div>
      </div>
    </section>
  );
}
