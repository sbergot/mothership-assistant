import {safeIllustration} from "Content/artwork";
import { Armor } from "Rules/types";
import { Block, Button, SelectField, Title } from "UI/Atoms";
import { ReadWriteBaseChar, SetMode } from "./types";
import { updateInList } from "helpers";

interface Props extends ReadWriteBaseChar, SetMode { armor: Armor; }

export function ViewArmor({ character, setCharacter, setMode, armor }: Props) {
  function update(patch: Partial<Armor>) {
    setCharacter((current) => ({
      ...current,
      armor: current.armor.map((item) => {
        if (item.id === armor.id) return { ...item, ...patch, ...(patch.destroyed ? { equipped: false } : {}) };
        return patch.equipped ? { ...item, equipped: false } : item;
      }),
    }));
  }
  function back() { setMode({ mode: "CharacterSheet" }); }
  return (
    <div className="flex flex-col gap-2">
      <Block variant="light">
        <Title>Customize armor</Title>
        {safeIllustration(armor.artwork)&&<img className="cp-entry-art" src={armor.artwork} alt={armor.name+" illustration"}/>}
        <div className="flex flex-col gap-2">
          <Field label="Name" value={armor.name} onChange={(name) => update({ name })} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <NumberField label="Armor points" value={armor.armorPoints} onChange={(armorPoints) => update({ armorPoints })} />
            <NumberField label="Damage reduction" value={armor.damageReduction} onChange={(damageReduction) => update({ damageReduction })} />
            <NumberField label="Oxygen supply (hours)" value={armor.oxygenSupply} onChange={(oxygenSupply) => update({ oxygenSupply })} />
            <NumberField label="Cost (cr)" value={armor.cost} onChange={(cost) => update({ cost })} />
          </div>
          <SelectField label="Movement" value={armor.armorSpeed} onChange={(armorSpeed) => update({ armorSpeed: armorSpeed as Armor["armorSpeed"] })} options={[{ value: "normal", label: "Normal" }, { value: "advantage", label: "Advantage" }, { value: "disadvantage", label: "Disadvantage" }]} />
          <Field label="Special rules / notes" value={armor.notes} multiline onChange={(notes) => update({ notes })} />
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-2"><input type="checkbox" checked={armor.equipped && !armor.destroyed} disabled={!!armor.destroyed} onChange={(event) => update({ equipped: event.target.checked })} /> Equipped</label>
            {armor.destroyed && <span className="font-bold text-red-700">Destroyed</span>}
            {armor.destroyed && <Button light onClick={() => update({ destroyed: false, equipped: !character.armor.some((item) => item.id !== armor.id && item.equipped && !item.destroyed) })}>Repair / restore</Button>}
          </div>
        </div>
      </Block>
      <div className="flex flex-wrap justify-center gap-2">
        <Button light onClick={() => { setCharacter((character) => ({ ...character, armor: character.armor.filter((item) => item.id !== armor.id) })); back(); }}>Remove armor</Button>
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
