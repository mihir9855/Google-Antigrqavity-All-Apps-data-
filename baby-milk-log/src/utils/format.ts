import type { VolumeUnit } from '../types';

export const ML_PER_OZ = 29.5735;

export function mlToOz(ml: number): number {
  return Math.round((ml / ML_PER_OZ) * 10) / 10;
}

export function ozToMl(oz: number): number {
  return Math.round(oz * ML_PER_OZ);
}

export function formatVolume(amountMl: number, unit: VolumeUnit): string {
  if (unit === 'oz') {
    return `${mlToOz(amountMl)} oz`;
  }
  return `${Math.round(amountMl)} ml`;
}

export function formatTimerClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${hrs}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatDurationShort(totalSeconds: number): string {
  const clamped = Math.max(0, Math.round(totalSeconds));
  if (clamped < 60) {
    return `${clamped}s`;
  }
  const totalMinutes = Math.round(clamped / 60);
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hrs === 0) {
    return `${mins}m`;
  }
  if (mins === 0) {
    return `${hrs}h`;
  }
  return `${hrs}h ${mins}m`;
}

export function formatMinutesShort(totalMinutes: number): string {
  const clamped = Math.max(0, Math.round(totalMinutes));
  const hrs = Math.floor(clamped / 60);
  const mins = clamped % 60;
  if (hrs === 0) {
    return `${mins}m`;
  }
  if (mins === 0) {
    return `${hrs}h`;
  }
  return `${hrs}h ${mins}m`;
}

export function formatTimeAgo(isoTimestamp: string, nowMs = Date.now()): string {
  const diffMs = Math.max(0, nowMs - new Date(isoTimestamp).getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  if (totalMinutes < 1) {
    return 'Just now';
  }
  if (totalMinutes < 60) {
    return `${totalMinutes}m ago`;
  }
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hrs < 24) {
    return mins > 0 ? `${hrs}h ${mins}m ago` : `${hrs}h ago`;
  }
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function formatTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function getLocalDateKey(isoTimestamp: string): string {
  const d = new Date(isoTimestamp);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDateHeader(dateKey: string, now = new Date()): string {
  const todayKey = getLocalDateKey(now.toISOString());
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday.toISOString());

  if (dateKey === todayKey) return 'Today';
  if (dateKey === yesterdayKey) return 'Yesterday';

  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function toLocalDateTimeInputValue(isoTimestamp?: string): string {
  const date = isoTimestamp ? new Date(isoTimestamp) : new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function toLocalDateInputValue(isoTimestamp?: string): string {
  const date = isoTimestamp ? new Date(isoTimestamp) : new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toLocalTimeInputValue(isoTimestamp?: string): string {
  const date = isoTimestamp ? new Date(isoTimestamp) : new Date();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function combineLocalDateAndTime(dateStr: string, timeStr: string): Date | null {
  if (!dateStr || !timeStr) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) return null;
  return new Date(y, m - 1, d, hh, mm, 0, 0);
}

export interface ComputedSleepRange {
  start: Date;
  end: Date;
  durationMinutes: number;
  crossedMidnight: boolean;
}

/**
 * Computes a sleep start/end range from a single date and From/To times.
 * If To time is earlier than From time, it automatically rolls To to the next day.
 */
export function computeSleepRange(
  dateStr: string,
  fromTimeStr: string,
  toTimeStr: string
): ComputedSleepRange | null {
  if (!dateStr || !fromTimeStr || !toTimeStr || fromTimeStr === toTimeStr) {
    return null;
  }
  const start = combineLocalDateAndTime(dateStr, fromTimeStr);
  const end = combineLocalDateAndTime(dateStr, toTimeStr);
  if (!start || !end) return null;

  const crossedMidnight = end.getTime() < start.getTime();
  if (crossedMidnight) {
    end.setDate(end.getDate() + 1);
  }
  const durationMinutes = Math.round((end.getTime() - start.getTime()) / 60000);
  if (durationMinutes <= 0) return null;

  return { start, end, durationMinutes, crossedMidnight };
}

export function formatBabyAge(birthDate: string, now = new Date()): string {
  if (!birthDate) return '';
  const [y, m, d] = birthDate.split('-').map(Number);
  if (!y || !m || !d) return '';

  const birth = new Date(y, m - 1, d);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((today.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return '';

  if (diffDays < 14) {
    return `${diffDays} day${diffDays === 1 ? '' : 's'} old`;
  }

  const totalWeeks = Math.floor(diffDays / 7);
  const totalRemDays = diffDays % 7;
  const weeksPart = totalRemDays > 0 ? `${totalWeeks}w ${totalRemDays}d` : `${totalWeeks}w`;

  let calMonths =
    (today.getFullYear() - birth.getFullYear()) * 12 + (today.getMonth() - birth.getMonth());
  if (today.getDate() < birth.getDate()) {
    calMonths -= 1;
  }

  if (calMonths < 1) {
    return `${weeksPart} old`;
  }

  const monthAnchor = new Date(birth.getFullYear(), birth.getMonth() + calMonths, birth.getDate());
  const daysIntoMonth = Math.max(
    0,
    Math.round((today.getTime() - monthAnchor.getTime()) / (1000 * 60 * 60 * 24))
  );
  const weeksIntoMonth = Math.floor(daysIntoMonth / 7);
  const monthPart = weeksIntoMonth > 0 ? `${calMonths}m ${weeksIntoMonth}w` : `${calMonths}m`;

  if (calMonths < 6) {
    return `${weeksPart} (${monthPart}) old`;
  }

  if (calMonths < 24) {
    return `${monthPart} (${totalWeeks}w) old`;
  }

  const years = Math.floor(calMonths / 12);
  return `${years} year${years === 1 ? '' : 's'} old`;
}
