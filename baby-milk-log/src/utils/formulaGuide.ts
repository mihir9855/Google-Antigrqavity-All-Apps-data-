import type { BabyGender, BabyProfile, FormulaStageId } from '../types';
import { formatBabyAge, mlToOz } from './format';

export interface FormulaStageGuide {
  id: FormulaStageId;
  ageLabel: string;
  shortLabel: string;
  waterMl: number;
  waterOz: number;
  scoops: number;
  feedsPerDay: number;
  isTinStage: boolean;
}

export const NAN_PRO_1_META = {
  brandName: 'NAN PRO 1 Formula',
  scoopGrams: 4.5,
  mlPerScoop: 30,
  oneLitreNote: '1 Litre = 136 g powder + 900 ml previously boiled water',
  prepNote: 'Use previously boiled water (cooled to lukewarm) and the scoop provided inside the tin (1 level scoop per 30 ml / 1 fl. oz.).',
  olderBabyNote:
    'The NAN PRO 1 chart covers birth to 6 months. For babies 6+ months, check your Stage 2/3 formula tin or pediatrician guidance alongside solids.',
} as const;

export const NAN_PRO_1_CHART: FormulaStageGuide[] = [
  {
    id: 'week_1_2',
    ageLabel: '1st and 2nd Week',
    shortLabel: '1–2 Weeks',
    waterMl: 90,
    waterOz: 3,
    scoops: 3,
    feedsPerDay: 6,
    isTinStage: true,
  },
  {
    id: 'week_3_4',
    ageLabel: '3rd and 4th Week',
    shortLabel: '3–4 Weeks',
    waterMl: 120,
    waterOz: 4,
    scoops: 4,
    feedsPerDay: 5,
    isTinStage: true,
  },
  {
    id: 'month_2',
    ageLabel: '2nd Month',
    shortLabel: '2 Months',
    waterMl: 150,
    waterOz: 5,
    scoops: 5,
    feedsPerDay: 5,
    isTinStage: true,
  },
  {
    id: 'month_3_4',
    ageLabel: '3rd and 4th Month',
    shortLabel: '3–4 Months',
    waterMl: 180,
    waterOz: 6,
    scoops: 6,
    feedsPerDay: 5,
    isTinStage: true,
  },
  {
    id: 'month_5_6',
    ageLabel: '5th and 6th Month',
    shortLabel: '5–6 Months',
    waterMl: 210,
    waterOz: 7,
    scoops: 7,
    feedsPerDay: 5,
    isTinStage: true,
  },
];

export const ALL_AGE_STAGES: FormulaStageGuide[] = [
  ...NAN_PRO_1_CHART,
  {
    id: 'month_6_plus',
    ageLabel: '6+ Months (Stage 2 / Solids)',
    shortLabel: '6+ Months',
    waterMl: 210,
    waterOz: 7,
    scoops: 7,
    feedsPerDay: 4,
    isTinStage: false,
  },
];

export function getFormulaStageGuide(stageId: FormulaStageId): FormulaStageGuide {
  return ALL_AGE_STAGES.find((s) => s.id === stageId) ?? NAN_PRO_1_CHART[2];
}

/**
 * Computes recommended level scoops from water volume (1 scoop per 30 ml / 1 fl. oz.).
 */
export function calculateScoopsFromMl(waterMl: number): number {
  if (waterMl <= 0) return 0;
  return Math.round((waterMl / NAN_PRO_1_META.mlPerScoop) * 10) / 10;
}

export function calculateScoopsFromOz(waterOz: number): number {
  if (waterOz <= 0) return 0;
  return Math.round(waterOz * 10) / 10;
}

/**
 * Infers the matching feeding stage from a birthDate string (YYYY-MM-DD).
 */
