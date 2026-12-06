import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import type { AppDataBackup, BabyProfile, InventoryState, LogEntry } from '../types';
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
    'Added By',
    'Notes',
    'ISO Timestamp',
  ];

  const sorted = entries
    .filter((e) => !e.deletedAt)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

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
      entry.createdBy ?? '',
      entry.notes ?? '',
      entry.timestamp,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export function createJsonBackup(
  profile: BabyProfile,
  entries: LogEntry[],
  inventory?: InventoryState
): string {
  const payload: AppDataBackup = {
    version: 2,
    exportedAt: new Date().toISOString(),
    profile,
    entries: entries.filter((e) => !e.deletedAt),
    inventory,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseJsonBackup(raw: string): {
  profile?: BabyProfile;
  entries: LogEntry[];
  inventory?: InventoryState;
} {
  const parsed = JSON.parse(raw) as Partial<AppDataBackup>;
  if (!parsed || !Array.isArray(parsed.entries)) {
    throw new Error('Invalid backup file: missing entries array.');
  }
  const validEntries = parsed.entries.filter(
    (item): item is LogEntry =>
      Boolean(
        item &&
          typeof item.id === 'string' &&
          typeof item.type === 'string' &&
          typeof item.timestamp === 'string' &&
          !item.deletedAt
      )
  );
  return {
    profile: parsed.profile,
    entries: validEntries,
    inventory: parsed.inventory,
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

export function downloadBlobFile(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

async function writeToAndroidMilkBloomFolder(
  filename: string,
  data: string,
  utf8: boolean
): Promise<{ locationLabel: string }> {
  const relativePath = `MilkBloom/${filename}`;
  const writeOpts = utf8 ? { encoding: Encoding.UTF8 } : {};

  try {
    const perms = await Filesystem.checkPermissions();
    if (perms.publicStorage !== 'granted') {
      await Filesystem.requestPermissions();
    }
    await Filesystem.writeFile({
      path: relativePath,
      data,
      directory: Directory.Documents,
      recursive: true,
      ...writeOpts,
    });
    return { locationLabel: `Documents/MilkBloom/${filename}` };
  } catch {
    await Filesystem.writeFile({
      path: relativePath,
      data,
      directory: Directory.External,
      recursive: true,
      ...writeOpts,
    });
    return { locationLabel: `Android/data/com.milkbloom.app/files/MilkBloom/${filename}` };
  }
}

export async function saveExportFile(
  filename: string,
  content: string,
  mimeType: string
): Promise<{ locationLabel: string }> {
  if (!Capacitor.isNativePlatform()) {
    downloadTextFile(filename, content, mimeType);
    return { locationLabel: filename };
  }
  return writeToAndroidMilkBloomFolder(filename, content, true);
}

export async function saveBinaryExportFile(
  filename: string,
  base64Data: string,
  blob: Blob
): Promise<{ locationLabel: string }> {
  if (!Capacitor.isNativePlatform()) {
    downloadBlobFile(filename, blob);
    return { locationLabel: filename };
  }
  return writeToAndroidMilkBloomFolder(filename, base64Data, false);
}
