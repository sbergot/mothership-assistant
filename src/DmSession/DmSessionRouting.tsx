import { ReactNode } from "react";
import { Character, Game } from "Rules/types";
import { Modes, ReadWriteGame } from "./types";
import { DmSheet } from "./DmSheet";
import { DealDamage } from "./DealDamage";
import { Log } from "Messages/types";
import { Roll } from "./Roll";
import { DmTables } from "./DmTables";
import { DmTimers } from "./DmTimers";
import { AddAttack } from "./AddAttack";
import { ListAttacks } from "./ListAttacks";
import { DmConnections } from "./DmConnections";
import { LibraryManager } from "Library/LibraryManager";
import { ShipManagement } from "./ShipManagement";
import { CompanionSidebar } from "UI/CompanionSidebar";

interface Props extends ReadWriteGame, Log {
  characters: Character[];
  setCharacter(id: string, setter: (character: Character) => Character): boolean;
  sessionCode: string;
  connections: { id: string; character: Character | null; state: "opened" | "closed" | "error" }[];
  mode: Modes;
  onHome(): void;
  setMode(mode: Modes): void;
}

export function DmSessionRouting({
  game,
  setGame,
  mode,
  characters,
  setCharacter,
  sessionCode,
  connections,
  setMode,
  log,
  onHome,
}: Props) {
  let content: ReactNode;
  const isCrewMode = mode.mode === "DmSheet" || mode.mode === "DealDamage" || mode.mode === "ListAttacks" || mode.mode === "AddAttack";

  if (mode.mode === "DmSheet") {
    content = (
      <DmSheet
        game={game}
        setGame={setGame}
        characters={characters}
        setCharacter={setCharacter}
        setMode={setMode}
        log={log}
      />
    );
  } else if (mode.mode === "DmRoll") {
    content = <Roll log={log} />;
  } else if (mode.mode === "DmTables") {
    content = <DmTables game={game} setGame={setGame} />;
  } else if (mode.mode === "DmTimers") {
    content = <DmTimers game={game} setGame={setGame} />;
  } else if (mode.mode === "DmConnections") {
    content = <DmConnections sessionCode={sessionCode} connections={connections} />;
  } else if (mode.mode === "DmLibrary") {
    content = <LibraryManager />;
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
            <span className="companion-sidebar-code">{sessionCode || "Starting session…"}</span>
          </div>
        )}
      />
      <main className="companion-app-workspace warden-workspace">{content}</main>
    </div>
  );
}
