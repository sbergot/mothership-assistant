import {safeIllustration} from "Content/artwork";
import { useState } from "react";
import { Weapon } from "Rules/types";
import { Block, Button, SelectField, Title } from "UI/Atoms";
import { formatCredits, updateInList } from "helpers";
import { SetMode, Wallet, WriteBaseChar } from "./types";

interface Props extends WriteBaseChar, SetMode { weapon: Weapon; wallet: Wallet; }

export function ViewWeapon({ setCharacter, setMode, weapon, wallet }: Props) {
  const [magazines, setMagazines] = useState(weapon.magazines ?? 0);
  const [damageJson, setDamageJson] = useState(JSON.stringify(weapon.damage ?? [], null, 2));
  const [damageError, setDamageError] = useState("");
  const totalCost = (magazines - (weapon.magazines ?? 0)) * 50;

  function update(patch: Partial<Weapon>) {
    setCharacter((character) => ({ ...character, weapons: updateInList(character.weapons, weapon.id, (current) => ({ ...current, ...patch })) }));
  }
  function updateDamage(value: string) {
    setDamageJson(value);
    try {
      const parsed = JSON.parse(value);
      if (!Array.isArray(parsed)) throw new Error("Damage must be an array.");
      update({ damage: parsed });
      setDamageError("");
    } catch (error) {
      setDamageError(error instanceof Error ? error.message : "Invalid damage JSON.");
    }
  }
  function back() { setMode({ mode: "CharacterSheet" }); }
  function applyMagazines(pay: boolean) {
    update({ magazines });
    if (pay) wallet.pay(totalCost);
    back();
  }

  return (
    <div className="flex flex-col gap-2">
      <Block variant="light">
        <Title>Customize weapon</Title>
        {safeIllustration(weapon.artwork)&&<img className="cp-entry-art" src={weapon.artwork} alt={weapon.name+" illustration"}/>}
        <div className="flex flex-col gap-2">
          <Field label="Display name" value={weapon.name} onChange={(name) => update({ name })} />
          <Field label="Weapon type" value={weapon.weaponType} onChange={(weaponType) => update({ weaponType })} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <NumberField label="Cost (cr)" value={weapon.cost} onChange={(cost) => update({ cost })} />
            <NumberField label="Shots" value={weapon.shots ?? 0} onChange={(shots) => update({ shots })} />
            <NumberField label="Magazine size" value={weapon.magazineSize ?? 0} onChange={(magazineSize) => update({ magazineSize })} />
          </div>
          <SelectField label="Range" value={weapon.weaponRange} onChange={(weaponRange) => update({ weaponRange: weaponRange as Weapon["weaponRange"] })} options={[{ value: "adjacent", label: "Adjacent" }, { value: "close", label: "Close" }, { value: "long", label: "Long" }, { value: "extreme", label: "Extreme" }]} />
          <Field label="Damage display" value={weapon.damageString} onChange={(damageString) => update({ damageString })} />
          <Field label="Critical / wound type" value={weapon.critical} onChange={(critical) => update({ critical: critical as Weapon["critical"] })} />
          <Field label="Special rules" value={weapon.special} multiline onChange={(special) => update({ special })} />
          <Field label="Damage components (JSON)" value={damageJson} multiline onChange={updateDamage} />
          {damageError && <p className="text-[11px] text-red-700" role="alert">{damageError}</p>}
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={weapon.equipped} onChange={(event) => update({ equipped: event.target.checked })} /> Equipped</label>
        </div>
        {weapon.magazines !== null && <div className="mt-3 border-t border-mother-4 pt-3">
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="Current magazines" value={magazines} onChange={setMagazines} />
            <div className="flex flex-col justify-end text-[11px] text-mother-4"><span>Ammo price: 50cr / magazine</span><strong className="text-xs text-mother-6">{formatCredits(totalCost)}</strong></div>
          </div>
          {magazines !== (weapon.magazines ?? 0) && <div className="mt-2 flex flex-wrap gap-2">
            <Button dark disabled={totalCost < 0 || totalCost > wallet.credits} onClick={() => applyMagazines(true)}>Purchase ammo</Button>
            <Button light onClick={() => applyMagazines(false)}>Acquire ammo</Button>
          </div>}
        </div>}
      </Block>
      <div className="flex flex-wrap justify-center gap-2">
        <Button light onClick={() => { setCharacter((character) => ({ ...character, weapons: character.weapons.filter((item) => item.id !== weapon.id) })); back(); }}>Remove weapon</Button>
        <Button dark onClick={back}>Back</Button>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, multiline }: { label: string; value: string; onChange(value: string): void; multiline?: boolean }) {
  return <label className="flex flex-col gap-1"><span className="text-xs font-semibold normal-case tracking-normal text-mother-4">{label}</span>{multiline ? <textarea className="input min-h-16" value={value} onChange={(event) => onChange(event.target.value)} /> : <input className="input" value={value} onChange={(event) => onChange(event.target.value)} />}</label>;
}
function NumberField({ label, value, onChange }: { label: string; value: number; onChange(value: number): void }) {
  return <label className="flex flex-col gap-1"><span className="text-xs font-semibold normal-case tracking-normal text-mother-4">{label}</span><input className="input" type="number" value={value} onChange={(event) => onChange(Number(event.target.value) || 0)} /></label>;
}
