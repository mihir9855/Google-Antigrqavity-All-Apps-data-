import { useState } from 'react';
import { Check, Pause, Play, RotateCcw } from 'lucide-react';
import type { ActiveSleepTimer, DiaperEntry, DiaperKind, SleepEntry } from '../types';
import {
  combineLocalDateAndTime,
  computeSleepRange,
  formatMinutesShort,
  formatTime,
  formatTimerClock,
  toLocalDateInputValue,
  toLocalTimeInputValue,
} from '../utils/format';
import { createId } from '../utils/storage';
import { SplitDateTimeFields } from './DateTimeFields';

interface DiaperPanelProps {
  onSaveEntry: (entry: DiaperEntry) => void;
}

export function DiaperPanel({ onSaveEntry }: DiaperPanelProps) {
  const [diaperType, setDiaperType] = useState<DiaperKind>('wet');
  const [dateInput, setDateInput] = useState(() => toLocalDateInputValue());
  const [timeInput, setTimeInput] = useState(() => toLocalTimeInputValue());
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const combined = combineLocalDateAndTime(dateInput, timeInput);
    onSaveEntry({
      id: createId(),
      type: 'diaper',
      timestamp: combined ? combined.toISOString() : new Date().toISOString(),
      diaperType,
      notes: notes.trim() || undefined,
    });
    setNotes('');
    setDateInput(toLocalDateInputValue());
    setTimeInput(toLocalTimeInputValue());
  };

  return (
    <div className="card">
      <div className="section-header">
        <h2 className="section-title">Diaper Change</h2>
      </div>

      <form className="form-stack" onSubmit={handleSubmit}>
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

        <SplitDateTimeFields
          idPrefix="diaper"
          dateValue={dateInput}
          timeValue={timeInput}
          onDateChange={setDateInput}
          onTimeChange={setTimeInput}
        />

        <div>
          <label className="field-label" htmlFor="diaper-notes">
            Notes (optional)
          </label>
          <input
            id="diaper-notes"
            className="input"
            type="text"
            placeholder="Color, rash cream..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-diaper">
          <Check size={17} />
          Log Diaper
        </button>
      </form>
    </div>
  );
}

interface SleepPanelProps {
  timer: ActiveSleepTimer;
  nowMs: number;
  onUpdateTimer: (next: ActiveSleepTimer) => void;
  onResetTimer: () => void;
  onSaveEntry: (entry: SleepEntry) => void;
}

export function getLiveSleepSeconds(timer: ActiveSleepTimer, nowMs: number): number {
  const activeElapsed =
    timer.isRunning && timer.segmentStartedAt
      ? Math.max(0, Math.floor((nowMs - timer.segmentStartedAt) / 1000))
      : 0;
  return timer.accumulatedSeconds + activeElapsed;
}

