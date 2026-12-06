import { useState } from 'react';
import { Check, Pause, Play, RotateCcw } from 'lucide-react';
import type { ActiveNursingTimer, NursingEntry, NursingSide } from '../types';
import {
  combineLocalDateAndTime,
  formatTimerClock,
  toLocalDateInputValue,
  toLocalTimeInputValue,
} from '../utils/format';
import { createId } from '../utils/storage';
import { SplitDateTimeFields } from './DateTimeFields';

interface NursingPanelProps {
  timer: ActiveNursingTimer;
  suggestedSide: NursingSide;
  nowMs: number;
  onUpdateTimer: (next: ActiveNursingTimer) => void;
  onResetTimer: () => void;
  onSaveEntry: (entry: NursingEntry) => void;
}

export function getLiveNursingSeconds(timer: ActiveNursingTimer, nowMs: number) {
  const activeElapsed =
    timer.isRunning && timer.segmentStartedAt
      ? Math.max(0, Math.floor((nowMs - timer.segmentStartedAt) / 1000))
      : 0;

  const left = timer.leftSeconds + (timer.activeSide === 'left' ? activeElapsed : 0);
  const right = timer.rightSeconds + (timer.activeSide === 'right' ? activeElapsed : 0);
  return { left, right, total: left + right };
}

