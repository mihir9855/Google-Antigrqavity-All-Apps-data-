import { useEffect, useState } from 'react';
import { BookOpen, Check, ChevronDown, ChevronUp } from 'lucide-react';
import type { BabyProfile, BottleEntry, BottleMilkType, FormulaStageId } from '../types';
import {
  combineLocalDateAndTime,
  mlToOz,
  ozToMl,
  toLocalDateInputValue,
  toLocalTimeInputValue,
} from '../utils/format';
import {
  ALL_AGE_STAGES,
  calculateScoopsFromMl,
  calculateScoopsFromOz,
  getPersonalizedFormulaSuggestion,
  NAN_PRO_1_CHART,
  NAN_PRO_1_META,
} from '../utils/formulaGuide';
import { createId } from '../utils/storage';
import { SplitDateTimeFields } from './DateTimeFields';

interface BottlePanelProps {
  profile: BabyProfile;
  onChangeAgeStage: (stage: FormulaStageId) => void;
  onOpenSettings: () => void;
  onSaveEntry: (entry: BottleEntry) => void;
}

const ML_PRESETS = [60, 90, 120, 150, 180, 210];
const OZ_PRESETS = [2, 3, 4, 5, 6, 7];

export function BottlePanel({
  profile,
  onChangeAgeStage,
  onOpenSettings,
  onSaveEntry,
}: BottlePanelProps) {
  const unit = profile.unit;
  const ageStage = profile.ageStage;
  const suggestion = getPersonalizedFormulaSuggestion(profile);
  const stageGuide = suggestion.stageGuide;
  const recommendedAmount = unit === 'ml' ? suggestion.suggestedMl : suggestion.suggestedOz;

  const [milkType, setMilkType] = useState<BottleMilkType>('formula');
  const [amountInput, setAmountInput] = useState<string>(() => String(recommendedAmount));
  const [scoopsInput, setScoopsInput] = useState<string>(() =>
    String(suggestion.suggestedScoops)
  );
  const [scoopsEdited, setScoopsEdited] = useState(false);
  const [showFullChart, setShowFullChart] = useState(false);
  const [dateInput, setDateInput] = useState(() => toLocalDateInputValue());
  const [timeInput, setTimeInput] = useState(() => toLocalTimeInputValue());
  const [notes, setNotes] = useState('');

  useEffect(() => {
    setAmountInput(String(recommendedAmount));
    setScoopsInput(String(suggestion.suggestedScoops));
    setScoopsEdited(false);
  }, [unit, recommendedAmount, suggestion.suggestedScoops]);

  const presets = unit === 'ml' ? ML_PRESETS : OZ_PRESETS;
  const numericAmount = Number(amountInput) || 0;

  const autoScoops =
    unit === 'oz'
      ? calculateScoopsFromOz(numericAmount)
      : calculateScoopsFromMl(numericAmount);

  useEffect(() => {
    if (!scoopsEdited) {
      setScoopsInput(String(autoScoops));
    }
  }, [autoScoops, scoopsEdited]);

  const numericScoops = Math.max(0, Number(scoopsInput) || 0);
  const approxPowderGrams = Math.round(numericScoops * NAN_PRO_1_META.scoopGrams * 10) / 10;

  const handleSelectPreset = (val: number) => {
    setAmountInput(String(val));
    setScoopsEdited(false);
  };

  const handleUseRecommended = () => {
    setAmountInput(String(recommendedAmount));
    setScoopsInput(String(suggestion.suggestedScoops));
    setScoopsEdited(false);
  };

  const babyDisplayName = profile.name.trim() || 'Baby';
  const missingDetails = profile.gender === 'unspecified' || !profile.weightKg.trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (numericAmount <= 0) return;

    const amountMl = unit === 'oz' ? ozToMl(numericAmount) : Math.round(numericAmount);
    const combined = combineLocalDateAndTime(dateInput, timeInput);
    onSaveEntry({
      id: createId(),
      type: 'bottle',
      timestamp: combined ? combined.toISOString() : new Date().toISOString(),
      milkType,
      amountMl,
      scoops: milkType === 'formula' && numericScoops > 0 ? numericScoops : undefined,
      notes: notes.trim() || undefined,
    });
    setNotes('');
    setDateInput(toLocalDateInputValue());
    setTimeInput(toLocalTimeInputValue());
  };

  return (
    <div className="card">
      <div className="section-header">
        <h2 className="section-title">Bottle Feeding</h2>
        <span className="hero-detail">
          {unit === 'ml'
            ? `≈ ${mlToOz(numericAmount)} oz`
            : `≈ ${ozToMl(numericAmount)} ml`}
        </span>
      </div>

      <form className="form-stack" onSubmit={handleSubmit}>
        <div>
          <label className="field-label">Milk Type</label>
          <div className="segmented">
            <button
              type="button"
              className={`seg-btn ${milkType === 'formula' ? 'active' : ''}`}
              onClick={() => setMilkType('formula')}
            >
              NAN PRO 1 / Formula
            </button>
            <button
              type="button"
              className={`seg-btn ${milkType === 'breast_milk' ? 'active' : ''}`}
              onClick={() => setMilkType('breast_milk')}
            >
              Breast Milk (Expressed)
            </button>
          </div>
        </div>

        {milkType === 'formula' && (
          <div className="guide-box">
            <div className="guide-header">
              <div className="guide-title">
                <BookOpen size={15} />
                <span>{NAN_PRO_1_META.brandName} •</span>
                <select
                  aria-label="Select baby age stage"
                  className="guide-age-select"
                  value={ageStage}
                  onChange={(e) => onChangeAgeStage(e.target.value as FormulaStageId)}
                >
                  {ALL_AGE_STAGES.map((stage) => (
                    <option key={stage.id} value={stage.id}>
                      {stage.shortLabel}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className="text-link-btn"
                style={{ padding: '2px 6px', fontSize: '0.78rem' }}
                onClick={() => setShowFullChart((v) => !v)}
              >
                {showFullChart ? (
                  <>
                    Hide Chart <ChevronUp size={13} style={{ verticalAlign: '-2px' }} />
                  </>
                ) : (
                  <>
                    Full Chart <ChevronDown size={13} style={{ verticalAlign: '-2px' }} />
                  </>
                )}
              </button>
            </div>

            <div className="guide-summary">
              <div style={{ marginBottom: 4 }}>
                Suggested for <strong>{babyDisplayName}</strong>
                {suggestion.profileSummary ? ` (${suggestion.profileSummary})` : ''}:
              </div>
              {suggestion.basis === 'weight_and_age' ? (
                <>
                  <strong>{suggestion.suggestedMl} ml</strong> ({suggestion.suggestedOz} fl. oz.)
                  previously boiled water + <strong>{suggestion.suggestedScoops} scoops</strong> •{' '}
                  <strong>{suggestion.feedsPerDay} feeds/day</strong> (~
                  {suggestion.dailyTargetMl} ml/day at 150 ml/kg)
                </>
              ) : stageGuide.isTinStage ? (
                <>
                  <strong>{stageGuide.waterMl} ml</strong> ({stageGuide.waterOz} fl. oz.) previously
                  boiled water + <strong>{stageGuide.scoops} scoops</strong> •{' '}
                  <strong>{stageGuide.feedsPerDay} feeds/day</strong>
                </>
              ) : (
                <>
                  Reference serve: <strong>{stageGuide.waterMl} ml</strong> ({stageGuide.waterOz}{' '}
                  fl. oz.) + <strong>{stageGuide.scoops} scoops</strong> •{' '}
                  <strong>~{stageGuide.feedsPerDay} feeds/day</strong> with solids
                </>
              )}
            </div>

            <div className="guide-note">
              {stageGuide.isTinStage ? NAN_PRO_1_META.prepNote : NAN_PRO_1_META.olderBabyNote}
              {suggestion.basis === 'age' && suggestion.typicalWeightKg && (
                <>
                  {' '}
                  Typical {stageGuide.shortLabel}{' '}
                  {profile.gender === 'girl' ? 'girl' : 'boy'} weight is ~
                  {suggestion.typicalWeightKg} kg.
                </>
              )}
              {missingDetails && (
                <>
                  {' '}
                  <button
                    type="button"
                    className="text-link-btn"
                    style={{ padding: 0, fontSize: '0.77rem' }}
                    onClick={onOpenSettings}
                  >
                    Add boy/girl &amp; weight in Profile
                  </button>
                </>
              )}
            </div>

            {numericAmount !== recommendedAmount && (
              <div style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className="chip selected"
                  style={{ padding: '5px 11px', fontSize: '0.78rem' }}
                  onClick={handleUseRecommended}
                >
                  Reset to suggested serve ({recommendedAmount} {unit} /{' '}
                  {suggestion.suggestedScoops} scoops)
                </button>
              </div>
            )}

            {showFullChart && (
              <div className="guide-table-wrap">
                <table className="guide-table" aria-label="NAN PRO 1 Feeding Table">
                  <thead>
                    <tr>
                      <th>Age</th>
                      <th>Water (ml / fl.oz.)</th>
                      <th>Scoops</th>
                      <th>Feeds / day</th>
                    </tr>
                  </thead>
                  <tbody>
                    {NAN_PRO_1_CHART.map((row) => (
                      <tr
                        key={row.id}
                        className={row.id === ageStage ? 'current-stage' : undefined}
                      >
                        <td>
                          {row.ageLabel}
                          {row.id === ageStage ? ' ★' : ''}
                        </td>
                        <td>
                          {row.waterMl} ml / {row.waterOz} oz
                        </td>
                        <td>{row.scoops}</td>
                        <td>{row.feedsPerDay}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="guide-note" style={{ padding: '6px 9px', marginTop: 0 }}>
                  Scoop size ≈ {NAN_PRO_1_META.scoopGrams} g • {NAN_PRO_1_META.oneLitreNote}
                </div>
              </div>
            )}
          </div>
        )}

        <div>
          <label className="field-label">
            Quick {milkType === 'formula' ? 'Water ' : ''}Amount ({unit})
          </label>
          <div className="chip-row">
            {presets.map((val) => {
              const isRec = milkType === 'formula' && val === recommendedAmount;
              return (
                <button
                  key={val}
                  type="button"
                  className={`chip ${Number(amountInput) === val ? 'selected' : ''}`}
                  onClick={() => handleSelectPreset(val)}
                >
                  {val} {unit}
                  {isRec ? ' ★' : ''}
                </button>
              );
            })}
          </div>
        </div>

        <div className="form-row-2">
          <div>
            <label className="field-label" htmlFor="bottle-amount">
              {milkType === 'formula' ? `Boiled Water (${unit})` : `Amount (${unit})`}
            </label>
            <input
              id="bottle-amount"
              className="input"
              type="number"
              min={unit === 'ml' ? '1' : '0.1'}
              max={unit === 'ml' ? 500 : 18}
              step={unit === 'ml' ? '1' : '0.1'}
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                setScoopsEdited(false);
              }}
            />
          </div>

          {milkType === 'formula' && (
            <div>
              <label className="field-label" htmlFor="bottle-scoops">
                Formula Scoops ({approxPowderGrams} g)
              </label>
              <input
                id="bottle-scoops"
                className="input"
                type="number"
                min="0"
                max="20"
                step="0.1"
                value={scoopsInput}
                onChange={(e) => {
                  setScoopsInput(e.target.value);
                  setScoopsEdited(true);
                }}
              />
            </div>
          )}
        </div>

        <SplitDateTimeFields
          idPrefix="bottle"
          dateValue={dateInput}
          timeValue={timeInput}
          onDateChange={setDateInput}
          onTimeChange={setTimeInput}
        />

        <div>
          <label className="field-label" htmlFor="bottle-notes">
            Notes (optional)
          </label>
          <input
            id="bottle-notes"
            className="input"
            type="text"
            placeholder="Finished full bottle, lukewarm boiled water, burped..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-bottle" disabled={numericAmount <= 0}>
          <Check size={17} />
          Log Bottle ({numericAmount} {unit}
          {milkType === 'formula' && numericScoops > 0 ? ` • ${numericScoops} scoops` : ''})
        </button>
      </form>
    </div>
  );
}
