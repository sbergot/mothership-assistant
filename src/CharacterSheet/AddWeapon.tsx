import {safeIllustration} from "Content/artwork";
import {useCatalogFilters} from "./CatalogFilters";
import { useState } from "react";
import { Weapon, WeaponExt } from "Rules/types";
import { Block, Button, Title } from "UI/Atoms";
import { clone, formatCredits } from "helpers";
import { Column, Counter, Table } from "UI/Organisms/Table";
import { SetMode, Wallet, WriteBaseChar } from "./types";
import { useLibrary } from "Services/libraryServices";

function getDefaultSelection(weapons: WeaponExt[]): Record<string, number> {
  return Object.fromEntries(weapons.map((weapon) => [weapon.id, 0]));
}

export function AddWeapon({ setCharacter, setMode, wallet, strength }: WriteBaseChar & SetMode & { wallet: Wallet; strength?: number }) {
  const { library } = useLibrary();
  const allWeapons = library.weapons.filter((weapon) => weapon.baseType !== "unarmed" || strength !== undefined);
  const {matches,controls}=useCatalogFilters(allWeapons);
  const [selected, setSelected] = useState<Record<string, number>>(() => getDefaultSelection(allWeapons));

  const columns: Column<WeaponExt>[] = [
    {
      name: "Weapon",
      cell({ elt }) {
        return <div className="py-1">{safeIllustration(elt.artwork)&&<img className="cp-gear-thumb" src={elt.artwork} alt="" loading="lazy"/>}<div className="font-semibold leading-tight">{elt.weaponType}{elt.contentSource&&<small className="ml-1 text-mother-4">{elt.contentSource.packId}</small>}</div><div className="text-[11px] leading-tight text-mother-4">{elt.name ? `${elt.name} · ` : ""}{elt.damageString}</div></div>;
      },
    },
    { name: "Credits", className: "w-20", cell({ elt }) { return <div className="text-center">{formatCredits(elt.cost)}</div>; } },
    { name: "Add", className: "w-20", cell({ elt }) {
      return <Counter amount={selected[elt.id] ?? 0} onDeselect={() => setSelected((s) => ({ ...s, [elt.id]: Math.max(0, (s[elt.id] ?? 0) - 1) }))} onSelect={() => setSelected((s) => ({ ...s, [elt.id]: (s[elt.id] ?? 0) + 1 }))} />;
    } },
  ];

  const firearms = allWeapons.filter((weapon) => weapon.type === "Firearm");
  const industrial = allWeapons.filter((weapon) => weapon.type === "Industrial");
  const melee = allWeapons.filter((weapon) => weapon.type === "Melee");
  const totalCost = allWeapons.reduce((total, weapon) => total + weapon.cost * (selected[weapon.id] ?? 0), 0);
  const newWeapons: Weapon[] = allWeapons.flatMap((weapon) => Array.from({ length: selected[weapon.id] ?? 0 }, () => clone(weapon)));

  return (
    <div className="flex flex-col items-center gap-2">
      {controls}
      {firearms.some(matches) && <Block variant="light"><Title>Firearms</Title><Table columns={columns} rows={firearms.filter(matches)} /></Block>}
      {industrial.some(matches) && <Block variant="light"><Title>Industrial</Title><Table columns={columns} rows={industrial.filter(matches)} /></Block>}
      {melee.some(matches) && <Block variant="light"><Title>Melee</Title><Table columns={columns} rows={melee.filter(matches)} /></Block>}
      <div className="w-full max-w-md"><Block variant="dark">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs"><span>Selected items: {newWeapons.length}</span><span>Total: {formatCredits(totalCost)}</span><span>Credits: {formatCredits(wallet.credits)}</span></div>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Button light disabled={!newWeapons.length || totalCost > wallet.credits} rounded onClick={() => { setCharacter((char) => ({ ...char, weapons: [...char.weapons, ...newWeapons] })); wallet.pay(totalCost); setMode({ mode: "CharacterSheet" }); }}>Purchase</Button>
          <Button dark disabled={!newWeapons.length} rounded onClick={() => { setCharacter((char) => ({ ...char, weapons: [...char.weapons, ...newWeapons] })); setMode({ mode: "CharacterSheet" }); }}>Acquire</Button>
          <Button light rounded onClick={() => setMode({ mode: "CharacterSheet" })}>Back</Button>
        </div>
      </Block></div>
    </div>
  );
}
