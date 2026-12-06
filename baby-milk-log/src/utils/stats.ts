import type { BottleEntry, LogEntry, NursingEntry, NursingSide } from '../types';
import { getLocalDateKey } from './format';

export interface DailySummary {
  feedCount: number;
  nursingCount: number;
  nursingSeconds: number;
  bottleCount: number;
  bottleMl: number;
  breastMilkMl: number;
  formulaMl: number;
  diaperCount: number;
  wetCount: number;
  dirtyCount: number;
  bothCount: number;
  sleepMinutes: number;
}

export function getSummaryForDate(entries: LogEntry[], dateKey: string): DailySummary {
  const summary: DailySummary = {
    feedCount: 0,
    nursingCount: 0,
    nursingSeconds: 0,
    bottleCount: 0,
    bottleMl: 0,
    breastMilkMl: 0,
    formulaMl: 0,
    diaperCount: 0,
    wetCount: 0,
    dirtyCount: 0,
    bothCount: 0,
    sleepMinutes: 0,
  };

  for (const entry of entries) {
    if (entry.deletedAt) continue;
    if (getLocalDateKey(entry.timestamp) !== dateKey) continue;

    switch (entry.type) {
      case 'nursing':
        summary.feedCount += 1;
        summary.nursingCount += 1;
        summary.nursingSeconds += entry.leftSeconds + entry.rightSeconds;
        break;
      case 'bottle':
        summary.feedCount += 1;
        summary.bottleCount += 1;
        summary.bottleMl += entry.amountMl;
        if (entry.milkType === 'breast_milk') {
          summary.breastMilkMl += entry.amountMl;
        } else {
          summary.formulaMl += entry.amountMl;
        }
        break;
      case 'diaper':
        summary.diaperCount += 1;
        if (entry.diaperType === 'wet') summary.wetCount += 1;
        else if (entry.diaperType === 'dirty') summary.dirtyCount += 1;
        else summary.bothCount += 1;
        break;
      case 'sleep':
        summary.sleepMinutes += entry.durationMinutes;
        break;
    }
  }

  return summary;
}

export interface LastFeedInfo {
  entry: NursingEntry | BottleEntry | null;
  suggestedNextSide: NursingSide;
  lastNursingSide: NursingSide | null;
}

export function getLastFeedInfo(entries: LogEntry[]): LastFeedInfo {
  const feeds = entries
    .filter(
      (e): e is NursingEntry | BottleEntry =>
        !e.deletedAt && (e.type === 'nursing' || e.type === 'bottle')
    )
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const lastNursing = feeds.find((e): e is NursingEntry => e.type === 'nursing');
  const suggestedNextSide: NursingSide =
    lastNursing && lastNursing.lastSide === 'left' ? 'right' : 'left';

  return {
    entry: feeds[0] ?? null,
    suggestedNextSide,
    lastNursingSide: lastNursing?.lastSide ?? null,
  };
}

export interface DayTrendPoint {
  dateKey: string;
  shortLabel: string;
  feedCount: number;
  nursingMinutes: number;
  bottleMl: number;
  diaperCount: number;
  sleepMinutes: number;
}

export function getDailyTrends(entries: LogEntry[], days = 7, now = new Date()): DayTrendPoint[] {
  const points: DayTrendPoint[] = [];

  for (let offset = days - 1; offset >= 0; offset--) {
    const d = new Date(now);
    d.setDate(d.getDate() - offset);
    const dateKey = getLocalDateKey(d.toISOString());
    const summary = getSummaryForDate(entries, dateKey);
    const shortLabel =
      offset === 0
        ? 'Today'
        : d.toLocaleDateString([], { weekday: 'short' });

    points.push({
      dateKey,
      shortLabel,
      feedCount: summary.feedCount,
      nursingMinutes: Math.round(summary.nursingSeconds / 60),
      bottleMl: Math.round(summary.bottleMl),
      diaperCount: summary.diaperCount,
      sleepMinutes: summary.sleepMinutes,
    });
  }

  return points;
}

export function getAverageFeedIntervalMinutes(entries: LogEntry[]): number | null {
  const feeds = entries
    .filter(
      (e): e is NursingEntry | BottleEntry =>
        !e.deletedAt && (e.type === 'nursing' || e.type === 'bottle')
    )
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  if (feeds.length < 2) return null;

  const intervals: number[] = [];
  for (let i = 1; i < feeds.length; i++) {
    const diffMin =
      (new Date(feeds[i].timestamp).getTime() - new Date(feeds[i - 1].timestamp).getTime()) / 60000;
    // Ignore unrealistically huge gaps (> 12h) from missed logging days
    if (diffMin >= 15 && diffMin <= 720) {
      intervals.push(diffMin);
    }
  }

  if (intervals.length === 0) return null;
  return Math.round(intervals.reduce((acc, v) => acc + v, 0) / intervals.length);
}
