import {transportLabel} from "Services/sessionTransport";
import {RouteBoundary} from "UI/RouteBoundary";
import {lazy,Suspense} from "react";
import type {MapSignal,MapSignalRequest} from "Maps/mapSignals";
const PlayerJournal=lazy(()=>import("Journal/JournalWorkspace").then(m=>({default:m.PlayerJournal})));
import type {PublicJournalEntry} from "Journal/journalState";
const PlayerMaps=lazy(()=>import("Maps/MapWorkspace").then(m=>({default:m.PlayerMaps})));
import type { PublicMap, MapMove } from "Maps/mapState";
const PlayerCampaign=lazy(()=>import("Campaign/PlayerCampaign").then(m=>({default:m.PlayerCampaign})));
import type { RevealedElement } from "Rules/types";
import { GameMessage, Log, MessageContext } from "Messages/types";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { RollResultPanel } from "Messages/RollResultPanel";
import { RollDamage } from "./RollDamage";
import { DeathCheck } from "./DeathCheck";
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
  setMode: updateMode,
  connectionStatus,
  connectionDetail,
  pendingCount = 0,
  queueWarning = "",
  revealedElements = [],
  sharedMaps=[],
  mapMoveResult=null,
  mapSignal,sendMapSignal,
  sharedJournal=[],
  requestMapMove=()=>{},
  retryConnection,
  onSessionChange,
  sessionCode,
  view,
  onViewChange,
  onHome,
}: ReadWriteCharacter & Log & SetMode & {
  mode: Modes;
  connectionStatus?: "connecting" | "connected" | "error" | "disconnected" | "offline" | "rejected";
  connectionDetail?: string;
  pendingCount?: number;
  queueWarning?: string;
  revealedElements?: RevealedElement[];
  sharedMaps?:PublicMap[];
  mapMoveResult?:{accepted:boolean;id:string}|null;
  mapSignal?:MapSignal|null;sendMapSignal?(request:MapSignalRequest):void;
  sharedJournal?:PublicJournalEntry[];
  requestMapMove?(move:MapMove):void;
  retryConnection(): void;
  onSessionChange(code: string): void;
  sessionCode?: string;
  view: PlayerView;
  onViewChange(view: PlayerView): void;
  onHome(): void;
}) {
  const [joinCode, setJoinCode] = useState(sessionCode ?? "");
  const sheetTab = view === "gear" || view === "crew" ? view : "character";
  const onlinePanelOpen = view === "online";
  const [mapRollOpen,setMapRollOpen]=useState(false);
  const rollPanelOpen = view === "roll"||view==="maps"&&mapRollOpen;
  const statusLabel = connectionStatus === "connected" ? "Connected" : connectionStatus === "connecting" ? "Connecting" : connectionStatus === "rejected" ? "Access refused" : connectionStatus === "error" ? "Connection error" : connectionStatus === "disconnected" ? "Disconnected" : "Offline";

  function selectSheetTab(tab: PlayerView) {
    back();
    onViewChange(tab);
  }
  function setRollPanelOpen(open: boolean) { if(view==="maps")setMapRollOpen(open);else onViewChange(open ? "roll" : "character"); }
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

  const [results, setResults] = useState<GameMessage[]>([]);
  const actionModalRef = useRef<HTMLElement | null>(null);
  const onRollStart = useCallback(() => setResults([]), []);
  const setMode = useCallback((next: Modes) => {
    setResults([]);
    updateMode(next);
  }, [updateMode]);
  function modalLog(message: GameMessage) {
    log(message);
    setResults((current) => [...current, message]);
  }
  useEffect(() => { setResults([]); }, [mode]);
  const resultContext: MessageContext = {
    type: "player", isOwnMessage: true, character, setCharacter, setMode, log: modalLog,
  };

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
      <ContractorSheet setCharacter={setCharacter} back={back} wallet={wallet} contractor={contractor} log={modalLog} onRollStart={onRollStart} />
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
    actionContent = <RollStat character={character} setCharacter={setCharacter} log={modalLog} onRollStart={onRollStart} setMode={setMode} />;
  } else if (mode.mode === "RollAttack") {
    actionContent = <RollStat character={character} setCharacter={setCharacter} log={modalLog} onRollStart={onRollStart} setMode={setMode} weaponId={mode.weaponId} />;
  } else if (mode.mode === "RollSave") {
    actionContent = <RollSave character={character} setCharacter={setCharacter} log={modalLog} onRollStart={onRollStart} setMode={setMode} />;
  } else if (mode.mode === "RollRest") {
    actionContent = <RollRest character={character} setCharacter={setCharacter} log={modalLog} onRollStart={onRollStart} setMode={setMode} />;
  } else if (mode.mode === "PanicCheck") {
    actionContent = <RollPanic character={character} setCharacter={setCharacter} log={modalLog} onRollStart={onRollStart} setMode={setMode} />;
  } else if (mode.mode === "TakeDamage") {
    actionContent = <TakeDamage character={character} setCharacter={setCharacter} log={modalLog} onRollStart={onRollStart} setMode={setMode} />;
  } else if (mode.mode === "RollResults") {
    actionContent = <></>;
  } else if (mode.mode === "DeathCheck") {
    actionContent = <DeathCheck log={modalLog} onRollStart={onRollStart} back={back} />;
  } else if (mode.mode === "RollDamage") {
    const weapon = character.weapons.find((item) => item.id === mode.weaponId);
    actionContent = weapon ? <RollDamage weapon={weapon} strength={character.strength} setCharacter={setCharacter} log={modalLog} onRollStart={onRollStart} back={back} /> : <p>Weapon no longer available.</p>;
  } else if (mode.mode === "RollWound") {
    actionContent = <RollWound character={character} setCharacter={setCharacter} log={modalLog} onRollStart={onRollStart} setMode={setMode} />;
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
      case "RollResults": return "Roll result";
      case "DeathCheck": return "Death check";
      case "RollDamage": return "Damage roll";
      case "RollWound": return "Roll wound";
      default: return "Character action";
    }
  })();

  return (
    <div className="companion-app-shell player-app-shell">
      <CompanionSidebar
        brandLabel="COMPANION"
        onHome={onHome}
        items={[
          { id: "character", label: "Character", icon: "character", active: view === "character", onClick: () => selectSheetTab("character") },
          { id: "roll", label: "Roll", icon: "roll", active: rollPanelOpen, onClick: () => setRollPanelOpen(true) },
          { id: "online", label: "Online", icon: "online", badge: connectionStatus === "connected" ? "ON" : connectionStatus === "connecting" ? "…" : "OFF", active: onlinePanelOpen, onClick: () => setOnlinePanelOpen(true) },
          { id: "gear", label: "Gear", icon: "gear", active: sheetTab === "gear", onClick: () => selectSheetTab("gear") },
          { id: "journal", label: "Journal", icon: "journal", active: view === "journal", onClick: () => selectSheetTab("journal") },
          { id: "maps", label: "Maps", icon: "map", active: view === "maps", onClick: () => selectSheetTab("maps") },
          { id: "campaign", label: "Campaign", icon: "campaign", active: view === "campaign", onClick: () => selectSheetTab("campaign") },
          { id: "crew", label: "Crew", icon: "crew", badge: character.contractors.length, active: sheetTab === "crew", onClick: () => selectSheetTab("crew") },
        ]}
        footer={(
          <div className="companion-sidebar-session">
            <span className={`companion-status-dot ${connectionStatus === "connected" ? "is-online" : ""}`} />
            <span title={connectionDetail}>{statusLabel}{pendingCount > 0 ? ` · ${pendingCount} pending` : ""}</span>
          </div>
        )}
      />

      <main className="companion-app-workspace"><RouteBoundary routeKey={view}><Suspense fallback={<p role="status">Loading workspace…</p>}>
        {view === "journal" ? <PlayerJournal mapReferences={sharedMaps.map(m=>({kind:"map",id:m.id,label:m.name}))} key={character.id} character={character} sessionCode={sessionCode??""} shared={sharedJournal} connected={connectionStatus==="connected"} elements={revealedElements}/> : view === "maps" ? <PlayerMaps moveResult={mapMoveResult} journal={sharedJournal} maps={sharedMaps} connected={connectionStatus==="connected"} characterId={character.id} move={requestMapMove} signal={mapSignal} onSignal={sendMapSignal} onRoll={()=>setMapRollOpen(true)}/> : view === "campaign" ? <PlayerCampaign elements={revealedElements} connected={connectionStatus === "connected"} /> : <div className="character-sheet-container" data-sheet-tab={sheetTab}>
          <div className="character-sheet-grid">
            <section id="character-sheet-character-panel" className="sheet-section sheet-character" aria-label="Character overview">
              <Identity character={character} setCharacter={setCharacter} />
              <Status
                character={character}
                setCharacter={setCharacter}
                setMode={setMode}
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
        </div>}
      </Suspense></RouteBoundary></main>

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
            <div className="companion-action-modal-content">{actionContent}<RollResultPanel messages={mode.mode === "RollResults" ? [...mode.messages, ...results] : results} context={resultContext} /></div>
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
            <p className="text-sm font-bold">{transportLabel()}</p>
            {sessionCode ? (
              <p role="status">{connectionDetail || "Connecting to Warden…"}</p>
            ) : (
              <p>Enter the Warden's session code to join with this character.</p>
            )}
            {sessionCode && <div className="companion-session-code"><small>SESSION CODE</small><strong>{sessionCode}</strong></div>}
            {pendingCount > 0 && <p className="connection-notice">{pendingCount} unsent roll{pendingCount === 1 ? "" : "s or messages"} will sync when connected, even after refreshing this page.</p>}
            {queueWarning && <p role="alert" className="connection-notice">{queueWarning}</p>}
            {sessionCode && connectionStatus !== "connected" && <button type="button" className="sheet-dark-button" onClick={retryConnection}>Retry connection</button>}
            <form className="flex flex-col gap-2" onSubmit={(event) => {
              event.preventDefault();
              if (joinCode.trim() && joinCode.trim() !== sessionCode && (!pendingCount || window.confirm("Unsent messages stay saved for this session and will be sent when you rejoin it. Change sessions?"))) onSessionChange(joinCode.trim());
            }}>
              <label className="flex flex-col gap-1"><span>Warden session code</span><input aria-label="Warden session code" className="input" value={joinCode} onChange={(event) => setJoinCode(event.target.value)} placeholder="Paste session code" /></label>
              <button type="submit" className="sheet-dark-button" disabled={!joinCode.trim() || joinCode.trim() === sessionCode}>{sessionCode ? "Join different session" : "Join session"}</button>
            </form>
            {sessionCode && <button type="button" className="sheet-outline-button" onClick={() => {
              if (!pendingCount || window.confirm("Unsent messages stay saved for this session and will be sent when you rejoin it. Leave?")) onSessionChange("");
            }}>Leave session</button>}
            <button type="button" className="sheet-outline-button" onClick={() => setOnlinePanelOpen(false)}>Close</button>
          </section>
        </div>
      )}
    </div>
  );
}
