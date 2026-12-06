import type { VaccinationMap, VaccinationRecord } from '../types';

export type VaccineTrackFilter = 'both' | 'govt' | 'iap';

export interface VaccineMilestone {
  id: string;
  ageLabel: string;
  ageSubLabel?: string;
  offsetDays?: number;
  offsetMonths?: number;
  track: 'both' | 'govt' | 'iap';
  vaccines: string[];
  govtVaccines?: string[];
  iapVaccines?: string[];
  note?: string;
}

export type VaccineStatus =
  | 'given'
  | 'due_today'
  | 'overdue'
  | 'due_soon'
  | 'upcoming'
  | 'needs_dob';

export interface VaccineMilestoneWithStatus {
  milestone: VaccineMilestone;
  dueDate: string | null; // YYYY-MM-DD
  daysUntilDue: number | null;
  status: VaccineStatus;
  record?: VaccinationRecord;
}

/**
 * Combined Indian Pediatric Vaccination Schedule matching BOTH:
 * 1. Government Mamta Card (National Health Mission / UIP)
 * 2. Private Pediatrician / IAP Chart (At Birth to 10–16 Years)
 */
export const VACCINATION_SCHEDULE: VaccineMilestone[] = [
  {
    id: 'birth',
    ageLabel: 'At Birth',
    ageSubLabel: 'જન્મ સમયે',
    offsetDays: 0,
    track: 'both',
    vaccines: ['B.C.G.', 'OPV (0) / Polio-0', 'Hepatitis - B 0'],
    govtVaccines: ['Hepatitis-B', 'Polio-0', 'B.C.G.'],
    iapVaccines: ['B.C.G.', 'OPV (0) (Oral Polio)', 'Hepatitis - B 0'],
  },
  {
    id: 'm1_5',
    ageLabel: '6 Weeks / 1.5 Months',
    ageSubLabel: '૬ અઠવાડિયા',
    offsetDays: 42,
    track: 'both',
    vaccines: [
      'Polio / OPV (1st)',
      'Pentavalent 1 (Govt) / DTwP1-DTaP1 + Hep-B1 + Hib1 (IAP)',
      'f-IPV 1 (Govt) / IPV 1 (IAP)',
      'Rotavirus 1',
      'PCV 1',
    ],
    govtVaccines: ['Polio (1st)', 'Pentavalent (1st)', 'Rota (1st)', 'f-IPV (1st)', 'PCV (1st)'],
    iapVaccines: ['DTwP1 / DTaP 1', 'IPV 1', 'Hepatitis - B 1', 'Hib 1', 'Rotavirus 1', 'PCV 1'],
  },
  {
    id: 'm2_5',
    ageLabel: '10 Weeks / 2.5 Months',
    ageSubLabel: '૧૦ અઠવાડિયા',
    offsetDays: 70,
    track: 'both',
    vaccines: [
      'Polio (2nd) (Govt)',
      'Pentavalent 2 (Govt) / DTwP2-DTaP2 + Hep-B2 + Hib2 (IAP)',
      'Rotavirus 2',
      'IPV 2 & PCV 2 (IAP)',
    ],
    govtVaccines: ['Polio (2nd)', 'Pentavalent (2nd)', 'Rota (2nd)'],
    iapVaccines: ['DTwP2 / DTaP 2', 'IPV 2', 'Hepatitis - B 2', 'Hib 2', 'Rotavirus 2', 'PCV 2'],
  },
  {
    id: 'm3_5',
    ageLabel: '14 Weeks / 3.5 Months',
    ageSubLabel: '૧૪ અઠવાડિયા',
    offsetDays: 98,
    track: 'both',
    vaccines: [
      'Polio (3rd) (Govt)',
      'Pentavalent 3 (Govt) / DTwP3-DTaP3 + Hep-B3 + Hib3 (IAP)',
      'f-IPV 2 (Govt) / IPV 3 (IAP)',
      'Rotavirus 3',
      'PCV 2 (Govt) / PCV 3 (IAP)',
    ],
    govtVaccines: ['Polio (3rd)', 'Pentavalent (3rd)', 'Rota (3rd)', 'f-IPV (2nd)', 'PCV (2nd)'],
    iapVaccines: ['DTwP3 / DTaP 3', 'IPV 3', 'Hepatitis - B 3', 'Hib 3', 'Rotavirus 3', 'PCV 3'],
  },
  {
    id: 'm6',
    ageLabel: '6 Months',
    offsetMonths: 6,
    track: 'iap',
    vaccines: ['FLU Vac. 1', 'OPV 1 (Oral Polio)'],
    iapVaccines: ['FLU Vac. 1', 'OPV 1 (Oral Polio)'],
  },
  {
    id: 'm7',
    ageLabel: '7 Months',
    offsetMonths: 7,
    track: 'iap',
    vaccines: ['FLU Vac. 2'],
    iapVaccines: ['FLU Vac. 2'],
  },
  {
    id: 'm9',
    ageLabel: '9 Months',
    ageSubLabel: '૯ માસ પૂર્ણ',
    offsetMonths: 9,
    track: 'both',
    vaccines: [
      'MR / Measles-Rubella (1st) (Govt) / MMR 1 (IAP)',
      'PCV Booster (Govt)',
      'Vitamin A (1st)',
      'OPV 2 & MENACTRA - 1st (IAP)',
    ],
    govtVaccines: ['Measles-Rubella / MR (1st)', 'PCV (Booster)', 'Vitamin A (1st)'],
    iapVaccines: ['MMR 1 (MR)', 'OPV 2', 'MENACTRA - 1st', 'Vit A (Every 6m up to 5y)'],
  },
  {
    id: 'm12',
    ageLabel: '12 Months',
    offsetMonths: 12,
    track: 'iap',
    vaccines: ['Typhoid TCV - 1', 'Hepatitis - A1'],
    iapVaccines: ['Typhoid TCV - 1', 'Hepatitis - A1'],
  },
  {
    id: 'm15',
    ageLabel: '15 Months',
    offsetMonths: 15,
    track: 'iap',
    vaccines: ['MMR 2', 'MENACTRA - 2nd', 'Varicella 1'],
    iapVaccines: ['MMR 2', 'MENACTRA - 2nd', 'Varicella 1'],
  },
  {
    id: 'm16',
    ageLabel: '16 Months',
    ageSubLabel: '૧૬ માસ પૂર્ણ',
    offsetMonths: 16,
    track: 'both',
    vaccines: [
      'Polio Booster (Govt)',
      'MR (2nd) (Govt)',
      'D.P.T. (1st Booster) (Govt)',
      'PCV Booster (IAP)',
    ],
    govtVaccines: ['Polio (Booster)', 'Measles-Rubella / MR (2nd)', 'D.P.T. (1st Booster)'],
    iapVaccines: ['PCV Booster'],
  },
  {
    id: 'm16_18',
    ageLabel: '16 to 18 Months',
    offsetMonths: 16,
    track: 'iap',
    vaccines: [
      'DTwP Booster 1 / DTaP Booster 1',
      'IPV Booster 1',
      'Hepatitis A2',
      'Hib Booster 1',
    ],
    iapVaccines: [
      'DTwP Booster 1 / DTaP Booster 1',
      'IPV Booster 1',
      'Hepatitis A2',
      'Hib Booster 1',
    ],
  },
  {
    id: 'vit_a_y2',
    ageLabel: '18 & 24 Months (2nd Year)',
    ageSubLabel: 'વિટામીન A (૨ & ૩)',
    offsetMonths: 18,
    track: 'govt',
    vaccines: ['Vitamin A (2nd Dose)', 'Vitamin A (3rd Dose) — Feb/Aug (min 4m gap)'],
    govtVaccines: ['Vitamin A (2nd Dose)', 'Vitamin A (3rd Dose)'],
  },
  {
    id: 'y2',
    ageLabel: '2 Years',
    offsetMonths: 24,
    track: 'iap',
    vaccines: ['Typhoid Booster'],
    iapVaccines: ['Typhoid Booster'],
  },
  {
    id: 'vit_a_y3_5',
    ageLabel: '3 to 5 Years (Vitamin A 4th–9th)',
    ageSubLabel: 'વિટામીન A (૪ થી ૯)',
    offsetMonths: 36,
    track: 'govt',
    vaccines: [
      'Vitamin A (4th & 5th) — 3rd Year',
      'Vitamin A (6th & 7th) — 4th Year',
      'Vitamin A (8th & 9th) — 5th Year',
    ],
    govtVaccines: [
      'Vitamin A (4th & 5th — 3rd Yr)',
      'Vitamin A (6th & 7th — 4th Yr)',
      'Vitamin A (8th & 9th — 5th Yr)',
    ],
  },
  {
    id: 'y5',
    ageLabel: '4 to 6 Years (5 Years Govt)',
    ageSubLabel: '૫ વર્ષ પૂરા',
    offsetMonths: 60,
    track: 'both',
    vaccines: [
      'D.P.T. (2nd Booster) (Govt) / DTwP-DTaP Booster 2 (IAP)',
      'IPV Booster 2 (IAP)',
      'MMR 3 (IAP)',
      'Varicella 2 (IAP)',
    ],
    govtVaccines: ['D.P.T. (2nd Booster)'],
    iapVaccines: ['DTwP Booster 2 / DTaP Booster 2', 'IPV Booster 2', 'MMR 3', 'Varicella 2'],
  },
  {
    id: 'y9_hpv',
    ageLabel: 'HPV (9–14 Years)',
    offsetMonths: 108,
    track: 'iap',
    vaccines: ['HPV 2 Dose (0, 6) for 9–14 yrs', '3 Dose (0, 1, 6) for >15 yrs'],
    iapVaccines: ['HPV 2 Dose (0, 6) for 9–14 yrs', '3 Dose (0, 1, 6) for >15 yrs'],
  },
  {
    id: 'y10',
    ageLabel: '10 Years (10–12y IAP)',
    ageSubLabel: '૧૦ વર્ષ પૂરા',
    offsetMonths: 120,
    track: 'both',
    vaccines: ['TD (Govt) / Tdap / Td (IAP)'],
    govtVaccines: ['TD (10 Years)'],
    iapVaccines: ['Tdap / Td (10 to 12 Years)'],
  },
  {
    id: 'y16',
    ageLabel: '16 Years',
    ageSubLabel: '૧૬ વર્ષ પૂરા',
    offsetMonths: 192,
    track: 'govt',
    vaccines: ['TD (16 Years) (Govt)'],
    govtVaccines: ['TD (16 Years)'],
  },
  {
    id: 'flu_annual',
    ageLabel: 'Flu Vaccine Booster',
    ageSubLabel: 'Annual',
    offsetMonths: 18,
    track: 'iap',
    vaccines: ['Flu Vaccine Booster (Yearly)'],
    iapVaccines: ['Flu Vaccine Booster (Yearly)'],
  },
];

