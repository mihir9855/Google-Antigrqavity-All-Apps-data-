import { describe, expect, it } from 'vitest';
import type { BabyProfile, LogEntry } from '../types';
import { createJsonBackup, entriesToCsv, parseJsonBackup } from './export';
import {
  buildInviteCode,
  deriveRoomKey,
  mergeEntries,
  normalizeDatabaseUrl,
  parseInviteCode,
} from './firebaseSync';
import { parseReleaseUpdateInfo } from './updateCheck';
import {
  computeSleepRange,
  formatBabyAge,
  formatTimeAgo,
  formatTimerClock,
  formatVolume,
  getLocalDateKey,
  mlToOz,
  ozToMl,
} from './format';
import {
  calculateScoopsFromMl,
  calculateScoopsFromOz,
  getFormulaStageGuide,
  getPersonalizedFormulaSuggestion,
  inferStageFromBirthDate,
  NAN_PRO_1_CHART,
} from './formulaGuide';
import {
  getAverageFeedIntervalMinutes,
  getDailyTrends,
  getLastFeedInfo,
  getSummaryForDate,
} from './stats';

const sampleProfile: BabyProfile = {
  name: 'Mia',
  gender: 'girl',
  birthDate: '2026-10-01',
  weightKg: '',
  ageStage: 'month_2',
  unit: 'ml',
  reminderHours: 3,
  nightMode: false,
};

describe('format utilities', () => {
  it('converts ml and oz accurately', () => {
    expect(mlToOz(120)).toBe(4.1);
    expect(ozToMl(4)).toBe(118);
    expect(formatVolume(120, 'ml')).toBe('120 ml');
    expect(formatVolume(120, 'oz')).toBe('4.1 oz');
  });

  it('formats timer clocks and elapsed time', () => {
    expect(formatTimerClock(65)).toBe('01:05');
    expect(formatTimerClock(3665)).toBe('1:01:05');
    const now = new Date('2026-11-29T12:00:00.000Z').getTime();
    expect(formatTimeAgo('2026-11-29T11:45:00.000Z', now)).toBe('15m ago');
    expect(formatTimeAgo('2026-11-29T09:30:00.000Z', now)).toBe('2h 30m ago');
  });

  it('formats baby age with both weeks and months', () => {
    const dec1 = new Date(2026, 11, 1); // Dec 1, 2026
    expect(formatBabyAge('2026-11-25', dec1)).toBe('6 days old');
    expect(formatBabyAge('2026-11-10', dec1)).toBe('3w old');
    expect(formatBabyAge('2026-10-11', dec1)).toBe('7w 2d (1m 2w) old');
    expect(formatBabyAge('2026-10-01', dec1)).toBe('8w 5d (2m) old');
    expect(formatBabyAge('2026-04-01', dec1)).toBe('8m (34w) old');
  });

  it('computes sleep range across same day and overnight', () => {
    const nap = computeSleepRange('2026-12-02', '10:20', '11:50');
    expect(nap?.durationMinutes).toBe(90);
    expect(nap?.crossedMidnight).toBe(false);

    const overnight = computeSleepRange('2026-12-01', '22:30', '06:15');
    expect(overnight?.durationMinutes).toBe(465);
    expect(overnight?.crossedMidnight).toBe(true);
    expect(overnight?.end.getDate()).toBe(2);

    expect(computeSleepRange('2026-12-02', '10:00', '10:00')).toBeNull();
  });
});

