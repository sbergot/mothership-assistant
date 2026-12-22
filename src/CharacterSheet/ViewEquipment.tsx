import {safeIllustration} from "Content/artwork";
import { Equipment } from "Rules/types";
import { Block, Button, Title } from "UI/Atoms";
import { WriteBaseChar, SetMode } from "./types";
import { updateInList } from "helpers";

interface Props extends WriteBaseChar, SetMode { equipment: Equipment; }

export function ViewEquipment({ setCharacter, setMode, equipment }: Props) {
  function update(patch: Partial<Equipment>) {
    setCharacter((character) => ({ ...character, equipment: updateInList(character.equipment, equipment.id, (current) => ({ ...current, ...patch })) }));
  }
  function back() { setMode({ mode: "CharacterSheet" }); }
  return (
    <div className="flex flex-col gap-2">
      <Block variant="light">
        <Title>Customize equipment</Title>
        {safeIllustration(equipment.artwork)&&<img className="cp-entry-art" src={equipment.artwork} alt={equipment.name+" illustration"}/>}
        <div className="flex flex-col gap-2">
          <Field label="Name" value={equipment.name} onChange={(name) => update({ name })} />
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="Quantity" value={equipment.quantity} onChange={(quantity) => update({ quantity })} />
            <NumberField label="Cost (cr)" value={equipment.cost} onChange={(cost) => update({ cost })} />
          </div>
          <Field label="Description" value={equipment.description} multiline onChange={(description) => update({ description })} />
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={equipment.equipped} onChange={(event) => update({ equipped: event.target.checked })} /> Equipped</label>
        </div>
      </Block>
      <div className="flex flex-wrap justify-center gap-2">
        <Button light onClick={() => { setCharacter((character) => ({ ...character, equipment: character.equipment.filter((item) => item.id !== equipment.id) })); back(); }}>Remove equipment</Button>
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
