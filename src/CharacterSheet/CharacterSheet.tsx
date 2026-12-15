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
import { CompanionSidebar } from "UI/CompanionSidebar";

export function CharacterSheet({
  character,
  setCharacter,
  log,
  mode,
  setMode,
  connectionStatus,
  sessionCode,
}: ReadWriteCharacter & Log & SetMode & {
  mode: Modes;
  connectionStatus?: "connecting" | "connected" | "error" | "disconnected" | "offline";
  sessionCode?: string;
}) {
  const [sheetTab, setSheetTab] = useState<"character" | "gear" | "crew">("character");
  const [onlinePanelOpen, setOnlinePanelOpen] = useState(false);
  const [rollPanelOpen, setRollPanelOpen] = useState(false);
  const statusLabel = connectionStatus === "connected" ? "Connected" : connectionStatus === "connecting" ? "Connecting" : connectionStatus === "error" ? "Connection error" : connectionStatus === "disconnected" ? "Disconnected" : "Offline";

  function selectSheetTab(tab: "character" | "gear" | "crew") {
    setSheetTab(tab);
    if (typeof window !== "undefined" && window.matchMedia("(min-width: 761px)").matches) {
      window.requestAnimationFrame(() => {
        document.getElementById(`character-sheet-${tab}-panel`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    }
  }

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
    <div className="companion-app-shell player-app-shell">
      <CompanionSidebar
        brandLabel="COMPANION"
        items={[
          { id: "character", label: "Character", icon: "character", active: sheetTab === "character", onClick: () => selectSheetTab("character") },
          { id: "roll", label: "Roll", icon: "roll", active: rollPanelOpen, onClick: () => setRollPanelOpen(true) },
          { id: "online", label: "Online", icon: "online", badge: connectionStatus === "connected" ? "ON" : "OFF", active: onlinePanelOpen, onClick: () => setOnlinePanelOpen(true) },
          { id: "gear", label: "Gear", icon: "gear", active: sheetTab === "gear", onClick: () => selectSheetTab("gear") },
          { id: "crew", label: "Crew", icon: "crew", badge: character.contractors.length, active: sheetTab === "crew", onClick: () => selectSheetTab("crew") },
        ]}
        footer={(
          <div className="companion-sidebar-session">
            <span className={`companion-status-dot ${connectionStatus === "connected" ? "is-online" : ""}`} />
            <span>{statusLabel}</span>
          </div>
        )}
      />

      <main className="companion-app-workspace">
        <div className="character-sheet-container" data-sheet-tab={sheetTab}>
          <div className="character-sheet-grid">
            <section id="character-sheet-character-panel" className="sheet-section sheet-character" aria-label="Character overview">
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

            <section id="character-sheet-gear-panel" className="sheet-section sheet-gear" aria-label="Weapons and equipment">
              <Weapons character={character} setMode={setMode} log={log} setCharacter={setCharacter} strength={character.strength} />
              <Armor character={character} setMode={setMode} />
              <Equipment character={character} setMode={setMode} />
              <Notes character={character} setCharacter={setCharacter} />
            </section>

            <section id="character-sheet-crew-panel" className="sheet-section sheet-crew" aria-label="Contractors">
              <Contractors character={character} setMode={setMode} />
            </section>
          </div>
        </div>
      </main>

      {rollPanelOpen && (
        <div className="companion-dialog-backdrop" role="presentation" onClick={() => setRollPanelOpen(false)}>
          <section className="companion-dialog" role="dialog" aria-modal="true" aria-labelledby="roll-dialog-title" onClick={(event) => event.stopPropagation()}>
            <header>
              <h2 id="roll-dialog-title">Roll</h2>
              <button type="button" aria-label="Close" onClick={() => setRollPanelOpen(false)}>×</button>
            </header>
            <p>Choose the roll you want to make.</p>
            <div className="companion-dialog-actions">
              <button type="button" className="sheet-dark-button" onClick={() => { setRollPanelOpen(false); setMode({ mode: "RollStat" }); }}>Stat check</button>
              <button type="button" className="sheet-dark-button" onClick={() => { setRollPanelOpen(false); setMode({ mode: "RollSave" }); }}>Save check</button>
              <button type="button" className="sheet-dark-button" onClick={() => { setRollPanelOpen(false); setMode({ mode: "RollRest" }); }}>Rest check</button>
              <button type="button" className="sheet-dark-button" onClick={() => { setRollPanelOpen(false); setMode({ mode: "PanicCheck" }); }}>Panic check</button>
            </div>
          </section>
        </div>
      )}

      {onlinePanelOpen && (
        <div className="companion-dialog-backdrop" role="presentation" onClick={() => setOnlinePanelOpen(false)}>
          <section className="companion-dialog" role="dialog" aria-modal="true" aria-labelledby="online-dialog-title" onClick={(event) => event.stopPropagation()}>
            <header>
              <h2 id="online-dialog-title">Online session</h2>
              <button type="button" aria-label="Close" onClick={() => setOnlinePanelOpen(false)}>×</button>
            </header>
            <div className="companion-dialog-status">
              <span className={`companion-status-dot ${connectionStatus === "connected" ? "is-online" : ""}`} />
              <strong>{statusLabel}</strong>
            </div>
            {sessionCode ? (
              <p>Your character sheet is configured to connect to the Warden session. The connection status updates as the peer connection changes.</p>
            ) : (
              <p>This is a solo session. Join a Warden session from the main menu to sync your character with the crew.</p>
            )}
            {sessionCode && <div className="companion-session-code"><small>SESSION CODE</small><strong>{sessionCode}</strong></div>}
            <button type="button" className="sheet-dark-button" onClick={() => setOnlinePanelOpen(false)}>Close</button>
          </section>
        </div>
      )}
    </div>
  );
}
