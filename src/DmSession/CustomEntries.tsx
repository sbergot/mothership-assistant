import { Button } from "UI/Atoms";
import { updateInList, deleteInList } from "helpers";
import { useState } from "react";
import { ReadWriteGame } from "./types";
import { CustomEntry } from "Rules/types";
import { uuidv4 } from "Services/storageServices";
import { CustomEntryEdit } from "UI/Organisms/CustomEntryEdit";

export function CustomEntries({ game, setGame, query = "" }: ReadWriteGame & { query?: string }) {
  const [newCustomEntryName, setNewCustomEntryName] = useState("");
  const { customEntries } = game;

  function newCustomEntry(name: string): CustomEntry {
    return {
      name,
      description: "",
      visibleToAll: false,
      id: uuidv4(),
      excluded: false,
    };
  }

  return (
    <>
      <form
        className="mb-3 grid min-w-0 grid-cols-1 items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          if (!newCustomEntryName.trim()) return;
          setGame((g) => ({ ...g, customEntries: [...g.customEntries, newCustomEntry(newCustomEntryName.trim())] }));
          setNewCustomEntryName("");
        }}
      >
        <label className="flex min-w-0 flex-col gap-1">
          <span className="text-[11px] font-semibold">New custom entry</span>
          <input className="input" placeholder="Name" value={newCustomEntryName} onChange={(e) => setNewCustomEntryName(e.target.value)} />
        </label>
        <Button submit dark disabled={!newCustomEntryName.trim()} onClick={() => {}}>Create entry</Button>
      </form>
      {!customEntries.some((entry) => entry.name.toLowerCase().includes(query)) && <p className="sheet-empty-state mb-3">{query ? "No entries match this search." : "No entries yet. Create one above."}</p>}
      <div className="warden-editor-grid">
        {customEntries.filter((entry) => entry.name.toLowerCase().includes(query)).map((c) => (
          <CustomEntryEdit
            key={c.id}
            customEntry={c}
            setCustomEntry={(setter) => {
              setGame((g) => ({
                ...g,
                customEntries: updateInList(g.customEntries, c.id, setter),
              }));
            }}
            deleteCustomEntry={() => {
              setGame((g) => ({
                ...g,
                customEntries: deleteInList(g.customEntries, c.id),
              }));
            }}
          />
        ))}
      </div>

    </>
  );
}
