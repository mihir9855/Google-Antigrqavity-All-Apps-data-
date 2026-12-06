import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { BabyProfile, InventoryState, LogEntry } from '../types';
import { saveBinaryExportFile } from './export';
import {
  formatBabyAge,
  formatDurationShort,
  formatMinutesShort,
  formatTime,
  formatVolume,
  getLocalDateKey,
} from './format';
import { formatGenderLabel, getFormulaStageGuide } from './formulaGuide';
import { getFormulaPercentLeft } from './inventory';
import { getSummaryForDate } from './stats';

function entrySummaryRow(entry: LogEntry, profile: BabyProfile): string[] {
  const dt = new Date(entry.timestamp);
  const dateStr = dt.toLocaleDateString();
  const timeStr = formatTime(entry.timestamp);
  let category = '';
  let details = '';
  let amount = '';

  switch (entry.type) {
    case 'nursing': {
      category = 'Nursing';
      const total = entry.leftSeconds + entry.rightSeconds;
      details = `L ${formatDurationShort(entry.leftSeconds)} / R ${formatDurationShort(entry.rightSeconds)} (ended ${entry.lastSide})`;
      amount = formatDurationShort(total);
      break;
    }
    case 'bottle':
      category = 'Bottle';
      details =
        entry.milkType === 'breast_milk'
          ? 'Breast milk'
          : entry.scoops
            ? `Formula (${entry.scoops} scoops)`
            : 'Formula';
      amount = formatVolume(entry.amountMl, profile.unit);
      break;
    case 'diaper':
      category = 'Diaper';
      details =
        entry.diaperType === 'both'
          ? 'Wet + Dirty'
          : entry.diaperType === 'wet'
            ? 'Wet'
              : 'Dirty';
      amount = '-';
      break;
    case 'sleep': {
      category = 'Sleep';
      const endIso =
        entry.endTimestamp ??
        new Date(new Date(entry.timestamp).getTime() + entry.durationMinutes * 60000).toISOString();
      details = `${timeStr} -> ${formatTime(endIso)}`;
      amount = formatMinutesShort(entry.durationMinutes);
      break;
    }
  }

  return [
    dateStr,
    timeStr,
    category,
    details,
    amount,
    entry.createdBy || '-',
    entry.notes || '',
  ];
}

export async function generateAndSavePdfReport(
  entries: LogEntry[],
  profile: BabyProfile,
  inventory: InventoryState
): Promise<{ locationLabel: string }> {
  const active = entries
    .filter((e) => !e.deletedAt)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const babyName = profile.name.trim() || 'Baby';
  const gender = formatGenderLabel(profile.gender);
  const ageText = formatBabyAge(profile.birthDate) || getFormulaStageGuide(profile.ageStage).shortLabel;
  const todayKey = getLocalDateKey(new Date().toISOString());
  const today = getSummaryForDate(active, todayKey);

  // Header
  doc.setFontSize(18);
  doc.setTextColor(224, 101, 88);
  doc.text(`MilkBloom - ${babyName} Feeding & Care Report`, 40, 44);

  doc.setFontSize(10);
  doc.setTextColor(95, 85, 78);
  const profileParts = [
    gender ? `Gender: ${gender}` : null,
    `Age: ${ageText}`,
    profile.weightKg.trim() ? `Weight: ${profile.weightKg} kg` : null,
    `Generated: ${new Date().toLocaleString()}`,
  ].filter(Boolean);
  doc.text(profileParts.join('  |  '), 40, 62);

  // Today + Stock summary block
  doc.setDrawColor(236, 220, 207);
  doc.setFillColor(253, 248, 244);
  doc.roundedRect(40, 74, 515, 58, 6, 6, 'FD');
  doc.setFontSize(10);
  doc.setTextColor(42, 33, 28);
  doc.text(
    `Today: ${today.feedCount} feeds (${formatDurationShort(today.nursingSeconds)} nursing, ${formatVolume(today.bottleMl, profile.unit)} bottle)  •  ${today.diaperCount} diapers  •  ${formatMinutesShort(today.sleepMinutes)} sleep`,
    52,
    95
  );
  const formulaPct = getFormulaPercentLeft(inventory);
  doc.text(
    `Total Logs: ${active.length}  •  Diaper Stock: ${inventory.diaperCount} left  •  Milk Powder: ${Math.round(inventory.formulaRemainingGrams)} g / ${inventory.formulaTinGrams} g (${formulaPct}%)`,
    52,
    114
  );

  // Activity table
  const rows = active.map((entry) => entrySummaryRow(entry, profile));
  autoTable(doc, {
    startY: 148,
    head: [['Date', 'Time', 'Type', 'Details', 'Amount', 'Added By', 'Notes']],
    body: rows.length > 0 ? rows : [['-', '-', '-', 'No activity logged yet', '-', '-', '-']],
    styles: { fontSize: 8.5, cellPadding: 5, textColor: [42, 33, 28] },
    headStyles: { fillColor: [224, 101, 88], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [253, 248, 244] },
    margin: { left: 40, right: 40 },
  });

  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `milkbloom-report-${dateStamp}.pdf`;
  const dataUri = doc.output('datauristring');
  const base64 = dataUri.split(',')[1] ?? '';
  const blob = doc.output('blob');

  return saveBinaryExportFile(filename, base64, blob);
}
