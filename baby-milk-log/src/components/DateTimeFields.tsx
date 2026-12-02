interface SplitDateTimeFieldsProps {
  idPrefix: string;
  dateLabel?: string;
  timeLabel?: string;
  dateValue: string;
  timeValue: string;
  onDateChange: (nextDate: string) => void;
  onTimeChange: (nextTime: string) => void;
}

export function SplitDateTimeFields({
  idPrefix,
  dateLabel = 'Date',
  timeLabel = 'Time',
  dateValue,
  timeValue,
  onDateChange,
  onTimeChange,
}: SplitDateTimeFieldsProps) {
  return (
    <div className="form-row-2">
      <div>
        <label className="field-label" htmlFor={`${idPrefix}-date`}>
          {dateLabel}
        </label>
        <input
          id={`${idPrefix}-date`}
          className="input"
          type="date"
          value={dateValue}
          onChange={(e) => onDateChange(e.target.value)}
        />
      </div>
      <div>
        <label className="field-label" htmlFor={`${idPrefix}-time`}>
          {timeLabel}
        </label>
        <input
          id={`${idPrefix}-time`}
          className="input"
          type="time"
          value={timeValue}
          onChange={(e) => onTimeChange(e.target.value)}
        />
      </div>
    </div>
  );
}