export function NursingPanel({
  timer,
  suggestedSide,
  nowMs,
  onUpdateTimer,
  onResetTimer,
  onSaveEntry,
}: NursingPanelProps) {
  const [manualMode, setManualMode] = useState(false);
  const [manualLeftMin, setManualLeftMin] = useState('10');
  const [manualRightMin, setManualRightMin] = useState('10');
  const [manualLastSide, setManualLastSide] = useState<NursingSide>(suggestedSide);
  const [manualDate, setManualDate] = useState(() => toLocalDateInputValue());
  const [manualTime, setManualTime] = useState(() => toLocalTimeInputValue());
  const [timeManuallyEdited, setTimeManuallyEdited] = useState(false);
  const [manualNotes, setManualNotes] = useState('');

  const live = getLiveNursingSeconds(timer, nowMs);

  const handleSelectSide = (side: NursingSide) => {
    const currentNow = Date.now();
    const current = getLiveNursingSeconds(timer, currentNow);

    if (!timer.hasStarted) {
      onUpdateTimer({
        ...timer,
        hasStarted: true,
        isRunning: true,
        activeSide: side,
        startedAt: new Date(currentNow).toISOString(),
        segmentStartedAt: currentNow,
        leftSeconds: 0,
        rightSeconds: 0,
      });
      return;
    }

    if (timer.activeSide === side) {
      // Toggle pause/resume on the same side
      if (timer.isRunning) {
        onUpdateTimer({
          ...timer,
          isRunning: false,
          segmentStartedAt: null,
          leftSeconds: current.left,
          rightSeconds: current.right,
        });
      } else {
        onUpdateTimer({
          ...timer,
          isRunning: true,
          segmentStartedAt: currentNow,
        });
      }
      return;
    }

    // Switch side seamlessly and keep running
    onUpdateTimer({
      ...timer,
      isRunning: true,
      activeSide: side,
      segmentStartedAt: currentNow,
      leftSeconds: current.left,
      rightSeconds: current.right,
    });
  };

  const handlePauseResume = () => {
    const currentNow = Date.now();
    if (!timer.hasStarted) {
      handleSelectSide(suggestedSide);
      return;
    }
    if (timer.isRunning) {
      const current = getLiveNursingSeconds(timer, currentNow);
      onUpdateTimer({
        ...timer,
        isRunning: false,
        segmentStartedAt: null,
        leftSeconds: current.left,
        rightSeconds: current.right,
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
    const finalSeconds = getLiveNursingSeconds(timer, currentNow);
    if (finalSeconds.total < 1) return;

    onSaveEntry({
      id: createId(),
      type: 'nursing',
      timestamp: timer.startedAt || new Date(currentNow).toISOString(),
      leftSeconds: finalSeconds.left,
      rightSeconds: finalSeconds.right,
      lastSide: timer.activeSide,
      notes: timer.notes.trim() || undefined,
    });
    onResetTimer();
  };

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    const leftMin = Math.max(0, Number(manualLeftMin) || 0);
    const rightMin = Math.max(0, Number(manualRightMin) || 0);
    if (leftMin === 0 && rightMin === 0) return;

    const combined = timeManuallyEdited
      ? combineLocalDateAndTime(manualDate, manualTime)
      : new Date();
    onSaveEntry({
      id: createId(),
      type: 'nursing',
      timestamp: combined ? combined.toISOString() : new Date().toISOString(),
      leftSeconds: Math.round(leftMin * 60),
      rightSeconds: Math.round(rightMin * 60),
      lastSide: manualLastSide,
      notes: manualNotes.trim() || undefined,
    });
    setManualNotes('');
    setManualDate(toLocalDateInputValue());
    setManualTime(toLocalTimeInputValue());
    setTimeManuallyEdited(false);
    setManualMode(false);
  };

  return (
    <div className="card">
      <div className="section-header">
        <h2 className="section-title">Breastfeeding / Nursing</h2>
        <button
          type="button"
          className="text-link-btn"
          onClick={() => setManualMode((v) => !v)}
        >
          {manualMode ? 'Back to Live Timer' : '+ Log Past Feed'}
        </button>
      </div>

      {!manualMode ? (
        <>
          <div className="timer-readout">
            <div className="timer-total-label">Total Session Duration</div>
            <div className="timer-clock">{formatTimerClock(live.total)}</div>
            <div className="hero-detail">
              {timer.hasStarted
                ? timer.isRunning
                  ? `Nursing on ${timer.activeSide === 'left' ? 'Left' : 'Right'} side`
                  : 'Timer paused'
                : `Tap Left or Right to start (suggested: ${suggestedSide === 'left' ? 'Left' : 'Right'})`}
            </div>
          </div>

          <div className="side-buttons">
            <button
              type="button"
              className={`side-btn ${timer.hasStarted && timer.activeSide === 'left' ? 'active' : ''} ${
                timer.isRunning && timer.activeSide === 'left' ? 'running' : ''
              }`}
              onClick={() => handleSelectSide('left')}
            >
              <div className="side-btn-title">
                {timer.isRunning && timer.activeSide === 'left' && <span className="pulse-dot" />}
                Left Side
              </div>
              <div className="side-btn-time">{formatTimerClock(live.left)}</div>
              <div className="side-btn-hint">
                {timer.isRunning && timer.activeSide === 'left'
                  ? 'Tap to pause'
                  : suggestedSide === 'left' && !timer.hasStarted
                    ? 'Suggested next'
                    : 'Tap to nurse'}
              </div>
            </button>

            <button
              type="button"
              className={`side-btn ${timer.hasStarted && timer.activeSide === 'right' ? 'active' : ''} ${
                timer.isRunning && timer.activeSide === 'right' ? 'running' : ''
              }`}
              onClick={() => handleSelectSide('right')}
            >
              <div className="side-btn-title">
                {timer.isRunning && timer.activeSide === 'right' && <span className="pulse-dot" />}
                Right Side
              </div>
              <div className="side-btn-time">{formatTimerClock(live.right)}</div>
              <div className="side-btn-hint">
                {timer.isRunning && timer.activeSide === 'right'
                  ? 'Tap to pause'
                  : suggestedSide === 'right' && !timer.hasStarted
                    ? 'Suggested next'
                    : 'Tap to nurse'}
              </div>
            </button>
          </div>

          <div className="form-stack">
            <div>
              <label className="field-label" htmlFor="nursing-notes">
                Notes (optional)
              </label>
              <input
                id="nursing-notes"
                className="input"
                type="text"
                placeholder="Latch quality, burped, sleepy..."
                value={timer.notes}
                onChange={(e) => onUpdateTimer({ ...timer, notes: e.target.value })}
              />
            </div>

            <div className="timer-controls">
              <button type="button" className="btn btn-secondary" onClick={handlePauseResume}>
                {timer.isRunning ? <Pause size={17} /> : <Play size={17} />}
                {timer.isRunning ? 'Pause' : timer.hasStarted ? 'Resume' : 'Start'}
              </button>

              {timer.hasStarted && (
                <button
                  type="button"
                  className="btn btn-danger-outline"
                  onClick={onResetTimer}
                  title="Discard current timer"
                >
                  <RotateCcw size={17} />
                  Reset
                </button>
              )}

              <button
                type="button"
                className="btn btn-primary"
                disabled={live.total < 1}
                onClick={handleSaveTimer}
              >
                <Check size={17} />
                Save Nursing Log
              </button>
            </div>
          </div>
        </>
      ) : (
        <form className="form-stack" onSubmit={handleSaveManual}>
          <div className="form-row-2">
            <div>
              <label className="field-label" htmlFor="manual-left">
                Left Side (minutes)
              </label>
              <input
                id="manual-left"
                className="input"
                type="number"
                min="0"
                max="120"
                step="1"
                value={manualLeftMin}
                onChange={(e) => setManualLeftMin(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="manual-right">
                Right Side (minutes)
              </label>
              <input
                id="manual-right"
                className="input"
                type="number"
                min="0"
                max="120"
                step="1"
                value={manualRightMin}
                onChange={(e) => setManualRightMin(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="field-label">Ended on Side</label>
            <div className="segmented">
              <button
                type="button"
                className={`seg-btn ${manualLastSide === 'left' ? 'active' : ''}`}
                onClick={() => setManualLastSide('left')}
              >
                Left
              </button>
              <button
                type="button"
                className={`seg-btn ${manualLastSide === 'right' ? 'active' : ''}`}
                onClick={() => setManualLastSide('right')}
              >
                Right
              </button>
            </div>
          </div>

          <SplitDateTimeFields
            idPrefix="manual-nursing"
            dateLabel="Date"
            timeLabel="Time Started"
            dateValue={manualDate}
            timeValue={manualTime}
            onDateChange={(d) => {
              setManualDate(d);
              setTimeManuallyEdited(true);
            }}
            onTimeChange={(t) => {
              setManualTime(t);
              setTimeManuallyEdited(true);
            }}
          />

          <div>
            <label className="field-label" htmlFor="manual-nursing-notes">
              Notes (optional)
            </label>
            <input
              id="manual-nursing-notes"
              className="input"
              type="text"
              placeholder="Any observations..."
              value={manualNotes}
              onChange={(e) => setManualNotes(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary">
            <Check size={17} />
            Save Past Nursing Session
          </button>
        </form>
      )}
    </div>
  );
}
