import { Log } from "Messages/types";
import { useState } from "react";
import { AddArmor } from "./AddArmor";
import { AddCondition } from "./AddCondition";
import { AddContractor } from "./AddContractor";
import { AddCustomItem } from "./AddCustomItem";
import { AddEquipment } from "./AddEquipment";
import { AddWeapon } from "./AddWeapon";
import { Armor } from "./Armor";
import { Contractors } from "./Contractors";
import { ContractorSheet } from "./Contractors/ContractorSheet";
import { EditStats } from "./EditStats";
import { Equipment } from "./Equipment";
import { Identity } from "./Identity";
import { RollSave } from "./RollSave";
import { RollStat } from "./RollStat";
import { Skills } from "./Skills";
import { PickSkill } from "./Skills/PickSkill";
import { StartTrainingSkill } from "./Skills/StartTrainingSkill";
import { TrainSkill } from "./Skills/TrainSkill";
import { ViewSkill } from "./Skills/ViewSkill";
import { Stats } from "./Stats";
import { Status } from "./Status";
import { Modes, ReadWriteCharacter, SetMode, Wallet } from "./types";
import { ViewArmor } from "./ViewArmor";
import { ViewCondition } from "./ViewCondition";
import { ViewEquipment } from "./ViewEquipment";
import { ViewWeapon } from "./ViewWeapon";
import { Weapons } from "./Weapons";
import { RollPanic } from "./RollPanic";
import { TakeDamage } from "./TakeDamage";
import { updateInList } from "helpers";
import { RollWound } from "./RollWound";
import { ViewBleeding } from "./ViewBleeding";
import { RollRest } from "./RollRest";
import { AddCredits } from "./AddCredits";
import { ViewTrinket } from "./ViewTrinket";
import { ViewPatch } from "./ViewPatch";
import { Notes } from "./Notes";

