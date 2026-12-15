import { StringProperties } from "BaseTypes";
import { Contractor } from "Rules/types";
import { Block } from "UI/Atoms";
import { ReadWriteContractor } from "./types";
import { roll } from "Services/diceServices";
import { formatCredits } from "helpers";
import { PortraitPicker } from "UI/Organisms/PortraitPicker";

function Field({ contractor, setContractor, field }: ReadWriteContractor & { field: StringProperties<Contractor> }) {
  return <input className="input" value={String(contractor[field] ?? "")} onChange={(event) => setContractor((current) => ({ ...current, [field]: event.target.value }))} />;
}

export function ContractorIdentity({ contractor, setContractor }: ReadWriteContractor) {
  return (
    <Block variant="dark">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex flex-col gap-2">
          <label><span className="text-xs font-semibold normal-case tracking-normal text-mother-2">Contractor name</span><Field contractor={contractor} setContractor={setContractor} field="name" /></label>
          <label><span className="text-xs font-semibold normal-case tracking-normal text-mother-2">Pronouns</span><Field contractor={contractor} setContractor={setContractor} field="pronouns" /></label>
          <label><span className="text-xs font-semibold normal-case tracking-normal text-mother-2">Occupation</span><Field contractor={contractor} setContractor={setContractor} field="occupation" /></label>
          <label><span className="text-xs font-semibold normal-case tracking-normal text-mother-2">Monthly salary (cr)</span><input className="input" type="number" min="0" value={contractor.salary} onChange={(event) => setContractor((current) => ({ ...current, salary: Number(event.target.value) || 0 }))} /></label>
        </div>
        <PortraitPicker compact value={contractor.thumbnailPath} onChange={(thumbnailPath) => setContractor((current) => ({ ...current, thumbnailPath }))} />
      </div>
      <label className="mt-2 block"><span className="text-xs font-semibold normal-case tracking-normal text-mother-2">Notes / background</span><textarea className="input min-h-16" value={contractor.description ?? ""} onChange={(event) => setContractor((current) => ({ ...current, description: event.target.value }))} /></label>
      <label className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" checked={!contractor.unpaid} onChange={(event) => setContractor((current) => ({ ...current, unpaid: !event.target.checked }))} /> Salary paid for the current month</label>
      <label className="mt-2 block"><span className="text-xs font-semibold normal-case tracking-normal text-mother-2">Motivation</span><textarea className="input min-h-14" value={contractor.motivation} onChange={(event) => setContractor((current) => ({ ...current, motivation: event.target.value }))} /></label>
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label><span className="text-xs font-semibold normal-case tracking-normal text-mother-2">Beneficiary</span><input className="input" value={contractor.beneficiary ?? ""} onChange={(event) => setContractor((current) => ({ ...current, beneficiary: event.target.value }))} /></label>
        <label><span className="text-xs font-semibold normal-case tracking-normal text-mother-2">Hazard pay (months)</span><div className="flex gap-1"><input className="input" type="number" min="0" value={contractor.hazardPayMonths ?? 0} onChange={(event) => setContractor((current) => ({ ...current, hazardPayMonths: Number(event.target.value) || 0 }))} /><button type="button" className="shrink-0 rounded-md border border-mother-2 px-2 text-[10px] font-semibold text-mother-1" onClick={() => setContractor((current) => ({ ...current, hazardPayMonths: roll(1, 5) }))}>Roll 1d5</button></div><span className="text-[10px] text-mother-2">{formatCredits(contractor.salary * (contractor.hazardPayMonths ?? 0))} at current salary</span></label>
      </div>
    </Block>
  );
}
