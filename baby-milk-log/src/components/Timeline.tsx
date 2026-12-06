import { useState } from 'react';
import { Droplets, HeartHandshake, Lock, Milk, Moon, Pencil, Trash2 } from 'lucide-react';
import type { LogEntry, LogType, ParentRole, VolumeUnit } from '../types';
import {
  formatDateHeader,
  formatDurationShort,
  formatMinutesShort,
  formatTime,
  formatVolume,
  getLocalDateKey,
} from '../utils/format';

interface TimelineProps {
  entries: LogEntry[];
  unit: VolumeUnit;
  isAdmin: boolean;
  onEdit: (entry: LogEntry) => void;
  onDelete: (id: string) => void;
}

type FilterOption = 'all' | LogType;
type ParentFilter = 'all' | ParentRole;

const FILTER_LABELS: { id: FilterOption; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'nursing', label: 'Nursing' },
  { id: 'bottle', label: 'Bottle' },
  { id: 'diaper', label: 'Diapers' },
  { id: 'sleep', label: 'Sleep' },
];

export function Timeline({ entries, unit, isAdmin, onEdit, onDelete }: TimelineProps) {
  const [filter, setFilter] = useState<FilterOption>('all');
  const [parentFilter, setParentFilter] = useState<ParentFilter>('all');

  const filtered = entries
    .filter((e) => !e.deletedAt)
    .filter((e) => (filter === 'all' ? true : e.type === filter))
    .filter((e) => (parentFilter === 'all' ? true : e.createdByRole === parentFilter))
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const grouped = new Map<string, LogEntry[]>();
  for (const item of filtered) {
    const key = getLocalDateKey(item.timestamp);
    const list = grouped.get(key) ?? [];
    list.push(item);
    grouped.set(key, list);
  }

  return (
    <div className="card">
      <div className="section-header">
        <h2 className="section-title">Activity History</h2>
        <span className="hero-detail">
          {filtered.length} log{filtered.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="filter-row" role="tablist" aria-label="Filter logs">
        {FILTER_LABELS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`chip ${filter === tab.id ? 'selected' : ''}`}
            onClick={() => setFilter(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="filter-row" aria-label="Filter by parent">
        {(
          [
            { id: 'all', label: 'Both Parents' },
            { id: 'husband', label: 'Husband' },
            { id: 'wife', label: 'Wife' },
          ] as { id: ParentFilter; label: string }[]
        ).map((p) => (
          <button
            key={p.id}
            type="button"
            className={`chip ${parentFilter === p.id ? 'selected-diaper' : ''}`}
            style={{ padding: '5px 11px', fontSize: '0.78rem' }}
            onClick={() => setParentFilter(p.id)}
          >
            {p.label}
          </button>
        ))}
      </div>

      {!isAdmin && (
        <div className="alert-banner info" style={{ marginBottom: 12 }}>
          <Lock size={14} />
          <span>Member mode: editing/deleting logs requires Admin mode in Settings.</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="empty-state">
          <p style={{ margin: '0 0 6px', fontWeight: 700 }}>No logs yet</p>
          <p style={{ margin: 0, fontSize: '0.88rem' }}>
            Use the Nursing, Bottle, Diaper, or Sleep tabs to add your first entry.
          </p>
        </div>
      ) : (
        Array.from(grouped.entries()).map(([dateKey, items]) => (
          <div key={dateKey} className="date-group">
            <h3 className="date-group-header">{formatDateHeader(dateKey)}</h3>
            <div className="entry-list">
              {items.map((entry) => (
                <EntryRow
                  key={entry.id}
                  entry={entry}
                  unit={unit}
                  isAdmin={isAdmin}
                  onEdit={() => onEdit(entry)}
                  onDelete={() => onDelete(entry.id)}
                />
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

function EntryRow({
  entry,
  unit,
  isAdmin,
  onEdit,
  onDelete,
}: {
  entry: LogEntry;
  unit: VolumeUnit;
  isAdmin: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  let icon = <Milk size={18} />;
  let title = '';
  let meta = '';

  switch (entry.type) {
    case 'nursing': {
      icon = <HeartHandshake size={18} />;
      const total = entry.leftSeconds + entry.rightSeconds;
      title = `Nursing • ${formatDurationShort(total)}`;
      meta = `L ${formatDurationShort(entry.leftSeconds)} • R ${formatDurationShort(
        entry.rightSeconds
      )} • Ended ${entry.lastSide === 'left' ? 'Left' : 'Right'}`;
      break;
    }
    case 'bottle':
      icon = <Milk size={18} />;
      title = `Bottle • ${formatVolume(entry.amountMl, unit)}`;
      meta =
        entry.milkType === 'breast_milk'
          ? 'Expressed breast milk'
          : entry.scoops
            ? `Formula • ${entry.scoops} scoop${entry.scoops === 1 ? '' : 's'}`
            : 'Formula';
      break;
    case 'diaper':
      icon = <Droplets size={18} />;
      title =
        entry.diaperType === 'both'
          ? 'Diaper • Wet + Dirty'
          : entry.diaperType === 'wet'
            ? 'Diaper • Wet'
            : 'Diaper • Dirty';
      meta = 'Diaper change';
      break;
    case 'sleep': {
      icon = <Moon size={18} />;
      const endIso =
        entry.endTimestamp ??
        new Date(new Date(entry.timestamp).getTime() + entry.durationMinutes * 60000).toISOString();
      title = `Sleep • ${formatMinutesShort(entry.durationMinutes)}`;
      meta = `${formatTime(entry.timestamp)} → ${formatTime(endIso)} (${entry.durationMinutes} min)`;
      break;
    }
  }

  return (
    <div className="entry-card">
      <div className="entry-left">
        <div className={`entry-badge ${entry.type}`} aria-hidden="true">
          {icon}
        </div>
        <div style={{ minWidth: 0 }}>
          <div className="entry-title">{title}</div>
          <div className="entry-meta">{meta}</div>
          {entry.createdBy && (
            <div className="added-by-pill">
              Added by <strong>{entry.createdBy}</strong>
            </div>
          )}
          {entry.notes && <div className="entry-notes">“{entry.notes}”</div>}
        </div>
      </div>

      <div className="entry-right">
        <span className="entry-time">{formatTime(entry.timestamp)}</span>
        {isAdmin && (
          <div className="entry-actions">
            <button
              type="button"
              className="mini-btn"
              onClick={onEdit}
              title="Edit entry"
              aria-label="Edit entry"
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              className="mini-btn delete"
              onClick={onDelete}
              title="Delete entry"
              aria-label="Delete entry"
            >
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