export function CharacterSheet({
  character,
  setCharacter,
  log,
  mode,
  setMode,
}: ReadWriteCharacter & Log & SetMode & { mode: Modes }) {
  const [sheetTab, setSheetTab] = useState<"character" | "gear" | "crew">("character");

  function back() {
    setMode({ mode: "CharacterSheet" });
  }
  const wallet: Wallet = {
    credits: character.credits,
    pay(amout) {
      setCharacter((char) => ({ ...char, credits: char.credits - amout }));
    },
  };

  if (mode.mode === "AddCondition") {
    return (
      <AddCondition
        character={character}
        setCharacter={setCharacter}
        setMode={setMode}
      />
    );
  }

  if (mode.mode === "ViewCondition") {
    return (
      <ViewCondition
        character={character}
        setCharacter={setCharacter}
        setMode={setMode}
        condition={mode.condition}
      />
    );
  }

  if (mode.mode === "ViewBleeding") {
    return (
      <ViewBleeding
        character={character}
        setCharacter={setCharacter}
        setMode={setMode}
      />
    );
  }

  if (mode.mode === "ViewTrinket") {
    return <ViewTrinket character={character} setMode={setMode} />;
  }

  if (mode.mode === "ViewPatch") {
    return <ViewPatch character={character} setMode={setMode} />;
  }

  if (mode.mode === "SelectSkill") {
    return <PickSkill character={character} setMode={setMode} />;
  }

  if (mode.mode === "StartTrainingSkill") {
    return (
      <StartTrainingSkill
        character={character}
        setCharacter={setCharacter}
        setMode={setMode}
        skill={mode.skill}
      />
    );
  }

  if (mode.mode === "TrainSkill") {
    return (
      <TrainSkill
        character={character}
        setCharacter={setCharacter}
        setMode={setMode}
      />
    );
  }

  if (mode.mode === "ViewSkill") {
    return (
      <ViewSkill
        setCharacter={setCharacter}
        setMode={setMode}
        skill={mode.skill}
      />
    );
  }

  if (mode.mode === "AddWeapon") {
    return (
      <AddWeapon
        setCharacter={setCharacter}
        setMode={setMode}
        wallet={wallet}
        strength={character.strength}
      />
    );
  }

  if (mode.mode === "AddArmor") {
    return (
      <AddArmor character={character} setCharacter={setCharacter} setMode={setMode} wallet={wallet} />
    );
  }

  if (mode.mode === "AddEquipment") {
    return (
      <AddEquipment
        setCharacter={setCharacter}
        setMode={setMode}
        wallet={wallet}
      />
    );
  }

  if (mode.mode === "AddCredits") {
    return (
      <AddCredits
        character={character}
        setCharacter={setCharacter}
        back={back}
      />
    );
  }

  if (mode.mode === "ViewContractor") {
    return (
      <ContractorSheet
        setCharacter={setCharacter}
        back={back}
        wallet={wallet}
        contractor={
          character.contractors.find((c) => c.id === mode.contractorId)!
        }
        log={log}
      />
    );
  }

  if (mode.mode === "AddCustomItem") {
    return <AddCustomItem setCharacter={setCharacter} setMode={setMode} />;
  }

  if (mode.mode === "AddContractor") {
    return (
      <AddContractor
        character={character}
        setCharacter={setCharacter}
        setMode={setMode}
      />
    );
  }

  if (mode.mode === "ViewWeapon") {
    return (
      <ViewWeapon
        setCharacter={setCharacter}
        setMode={setMode}
        weapon={character.weapons.find((c) => c.id === mode.weaponId)!}
        wallet={wallet}
      />
    );
  }

  if (mode.mode === "ViewArmor") {
    return (
      <ViewArmor
        character={character}
        setCharacter={setCharacter}
        setMode={setMode}
        armor={character.armor.find((c) => c.id === mode.armorId)!}
      />
    );
  }

  if (mode.mode === "ViewEquipment") {
    return (
      <ViewEquipment
        setCharacter={setCharacter}
        setMode={setMode}
        equipment={character.equipment.find((c) => c.id === mode.equipmentId)!}
      />
    );
  }

  if (mode.mode === "EditStats") {
    return (
      <EditStats
        character={character}
        setCharacter={setCharacter}
        back={back}
      />
    );
  }

  if (mode.mode === "RollStat") {
    return (
      <RollStat
        character={character}
        setCharacter={setCharacter}
        log={log}
        setMode={setMode}
      />
    );
  }

  if (mode.mode === "RollAttack") {
    const { weaponId } = mode;

    return (
      <RollStat
        character={character}
        setCharacter={setCharacter}
        log={log}
        setMode={setMode}
        weaponId={weaponId}
      />
    );
  }

  if (mode.mode === "RollSave") {
    return (
      <RollSave
        character={character}
        setCharacter={setCharacter}
        log={log}
        setMode={setMode}
      />
    );
  }

  if (mode.mode === "RollRest") {
    return (
      <RollRest
        character={character}
        setCharacter={setCharacter}
        log={log}
        setMode={setMode}
      />
    );
  }

  if (mode.mode === "PanicCheck") {
    return (
      <RollPanic
        character={character}
        setCharacter={setCharacter}
        log={log}
        setMode={setMode}
      />
    );
  }

  if (mode.mode === "TakeDamage") {
    return (
      <TakeDamage setCharacter={setCharacter} log={log} setMode={setMode} />
    );
  }

  if (mode.mode === "RollWound") {
    return (
      <RollWound
        character={character}
        setCharacter={setCharacter}
        log={log}
        setMode={setMode}
      />
    );
  }

  return (
    <div className="character-sheet-container" data-sheet-tab={sheetTab}>
      <nav className="character-sheet-mobile-tabs" role="tablist" aria-label="Character sheet sections">
        <button
          type="button"
          role="tab"
          aria-selected={sheetTab === "character"}
          aria-controls="character-sheet-character-panel"
          className={sheetTab === "character" ? "sheet-tab sheet-tab-active" : "sheet-tab"}
          onClick={() => setSheetTab("character")}
        >
          Character
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sheetTab === "gear"}
          aria-controls="character-sheet-gear-panel"
          className={sheetTab === "gear" ? "sheet-tab sheet-tab-active" : "sheet-tab"}
          onClick={() => setSheetTab("gear")}
        >
          Gear
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sheetTab === "crew"}
          aria-controls="character-sheet-crew-panel"
          className={sheetTab === "crew" ? "sheet-tab sheet-tab-active" : "sheet-tab"}
          onClick={() => setSheetTab("crew")}
        >
          Crew
          {character.contractors.length > 0 && <span className="sheet-tab-count">{character.contractors.length}</span>}
        </button>
      </nav>

      <div className="character-sheet-grid">
        <section id="character-sheet-character-panel" className="sheet-section sheet-character" role="tabpanel" aria-label="Character overview">
          <Identity character={character} setCharacter={setCharacter} />
          <Status
            character={character}
            setCharacter={setCharacter}
            setMode={setMode}
            log={log}
          />
          <Stats character={character} setMode={setMode} />
          <Skills character={character} setMode={setMode} />
        </section>

        <section id="character-sheet-gear-panel" className="sheet-section sheet-gear" role="tabpanel" aria-label="Weapons and equipment">
          <Weapons character={character} setMode={setMode} log={log} setCharacter={setCharacter} strength={character.strength} />
          <Armor character={character} setMode={setMode} />
          <Equipment character={character} setMode={setMode} />
          <Notes character={character} setCharacter={setCharacter} />
        </section>

        <section id="character-sheet-crew-panel" className="sheet-section sheet-crew" role="tabpanel" aria-label="Contractors">
          <Contractors character={character} setMode={setMode} />
        </section>
      </div>
    </div>
  );
}