describe('stats calculations', () => {
  const entries: LogEntry[] = [
    {
      id: '1',
      type: 'nursing',
      timestamp: '2026-11-29T08:00:00.000Z',
      leftSeconds: 420,
      rightSeconds: 300,
      lastSide: 'right',
    },
    {
      id: '2',
      type: 'bottle',
      timestamp: '2026-11-29T11:00:00.000Z',
      milkType: 'breast_milk',
      amountMl: 120,
    },
    {
      id: '3',
      type: 'diaper',
      timestamp: '2026-11-29T11:15:00.000Z',
      diaperType: 'both',
    },
    {
      id: '4',
      type: 'sleep',
      timestamp: '2026-11-29T12:00:00.000Z',
      durationMinutes: 90,
    },
  ];

  it('summarizes a day accurately', () => {
    const dateKey = getLocalDateKey('2026-11-29T11:00:00.000Z');
    const summary = getSummaryForDate(entries, dateKey);
    expect(summary.feedCount).toBe(2);
    expect(summary.nursingSeconds).toBe(720);
    expect(summary.bottleMl).toBe(120);
    expect(summary.diaperCount).toBe(1);
    expect(summary.bothCount).toBe(1);
    expect(summary.sleepMinutes).toBe(90);
  });

  it('suggests the opposite side from the last nursing session', () => {
    const info = getLastFeedInfo(entries);
    expect(info.entry?.id).toBe('2');
    expect(info.lastNursingSide).toBe('right');
    expect(info.suggestedNextSide).toBe('left');
  });

  it('calculates average feeding interval and 7-day trends', () => {
    expect(getAverageFeedIntervalMinutes(entries)).toBe(180);
    const trends = getDailyTrends(entries, 7, new Date('2026-11-29T15:00:00.000Z'));
    expect(trends).toHaveLength(7);
    expect(trends[6].feedCount).toBe(2);
  });
});

describe('export and backup', () => {
  it('exports CSV with proper escaping and roundtrips JSON backup', () => {
    const entries: LogEntry[] = [
      {
        id: 'abc',
        type: 'bottle',
        timestamp: '2026-11-29T10:00:00.000Z',
        milkType: 'formula',
        amountMl: 150,
        scoops: 5,
        notes: 'Warm, "happy" baby',
      },
      {
        id: 'slp',
        type: 'sleep',
        timestamp: '2026-11-29T06:30:00.000Z',
        endTimestamp: '2026-11-29T07:45:00.000Z',
        durationMinutes: 75,
      },
    ];

    const csv = entriesToCsv(entries, sampleProfile);
    expect(csv).toContain('Formula (5 scoops)');
    expect(csv).toContain('150 ml');
    expect(csv).toContain('"Warm, ""happy"" baby"');
    expect(csv).toContain('75 min');
    expect(csv).toContain(' - ');

    const json = createJsonBackup(sampleProfile, entries);
    const restored = parseJsonBackup(json);
    expect(restored.entries).toHaveLength(2);
    expect(restored.profile?.name).toBe('Mia');
  });
});

describe('NAN PRO 1 formula guide', () => {
  it('provides accurate 2nd month feeding guidance and scoop calculation', () => {
    expect(NAN_PRO_1_CHART).toHaveLength(5);
    const month2 = getFormulaStageGuide('month_2');
    expect(month2.waterMl).toBe(150);
    expect(month2.waterOz).toBe(5);
    expect(month2.scoops).toBe(5);
    expect(month2.feedsPerDay).toBe(5);

    expect(calculateScoopsFromMl(150)).toBe(5);
    expect(calculateScoopsFromMl(180)).toBe(6);
    expect(calculateScoopsFromOz(5)).toBe(5);
  });

  it('infers feeding stage from birth date', () => {
    const now = new Date('2026-11-29T12:00:00.000Z');
    expect(inferStageFromBirthDate('2026-11-20', now)).toBe('week_1_2');
    expect(inferStageFromBirthDate('2026-11-05', now)).toBe('week_3_4');
    expect(inferStageFromBirthDate('2026-10-05', now)).toBe('month_2');
    expect(inferStageFromBirthDate('2026-08-25', now)).toBe('month_3_4');
    expect(inferStageFromBirthDate('2026-06-25', now)).toBe('month_5_6');
    expect(inferStageFromBirthDate('2026-03-01', now)).toBe('month_6_plus');
  });

  it('suggests bottle formula based on baby gender, age, and weight', () => {
    const now = new Date('2026-12-02T12:00:00.000Z');
    const ageOnly = getPersonalizedFormulaSuggestion(sampleProfile, now);
    expect(ageOnly.basis).toBe('age');
    expect(ageOnly.suggestedMl).toBe(150);
    expect(ageOnly.suggestedScoops).toBe(5);
    expect(ageOnly.profileSummary).toContain('Girl');
    expect(ageOnly.typicalWeightKg).toBe(5.1);

    const withWeight = getPersonalizedFormulaSuggestion(
      { ...sampleProfile, weightKg: '4.0' },
      now
    );
    expect(withWeight.basis).toBe('weight_and_age');
    expect(withWeight.dailyTargetMl).toBe(600);
    expect(withWeight.suggestedMl).toBe(120);
    expect(withWeight.suggestedScoops).toBe(4);
    expect(withWeight.profileSummary).toContain('4 kg');
  });
});

