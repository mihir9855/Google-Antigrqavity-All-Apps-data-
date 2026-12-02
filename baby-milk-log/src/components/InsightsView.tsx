import { useState } from 'react';
import type { LogEntry, VolumeUnit } from '../types';
import { formatMinutesShort, formatVolume, mlToOz } from '../utils/format';
import { getAverageFeedIntervalMinutes, getDailyTrends } from '../utils/stats';

interface InsightsViewProps {
  entries: LogEntry[];
  unit: VolumeUnit;
}

type MetricKey = 'feeds' | 'bottle' | 'nursing' | 'sleep';

export function InsightsView({ entries, unit }: InsightsViewProps) {
  const [metric, setMetric] = useState<MetricKey>('feeds');
  const trends = getDailyTrends(entries, 7);
  const avgInterval = getAverageFeedIntervalMinutes(entries);

  const avgFeeds = (
    trends.reduce((acc, d) => acc + d.feedCount, 0) / trends.length
  ).toFixed(1);
  const avgBottleMl = trends.reduce((acc, d) => acc + d.bottleMl, 0) / trends.length;
  const avgNursingMin = Math.round(
    trends.reduce((acc, d) => acc + d.nursingMinutes, 0) / trends.length
  );
  const avgSleepMin = Math.round(
    trends.reduce((acc, d) => acc + d.sleepMinutes, 0) / trends.length
  );

  const values = trends.map((d) => {
    switch (metric) {
      case 'feeds':
        return d.feedCount;
      case 'bottle':
        return unit === 'oz' ? mlToOz(d.bottleMl) : d.bottleMl;
      case 'nursing':
        return d.nursingMinutes;
      case 'sleep':
        return Math.round((d.sleepMinutes / 60) * 10) / 10;
    }
  });

  const maxVal = Math.max(1, ...values);

  const barColor =
    metric === 'bottle'
      ? 'var(--bottle)'
      : metric === 'nursing'
        ? 'var(--nursing)'
        : metric === 'sleep'
          ? 'var(--sleep)'
          : 'var(--accent)';

  const unitSuffix =
    metric === 'bottle'
      ? unit
      : metric === 'nursing'
        ? 'm'
        : metric === 'sleep'
          ? 'h'
          : '';

  return (
    <div className="card">
      <div className="section-header">
        <h2 className="section-title">7-Day Insights</h2>
        <span className="hero-detail">
          Avg feed gap: {avgInterval ? formatMinutesShort(avgInterval) : '—'}
        </span>
      </div>

      <div className="stats-grid" style={{ marginBottom: 14 }}>
        <div className="stat-tile">
          <div className="stat-tile-label">Avg Feeds/Day</div>
          <div className="stat-tile-value">{avgFeeds}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-label">Avg Nursing</div>
          <div className="stat-tile-value">{avgNursingMin}m</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-label">Avg Bottle</div>
          <div className="stat-tile-value">{formatVolume(avgBottleMl, unit)}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-label">Avg Sleep</div>
          <div className="stat-tile-value">{formatMinutesShort(avgSleepMin)}</div>
        </div>
      </div>

      <div className="filter-row">
        <button
          type="button"
          className={`chip ${metric === 'feeds' ? 'selected' : ''}`}
          onClick={() => setMetric('feeds')}
        >
          Feeds / Day
        </button>
        <button
          type="button"
          className={`chip ${metric === 'bottle' ? 'selected' : ''}`}
          onClick={() => setMetric('bottle')}
        >
          Bottle ({unit})
        </button>
        <button
          type="button"
          className={`chip ${metric === 'nursing' ? 'selected' : ''}`}
          onClick={() => setMetric('nursing')}
        >
          Nursing (min)
        </button>
        <button
          type="button"
          className={`chip ${metric === 'sleep' ? 'selected-sleep' : ''}`}
          onClick={() => setMetric('sleep')}
        >
          Sleep (hrs)
        </button>
      </div>

      <div className="chart-wrap">
        <div className="bar-chart" role="img" aria-label="7-day trend bar chart">
          {trends.map((point, idx) => {
            const val = values[idx];
            const pct = Math.round((val / maxVal) * 100);
            return (
              <div key={point.dateKey} className="bar-col">
                <span className="bar-value">
                  {val}
                  {unitSuffix}
                </span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      height: `${Math.max(4, pct)}%`,
                      backgroundColor: barColor,
                      opacity: val === 0 ? 0.2 : 0.9,
                    }}
                  />
                </div>
                <span className="bar-label">{point.shortLabel}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