export function inferStageFromBirthDate(birthDate: string, now = new Date()): FormulaStageId | null {
  if (!birthDate) return null;
  const [y, m, d] = birthDate.split('-').map(Number);
  if (!y || !m || !d) return null;
  const birth = new Date(y, m - 1, d);
  const diffDays = Math.floor((now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return null;
  if (diffDays <= 14) return 'week_1_2';
  if (diffDays <= 30) return 'week_3_4';
  if (diffDays <= 61) return 'month_2';
  if (diffDays <= 122) return 'month_3_4';
  if (diffDays <= 183) return 'month_5_6';
  return 'month_6_plus';
}

const TYPICAL_WEIGHT_KG: Record<FormulaStageId, { girl: number; boy: number }> = {
  week_1_2: { girl: 3.3, boy: 3.5 },
  week_3_4: { girl: 3.9, boy: 4.2 },
  month_2: { girl: 5.1, boy: 5.6 },
  month_3_4: { girl: 6.1, boy: 6.7 },
  month_5_6: { girl: 7.1, boy: 7.7 },
  month_6_plus: { girl: 7.9, boy: 8.6 },
};

export function formatGenderLabel(gender: BabyGender): string {
  if (gender === 'girl') return 'Girl';
  if (gender === 'boy') return 'Boy';
  return '';
}

/**
 * Returns recommended feeding interval (hours) based on baby's age stage.
 */
export function getRecommendedFeedIntervalHours(stageId: FormulaStageId): number {
  switch (stageId) {
    case 'week_1_2':
      return 2.5;
    case 'week_3_4':
      return 3;
    case 'month_2':
      return 3.5;
    case 'month_3_4':
      return 4;
    case 'month_5_6':
      return 4;
    case 'month_6_plus':
      return 4.5;
  }
}

export function getEffectiveReminderHours(profile: BabyProfile): number {
  if (profile.reminderMode === 'manual') {
    return profile.reminderHours;
  }
  return getRecommendedFeedIntervalHours(profile.ageStage);
}

export interface PersonalizedFormulaSuggestion {
  effectiveStageId: FormulaStageId;
  stageGuide: FormulaStageGuide;
  suggestedMl: number;
  suggestedOz: number;
  suggestedScoops: number;
  dailyTargetMl: number;
  feedsPerDay: number;
  basis: 'weight_and_age' | 'age';
  typicalWeightKg: number | null;
  profileSummary: string;
}

/**
 * Suggests per-feed water (ml/oz), scoops, and daily target based on baby's
 * age (birthDate or selected stage), gender, and optional weight (kg).
 */
export function getPersonalizedFormulaSuggestion(
  profile: BabyProfile,
  now = new Date()
): PersonalizedFormulaSuggestion {
  const effectiveStageId = profile.ageStage;
  const stageGuide = getFormulaStageGuide(effectiveStageId);

  const parsedWeight = Number(profile.weightKg);
  const hasWeight = Number.isFinite(parsedWeight) && parsedWeight >= 1.5 && parsedWeight <= 20;

  const genderLabel = formatGenderLabel(profile.gender);
  const ageLabel = formatBabyAge(profile.birthDate, now) || stageGuide.shortLabel;
  const parts: string[] = [];
  if (genderLabel) parts.push(genderLabel);
  if (ageLabel) parts.push(ageLabel);
  if (hasWeight) parts.push(`${parsedWeight} kg`);

  const typicalWeightKg =
    profile.gender === 'girl' || profile.gender === 'boy'
      ? TYPICAL_WEIGHT_KG[effectiveStageId][profile.gender]
      : null;

  if (hasWeight) {
    // Standard infant intake ~150 ml/kg/day (capped at 1000 ml/day), rounded to 15 ml (0.5 scoop) steps
    const dailyTargetMl = Math.min(1000, Math.round(parsedWeight * 150));
    const rawPerFeed = dailyTargetMl / stageGuide.feedsPerDay;
    const roundedPerFeed = Math.max(60, Math.min(240, Math.round(rawPerFeed / 15) * 15));
    const suggestedScoops = calculateScoopsFromMl(roundedPerFeed);

    return {
      effectiveStageId,
      stageGuide,
      suggestedMl: roundedPerFeed,
      suggestedOz: mlToOz(roundedPerFeed),
      suggestedScoops,
      dailyTargetMl,
      feedsPerDay: stageGuide.feedsPerDay,
      basis: 'weight_and_age',
      typicalWeightKg,
      profileSummary: parts.join(' • '),
    };
  }

  return {
    effectiveStageId,
    stageGuide,
    suggestedMl: stageGuide.waterMl,
    suggestedOz: stageGuide.waterOz,
    suggestedScoops: stageGuide.scoops,
    dailyTargetMl: stageGuide.waterMl * stageGuide.feedsPerDay,
    feedsPerDay: stageGuide.feedsPerDay,
    basis: 'age',
    typicalWeightKg,
    profileSummary: parts.join(' • '),
  };
}
