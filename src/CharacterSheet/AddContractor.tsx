import { useState } from "react";
import { Contractor } from "Rules/types";
import { Block, Button, Title } from "UI/Atoms";
import { formatCredits } from "helpers";
import { Column, Counter, Table } from "UI/Organisms/Table";
import { ReadWriteCharacter, SetMode } from "./types";
import { roll } from "Services/diceServices";
import { uuidv4 } from "Services/storageServices";
import { useLibrary } from "Services/libraryServices";

function rollContractor(base: Contractor): Contractor {
  return { ...base, id: uuidv4(), templateId: base.id, unpaid: false, loyalty: roll(2, 10) + 10, wounds: 0, equipment: [], armor: [], weapons: [], items: [] };
}

export function AddContractor({ character, setCharacter, setMode }: ReadWriteCharacter & SetMode) {
  const { library } = useLibrary();
  const allContractors = library.contractors;
  const [pendingContractors, setPendingContractors] = useState<Contractor[]>([]);
  const columns: Column<Contractor>[] = [
    { name: "Contractor", cell({ elt }) { return <div className="py-1"><div className="font-semibold">{elt.occupation}</div><div className="text-[11px] text-mother-4">Combat {elt.combat} · Instinct {elt.instinct} · {elt.maxWounds} Wounds</div><div className="text-[10px] text-mother-4">{elt.motivation || "No assigned motivation"}</div></div>; } },
    { name: "Salary / month", className: "w-24", cell({ elt }) { return <div className="text-center">{formatCredits(elt.salary)}</div>; } },
    { name: "Hire", className: "w-20", cell({ elt }) { const count = pendingContractors.filter((contractor) => contractor.templateId === elt.id).length; return <Counter amount={count} onDeselect={() => setPendingContractors((current) => { const index = current.map((contractor) => contractor.templateId).lastIndexOf(elt.id); return index < 0 ? current : current.filter((_, itemIndex) => itemIndex !== index); })} onSelect={() => setPendingContractors((current) => [...current, rollContractor(elt)])} />; } },
  ];
  const totalCost = pendingContractors.reduce((total, contractor) => total + contractor.salary, 0);
  return (
    <div className="flex flex-col items-center gap-2">
      <Block variant="light"><Title>Contractors</Title><Table columns={columns} rows={allContractors} /></Block>
      <div className="w-full max-w-md"><Block variant="dark">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs"><span>Selected: {pendingContractors.length}</span><span>Monthly salary: {formatCredits(totalCost)}</span><span>Credits: {formatCredits(character.credits)}</span></div>
        <p className="mt-2 text-[10px] text-mother-2">Each hired contractor receives a Loyalty Save of 2d10+10. Hire deducts one month’s salary now; future salary is due at the beginning of each month. Contractors should have job-appropriate basic gear; assign it here or roll a Loadout if needed.</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Button light disabled={!pendingContractors.length || totalCost > character.credits} rounded onClick={() => { setCharacter((char) => ({ ...char, contractors: [...char.contractors, ...pendingContractors], credits: char.credits - totalCost })); setMode({ mode: "CharacterSheet" }); }}>Hire & pay 1 month</Button>
          <Button dark disabled={!pendingContractors.length} rounded onClick={() => { setCharacter((char) => ({ ...char, contractors: [...char.contractors, ...pendingContractors.map((contractor) => ({ ...contractor, unpaid: true }))] })); setMode({ mode: "CharacterSheet" }); }}>Add unpaid</Button>
          <Button light rounded onClick={() => setMode({ mode: "CharacterSheet" })}>Back</Button>
        </div>
      </Block></div>
    </div>
  );
}
