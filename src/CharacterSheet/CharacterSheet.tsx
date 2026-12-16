import { GameMessage, Log, MessageContext } from "Messages/types";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ShowMessage } from "Messages/ShowMessage";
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
import { RollWound } from "./RollWound";
import { ViewBleeding } from "./ViewBleeding";
import { RollRest } from "./RollRest";
import { AddCredits } from "./AddCredits";
import { ViewTrinket } from "./ViewTrinket";
import { ViewPatch } from "./ViewPatch";
import { Notes } from "./Notes";
import { PlayerView } from "Root/routes";
import { CompanionSidebar } from "UI/CompanionSidebar";

export function CharacterSheet({
  character,
  setCharacter,
  log,
  mode,
  setMode,
  connectionStatus,
  sessionCode,
  view,
  onViewChange,
  onHome,
}: ReadWriteCharacter & Log & SetMode & {
  mode: Modes;
  connectionStatus?: "connecting" | "connected" | "error" | "disconnected" | "offline";
  sessionCode?: string;
  view: PlayerView;
  onViewChange(view: PlayerView): void;
  onHome(): void;
}) {
  const sheetTab = view === "gear" || view === "crew" ? view : "character";
  const onlinePanelOpen = view === "online";
  const rollPanelOpen = view === "roll";
  const statusLabel = connectionStatus === "connected" ? "Connected" : connectionStatus === "connecting" ? "Connecting" : connectionStatus === "error" ? "Connection error" : connectionStatus === "disconnected" ? "Disconnected" : "Offline";

  function selectSheetTab(tab: PlayerView) {
    back();
    onViewChange(tab);
  }
  function setRollPanelOpen(open: boolean) { onViewChange(open ? "roll" : "character"); }
  function setOnlinePanelOpen(open: boolean) { onViewChange(open ? "online" : "character"); }

  function back() {
    setMode({ mode: "CharacterSheet" });
  }
  const wallet: Wallet = {
    credits: character.credits,
    pay(amout) {
      setCharacter((char) => ({ ...char, credits: char.credits - amout }));
    },
  };

  type ResultSection = "character" | "gear" | "crew";
  type LocalResult = { id: number; message: GameMessage; section: ResultSection };
  const [localResults, setLocalResults] = useState<LocalResult[]>([]);
  const resultSequence = useRef(0);
  const actionModalRef = useRef<HTMLElement | null>(null);

  function logForSection(section: ResultSection) {
    return (message: GameMessage) => {
      log(message);
      // A result belongs to the routed section, even when it was triggered
      // from the session log. The desktop overview already shows Gear.
      if (sheetTab !== section && !(sheetTab === "character" && section === "gear" && window.matchMedia("(min-width: 761px)").matches)) {
        onViewChange(section);
      }
      resultSequence.current += 1;
      setLocalResults((current) => [
        ...current,
        { id: resultSequence.current, message, section },
      ].slice(-15));
    };
  }

  const modalSection: ResultSection =
    mode.mode === "ViewContractor" || mode.mode === "AddContractor"
      ? "crew"
      : mode.mode === "RollAttack" || mode.mode === "AddWeapon" || mode.mode === "ViewWeapon" ||
          mode.mode === "AddArmor" || mode.mode === "ViewArmor" || mode.mode === "AddEquipment" ||
          mode.mode === "ViewEquipment" || mode.mode === "AddCredits" || mode.mode === "AddCustomItem" ||
          mode.mode === "ViewTrinket" || mode.mode === "ViewPatch"
        ? "gear"
        : "character";
  const modalLog = logForSection(modalSection);

  useEffect(() => {
    if (mode.mode === "CharacterSheet") return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMode({ mode: "CharacterSheet" });
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    actionModalRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [mode.mode, setMode]);

  let actionContent: ReactNode = null;
  if (mode.mode === "AddCondition") {
    actionContent = <AddCondition character={character} setCharacter={setCharacter} setMode={setMode} />;
  } else if (mode.mode === "ViewCondition") {
    actionContent = <ViewCondition character={character} setCharacter={setCharacter} setMode={setMode} condition={mode.condition} />;
  } else if (mode.mode === "ViewBleeding") {
    actionContent = <ViewBleeding character={character} setCharacter={setCharacter} setMode={setMode} />;
  } else if (mode.mode === "ViewTrinket") {
    actionContent = <ViewTrinket character={character} setMode={setMode} />;
  } else if (mode.mode === "ViewPatch") {
    actionContent = <ViewPatch character={character} setMode={setMode} />;
  } else if (mode.mode === "SelectSkill") {
    actionContent = <PickSkill character={character} setMode={setMode} />;
  } else if (mode.mode === "StartTrainingSkill") {
    actionContent = <StartTrainingSkill character={character} setCharacter={setCharacter} setMode={setMode} skill={mode.skill} />;
  } else if (mode.mode === "TrainSkill") {
    actionContent = <TrainSkill character={character} setCharacter={setCharacter} setMode={setMode} />;
  } else if (mode.mode === "ViewSkill") {
    actionContent = <ViewSkill setCharacter={setCharacter} setMode={setMode} skill={mode.skill} />;
  } else if (mode.mode === "AddWeapon") {
    actionContent = <AddWeapon setCharacter={setCharacter} setMode={setMode} wallet={wallet} strength={character.strength} />;
  } else if (mode.mode === "AddArmor") {
    actionContent = <AddArmor character={character} setCharacter={setCharacter} setMode={setMode} wallet={wallet} />;
  } else if (mode.mode === "AddEquipment") {
    actionContent = <AddEquipment setCharacter={setCharacter} setMode={setMode} wallet={wallet} />;
  } else if (mode.mode === "AddCredits") {
    actionContent = <AddCredits character={character} setCharacter={setCharacter} back={back} />;
  } else if (mode.mode === "ViewContractor") {
    const contractor = character.contractors.find((c) => c.id === mode.contractorId);
    actionContent = contractor ? (
      <ContractorSheet setCharacter={setCharacter} back={back} wallet={wallet} contractor={contractor} log={logForSection("crew")} />
    ) : <p className="p-4 text-center">This contractor is no longer available.</p>;
  } else if (mode.mode === "AddCustomItem") {
    actionContent = <AddCustomItem setCharacter={setCharacter} setMode={setMode} />;
  } else if (mode.mode === "AddContractor") {
    actionContent = <AddContractor character={character} setCharacter={setCharacter} setMode={setMode} />;
  } else if (mode.mode === "ViewWeapon") {
    const weapon = character.weapons.find((item) => item.id === mode.weaponId);
    actionContent = weapon ? <ViewWeapon setCharacter={setCharacter} setMode={setMode} weapon={weapon} wallet={wallet} /> : <p className="p-4 text-center">This weapon is no longer available.</p>;
  } else if (mode.mode === "ViewArmor") {
    const armor = character.armor.find((item) => item.id === mode.armorId);
    actionContent = armor ? <ViewArmor character={character} setCharacter={setCharacter} setMode={setMode} armor={armor} /> : <p className="p-4 text-center">This armor is no longer available.</p>;
  } else if (mode.mode === "ViewEquipment") {
    const equipment = character.equipment.find((item) => item.id === mode.equipmentId);
    actionContent = equipment ? <ViewEquipment setCharacter={setCharacter} setMode={setMode} equipment={equipment} /> : <p className="p-4 text-center">This equipment is no longer available.</p>;
  } else if (mode.mode === "EditStats") {
    actionContent = <EditStats character={character} setCharacter={setCharacter} back={back} />;
  } else if (mode.mode === "RollStat") {
    actionContent = <RollStat character={character} setCharacter={setCharacter} log={modalLog} setMode={setMode} />;
  } else if (mode.mode === "RollAttack") {
    actionContent = <RollStat character={character} setCharacter={setCharacter} log={modalLog} setMode={setMode} weaponId={mode.weaponId} />;
  } else if (mode.mode === "RollSave") {
    actionContent = <RollSave character={character} setCharacter={setCharacter} log={modalLog} setMode={setMode} />;
  } else if (mode.mode === "RollRest") {
    actionContent = <RollRest character={character} setCharacter={setCharacter} log={modalLog} setMode={setMode} />;
  } else if (mode.mode === "PanicCheck") {
    actionContent = <RollPanic character={character} setCharacter={setCharacter} log={modalLog} setMode={setMode} />;
  } else if (mode.mode === "TakeDamage") {
    actionContent = <TakeDamage setCharacter={setCharacter} log={modalLog} setMode={setMode} />;
  } else if (mode.mode === "RollWound") {
    actionContent = <RollWound character={character} setCharacter={setCharacter} log={modalLog} setMode={setMode} />;
  }

  const modalTitle = (() => {
    switch (mode.mode) {
      case "AddCondition": return "Add condition";
      case "ViewCondition": return "Condition details";
      case "ViewBleeding": return "Bleeding";
      case "ViewTrinket": return "Trinket";
      case "ViewPatch": return "Patch";
      case "SelectSkill": return "Train a skill";
      case "StartTrainingSkill": return "Start skill training";
      case "TrainSkill": return "Skill training";
      case "ViewSkill": return "Skill details";
      case "AddWeapon": return "Add weapon";
      case "AddArmor": return "Add armor";
      case "AddEquipment": return "Add equipment";
      case "AddCredits": return "Credits";
      case "ViewContractor": return "Contractor";
      case "AddCustomItem": return "Custom item";
      case "AddContractor": return "Add contractor";
      case "ViewWeapon": return "Weapon details";
      case "ViewArmor": return "Armor details";
      case "ViewEquipment": return "Equipment details";
      case "EditStats": return "Edit stats and saves";
      case "RollStat": return "Stat check";
      case "RollAttack": return "Attack roll";
      case "RollSave": return "Save check";
      case "RollRest": return "Rest check";
      case "PanicCheck": return "Panic check";
      case "TakeDamage": return "Take damage";
      case "RollWound": return "Roll wound";
      default: return "Character action";
    }
  })();

  function renderLocalResults(section: ResultSection) {
    const results = localResults.filter((item) => item.section === section).slice(-3);
    if (!results.length) return null;
    const resultContext: MessageContext = {
      type: "player",
      isOwnMessage: true,
      character,
      setCharacter,
      setMode,
      log: logForSection(section),
    };
    return (
      <aside className="sheet-local-results" aria-live="polite" aria-label="Recent roll results">
        <header className="sheet-local-results-header">
          <strong>Recent results</strong>
          <button type="button" onClick={() => setLocalResults((current) => current.filter((item) => item.section !== section))}>Clear</button>
        </header>
        {results.map((item) => (
          <div className="sheet-local-result" key={item.id}>
            <ShowMessage message={item.message} context={resultContext} />
          </div>
        ))}
      </aside>
    );
  }

  return (
    <div className="companion-app-shell player-app-shell">
      <CompanionSidebar
        brandLabel="COMPANION"
        onHome={onHome}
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
                log={logForSection("character")}
              />
              <Stats character={character} setMode={setMode} />
              <Skills character={character} setMode={setMode} />
              {renderLocalResults("character")}
            </section>

            <section id="character-sheet-gear-panel" className="sheet-section sheet-gear" aria-label="Weapons and equipment">
              <Weapons character={character} setMode={setMode} log={logForSection("gear")} setCharacter={setCharacter} strength={character.strength} />
              {renderLocalResults("gear")}
              <Armor character={character} setMode={setMode} />
              <Equipment character={character} setMode={setMode} />
              <Notes character={character} setCharacter={setCharacter} />
            </section>

            <section id="character-sheet-crew-panel" className="sheet-section sheet-crew" aria-label="Contractors">
              <Contractors character={character} setMode={setMode} />
              {renderLocalResults("crew")}
            </section>
          </div>
        </div>
      </main>

      {actionContent !== null && mode.mode !== "CharacterSheet" && (
        <div
          className="companion-dialog-backdrop companion-action-modal-backdrop"
          role="presentation"
          onClick={back}
          tabIndex={-1}
        >
          <section
            className="companion-dialog companion-action-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="character-action-modal-title"
            onClick={(event) => event.stopPropagation()}
            tabIndex={-1}
            ref={actionModalRef}
          >
            <header>
              <h2 id="character-action-modal-title">{modalTitle}</h2>
              <button type="button" aria-label="Close action window" onClick={back}>×</button>
            </header>
            <div className="companion-action-modal-content">{actionContent}</div>
          </section>
        </div>
      )}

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