function parseYmd(ymd: string): { year: number; month: number; day: number } | null {
  const m = ymd.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

function formatYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatVaccineDate(ymd: string | null | undefined): string {
  if (!ymd) return 'Set Birth Date';
  const parsed = parseYmd(ymd);
  if (!parsed) return ymd;
  const dd = String(parsed.day).padStart(2, '0');
  const mm = String(parsed.month).padStart(2, '0');
  return `${dd}/${mm}/${parsed.year}`;
}

export function computeVaccineDueDate(
  birthDate: string,
  milestone: VaccineMilestone
): string | null {
  const parsed = parseYmd(birthDate);
  if (!parsed) return null;

  if (typeof milestone.offsetDays === 'number') {
    const dt = new Date(parsed.year, parsed.month - 1, parsed.day);
    dt.setDate(dt.getDate() + milestone.offsetDays);
    return formatYmd(dt);
  }

  if (typeof milestone.offsetMonths === 'number') {
    const totalMonths = parsed.month - 1 + milestone.offsetMonths;
    const targetYear = parsed.year + Math.floor(totalMonths / 12);
    const targetMonth = totalMonths % 12;
    const daysInTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
    const clampedDay = Math.min(parsed.day, daysInTargetMonth);
    const dt = new Date(targetYear, targetMonth, clampedDay);
    return formatYmd(dt);
  }

  return null;
}

export function getVaccinationScheduleWithStatus(
  birthDate: string,
  records: VaccinationMap,
  now = new Date(),
  trackFilter: VaccineTrackFilter = 'both'
): VaccineMilestoneWithStatus[] {
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  return VACCINATION_SCHEDULE.filter((m) => {
    if (trackFilter === 'both') return true;
    return m.track === 'both' || m.track === trackFilter;
  }).map((milestone) => {
    const record = records[milestone.id];
    const dueDate = computeVaccineDueDate(birthDate, milestone);

    let daysUntilDue: number | null = null;
    if (dueDate) {
      const parsedDue = parseYmd(dueDate);
      if (parsedDue) {
        const dueMidnight = new Date(
          parsedDue.year,
          parsedDue.month - 1,
          parsedDue.day
        ).getTime();
        daysUntilDue = Math.round((dueMidnight - todayMidnight) / 86400000);
      }
    }

    let status: VaccineStatus = 'needs_dob';
    if (record?.givenDate) {
      status = 'given';
    } else if (daysUntilDue !== null) {
      if (daysUntilDue < 0) status = 'overdue';
      else if (daysUntilDue === 0) status = 'due_today';
      else if (daysUntilDue <= 7) status = 'due_soon';
      else status = 'upcoming';
    }

    return {
      milestone,
      dueDate,
      daysUntilDue,
      status,
      record,
    };
  });
}

export function getNextDueVaccination(
  items: VaccineMilestoneWithStatus[]
): VaccineMilestoneWithStatus | null {
  const pending = items.filter((item) => item.status !== 'given');
  if (pending.length === 0) return null;
  return pending[0];
}