export function SleepPanel({
  timer,
  nowMs,
  onUpdateTimer,
  onResetTimer,
  onSaveEntry,
}: SleepPanelProps) {
  const [manualMode, setManualMode] = useState(false);
  const oneHourAgoIso = () => new Date(Date.now() - 60 * 60 * 1000).toISOString();

  const [sleepDate, setSleepDate] = useState(() => toLocalDateInputValue(oneHourAgoIso()));
  const [fromTime, setFromTime] = useState(() => toLocalTimeInputValue(oneHourAgoIso()));
  const [toTime, setToTime] = useState(() => toLocalTimeInputValue());
  const [manualNotes, setManualNotes] = useState('');

  const liveSeconds = getLiveSleepSeconds(timer, nowMs);
  const range = computeSleepRange(sleepDate, fromTime, toTime);

  const handleToggleTimer = () => {
    const currentNow = Date.now();
    if (!timer.hasStarted) {
      onUpdateTimer({
        ...timer,
        hasStarted: true,
        isRunning: true,
        startedAt: new Date(currentNow).toISOString(),
        segmentStartedAt: currentNow,
        accumulatedSeconds: 0,
      });
      return;
    }

    if (timer.isRunning) {
      onUpdateTimer({
        ...timer,
        isRunning: false,
        segmentStartedAt: null,
        accumulatedSeconds: getLiveSleepSeconds(timer, currentNow),
      });
    } else {
      onUpdateTimer({
        ...timer,
        isRunning: true,
        segmentStartedAt: currentNow,
      });
    }
  };

  const handleSaveTimer = () => {
    const currentNow = Date.now();
    const totalSec = getLiveSleepSeconds(timer, currentNow);
    const mins = Math.max(1, Math.round(totalSec / 60));
    const startIso = timer.startedAt || new Date(currentNow - totalSec * 1000).toISOString();
    const endIso = new Date(currentNow).toISOString();

    onSaveEntry({
      id: createId(),
      type: 'sleep',
      timestamp: startIso,
      endTimestamp: endIso,
      durationMinutes: mins,
      notes: timer.notes.trim() || undefined,
    });
    onResetTimer();
  };

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!range) return;

    onSaveEntry({
      id: createId(),
      type: 'sleep',
      timestamp: range.start.toISOString(),
      endTimestamp: range.end.toISOString(),
      durationMinutes: range.durationMinutes,
      notes: manualNotes.trim() || undefined,
    });
    const resetStart = oneHourAgoIso();
    setManualNotes('');
    setSleepDate(toLocalDateInputValue(resetStart));
    setFromTime(toLocalTimeInputValue(resetStart));
    setToTime(toLocalTimeInputValue());
    setManualMode(false);
  };

  return (
    <div className="card">
      <div className="section-header">
        <h2 className="section-title">Sleep & Naps</h2>
        <button
          type="button"
          className="text-link-btn"
          onClick={() => setManualMode((v) => !v)}
        >
          {manualMode ? 'Back to Sleep Timer' : '+ Log From–To Time'}
        </button>
      </div>

      {!manualMode ? (
        <div className="form-stack">
          <div className="timer-readout">
            <div className="timer-total-label">Sleep Timer</div>
            <div className="timer-clock">{formatTimerClock(liveSeconds)}</div>
            <div className="hero-detail">
              {timer.hasStarted
                ? timer.isRunning
                  ? `Sleeping since ${formatTime(timer.startedAt)}...`
                  : `Sleep timer paused (started ${formatTime(timer.startedAt)})`
                : 'Tap Start when baby falls asleep, or use + Log From–To Time'}
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="sleep-timer-notes">
              Notes (optional)
            </label>
            <input
              id="sleep-timer-notes"
              className="input"
              type="text"
              placeholder="Crib nap, contact nap, swaddled..."
              value={timer.notes}
              onChange={(e) => onUpdateTimer({ ...timer, notes: e.target.value })}
            />
          </div>

          <div className="timer-controls">
            <button type="button" className="btn btn-secondary" onClick={handleToggleTimer}>
              {timer.isRunning ? <Pause size={17} /> : <Play size={17} />}
              {timer.isRunning ? 'Pause' : timer.hasStarted ? 'Resume' : 'Start Sleep'}
            </button>

            {timer.hasStarted && (
              <button
                type="button"
                className="btn btn-danger-outline"
                onClick={onResetTimer}
              >
                <RotateCcw size={17} />
                Reset
              </button>
            )}

            <button
              type="button"
              className="btn btn-sleep"
              disabled={!timer.hasStarted || liveSeconds < 10}
              onClick={handleSaveTimer}
            >
              <Check size={17} />
              Save Sleep
            </button>
          </div>
        </div>
      ) : (
        <form className="form-stack" onSubmit={handleSaveManual}>
          <div>
            <label className="field-label" htmlFor="sleep-date">
              Date
            </label>
            <input
              id="sleep-date"
              className="input"
              type="date"
              value={sleepDate}
              onChange={(e) => setSleepDate(e.target.value)}
            />
          </div>

          <div className="form-row-2">
            <div>
              <label className="field-label" htmlFor="sleep-from-time">
                From Time
              </label>
              <input
                id="sleep-from-time"
                className="input"
                type="time"
                value={fromTime}
                onChange={(e) => setFromTime(e.target.value)}
              />
            </div>

            <div>
              <label className="field-label" htmlFor="sleep-to-time">
                To Time{range?.crossedMidnight ? ' (next day)' : ''}
              </label>
              <input
                id="sleep-to-time"
                className="input"
                type="time"
                value={toTime}
                onChange={(e) => setToTime(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="sleep-notes">
              Notes (optional)
            </label>
            <input
              id="sleep-notes"
              className="input"
              type="text"
              placeholder="Crib, stroller, overnight..."
              value={manualNotes}
              onChange={(e) => setManualNotes(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-sleep" disabled={!range}>
            <Check size={17} />
            {range
              ? `Save Sleep (${formatMinutesShort(range.durationMinutes)})`
              : 'Pick From & To times'}
          </button>
        </form>
      )}
    </div>
  );
}
