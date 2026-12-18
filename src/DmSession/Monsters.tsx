import { Button } from "UI/Atoms";
import { MonsterShort } from "UI/Organisms/MonsterShort";
import { updateInList, deleteInList } from "helpers";
import { useState } from "react";
import { ReadWriteGame, SetDmMode } from "./types";
import { Monster } from "Rules/types";
import { uuidv4 } from "Services/storageServices";
import { Log } from "Messages/types";

export function Monsters({
  game,
  setGame,
  setMode,
  log,
  query = "",
}: ReadWriteGame & SetDmMode & Log & { query?: string }) {
  const [newMonsterName, setNewMonsterName] = useState("");
  const { monsters } = game;

  function newMonster(name: string): Monster {
    return {
      combat: 0,
      instinct: 0,
      maxWounds: 2,
      wounds: 0,
      name,
      description: "",
      visibleToAll: false,
      id: uuidv4(),
      health: 10,
      maxHealth: 10,
      excluded: false,
      attacks: [],
    };
  }

  return (
    <>
      <p className="mb-2 text-[11px] text-mother-4">Hold Shift for advantage · Ctrl for disadvantage</p>
      <form
        className="mb-3 grid min-w-0 grid-cols-1 items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          if (!newMonsterName.trim()) return;
          setGame((g) => ({ ...g, monsters: [...g.monsters, newMonster(newMonsterName.trim())] }));
          setNewMonsterName("");
        }}
      >
        <label className="flex min-w-0 flex-col gap-1">
          <span className="text-[11px] font-semibold">New monster</span>
          <input className="input" placeholder="Name" value={newMonsterName} onChange={(e) => setNewMonsterName(e.target.value)} />
        </label>
        <Button submit dark disabled={!newMonsterName.trim()} onClick={() => {}}>Create monster</Button>
      </form>
      {!monsters.some((entry) => entry.name.toLowerCase().includes(query)) && <p className="sheet-empty-state mb-3">{query ? "No entries match this search." : "No entries yet. Create one above."}</p>}
      <div className="warden-editor-grid">
        {monsters.filter((entry) => entry.name.toLowerCase().includes(query)).map((c) => (
          <MonsterShort
            key={c.id}
            monster={c}
            setMonster={(setter) => {
              setGame((g) => ({
                ...g,
                monsters: updateInList(g.monsters, c.id, setter),
              }));
            }}
            deleteMonster={() => {
              setGame((g) => ({
                ...g,
                monsters: deleteInList(g.monsters, c.id),
              }));
            }}
            setMode={setMode}
            log={log}
          />
        ))}
      </div>

    </>
  );
}
