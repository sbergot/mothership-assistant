import { useState } from "react";
import { initCharacter } from "Services/characterServices";
import { Character } from "Rules/types";
import { GainStress } from "./GainStress";
import { NoteTraumaResponse } from "./NoteTraumaResponse";
import { PersonalDetails } from "./PersonalDetails";
import { RollEquipment } from "./RollEquipment";
import { RollHealth } from "./RollHealth";
import { RollSaves } from "./RollSaves";
import { RollStats } from "./RollStats";
import { SelectClass } from "./SelectClass";
import { SelectSkills } from "./SelectSkills";
import { StepProps } from "./types";

const Steps: ((props: StepProps) => JSX.Element)[] = [
  RollStats,
  RollSaves,
  SelectClass,
  RollHealth,
  GainStress,
  NoteTraumaResponse,
  SelectSkills,
  RollEquipment,
  PersonalDetails,
];

const stepLabels = [
  "Roll stats",
  "Roll saves",
  "Choose class",
  "Roll health",
  "Gain stress",
  "Trauma response",
  "Choose skills",
  "Equipment",
  "Personal details",
];

interface Props {
  onComplete(character: Character): void;
  onCancel?(): void;
}

export function CharacterCreation({ onComplete, onCancel }: Props) {
  const [character, setCharacter] = useState(initCharacter());
  const [step, setStep] = useState(0);

  function next(updatedCharacter: Character) {
    if (Steps[step + 1] === undefined) {
      onComplete(updatedCharacter);
    } else {
      setCharacter(updatedCharacter);
      setStep((current) => current + 1);
    }
  }

  const Step = Steps[step];
  if (Step === undefined) return <div>Unable to load character creation step.</div>;

  const progress = ((step + 1) / Steps.length) * 100;

  return (
    <div className="character-creation-shell">
      <aside className="creator-sidebar" aria-label="Character creation progress">
        <div className="creator-brand">
          <span className="creator-brand-mark" aria-hidden="true">M</span>
          <span className="creator-brand-copy">
            <strong>MOTHERSHIP</strong>
            <small>ASSISTANT</small>
          </span>
        </div>

        <div className="creator-brand-heading">Character creation</div>
        <ol className="creator-step-list">
          {stepLabels.map((label, index) => {
            const isActive = index === step;
            const isComplete = index < step;
            return (
              <li key={label}>
                <button
                  type="button"
                  className={`creator-step-button${isActive ? " is-active" : ""}${isComplete ? " is-complete" : ""}`}
                  disabled={index > step}
                  onClick={() => setStep(index)}
                  aria-current={isActive ? "step" : undefined}
                >
                  <span className="creator-step-number">{isComplete ? "✓" : index + 1}</span>
                  <span>{label}</span>
                </button>
              </li>
            );
          })}
        </ol>

        {onCancel && (
          <div className="creator-sidebar-footer">
            <button type="button" className="creator-exit-button" onClick={onCancel}>
              Back to main menu
            </button>
          </div>
        )}
      </aside>

      <main className="creator-main">
        <div className="creator-main-inner">
          <header className="creator-topbar">
            <div>
              <div className="creator-topbar-kicker">Character creation</div>
              <h1 className="creator-topbar-title">Create your character</h1>
            </div>
            <div className="creator-step-count">STEP {step + 1} / {Steps.length}</div>
          </header>

          <div
            className="creator-progress"
            role="progressbar"
            aria-label="Character creation progress"
            aria-valuemin={1}
            aria-valuemax={Steps.length}
            aria-valuenow={step + 1}
          >
            <span style={{ width: `${progress}%` }} />
          </div>

          <section className="creator-content" aria-live="polite">
            <Step character={character} onConfirm={next} />
            <div className="creator-step-actions">
              <button
                type="button"
                className="creator-back-button"
                disabled={step === 0}
                onClick={() => setStep((current) => Math.max(0, current - 1))}
              >
                Previous step
              </button>
              <span className="creator-step-hint">
                {step === Steps.length - 1
                  ? "Confirm to save your character"
                  : "Complete this step to continue"}
              </span>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