describe('Firebase Family Sync helpers', () => {
  it('normalizes Firebase URLs and invite codes', async () => {
    expect(normalizeDatabaseUrl('https://my-baby-default-rtdb.firebaseio.com/')).toBe(
      'https://my-baby-default-rtdb.firebaseio.com'
    );
    expect(
      normalizeDatabaseUrl(`const firebaseConfig = { databaseURL: "https://demo.firebasedatabase.app" };`)
    ).toBe('https://demo.firebasedatabase.app');

    const invite = buildInviteCode({
      enabled: true,
      databaseUrl: 'https://my-baby-default-rtdb.firebaseio.com',
      familyCode: 'mihika-home',
      pin: '2026',
    });
    const parsed = parseInviteCode(invite);
    expect(parsed?.databaseUrl).toBe('https://my-baby-default-rtdb.firebaseio.com');
    expect(parsed?.familyCode).toBe('mihika-home');
    expect(parsed?.pin).toBe('2026');

    const roomA = await deriveRoomKey('mihika-home', '2026');
    const roomB = await deriveRoomKey('MIHIKA-HOME', '2026');
    const roomWrongPin = await deriveRoomKey('mihika-home', '9999');
    expect(roomA).toBe(roomB);
    expect(roomA).not.toBe(roomWrongPin);
  });

  it('merges local and remote entries while respecting pending deletes', () => {
    const e1: LogEntry = {
      id: 'e1',
      type: 'diaper',
      timestamp: '2026-12-02T08:00:00.000Z',
      diaperType: 'wet',
    };
    const e2: LogEntry = {
      id: 'e2',
      type: 'bottle',
      timestamp: '2026-12-02T10:00:00.000Z',
      milkType: 'formula',
      amountMl: 150,
    };
    const e3: LogEntry = {
      id: 'e3',
      type: 'sleep',
      timestamp: '2026-12-02T11:00:00.000Z',
      durationMinutes: 60,
    };

    const merged = mergeEntries(
      [e1],
      { e1, e2, e3 },
      new Map(),
      new Set(['e1'])
    );
    expect(merged.map((x) => x.id)).toEqual(['e3', 'e2']);
  });
});

describe('In-app update checker', () => {
  it('detects newer APK builds from GitHub Release metadata', () => {
    const info = parseReleaseUpdateInfo(
      {
        name: 'MilkBloom v1.0.18 (Build 18)',
        body: 'Direct APK download.\n\n{"version":"1.0.18","build":18}',
        assets: [
          {
            name: 'MilkBloom.apk',
            browser_download_url: 'https://example.com/MilkBloom.apk',
          },
        ],
      },
      '1.0.15',
      15
    );
    expect(info.hasUpdate).toBe(true);
    expect(info.latestVersion).toBe('1.0.18');
    expect(info.latestBuild).toBe(18);
    expect(info.apkUrl).toBe('https://example.com/MilkBloom.apk');

    const upToDate = parseReleaseUpdateInfo(
      {
        name: 'MilkBloom v1.0.18 (Build 18)',
        body: '{"version":"1.0.18","build":18}',
      },
      '1.0.18',
      18
    );
    expect(upToDate.hasUpdate).toBe(false);
  });
});
