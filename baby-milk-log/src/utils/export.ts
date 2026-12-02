import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import type { AppDataBackup, BabyProfile, LogEntry } from '../types';
import { formatVolume } from './format';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function entriesToCsv(entries: LogEntry[], profile: BabyProfile): string {
  const headers = [
    'Date',
    'Time',
    'Category',
    'Details',
    'Amount / Duration',
    'Notes',
    'ISO Timestamp',
  ];

  const sorted = [...entries].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  const rows = sorted.map((entry) => {
    const dt = new Date(entry.timestamp);
    const dateStr = dt.toLocaleDateString();
    const timeStr = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    let details = '';
    let amountOrDuration = '';

    switch (entry.type) {
      case 'nursing': {
        const totalMin = Math.round((entry.leftSeconds + entry.rightSeconds) / 60);
        const leftMin = Math.round(entry.leftSeconds / 60);
        const rightMin = Math.round(entry.rightSeconds / 60);
        details = `Left ${leftMin}m / Right ${rightMin}m (ended ${entry.lastSide})`;
        amountOrDuration = `${totalMin} min`;
        break;
      }
      case 'bottle':
        details =
          entry.milkType === 'breast_milk'
            ? 'Breast milk'
            : entry.scoops
              ? `Formula (${entry.scoops} scoops)`
              : 'Formula';
        amountOrDuration = formatVolume(entry.amountMl, profile.unit);
        break;
      case 'diaper':
        details =
          entry.diaperType === 'both'
            ? 'Wet + Dirty'
            : entry.diaperType === 'wet'
              ? 'Wet'
              : 'Dirty';
        amountOrDuration = '-';
        break;
      case 'sleep': {
        const endIso =
          entry.endTimestamp ??
          new Date(new Date(entry.timestamp).getTime() + entry.durationMinutes * 60000).toISOString();
        const endStr = new Date(endIso).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });
        details = `${timeStr} - ${endStr}`;
        amountOrDuration = `${entry.durationMinutes} min`;
        break;
      }
    }

    return [
      dateStr,
      timeStr,
      entry.type,
      details,
      amountOrDuration,
      entry.notes ?? '',
      entry.timestamp,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export function createJsonBackup(profile: BabyProfile, entries: LogEntry[]): string {
  const payload: AppDataBackup = {
    version: 1,
    exportedAt: new Date().toISOString(),
    profile,
    entries,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseJsonBackup(raw: string): { profile?: BabyProfile; entries: LogEntry[] } {
  const parsed = JSON.parse(raw) as Partial<AppDataBackup>;
  if (!parsed || !Array.isArray(parsed.entries)) {
    throw new Error('Invalid backup file: missing entries array.');
  }
  const validEntries = parsed.entries.filter(
    (item): item is LogEntry =>
      Boolean(item && typeof item.id === 'string' && typeof item.type === 'string' && typeof item.timestamp === 'string')
  );
  return {
    profile: parsed.profile,
    entries: validEntries,
  };
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Saves an export/backup file into the dedicated MilkBloom folder on Android
 * (`Documents/MilkBloom/...`, with fallback to `External/MilkBloom/...`),
 * or triggers a standard browser download on web.
 */
export async function saveExportFile(
  filename: string,
  content: string,
  mimeType: string
): Promise<{ locationLabel: string }> {
  if (!Capacitor.isNativePlatform()) {
    downloadTextFile(filename, content, mimeType);
    return { locationLabel: filename };
  }

  const relativePath = `MilkBloom/${filename}`;

  try {
    const perms = await Filesystem.checkPermissions();
    if (perms.publicStorage !== 'granted') {
      await Filesystem.requestPermissions();
    }
    await Filesystem.writeFile({
      path: relativePath,
      data: content,
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    return { locationLabel: `Documents/MilkBloom/${filename}` };
  } catch {
    await Filesystem.writeFile({
      path: relativePath,
      data: content,
      directory: Directory.External,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    return { locationLabel: `Android/data/com.milkbloom.app/files/MilkBloom/${filename}` };
  }
}
