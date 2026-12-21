import { useState } from "react";
import { Armor } from "Rules/types";
import { Block, Button, Title } from "UI/Atoms";
import { clone, formatCredits } from "helpers";
import { Column, Counter, Table } from "UI/Organisms/Table";
import { SetMode, Wallet, ReadWriteBaseChar } from "./types";
import { useLibrary } from "Services/libraryServices";

export function AddArmor({ character, setCharacter, setMode, wallet }: ReadWriteBaseChar & SetMode & { wallet: Wallet }) {
  const { library } = useLibrary();
  const [query,setQuery]=useState("");
  const matches=(item:{name:string})=>String(item.name??"").toLowerCase().includes(query.trim().toLowerCase());
  const allArmors = library.armors;
  const [selected, setSelected] = useState<Record<string, number>>(() => Object.fromEntries(allArmors.map((armor) => [armor.id, 0])));
  const columns: Column<Armor>[] = [
    { name: "Armor", cell({ elt }) { return <div className="py-1"><div className="font-semibold">{elt.name}{elt.contentSource&&<small className="ml-1 text-mother-4">{elt.contentSource.packId}</small>}</div><div className="text-[11px] text-mother-4">AP {elt.armorPoints} · DR {elt.damageReduction} · {elt.armorSpeed}</div></div>; } },
    { name: "Credits", className: "w-20", cell({ elt }) { return <div className="text-center">{formatCredits(elt.cost)}</div>; } },
    { name: "Add", className: "w-20", cell({ elt }) { return <Counter amount={selected[elt.id] ?? 0} onDeselect={() => setSelected((s) => ({ ...s, [elt.id]: Math.max(0, (s[elt.id] ?? 0) - 1) }))} onSelect={() => setSelected((s) => ({ ...s, [elt.id]: (s[elt.id] ?? 0) + 1 }))} />; } },
  ];
  const totalCost = allArmors.reduce((total, armor) => total + armor.cost * (selected[armor.id] ?? 0), 0);
  const newArmors: Armor[] = allArmors.flatMap((armor) => Array.from({ length: selected[armor.id] ?? 0 }, () => clone(armor)));
  return (
    <div className="flex flex-col items-center gap-2">
      <input className="input" aria-label="Search catalog" placeholder="Search catalog…" value={query} onChange={e=>setQuery(e.target.value)}/>
      <Block variant="light"><Title>Armor</Title><Table columns={columns} rows={allArmors.filter(matches)} /></Block>
      <div className="w-full max-w-md"><Block variant="dark">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs"><span>Selected: {newArmors.length}</span><span>Total: {formatCredits(totalCost)}</span><span>Credits: {formatCredits(wallet.credits)}</span></div>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Button light disabled={!newArmors.length || totalCost > wallet.credits} rounded onClick={() => { const hasEquipped = character.armor.some((item) => item.equipped && !item.destroyed); const added = newArmors.map((item, index) => ({ ...item, equipped: !hasEquipped && index === 0, destroyed: false })); setCharacter((char) => ({ ...char, armor: [...char.armor, ...added] })); wallet.pay(totalCost); setMode({ mode: "CharacterSheet" }); }}>Purchase</Button>
          <Button dark disabled={!newArmors.length} rounded onClick={() => { const hasEquipped = character.armor.some((item) => item.equipped && !item.destroyed); const added = newArmors.map((item, index) => ({ ...item, equipped: !hasEquipped && index === 0, destroyed: false })); setCharacter((char) => ({ ...char, armor: [...char.armor, ...added] })); setMode({ mode: "CharacterSheet" }); }}>Acquire</Button>
          <Button light rounded onClick={() => setMode({ mode: "CharacterSheet" })}>Back</Button>
        </div>
      </Block></div>
    </div>
  );
}
