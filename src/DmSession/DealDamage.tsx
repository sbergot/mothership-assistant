import { Block, Button, Title } from "UI/Atoms";
import { ReadWriteGame, SetDmMode } from "./types";
import { useState } from "react";
import { updateInList } from "helpers";
import { applyDamage, applyHealthDamage, applyWoundDamage } from "Services/damageServices";
import { InflictedDamage, Character } from "Rules/types";
import { Log } from "Messages/types";

interface Props extends ReadWriteGame, SetDmMode, Log {
  damage: InflictedDamage;
  characters: Character[];
  setCharacter(id: string, setter: (character: Character) => Character): boolean;
}

interface Selection {
  type: "player" | "npc" | "monster";
  id: string;
}

export function DealDamage({ game, setGame, setMode, damage, characters, setCharacter, log }: Props) {
  const { npcs, monsters } = game;
  const [selection, setSelection] = useState<Selection | null>(null);
  const [error, setError] = useState("");
  return (
    <Block variant="light">
      <Title>Select damage target</Title>
      <div className="mb-2 text-[11px] text-mother-4">{damage.amount.result} DMG · {damage.criticalType}{damage.antiArmor ? " · Anti-Armor (AA)" : ""}</div>
      <div className="mb-2 flex flex-wrap gap-1">
        {characters.map((character) => <Button key={`player-${character.id}`} light={selection?.id !== character.id || selection.type !== "player"} onClick={() => setSelection({ type: "player", id: character.id })}>{character.name} (PC)</Button>)}
        {npcs.map((npc) => <Button key={`npc-${npc.id}`} light={selection?.id !== npc.id || selection.type !== "npc"} onClick={() => setSelection({ type: "npc", id: npc.id })}>{npc.name} (NPC)</Button>)}
        {monsters.map((monster) => <Button key={`monster-${monster.id}`} light={selection?.id !== monster.id || selection.type !== "monster"} onClick={() => setSelection({ type: "monster", id: monster.id })}>{monster.name} (Monster)</Button>)}
      </div>
      {characters.length + npcs.length + monsters.length === 0 && <p className="py-4 text-center text-xs text-mother-4">No connected characters, NPCs or monsters are available.</p>}
      {error && <p className="mb-2 text-xs text-red-700" role="alert">{error}</p>}
      <div className="flex justify-center gap-2">
        <Button dark rounded disabled={selection === null} onClick={() => {
          if (selection?.type === "player") {
            const player = characters.find((character) => character.id === selection.id);
            if (!player) { setError("The selected player is no longer connected."); return; }
            const updated = setCharacter(player.id, (current) => applyDamage(current, log, damage));
            if (!updated) { setError("The player disconnected before damage could be applied."); return; }
          }
          if (selection?.type === "npc") {
            setGame((current) => ({ ...current, npcs: updateInList(current.npcs, selection.id, (npc) => applyWoundDamage(npc, damage)) }));
          }
          if (selection?.type === "monster") {
            setGame((current) => ({ ...current, monsters: updateInList(current.monsters, selection.id, (monster) => applyHealthDamage(monster, damage).newChar) }));
          }
          setMode({ mode: "DmSheet" });
        }}>Apply damage</Button>
        <Button rounded onClick={() => setMode({ mode: "DmSheet" })}>Back</Button>
      </div>
    </Block>
  );
}
