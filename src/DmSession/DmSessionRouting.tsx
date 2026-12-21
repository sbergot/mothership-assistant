import {RouteBoundary} from "UI/RouteBoundary";
import {lazy,Suspense} from "react";
import type {MapSignal,MapSignalRequest} from "Maps/mapSignals";
const MapStudio=lazy(()=>import("Maps/MapStudio").then(m=>({default:m.MapStudio})));
const WardenMaps=lazy(()=>import("Maps/MapWorkspace").then(m=>({default:m.WardenMaps})));
import { ReactNode, useEffect, useState } from "react";
import { Character, Game } from "Rules/types";
import { Modes, ReadWriteGame } from "./types";
import { DmSheet } from "./DmSheet";
import { DealDamage } from "./DealDamage";
import { GameMessage, Log } from "Messages/types";
import { Roll } from "./Roll";
import { DmTables } from "./DmTables";
import { DmTimers } from "./DmTimers";
import { AddAttack } from "./AddAttack";
import { ListAttacks } from "./ListAttacks";
import { DmConnections } from "./DmConnections";
import { LibraryManager } from "Library/LibraryManager";
import { ShipManagement } from "./ShipManagement";
import { SessionStatus } from "Services/sessionTransport";
import type { SessionSettings } from "Services/sessionState";
import type { ConnectionInfo } from "./DmSession";
import { RollResultPanel } from "Messages/RollResultPanel";
const CommandCenter=lazy(()=>import("Campaign/CommandCenter").then(m=>({default:m.CommandCenter})));
const CampaignWorkspace=lazy(()=>import("Campaign/CampaignWorkspace").then(m=>({default:m.CampaignWorkspace})));
const EncounterTracker=lazy(()=>import("Campaign/EncounterTracker").then(m=>({default:m.EncounterTracker})));
import { CompanionSidebar } from "UI/CompanionSidebar";

interface Props extends ReadWriteGame, Log {
  gameId: string;
  mapSignal?:MapSignal|null;sendMapSignal?(request:MapSignalRequest):void;
  characters: Character[];
  setCharacter(id: string, setter: (character: Character) => Character): boolean;
  sessionCode: string;
  connections: ConnectionInfo[];
  connectionStatus: SessionStatus;
  connectionDetail: string;
  retryConnection(): void;
  setSession(update: (value: SessionSettings) => SessionSettings): void;
  blockPlayer(id: string, blocked: boolean): void;
  releaseRegistration(id:string):void;
  mode: Modes;
  onHome(): void;
  setMode(mode: Modes): void;
}

