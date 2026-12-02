import { useState } from 'react';
import { Check, X } from 'lucide-react';
import type {
  BottleMilkType,
  DiaperKind,
  LogEntry,
  NursingSide,
  VolumeUnit,
} from '../types';
import {
  combineLocalDateAndTime,
  computeSleepRange,
  formatMinutesShort,
  mlToOz,
  ozToMl,
  toLocalDateInputValue,
  toLocalTimeInputValue,
} from '../utils/format';
import { SplitDateTimeFields } from './DateTimeFields';

interface EditEntryModalProps {
  entry: LogEntry;
  unit: VolumeUnit;
  onClose: () => void;
  onSave: (updated: LogEntry) => void;
}

export function EditEntryModal({ entry, unit, onClose, onSave }: EditEntryModalProps) {
  const [dateInput, setDateInput] = useState(() => toLocalDateInputValue(entry.timestamp));
  const [timeInput, setTimeInput] = useState(() => toLocalTimeInputValue(entry.timestamp));
  const [notes, setNotes] = useState(entry.notes ?? '');

  // Nursing fields
  const [leftMin, setLeftMin] = useState(
    entry.type === 'nursing' ? String(Math.round(entry.leftSeconds / 60)) : '0'
  );
  const [rightMin, setRightMin] = useState(
    entry.type === 'nursing' ? String(Math.round(entry.rightSeconds / 60)) : '0'
  );
  const [lastSide, setLastSide] = useState<NursingSide>(
    entry.type === 'nursing' ? entry.lastSide : 'left'
  );

  // Bottle fields
  const [milkType, setMilkType] = useState<BottleMilkType>(
    entry.type === 'bottle' ? entry.milkType : 'breast_milk'
  );
  const [bottleAmount, setBottleAmount] = useState(
    entry.type === 'bottle'
      ? unit === 'oz'
        ? String(mlToOz(entry.amountMl))
        : String(Math.round(entry.amountMl))
      : '150'
  );
  const [bottleScoops, setBottleScoops] = useState(
    entry.type === 'bottle' && entry.scoops !== undefined ? String(entry.scoops) : ''
  );

  // Diaper fields
  const [diaperType, setDiaperType] = useState<DiaperKind>(
    entry.type === 'diaper' ? entry.diaperType : 'wet'
  );

  // Sleep fields
  const [sleepEndTime, setSleepEndTime] = useState(() => {
    if (entry.type !== 'sleep') return toLocalTimeInputValue();
    const endIso =
      entry.endTimestamp ??
      new Date(new Date(entry.timestamp).getTime() + entry.durationMinutes * 60000).toISOString();
    return toLocalTimeInputValue(endIso);
  });

  const sleepRange =
    entry.type === 'sleep' ? computeSleepRange(dateInput, timeInput, sleepEndTime) : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const combined = combineLocalDateAndTime(dateInput, timeInput);
    const isoTime = combined ? combined.toISOString() : entry.timestamp;
    const trimmedNotes = notes.trim() || undefined;

    switch (entry.type) {
      case 'nursing':
        onSave({
          ...entry,
          timestamp: isoTime,
          leftSeconds: Math.max(0, Math.round((Number(leftMin) || 0) * 60)),
          rightSeconds: Math.max(0, Math.round((Number(rightMin) || 0) * 60)),
          lastSide,
          notes: trimmedNotes,
        });
        break;
      case 'bottle': {
        const val = Math.max(1, Number(bottleAmount) || 0);
        const parsedScoops = Number(bottleScoops);
        onSave({
          ...entry,
          timestamp: isoTime,
          milkType,
          amountMl: unit === 'oz' ? ozToMl(val) : Math.round(val),
          scoops:
            milkType === 'formula' && bottleScoops.trim() !== '' && parsedScoops > 0
              ? parsedScoops
              : undefined,
          notes: trimmedNotes,
        });
        break;
      }
      case 'diaper':
        onSave({
          ...entry,
          timestamp: isoTime,
          diaperType,
          notes: trimmedNotes,
        });
        break;
      case 'sleep': {
        if (!sleepRange) return;
        onSave({
          ...entry,
          timestamp: sleepRange.start.toISOString(),
          endTimestamp: sleepRange.end.toISOString(),
          durationMinutes: sleepRange.durationMinutes,
          notes: trimmedNotes,
        });
        break;
      }
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Edit log entry">
      <div className="modal-card">
        <div className="section-header">
          <h2 className="section-title" style={{ textTransform: 'capitalize' }}>
            Edit {entry.type} Log
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          {entry.type === 'nursing' && (
            <>
              <div className="form-row-2">
                <div>
                  <label className="field-label" htmlFor="edit-left">
                    Left (minutes)
                  </label>
                  <input
                    id="edit-left"
                    className="input"
                    type="number"
                    min="0"
                    value={leftMin}
                    onChange={(e) => setLeftMin(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="edit-right">
                    Right (minutes)
                  </label>
                  <input
                    id="edit-right"
                    className="input"
                    type="number"
                    min="0"
                    value={rightMin}
                    onChange={(e) => setRightMin(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="field-label">Ended on Side</label>
                <div className="segmented">
                  <button
                    type="button"
                    className={`seg-btn ${lastSide === 'left' ? 'active' : ''}`}
                    onClick={() => setLastSide('left')}
                  >
                    Left
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${lastSide === 'right' ? 'active' : ''}`}
                    onClick={() => setLastSide('right')}
                  >
                    Right
                  </button>
                </div>
              </div>
            </>
          )}

          {entry.type === 'bottle' && (
            <>
              <div>
                <label className="field-label">Milk Type</label>
                <div className="segmented">
                  <button
                    type="button"
                    className={`seg-btn ${milkType === 'breast_milk' ? 'active' : ''}`}
                    onClick={() => setMilkType('breast_milk')}
                  >
                    Breast Milk
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${milkType === 'formula' ? 'active' : ''}`}
                    onClick={() => setMilkType('formula')}
                  >
                    Formula
                  </button>
                </div>
              </div>
              <div className="form-row-2">
                <div>
                  <label className="field-label" htmlFor="edit-bottle">
                    Amount ({unit})
                  </label>
                  <input
                    id="edit-bottle"
                    className="input"
                    type="number"
                    min={unit === 'ml' ? '1' : '0.1'}
                    step={unit === 'ml' ? '1' : '0.1'}
                    value={bottleAmount}
                    onChange={(e) => setBottleAmount(e.target.value)}
                  />
                </div>
                {milkType === 'formula' && (
                  <div>
                    <label className="field-label" htmlFor="edit-scoops">
                      Scoops (optional)
                    </label>
                    <input
                      id="edit-scoops"
                      className="input"
                      type="number"
                      min="0"
                      step="0.1"
                      value={bottleScoops}
                      onChange={(e) => setBottleScoops(e.target.value)}
                    />
                  </div>
                )}
              </div>
            </>
          )}

          {entry.type === 'diaper' && (
            <div>
              <label className="field-label">Diaper Type</label>
              <div className="segmented segmented-3">
                <button
                  type="button"
                  className={`seg-btn ${diaperType === 'wet' ? 'active' : ''}`}
                  onClick={() => setDiaperType('wet')}
                >
                  Wet
                </button>
                <button
                  type="button"
                  className={`seg-btn ${diaperType === 'dirty' ? 'active' : ''}`}
                  onClick={() => setDiaperType('dirty')}
                >
                  Dirty
                </button>
                <button
                  type="button"
                  className={`seg-btn ${diaperType === 'both' ? 'active' : ''}`}
                  onClick={() => setDiaperType('both')}
                >
                  Wet + Dirty
                </button>
              </div>
            </div>
          )}

          {entry.type === 'sleep' ? (
            <>
              <div>
                <label className="field-label" htmlFor="edit-sleep-date">
                  Date
                </label>
                <input
                  id="edit-sleep-date"
                  className="input"
                  type="date"
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                />
              </div>
              <div className="form-row-2">
                <div>
                  <label className="field-label" htmlFor="edit-sleep-from">
                    From Time
                  </label>
                  <input
                    id="edit-sleep-from"
                    className="input"
                    type="time"
                    value={timeInput}
                    onChange={(e) => setTimeInput(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="edit-sleep-to">
                    To Time{sleepRange?.crossedMidnight ? ' (next day)' : ''}
                  </label>
                  <input
                    id="edit-sleep-to"
                    className="input"
                    type="time"
                    value={sleepEndTime}
                    onChange={(e) => setSleepEndTime(e.target.value)}
                  />
                </div>
              </div>
            </>
          ) : (
            <SplitDateTimeFields
              idPrefix="edit"
              dateValue={dateInput}
              timeValue={timeInput}
              onDateChange={setDateInput}
              onTimeChange={setTimeInput}
            />
          )}

          <div>
            <label className="field-label" htmlFor="edit-notes">
              Notes
            </label>
            <input
              id="edit-notes"
              className="input"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="timer-controls">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={entry.type === 'sleep' && !sleepRange}
            >
              <Check size={17} />
              {entry.type === 'sleep' && sleepRange
                ? `Save (${formatMinutesShort(sleepRange.durationMinutes)})`
                : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
