import { useEffect, useRef, useState } from 'react';
import { Baby } from 'lucide-react';
import type { BabyProfile } from '../types';
import { formatBabyAge } from '../utils/format';
import { formatGenderLabel, getFormulaStageGuide } from '../utils/formulaGuide';

interface WelcomeSplashProps {
  profile: BabyProfile;
  onDone: () => void;
}

export function WelcomeSplash({ profile, onDone }: WelcomeSplashProps) {
  const [fading, setFading] = useState(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 720);
    const doneTimer = window.setTimeout(() => onDoneRef.current(), 950);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  const babyName = profile.name.trim();
  const hasCustomName = Boolean(babyName && babyName.toLowerCase() !== 'baby');
  const genderText = formatGenderLabel(profile.gender);
  const ageText =
    formatBabyAge(profile.birthDate) || getFormulaStageGuide(profile.ageStage).shortLabel;

  return (
    <div
      className={`welcome-splash ${fading ? 'fading' : ''}`}
      role="status"
      aria-label="Welcome to MilkBloom"
      onClick={onDone}
    >
      <div className="welcome-card">
        <div className="welcome-logo" aria-hidden="true">
          <Baby size={36} />
        </div>
        <h2 className="welcome-title">MilkBloom</h2>
        <p className="welcome-greeting">
          {hasCustomName ? `Welcome back, ${babyName}` : 'Baby Feeding & Care Log'}
        </p>
        <p className="welcome-age">
          {genderText ? `${genderText} • ` : ''}
          {ageText}
        </p>
      </div>
    </div>
  );
}