export function DmSessionRouting({
  gameId,mapSignal,sendMapSignal,
  game,
  setGame,
  mode,
  characters,
  setCharacter,
  sessionCode,
  connections,
  connectionStatus,
  connectionDetail,
  retryConnection,
  setSession,
  blockPlayer,
  releaseRegistration,
  setMode,
  log,
  onHome,
}: Props) {
  const [mapRollOpen,setMapRollOpen]=useState(false);
  const [rollResult, setRollResult] = useState<GameMessage | null>(null);
  function showRoll(message: GameMessage) { log(message); setRollResult(message); }
  useEffect(() => { setRollResult(null); setMapRollOpen(false); }, [mode.mode]);
  useEffect(() => {
    if (!rollResult) return;
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setRollResult(null); };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [rollResult]);
  let content: ReactNode;
  const isCrewMode = mode.mode === "DmSheet" || mode.mode === "DealDamage" || mode.mode === "ListAttacks" || mode.mode === "AddAttack";

  const isCampaignMode = mode.mode === "DmMissions" || mode.mode === "DmWorld" || mode.mode === "DmJournal" || mode.mode === "DmCampaignSessions" || mode.mode === "DmCampaignSettings";
  const campaign = game.campaign;
  const campaignTabs: {mode: Modes["mode"]; label:string; count?:number}[] = isCampaignMode ? [
    {mode:"DmMissions",label:"Missions",count:campaign&&Array.isArray(campaign.missions)?campaign.missions.length:0},
    {mode:"DmWorld",label:"World",count:campaign&&Array.isArray(campaign.world)?campaign.world.length:0},
    {mode:"DmJournal",label:"Journal",count:campaign&&Array.isArray(campaign.journal)?campaign.journal.length:0},
    {mode:"DmCampaignSessions",label:"Sessions",count:campaign&&Array.isArray(campaign.sessions)?campaign.sessions.length:0},
    {mode:"DmCampaignSettings",label:"Settings"},
  ] : [];
  if (mode.mode === "DmCommand") {
    content = <CommandCenter gameId={gameId} game={game} setGame={setGame} setMode={setMode} connections={connections} connectionStatus={connectionStatus} />;
  } else if (mode.mode === "DmMissions" || mode.mode === "DmWorld" || mode.mode === "DmJournal" || mode.mode === "DmCampaignSessions" || mode.mode === "DmCampaignSettings") {
    content = <CampaignWorkspace gameId={gameId} game={game} setGame={setGame} mode={mode.mode} connections={connections} />;
  } else if (mode.mode === "DmMapStudio") {
    content = <MapStudio game={game} setGame={setGame} characters={characters} signal={mapSignal} onSignal={sendMapSignal} onRoll={()=>setMapRollOpen(true)}/>;
  } else if (mode.mode === "DmMaps") {
    content = <WardenMaps game={game} setGame={setGame} characters={characters} signal={mapSignal} onSignal={sendMapSignal} onRoll={()=>setMapRollOpen(true)}/>;
  } else if (mode.mode === "DmEncounters") {
    content = <EncounterTracker game={game} setGame={setGame} setMode={setMode} connections={connections} log={showRoll} />;
  } else if (mode.mode === "DmSheet") {
    content = (
      <DmSheet
        game={game}
        setGame={setGame}
        characters={characters}
        setCharacter={setCharacter}
        setMode={setMode}
        log={showRoll}
      />
    );
  } else if (mode.mode === "DmRoll") {
    content = <Roll log={log} setMode={setMode} />;
  } else if (mode.mode === "DmTables") {
    content = <DmTables game={game} setGame={setGame} log={log} />;
  } else if (mode.mode === "DmTimers") {
    content = <DmTimers game={game} setGame={setGame} />;
  } else if (mode.mode === "DmConnections") {
    content = <DmConnections game={game} setGame={setGame} setSession={setSession} blockPlayer={blockPlayer} releaseRegistration={releaseRegistration} sessionCode={sessionCode} connections={connections} status={connectionStatus} detail={connectionDetail} retry={retryConnection} />;
  } else if (mode.mode === "DmLibrary") {
    content = <LibraryManager game={game} setGame={setGame} log={log} />;
  } else if (mode.mode === "DmShips") {
    content = <ShipManagement game={game} setGame={setGame} />;
  } else if (mode.mode === "DealDamage") {
    content = (
      <DealDamage
        game={game}
        setGame={setGame}
        setMode={setMode}
        damage={mode.damage}
        characters={characters}
        setCharacter={setCharacter}
        log={log}
      />
    );
  } else if (mode.mode === "ListAttacks") {
    content = <ListAttacks game={game} setGame={setGame} setMode={setMode} monsterId={mode.monsterId} />;
  } else if (mode.mode === "AddAttack") {
    content = <AddAttack game={game} setGame={setGame} setMode={setMode} monsterId={mode.monsterId} attackId={mode.attackId} />;
  } else {
    content = <div className="sheet-empty-state">Unknown Warden view.</div>;
  }

  return (
    <div className="companion-app-shell warden-app-shell">
      <CompanionSidebar
        brandLabel="WARDEN"
        onHome={onHome}
        items={[
          { id: "command", label: "Command", icon: "command", active: mode.mode === "DmCommand", onClick: () => setMode({ mode: "DmCommand" }) },
          { id: "campaign", label: "Campaign", icon: "campaign", active: isCampaignMode&&mode.mode!=="DmJournal", onClick: () => setMode({ mode: "DmMissions" }) },
          { id: "journal", label: "Journal", icon: "journal", active: mode.mode === "DmJournal", onClick: () => setMode({ mode: "DmJournal" }) },
          { id: "maps", label: "Maps", icon: "map", active: mode.mode === "DmMaps", onClick: () => setMode({ mode: "DmMaps" }) },
          { id: "map-studio", label: "Map Studio", icon: "map", active: mode.mode === "DmMapStudio", onClick: () => setMode({ mode: "DmMapStudio" }) },
          { id: "encounters", label: "Encounters", icon: "encounter", active: mode.mode === "DmEncounters", onClick: () => setMode({ mode: "DmEncounters" }) },
          { id: "crew", label: "Crew", icon: "crew", active: isCrewMode, onClick: () => setMode({ mode: "DmSheet" }) },
          { id: "tables", label: "Tables", icon: "tables", active: mode.mode === "DmTables", onClick: () => setMode({ mode: "DmTables" }) },
          { id: "roll", label: "Roll", icon: "roll", active: mode.mode === "DmRoll", onClick: () => setMode({ mode: "DmRoll" }) },
          { id: "timers", label: "Timers", icon: "timers", active: mode.mode === "DmTimers", onClick: () => setMode({ mode: "DmTimers" }) },
          { id: "connections", label: "Connections", icon: "connections", active: mode.mode === "DmConnections", badge: connections.filter((connection) => connection.state === "opened").length, onClick: () => setMode({ mode: "DmConnections" }) },
          { id: "library", label: "Library", icon: "library", active: mode.mode === "DmLibrary", onClick: () => setMode({ mode: "DmLibrary" }) },
          { id: "ships", label: "Ships", icon: "ships", active: mode.mode === "DmShips", badge: game.ships?.length ?? 0, onClick: () => setMode({ mode: "DmShips" }) },
        ]}
        footer={(
          <div className="companion-sidebar-session companion-sidebar-session-stacked">
            <span className="companion-sidebar-kicker">WARDEN SESSION</span>
            <strong>{connections.filter((connection) => connection.state === "opened").length} connected</strong>
            <span className="companion-sidebar-code" title={connectionDetail}>{connectionStatus === "connected" ? sessionCode : connectionStatus === "connecting" ? "Starting session…" : "Disconnected · see Connections"}</span>
          </div>
        )}
      />
      <main className="companion-app-workspace warden-workspace">
        <div className="warden-page-header">
          <div className="workspace-heading-identity">
            <h1 title={mode.mode==="DmCommand"?"Command Center":game.title || "Warden session"}>{mode.mode==="DmCommand"?"Command Center":game.title || "Warden session"}</h1>
            {!isCampaignMode&&mode.mode!=="DmCommand"&&<span className="warden-page-kicker">{mode.mode === "DmSheet" ? "Crew" : mode.mode.replace(/^Dm/, "").replace(/([a-z])([A-Z])/g, "$1 $2")}</span>}
          </div>
          {isCampaignMode&&<nav className="campaign-tabs compact-section-nav" aria-label="Campaign sections">{campaignTabs.map(t=><button type="button" key={t.mode} className={t.mode===mode.mode?"is-active":""} aria-current={t.mode===mode.mode?"page":undefined} onClick={()=>setMode({mode:t.mode} as Modes)}>{t.label}{t.count!==undefined&&<span>{t.count}</span>}</button>)}</nav>}
          <button type="button" className="warden-live-status" onClick={() => setMode({ mode: "DmConnections" })}><span className={`connection-status-indicator ${connectionStatus === "connected" ? "is-ready" : "is-waiting"}`} />{connectionStatus === "connected" ? `${characters.length} online` : connectionStatus === "connecting" ? "Connecting" : "Reconnect"}</button>
        </div>
        <div className="warden-page-body"><RouteBoundary routeKey={mode.mode}><Suspense fallback={<p role="status">Loading workspace…</p>}>{content}</Suspense></RouteBoundary></div>
      </main>
      {mapRollOpen&&<div className="companion-dialog-backdrop companion-action-modal-backdrop" onClick={()=>setMapRollOpen(false)}><section className="companion-dialog companion-action-modal" role="dialog" aria-modal="true" aria-label="Map dice roll" onClick={e=>e.stopPropagation()}><header><h2>Dice roll</h2><button aria-label="Close map dice roll" type="button" onClick={()=>setMapRollOpen(false)}>×</button></header><div className="companion-action-modal-content"><Roll log={log} setMode={setMode}/></div></section></div>}
      {rollResult && <div className="companion-dialog-backdrop companion-action-modal-backdrop" onClick={() => setRollResult(null)}>
        <section className="companion-dialog companion-action-modal" role="dialog" aria-modal="true" aria-labelledby="warden-roll-result-title" onClick={(event) => event.stopPropagation()}>
          <header><h2 id="warden-roll-result-title">Roll result{rollResult.wardenOnly ? " · Private" : ""}</h2><button aria-label="Close roll result" type="button" onClick={() => setRollResult(null)}>×</button></header>
          <div className="companion-action-modal-content"><RollResultPanel messages={[rollResult]} context={{type: "warden", isOwnMessage: true, log: showRoll, setMode: (next) => { setRollResult(null); setMode(next); }}} /></div>
        </section>
      </div>}
    </div>
  );
}
