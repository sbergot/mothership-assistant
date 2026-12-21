import { useState } from "react";
import { Equipment } from "Rules/types";
import { Block, Button, Title } from "UI/Atoms";
import { clone, formatCredits } from "helpers";
import { Column, Counter, Table } from "UI/Organisms/Table";
import { SetMode, Wallet, WriteBaseChar } from "./types";
import { useLibrary } from "Services/libraryServices";

export function AddEquipment({ setCharacter, setMode, wallet }: WriteBaseChar & SetMode & { wallet: Wallet }) {
  const { library } = useLibrary();
  const [query,setQuery]=useState("");
  const matches=(item:{name:string})=>String(item.name??"").toLowerCase().includes(query.trim().toLowerCase());
  const allEquipment = library.equipment;
  const [selected, setSelected] = useState<Record<string, number>>(() => Object.fromEntries(allEquipment.map((item) => [item.id, 0])));
  const columns: Column<Equipment>[] = [
    { name: "Equipment", cell({ elt }) { return <div className="py-1"><div className="font-semibold">{elt.name}{elt.contentSource&&<small className="ml-1 text-mother-4">{elt.contentSource.packId}</small>}</div><div className="line-clamp-2 text-[11px] text-mother-4">{elt.description}</div></div>; } },
    { name: "Credits", className: "w-20", cell({ elt }) { return <div className="text-center">{formatCredits(elt.cost)}</div>; } },
    { name: "Add", className: "w-20", cell({ elt }) { return <Counter amount={selected[elt.id] ?? 0} onDeselect={() => setSelected((s) => ({ ...s, [elt.id]: Math.max(0, (s[elt.id] ?? 0) - 1) }))} onSelect={() => setSelected((s) => ({ ...s, [elt.id]: (s[elt.id] ?? 0) + 1 }))} />; } },
  ];
  const totalCost = allEquipment.reduce((total, item) => total + item.cost * (selected[item.id] ?? 0), 0);
  const newItems: Equipment[] = allEquipment.flatMap((item) => Array.from({ length: selected[item.id] ?? 0 }, () => clone(item)));
  return (
    <div className="flex flex-col items-center gap-2">
      <input className="input" aria-label="Search catalog" placeholder="Search catalog…" value={query} onChange={e=>setQuery(e.target.value)}/>
      <Block variant="light"><Title>Equipment</Title><Table columns={columns} rows={allEquipment.filter(matches)} /></Block>
      <div className="w-full max-w-md"><Block variant="dark">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs"><span>Selected: {newItems.length}</span><span>Total: {formatCredits(totalCost)}</span><span>Credits: {formatCredits(wallet.credits)}</span></div>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Button light disabled={!newItems.length || totalCost > wallet.credits} rounded onClick={() => { setCharacter((char) => ({ ...char, equipment: [...char.equipment, ...newItems] })); wallet.pay(totalCost); setMode({ mode: "CharacterSheet" }); }}>Purchase</Button>
          <Button dark disabled={!newItems.length} rounded onClick={() => { setCharacter((char) => ({ ...char, equipment: [...char.equipment, ...newItems] })); setMode({ mode: "CharacterSheet" }); }}>Acquire</Button>
          <Button light rounded onClick={() => setMode({ mode: "CharacterSheet" })}>Back</Button>
        </div>
      </Block></div>
    </div>
  );
}
