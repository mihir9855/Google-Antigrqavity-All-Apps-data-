import { useId, useState } from 'react';
import { Droplets, HeartHandshake, Milk, Moon, Sparkles } from 'lucide-react';
import type { DayTrendPoint } from '../utils/stats';
import { formatMinutesShort, formatVolume, mlToOz } from '../utils/format';

type GraphMetric = 'all' | 'feeds' | 'nursing' | 'bottle' | 'diapers' | 'sleep';

interface InsightsGraphsProps {
  trends: DayTrendPoint[];
  unit: 'ml' | 'oz';
}

interface SeriesConfig {
  key: Exclude<GraphMetric, 'all'>;
  label: string;
  color: string;
  getValue: (d: DayTrendPoint) => number;
  formatValue: (v: number) => string;
}

function buildSmoothAreaPath(
  points: { x: number; y: number }[],
  baselineY: number
): { linePath: string; areaPath: string } {
  if (points.length === 0) {
    return { linePath: '', areaPath: '' };
  }
  if (points.length === 1) {
    const p = points[0];
    return {
      linePath: `M ${p.x} ${p.y}`,
      areaPath: `M ${p.x} ${baselineY} L ${p.x} ${p.y} L ${p.x} ${baselineY} Z`,
    };
  }

  let line = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const curr = points[i];
    const next = points[i + 1];
    const ctrlX = ((curr.x + next.x) / 2).toFixed(1);
    line += ` C ${ctrlX} ${curr.y.toFixed(1)}, ${ctrlX} ${next.y.toFixed(1)}, ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
  }

  const last = points[points.length - 1];
  const first = points[0];
  const area = `${line} L ${last.x.toFixed(1)} ${baselineY} L ${first.x.toFixed(1)} ${baselineY} Z`;
  return { linePath: line, areaPath: area };
}

function SparkCard({
  title,
  color,
  icon,
  totalLabel,
  peakLabel,
  values,
  labels,
}: {
  title: string;
  color: string;
  icon: React.ReactNode;
  totalLabel: string;
  peakLabel: string;
  values: number[];
  labels: string[];
}) {
  const gradId = useId();
  const width = 180;
  const height = 56;
  const padX = 10;
  const padTop = 10;
  const baseline = 48;
  const maxVal = Math.max(1, ...values);

  const pts = values.map((v, idx) => {
    const x =
      values.length > 1
        ? padX + (idx / (values.length - 1)) * (width - padX * 2)
        : width / 2;
    const y = baseline - (v / maxVal) * (baseline - padTop);
    return { x, y, v, label: labels[idx] };
  });

  const { linePath, areaPath } = buildSmoothAreaPath(pts, baseline);

  return (
    <div className="spark-card">
      <div className="spark-card-head">
        <span className="spark-card-title">
          <span className="spark-dot" style={{ backgroundColor: color }} />
          {icon}
          <span>{title}</span>
        </span>
        <span className="spark-total tabular-nums" style={{ color }}>
          {totalLabel}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="spark-svg"
        role="img"
        aria-label={`${title} 7-day trend`}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.32" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <line
          x1={padX}
          y1={baseline}
          x2={width - padX}
          y2={baseline}
          stroke="var(--border)"
          strokeWidth="1"
        />
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {pts.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={p.v > 0 ? 3.2 : 2}
            fill={p.v > 0 ? color : 'var(--surface)'}
            stroke={color}
            strokeWidth="1.5"
          />
        ))}
      </svg>

      <div className="spark-card-foot">
        <span>7d total</span>
        <span>Peak: {peakLabel}</span>
      </div>
    </div>
  );
}

export function InsightsGraphs({ trends, unit }: InsightsGraphsProps) {
  const [metric, setMetric] = useState<GraphMetric>('all');
  const [selectedIdx, setSelectedIdx] = useState<number>(Math.max(0, trends.length - 1));
  const areaGradId = useId();

  const safeIdx = Math.min(selectedIdx, Math.max(0, trends.length - 1));
  const activeDay = trends[safeIdx];

  const seriesMap: Record<Exclude<GraphMetric, 'all'>, SeriesConfig> = {
    feeds: {
      key: 'feeds',
      label: 'Feeds',
      color: 'var(--accent)',
      getValue: (d) => d.feedCount,
      formatValue: (v) => `${v}`,
    },
    nursing: {
      key: 'nursing',
      label: 'Nursing',
      color: 'var(--nursing)',
      getValue: (d) => d.nursingMinutes,
      formatValue: (v) => `${v}m`,
    },
    bottle: {
      key: 'bottle',
      label: 'Bottle',
      color: 'var(--bottle)',
      getValue: (d) => d.bottleMl,
      formatValue: (v) => (unit === 'oz' ? `${mlToOz(v)}oz` : `${Math.round(v)}ml`),
    },
    diapers: {
      key: 'diapers',
      label: 'Diapers',
      color: 'var(--diaper)',
      getValue: (d) => d.diaperCount,
      formatValue: (v) => `${v}`,
    },
    sleep: {
      key: 'sleep',
      label: 'Sleep',
      color: 'var(--sleep)',
      getValue: (d) => d.sleepMinutes,
      formatValue: (v) => formatMinutesShort(v),
    },
  };

  const maxNursing = Math.max(1, ...trends.map((t) => t.nursingMinutes));
  const maxBottle = Math.max(1, ...trends.map((t) => t.bottleMl));
  const maxDiapers = Math.max(1, ...trends.map((t) => t.diaperCount));
  const maxSleep = Math.max(1, ...trends.map((t) => t.sleepMinutes));

  const totalNursing = trends.reduce((a, d) => a + d.nursingMinutes, 0);
  const totalBottle = trends.reduce((a, d) => a + d.bottleMl, 0);
  const totalDiapers = trends.reduce((a, d) => a + d.diaperCount, 0);
  const totalSleep = trends.reduce((a, d) => a + d.sleepMinutes, 0);

  const dayLabels = trends.map((d) =>
    d.shortLabel === 'Today' ? 'Today' : d.shortLabel.slice(0, 3)
  );

  const renderSingleMetricChart = (cfg: SeriesConfig) => {
    const svgW = 340;
    const svgH = 152;
    const padX = 24;
    const padTop = 26;
    const baseline = 122;
    const values = trends.map(cfg.getValue);
    const maxVal = Math.max(1, ...values);

    const pts = trends.map((d, i) => {
      const x =
        trends.length > 1
          ? padX + (i / (trends.length - 1)) * (svgW - padX * 2)
          : svgW / 2;
      const v = cfg.getValue(d);
      const y = baseline - (v / maxVal) * (baseline - padTop);
      return { x, y, v, day: dayLabels[i] };
    });

    const { linePath, areaPath } = buildSmoothAreaPath(pts, baseline);

    return (
      <div className="graph-stage">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="main-graph-svg"
          role="img"
          aria-label={`${cfg.label} 7-day graph`}
        >
          <defs>
            <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={cfg.color} stopOpacity="0.34" />
              <stop offset="100%" stopColor={cfg.color} stopOpacity="0.03" />
            </linearGradient>
          </defs>

          {[0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = baseline - ratio * (baseline - padTop);
            return (
              <line
                key={ratio}
                x1={padX}
                y1={y}
                x2={svgW - padX}
                y2={y}
                stroke="var(--border)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
            );
          })}
          <line
            x1={padX}
            y1={baseline}
            x2={svgW - padX}
            y2={baseline}
            stroke="var(--border)"
            strokeWidth="1.2"
          />

          <path d={areaPath} fill={`url(#${areaGradId})`} />
          <path
            d={linePath}
            fill="none"
            stroke={cfg.color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {pts.map((p, i) => {
            const isSelected = i === safeIdx;
            return (
              <g
                key={i}
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedIdx(i)}
                onMouseEnter={() => setSelectedIdx(i)}
              >
                {isSelected && (
                  <line
                    x1={p.x}
                    y1={padTop - 6}
                    x2={p.x}
                    y2={baseline}
                    stroke={cfg.color}
                    strokeOpacity="0.35"
                    strokeDasharray="3 3"
                    strokeWidth="1.5"
                  />
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isSelected ? 5.5 : 4}
                  fill={isSelected ? cfg.color : 'var(--surface)'}
                  stroke={cfg.color}
                  strokeWidth="2.4"
                />
                <text
                  x={p.x}
                  y={Math.max(13, p.y - 9)}
                  textAnchor="middle"
                  className="graph-svg-val"
                  fill={isSelected ? 'var(--text)' : 'var(--text-muted)'}
                >
                  {cfg.formatValue(p.v)}
                </text>
                <text
                  x={p.x}
                  y={142}
                  textAnchor="middle"
                  className="graph-svg-day"
                  fill={isSelected ? cfg.color : 'var(--text-soft)'}
                  fontWeight={isSelected ? '800' : '700'}
                >
                  {p.day}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  };

  return (
    <div className="insights-graphs-wrap">
      {/* Metric Switcher */}
      <div className="graph-filter-row" role="tablist" aria-label="Graph metric selector">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'feeds', label: 'Feeds' },
            { id: 'nursing', label: 'Nursing' },
            { id: 'bottle', label: 'Bottle' },
            { id: 'diapers', label: 'Diapers' },
            { id: 'sleep', label: 'Sleep' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={metric === tab.id}
            className={`graph-filter-pill ${metric === tab.id ? 'active' : ''}`}
            onClick={() => setMetric(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Selected Day Live Breakdown Pill */}
      {activeDay && (
        <div className="graph-day-inspector">
          <span className="inspector-day-badge">
            {activeDay.shortLabel === 'Today' ? 'Today' : activeDay.shortLabel}
          </span>
          <div className="inspector-metrics tabular-nums">
            <span className="ins-chip ins-accent">
              <Sparkles size={11} /> {activeDay.feedCount} feeds
            </span>
            <span className="ins-chip ins-nursing">
              <HeartHandshake size={11} /> {activeDay.nursingMinutes}m
            </span>
            <span className="ins-chip ins-bottle">
              <Milk size={11} /> {formatVolume(activeDay.bottleMl, unit)}
            </span>
            <span className="ins-chip ins-diaper">
              <Droplets size={11} /> {activeDay.diaperCount}
            </span>
            <span className="ins-chip ins-sleep">
              <Moon size={11} /> {formatMinutesShort(activeDay.sleepMinutes)}
            </span>
          </div>
        </div>
      )}

      {/* Main Graph: Grouped Multi-Metric Chart ('all') OR Smooth SVG Area Chart */}
      {metric === 'all' ? (
        <div className="graph-stage">
          <div className="graph-legend">
            <span>
              <i style={{ background: 'var(--nursing)' }} /> Nursing
            </span>
            <span>
              <i style={{ background: 'var(--bottle)' }} /> Bottle
            </span>
            <span>
              <i style={{ background: 'var(--diaper)' }} /> Diapers
            </span>
            <span>
              <i style={{ background: 'var(--sleep)' }} /> Sleep
            </span>
          </div>

          <div className="grouped-bars-grid" aria-label="7-day multi-metric activity graph">
            {trends.map((d, idx) => {
              const isSelected = idx === safeIdx;
              const isToday = d.shortLabel === 'Today';
              const hNurse =
                d.nursingMinutes > 0
                  ? Math.max(12, Math.round((d.nursingMinutes / maxNursing) * 100))
                  : 5;
              const hBottle =
                d.bottleMl > 0 ? Math.max(12, Math.round((d.bottleMl / maxBottle) * 100)) : 5;
              const hDiaper =
                d.diaperCount > 0
                  ? Math.max(12, Math.round((d.diaperCount / maxDiapers) * 100))
                  : 5;
              const hSleep =
                d.sleepMinutes > 0
                  ? Math.max(12, Math.round((d.sleepMinutes / maxSleep) * 100))
                  : 5;

              return (
                <button
                  key={d.dateKey}
                  type="button"
                  className={`grouped-day-col ${isSelected ? 'selected' : ''} ${isToday ? 'is-today' : ''}`}
                  onClick={() => setSelectedIdx(idx)}
                  onMouseEnter={() => setSelectedIdx(idx)}
                >
                  <span className="grouped-feeds-tag tabular-nums">{d.feedCount}f</span>
                  <div className="grouped-bars-pair">
                    <span
                      className={`g-bar ${d.nursingMinutes === 0 ? 'empty' : ''}`}
                      style={{ height: `${hNurse}%`, backgroundColor: 'var(--nursing)' }}
                    />
                    <span
                      className={`g-bar ${d.bottleMl === 0 ? 'empty' : ''}`}
                      style={{ height: `${hBottle}%`, backgroundColor: 'var(--bottle)' }}
                    />
                    <span
                      className={`g-bar ${d.diaperCount === 0 ? 'empty' : ''}`}
                      style={{ height: `${hDiaper}%`, backgroundColor: 'var(--diaper)' }}
                    />
                    <span
                      className={`g-bar ${d.sleepMinutes === 0 ? 'empty' : ''}`}
                      style={{ height: `${hSleep}%`, backgroundColor: 'var(--sleep)' }}
                    />
                  </div>
                  <span className="grouped-day-lbl">{dayLabels[idx]}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        renderSingleMetricChart(seriesMap[metric])
      )}

      {/* 4 Mini Sparkline Area Graphs for Individual Care Metrics */}
      <div className="spark-grid">
        <SparkCard
          title="Nursing"
          color="var(--nursing)"
          icon={<HeartHandshake size={13} color="var(--nursing)" />}
          totalLabel={`${totalNursing}m`}
          peakLabel={`${Math.max(0, ...trends.map((d) => d.nursingMinutes))}m`}
          values={trends.map((d) => d.nursingMinutes)}
          labels={dayLabels}
        />
        <SparkCard
          title="Bottle"
          color="var(--bottle)"
          icon={<Milk size={13} color="var(--bottle)" />}
          totalLabel={formatVolume(totalBottle, unit)}
          peakLabel={formatVolume(Math.max(0, ...trends.map((d) => d.bottleMl)), unit)}
          values={trends.map((d) => d.bottleMl)}
          labels={dayLabels}
        />
        <SparkCard
          title="Diapers"
          color="var(--diaper)"
          icon={<Droplets size={13} color="var(--diaper)" />}
          totalLabel={`${totalDiapers} pcs`}
          peakLabel={`${Math.max(0, ...trends.map((d) => d.diaperCount))}`}
          values={trends.map((d) => d.diaperCount)}
          labels={dayLabels}
        />
        <SparkCard
          title="Sleep"
          color="var(--sleep)"
          icon={<Moon size={13} color="var(--sleep)" />}
          totalLabel={formatMinutesShort(totalSleep)}
          peakLabel={formatMinutesShort(Math.max(0, ...trends.map((d) => d.sleepMinutes)))}
          values={trends.map((d) => d.sleepMinutes)}
          labels={dayLabels}
        />
      </div>
    </div>
  );
}
