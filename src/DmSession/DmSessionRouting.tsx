import { Character, Game } from "Rules/types";
import { Modes, ReadWriteGame } from "./types";
import { DmSheet } from "./DmSheet";
import { DealDamage } from "./DealDamage";
import { Log } from "Messages/types";
import { Roll } from "./Roll";
import { DmSessionTabs } from "./DmSessionTabs";
import { DmTables } from "./DmTables";
import { DmTimers } from "./DmTimers";
import { AddAttack } from "./AddAttack";
import { ListAttacks } from "./ListAttacks";
import { DmConnections } from "./DmConnections";
import { LibraryManager } from "Library/LibraryManager";
import { ShipManagement } from "./ShipManagement";

interface Props extends ReadWriteGame, Log {
  characters: Character[];
  setCharacter(id: string, setter: (character: Character) => Character): boolean;
  sessionCode: string;
  connections: { id: string; character: Character | null; state: "opened" | "closed" | "error" }[];
  mode: Modes;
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
}: Props) {
  if (mode.mode === "DmSheet") {
    return (
      <>
        <DmSessionTabs mode={mode} setMode={setMode} />
        <DmSheet
          game={game}
          setGame={setGame}
          characters={characters}
          setCharacter={setCharacter}
          setMode={setMode}
          log={log}
        />
      </>
    );
  }

  if (mode.mode === "DmRoll") {
    return (
      <>
        <DmSessionTabs mode={mode} setMode={setMode} />
        <Roll log={log} />
      </>
    );
  }

  if (mode.mode === "DmTables") {
    return (
      <>
        <DmSessionTabs mode={mode} setMode={setMode} />
        <DmTables
          game={game}
          setGame={setGame}
        />
      </>
    );
  }

  if (mode.mode === "DmTimers") {
    return (
      <>
        <DmSessionTabs mode={mode} setMode={setMode} />
        <DmTimers game={game} setGame={setGame} />
      </>
    );
  }

  if (mode.mode === "DmConnections") {
    return (
      <>
        <DmSessionTabs mode={mode} setMode={setMode} />
        <DmConnections sessionCode={sessionCode} connections={connections} />
      </>
    );
  }

  if (mode.mode === "DmLibrary") {
    return (
      <>
        <DmSessionTabs mode={mode} setMode={setMode} />
        <LibraryManager />
      </>
    );
  }

  if (mode.mode === "DmShips") {
    return (
      <>
        <DmSessionTabs mode={mode} setMode={setMode} />
        <ShipManagement game={game} setGame={setGame} />
      </>
    );
  }

  if (mode.mode === "DealDamage") {
    return (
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
  }

  if (mode.mode === "ListAttacks") {
    return (
      <ListAttacks
        game={game}
        setGame={setGame}
        setMode={setMode}
        monsterId={mode.monsterId}
      />
    );
  }

  if (mode.mode === "AddAttack") {
    return (
      <AddAttack
        game={game}
        setGame={setGame}
        setMode={setMode}
        monsterId={mode.monsterId}
        attackId={mode.attackId}
      />
    );
  }

  return <div>unknown mode</div>;
}
