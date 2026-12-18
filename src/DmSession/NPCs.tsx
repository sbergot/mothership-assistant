import { useMemo, useState } from "react";
import { Title, Button, Block, SelectField } from "UI/Atoms";
import { updateInList, deleteInList } from "helpers";
import { ReadWriteGame } from "./types";
import { Character, Contractor, Npc } from "Rules/types";
import { uuidv4 } from "Services/storageServices";
import { NpcShort } from "UI/Organisms/NpcShort";
import { roll } from "Services/diceServices";

interface Props extends ReadWriteGame {
  query?: string;
  characters: Character[];
  setCharacter(id: string, setter: (character: Character) => Character): boolean;
}

export function NPCs({ game, setGame, characters, setCharacter, query = "" }: Props) {
  const [newNpcName, setNewNpcName] = useState("");
  const [transferringNpcId, setTransferringNpcId] = useState("");
  const [targetCharacterId, setTargetCharacterId] = useState("");
  const [occupation, setOccupation] = useState("Contractor");
  const [salary, setSalary] = useState("0");
  const [motivation, setMotivation] = useState("");
  const [transferError, setTransferError] = useState("");
  const selectedNpc = useMemo(() => game.npcs.find((npc) => npc.id === transferringNpcId), [game.npcs, transferringNpcId]);

  function newNpc(name: string): Npc {
    return {
      combat: 0, instinct: 0, maxWounds: 2, wounds: 0, name,
      description: "", visibleToAll: false, id: uuidv4(), excluded: false,
    };
  }

  function beginTransfer(npc: Npc) {
    setTransferringNpcId(npc.id);
    setTargetCharacterId(characters[0]?.id ?? "");
    setOccupation(npc.name ? "Contractor" : "Contractor");
    setSalary("0");
    setMotivation("");
    setTransferError("");
  }

  function transferNpc() {
    if (!selectedNpc) return;
    const owner = characters.find((character) => character.id === targetCharacterId);
    if (!owner) {
      setTransferError("Choose a connected player character to own this contractor.");
      return;
    }
    const contractor: Contractor = {
      id: uuidv4(),
      name: selectedNpc.name,
      pronouns: "",
      thumbnailPath: selectedNpc.thumbnailPath,
      description: selectedNpc.description,
      equipment: [], armor: [], weapons: [], items: [],
      wounds: selectedNpc.wounds,
      maxWounds: selectedNpc.maxWounds,
      type: "wardenCreated",
      occupation: occupation.trim() || "Contractor",
      salary: Math.max(0, Number(salary) || 0),
      combat: selectedNpc.combat,
      instinct: selectedNpc.instinct,
      loyalty: roll(2, 10) + 10,
      motivation,
      probability: { min: 0, max: 0 },
    };
    const delivered = setCharacter(owner.id, (character) => ({
      ...character,
      contractors: [...(character.contractors ?? []), contractor],
    }));
    if (!delivered) {
      setTransferError("The selected player is no longer connected. Reconnect them and try again.");
      return;
    }
    setGame((current) => ({ ...current, npcs: current.npcs.filter((npc) => npc.id !== selectedNpc.id) }));
    setTransferringNpcId("");
    setTransferError("");
  }

  return (
    <>
      <form
        className="mb-3 grid min-w-0 grid-cols-1 items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          if (!newNpcName.trim()) return;
          setGame((current) => ({ ...current, npcs: [...current.npcs, newNpc(newNpcName.trim())] }));
          setNewNpcName("");
        }}
      >
        <label className="flex min-w-0 flex-col gap-1">
          <span className="text-[11px] font-semibold">New NPC</span>
          <input className="input" placeholder="Name" value={newNpcName} onChange={(event) => setNewNpcName(event.target.value)} />
        </label>
        <Button submit dark disabled={!newNpcName.trim()} onClick={() => {}}>Create NPC</Button>
      </form>
      {!game.npcs.some((entry) => entry.name.toLowerCase().includes(query)) && <p className="sheet-empty-state mb-3">{query ? "No entries match this search." : "No entries yet. Create one above."}</p>}
      <div className="warden-editor-grid">
        {game.npcs.filter((entry) => entry.name.toLowerCase().includes(query)).map((npc) => (
          <NpcShort
            key={npc.id}
            npc={npc}
            setNpc={(setter) => setGame((current) => ({ ...current, npcs: updateInList(current.npcs, npc.id, setter) }))}
            deleteNpc={() => setGame((current) => ({ ...current, npcs: deleteInList(current.npcs, npc.id) }))}
            onTransfer={() => beginTransfer(npc)}
          />
        ))}
      </div>
      {selectedNpc && (
        <Block variant="dark">
          <Title variant="light">Transfer {selectedNpc.name} to a contractor</Title>
          {characters.length === 0 ? (
            <p className="text-xs">No connected player characters are available. A contractor must be assigned to a player character in this version.</p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <SelectField label="Contractor owner" value={targetCharacterId} onChange={setTargetCharacterId} options={characters.map((character) => ({ value: character.id, label: character.name }))} />
              <label className="flex flex-col gap-1"><span className="text-[11px] font-semibold">Occupation</span><input className="input" value={occupation} onChange={(event) => setOccupation(event.target.value)} /></label>
              <label className="flex flex-col gap-1"><span className="text-[11px] font-semibold">Monthly salary (cr)</span><input className="input" type="number" min="0" value={salary} onChange={(event) => setSalary(event.target.value)} /></label>
              <label className="flex flex-col gap-1 sm:col-span-2"><span className="text-[11px] font-semibold">Motivation (optional)</span><textarea className="input min-h-14" value={motivation} onChange={(event) => setMotivation(event.target.value)} placeholder="What does this contractor really want?" /></label>
              <div className="sm:col-span-2 text-[11px] text-mother-2">Combat {selectedNpc.combat} · Instinct {selectedNpc.instinct} · Wounds {selectedNpc.wounds}/{selectedNpc.maxWounds}. Loyalty is rolled as 2d10+10 when transferred, following the Contractor rules.</div>
              <div className="flex flex-wrap gap-2 sm:col-span-2">
                <Button light disabled={!targetCharacterId} onClick={transferNpc}>Transfer NPC</Button>
                <Button light onClick={() => setTransferringNpcId("")}>Cancel</Button>
              </div>
            </div>
          )}
          {transferError && <p className="mt-2 text-xs text-red-200" role="alert">{transferError}</p>}
        </Block>
      )}

    </>
  );
}
