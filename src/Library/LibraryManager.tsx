import {ContentWorkspace} from "Content/ContentWorkspace";
import {Action,Num,Select} from "Content/ContentFields";
import type {Game} from "Rules/types";
import type {Log} from "Messages/types";
import { useMemo, useState } from "react";
import { Armor, Contractor, Equipment, WeaponExt, Damage } from "Rules/types";
import { Block, Button, FileImport, SelectField, Title } from "UI/Atoms";
import { createDefaultLibrary, downloadJson, LibraryTable, makeUniqueBaseType, useLibrary } from "Services/libraryServices";
import { uuidv4 } from "Services/storageServices";

type Draft = Record<string, any>;

const tableLabels: Record<LibraryTable, string> = {
  weapons: "Weapons",
  armors: "Armor",
  equipment: "Equipment",
  contractors: "Contractors",
};

function makeDraft(table: LibraryTable): Draft {
  const id = uuidv4();
  if (table === "weapons") return {
    id, name: "", equipped: true, cost: 0, weaponRange: "close", damageString: "1d10 DMG",
    shots: 1, magazineSize: 1, magazines: 1, critical: "Gunshot", special: "",
    weaponType: "Custom Weapon", damage: [{ damageType: "xd10", amount: 1, rollMode: "normal" }],
    baseType: makeUniqueBaseType("custom-weapon"), type: "Firearm",
  };
  if (table === "armors") return {
    id, armorType: makeUniqueBaseType("custom-armor"), name: "", equipped: true,
    armorPoints: 1, damageReduction: 0, cost: 0, oxygenSupply: 0, notes: "", armorSpeed: "normal",
  };
  if (table === "equipment") return {
    id, name: "", description: "", equipped: true, quantity: 1, cost: 0,
    baseType: makeUniqueBaseType("custom-equipment"),
  };
  return {
    id, type: makeUniqueBaseType("custom-contractor"), occupation: "Contractor", name: "",
    pronouns: "", thumbnailPath: undefined, description: "", beneficiary: "", hazardPayMonths: 0, salary: 0, combat: 25,
    instinct: 25, wounds: 0, maxWounds: 1, loyalty: 20, motivation: "",
    probability: { min: 0, max: 0 }, equipment: [], armor: [], weapons: [], items: [],
  };
}

function getSummary(table: LibraryTable, row: Draft): string {
  if (table === "weapons") return `${row.weaponType || "Weapon"} · ${row.damageString || "No damage set"} · ${row.cost ?? 0}cr`;
  if (table === "armors") return `AP ${row.armorPoints ?? 0} · DR ${row.damageReduction ?? 0} · ${row.cost ?? 0}cr`;
  if (table === "equipment") return `${row.cost ?? 0}cr · ${row.description || "No description"}`;
  return `${row.occupation || "Contractor"} · ${row.salary ?? 0}cr/month · Combat ${row.combat ?? 0} · Instinct ${row.instinct ?? 0}`;
}

export function LibraryManager(props:{game?:Game;setGame?:(f:(g:Game)=>Game)=>void;log?:Log["log"]}={}) {
  return <ContentWorkspace {...props} localEditor={<LegacyLibrary/>}/>;
}
function LegacyLibrary() {
  const { library, setLibrary } = useLibrary(false);
  const [activeTable, setActiveTable] = useState<LibraryTable>("weapons");
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [damageJson, setDamageJson] = useState("");
  const [error, setError] = useState("");
  const rows = library[activeTable] as unknown as Draft[];
  const filteredRows = useMemo(() => rows.filter((row) => {
    const haystack = `${row.name ?? ""} ${row.occupation ?? ""} ${row.weaponType ?? ""} ${row.description ?? ""}`.toLowerCase();
    return haystack.includes(search.toLowerCase());
  }), [rows, search]);

  function updateRows(nextRows: Draft[]) {
    setLibrary((current) => ({ ...current, [activeTable]: nextRows }) as typeof current);
  }

  function changeTable(table: LibraryTable) {
    setActiveTable(table);
    setSelectedId("");
    setDraft(null);
    setSearch("");
    setError("");
  }

  function startEdit(row: Draft) {
    setSelectedId(row.id);
    setDraft({ ...row, probability: { ...(row.probability ?? { min: 0, max: 0 }) } });
    setDamageJson(JSON.stringify(row.damage ?? [], null, 2));
    setError("");
  }

  function updateField(field: string, value: unknown) {
    setDraft((current) => current ? { ...current, [field]: value } : current);
  }

  function saveDraft() {
    if (!draft || !String(draft.name ?? "").trim()) {
      setError("A name is required.");
      return;
    }
    let next: Draft = { ...draft, name: String(draft.name).trim() };
    if (activeTable === "weapons") {
      try { next.damage = parseDamageComponents(damageJson || "[]"); }
      catch { setError("Weapon damage must contain valid damage components and finite numbers."); return; }
      next.cost = Number(next.cost) || 0;
      next.shots = next.shots === "" || next.shots === null ? null : Number(next.shots);
      next.magazineSize = next.magazineSize === "" || next.magazineSize === null ? null : Number(next.magazineSize);
      next.magazines = next.magazines === "" || next.magazines === null ? null : Number(next.magazines);
    }
    if (activeTable === "armors") {
      next.armorPoints = Number(next.armorPoints) || 0;
      next.damageReduction = Number(next.damageReduction) || 0;
      next.oxygenSupply = Number(next.oxygenSupply) || 0;
      next.cost = Number(next.cost) || 0;
    }
    if (activeTable === "equipment") {
      next.cost = Number(next.cost) || 0;
      next.quantity = Number(next.quantity) || 0;
    }
    if (activeTable === "contractors") {
      ["salary", "combat", "instinct", "wounds", "maxWounds", "loyalty", "hazardPayMonths"].forEach((field) => { next[field] = Number(next[field]) || 0; });
    }
    const existingIndex = rows.findIndex((row) => row.id === draft.id);
    const nextRows = existingIndex >= 0
      ? rows.map((row, index) => index === existingIndex ? next : row)
      : [...rows, next];
    updateRows(nextRows);
    setSelectedId(next.id);
    setDraft(null);
    setError("");
  }

  function importTable(body: string) {
    try {
      const parsed = JSON.parse(body) as unknown;
      const root = parsed && typeof parsed === "object" ? parsed as Record<string, unknown> : {};
      if (typeof root.table === "string" && root.table !== activeTable) throw new Error(`This file contains the ${root.table} table, not ${activeTable}.`);
      const libraryRoot = root.library && typeof root.library === "object" ? root.library as Record<string, unknown> : root;
      const candidate = Array.isArray(parsed) ? parsed : Array.isArray(root.entries) ? root.entries : libraryRoot[activeTable];
      if (!Array.isArray(candidate)) throw new Error("This file does not contain a table array.");
      const imported = candidate.map((item, index) => {
        const row = item && typeof item === "object" ? item as Draft : {};
        return { ...row, id: uuidv4(), name: row.name || `Imported ${activeTable.slice(0, -1)} ${index + 1}` };
      });
      updateRows(imported);
      setSelectedId("");
      setDraft(null);
      setError(`Imported ${imported.length} ${tableLabels[activeTable].toLowerCase()} entries.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Table import failed.");
    }
  }

  function resetTable() {
    if (!window.confirm(`Reset ${tableLabels[activeTable]} to the bundled defaults? Custom entries and edits in this table will be lost.`)) return;
    const defaults = createDefaultLibrary()[activeTable] as unknown as Draft[];
    updateRows(defaults);
    setSelectedId("");
    setDraft(null);
    setError("Table reset to defaults.");
  }

  return (
    <div className="cp-local-editor flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <Title>Core & local catalog</Title>
          <p className="cp-muted">Changes apply to new purchases and hires, not existing possessions.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button light onClick={() => downloadJson(`mothership-${activeTable}.json`, { table: activeTable, entries: rows })}>Export table</Button>
          <FileImport light label="Import table" onLoad={importTable} />
          <details className="cp-disclosure cp-inline"><summary>Maintenance</summary><Button light onClick={resetTable}>Reset table</Button></details>
        </div>
      </div>
      <div className="flex flex-wrap gap-1" role="tablist" aria-label="Library tables">
        {(Object.keys(tableLabels) as LibraryTable[]).map((table) => (
          <Button key={table} dark={activeTable === table} light={activeTable !== table} onClick={() => changeTable(table)}>{tableLabels[table]}</Button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.9fr)]">
        <Block variant="light">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="text-sm font-bold normal-case tracking-normal">{tableLabels[activeTable]} <span className="font-normal text-mother-4">({rows.length})</span></div>
            <Button dark onClick={() => { const next = makeDraft(activeTable); setSelectedId(next.id); setDraft(next); setDamageJson(JSON.stringify(next.damage ?? [], null, 2)); setError(""); }}>Add new</Button>
          </div>
          <input className="input mb-2" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${tableLabels[activeTable].toLowerCase()}...`} />
          <div className="flex max-h-[55vh] flex-col gap-1 overflow-y-auto pr-1">
            {filteredRows.map((row) => (
              <button key={row.id} type="button" onClick={() => startEdit(row)} className={`rounded-md border px-2 py-2 text-left transition-colors ${selectedId === row.id ? "border-mother-6 bg-mother-2" : "border-mother-3 bg-white hover:bg-mother-2"}`}>
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span>{row.name || "Unnamed entry"}</span>
                  {String(row.id).startsWith("base-") && <span className="text-[10px] font-medium normal-case tracking-normal text-mother-4">Core</span>}
                </div>
                <div className="mt-1 line-clamp-2 text-[11px] font-normal text-mother-4">{getSummary(activeTable, row)}</div>
              </button>
            ))}
            {filteredRows.length === 0 && <p className="py-5 text-center text-xs text-mother-4">No matching entries.</p>}
          </div>
        </Block>
        <Block variant="light">
          <Title>{draft ? (rows.some((row) => row.id === draft.id) ? "Edit entry" : "New entry") : "Entry details"}</Title>
          {!draft ? (
            <p className="text-xs text-mother-4">Select an entry to customize it, or add a new entry. Changes are saved to this browser’s library.</p>
          ) : (
            <div className="flex flex-col gap-2">
              <Field label="Name" value={draft.name ?? ""} onChange={(value) => updateField("name", value)} />
              {activeTable === "weapons" && <>
                <Field label="Weapon type" value={draft.weaponType ?? ""} onChange={(value) => updateField("weaponType", value)} />
                <SelectField label="Category" value={draft.type ?? "Firearm"} onChange={(value) => updateField("type", value)} options={[{ value: "Firearm", label: "Firearm" }, { value: "Industrial", label: "Industrial" }, { value: "Melee", label: "Melee" }]} />
                <SelectField label="Range" value={draft.weaponRange ?? "close"} onChange={(value) => updateField("weaponRange", value)} options={[{ value: "adjacent", label: "Adjacent" }, { value: "close", label: "Close" }, { value: "long", label: "Long" }, { value: "extreme", label: "Extreme" }]} />
                <Field label="Damage display" value={draft.damageString ?? ""} onChange={(value) => updateField("damageString", value)} />
                <Field label="Cost (cr)" type="number" value={String(draft.cost ?? 0)} onChange={(value) => updateField("cost", value)} />
                <div className="grid grid-cols-3 gap-2">
                  <Field label="Shots" type="number" value={String(draft.shots ?? "")} onChange={(value) => updateField("shots", value)} />
                  <Field label="Mag size" type="number" value={String(draft.magazineSize ?? "")} onChange={(value) => updateField("magazineSize", value)} />
                  <Field label="Mags" type="number" value={String(draft.magazines ?? "")} onChange={(value) => updateField("magazines", value)} />
                </div>
                <Field label="Critical / wound" value={draft.critical ?? "Gunshot"} onChange={(value) => updateField("critical", value)} />
                <Field label="Special rules" value={draft.special ?? ""} multiline onChange={(value) => updateField("special", value)} />
                <Field label="Catalog key (baseType)" value={draft.baseType ?? ""} onChange={(value) => updateField("baseType", value)} />
                <DamageComponents value={damageJson} onChange={setDamageJson}/>
              </>}
              {activeTable === "armors" && <>
                <Field label="Armor key" value={draft.armorType ?? ""} onChange={(value) => updateField("armorType", value)} />
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Armor points (AP)" type="number" value={String(draft.armorPoints ?? 0)} onChange={(value) => updateField("armorPoints", value)} />
                  <Field label="Damage reduction" type="number" value={String(draft.damageReduction ?? 0)} onChange={(value) => updateField("damageReduction", value)} />
                  <Field label="Cost (cr)" type="number" value={String(draft.cost ?? 0)} onChange={(value) => updateField("cost", value)} />
                  <Field label="Oxygen supply (hours)" type="number" value={String(draft.oxygenSupply ?? 0)} onChange={(value) => updateField("oxygenSupply", value)} />
                </div>
                <SelectField label="Movement" value={draft.armorSpeed ?? "normal"} onChange={(value) => updateField("armorSpeed", value)} options={[{ value: "normal", label: "Normal" }, { value: "advantage", label: "Advantage" }, { value: "disadvantage", label: "Disadvantage" }]} />
                <Field label="Special / notes" value={draft.notes ?? ""} multiline onChange={(value) => updateField("notes", value)} />
              </>}
              {activeTable === "equipment" && <>
                <Field label="Catalog key (baseType)" value={draft.baseType ?? ""} onChange={(value) => updateField("baseType", value)} />
                <Field label="Cost (cr)" type="number" value={String(draft.cost ?? 0)} onChange={(value) => updateField("cost", value)} />
                <Field label="Default quantity" type="number" value={String(draft.quantity ?? 1)} onChange={(value) => updateField("quantity", value)} />
                <Field label="Description" value={draft.description ?? ""} multiline onChange={(value) => updateField("description", value)} />
              </>}
              {activeTable === "contractors" && <>
                <Field label="Occupation" value={draft.occupation ?? ""} onChange={(value) => updateField("occupation", value)} />
                <Field label="Contractor key" value={draft.type ?? ""} onChange={(value) => updateField("type", value)} />
                <Field label="Pronouns" value={draft.pronouns ?? ""} onChange={(value) => updateField("pronouns", value)} />
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Monthly salary (cr)" type="number" value={String(draft.salary ?? 0)} onChange={(value) => updateField("salary", value)} />
                  <Field label="Maximum wounds" type="number" value={String(draft.maxWounds ?? 1)} onChange={(value) => updateField("maxWounds", value)} />
                  <Field label="Combat" type="number" value={String(draft.combat ?? 0)} onChange={(value) => updateField("combat", value)} />
                  <Field label="Instinct" type="number" value={String(draft.instinct ?? 0)} onChange={(value) => updateField("instinct", value)} />
                  <Field label="Starting loyalty" type="number" value={String(draft.loyalty ?? 20)} onChange={(value) => updateField("loyalty", value)} />
                  <Field label="Hazard pay (months)" type="number" value={String(draft.hazardPayMonths ?? 0)} onChange={(value) => updateField("hazardPayMonths", value)} />
                </div>
                <Field label="Beneficiary" value={draft.beneficiary ?? ""} onChange={(value) => updateField("beneficiary", value)} />
                <Field label="Motivation" value={draft.motivation ?? ""} multiline onChange={(value) => updateField("motivation", value)} />
                <Field label="Notes" value={draft.description ?? ""} multiline onChange={(value) => updateField("description", value)} />
              </>}
              <div className="flex flex-wrap gap-2 border-t border-mother-4 pt-3">
                <Button dark onClick={saveDraft}>Save entry</Button>
                <Button light onClick={() => { setDraft(null); setSelectedId(""); setError(""); }}>Cancel</Button>
                {rows.some((row) => row.id === draft.id) && <Button light onClick={() => {
                  const stored=rows.find(row=>row.id===draft.id);if(!stored)return;
                  const copy: Draft = { ...stored, id: uuidv4(), name: `${stored.name} copy` };
                  if (activeTable === "weapons" || activeTable === "equipment") copy.baseType = makeUniqueBaseType(copy.name);
                  if (activeTable === "armors") copy.armorType = makeUniqueBaseType(copy.name);
                  if (activeTable === "contractors") copy.type = makeUniqueBaseType(copy.name);
                  updateRows([...rows, copy]);
                  startEdit(copy);
                }}>Duplicate</Button>}
                {rows.some((row) => row.id === draft.id) && <Button light onClick={() => {
                  if (!window.confirm("Delete this library entry? Existing character inventories will remain unchanged.")) return;
                  updateRows(rows.filter((row) => row.id !== draft.id));
                  setDraft(null); setSelectedId("");
                }}>Delete</Button>}
              </div>
            </div>
          )}
          {error && <p className="mt-2 text-xs text-red-700" role="alert">{error}</p>}
        </Block>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", multiline }: { label: string; value: string; onChange(value: string): void; type?: string; multiline?: boolean }) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="font-semibold normal-case tracking-normal text-mother-4">{label}</span>
      {multiline ? <textarea className="input min-h-16 resize-y" value={value} onChange={(event) => onChange(event.target.value)} /> : <input className="input" type={type} value={value} onChange={(event) => onChange(event.target.value)} />}
    </label>
  );
}


const damageTypes=["fixedDamage","fixedWounds","xd5","xd10","xd20","d5MinusOneWounds","d10x10","d100","strengthDiv10"] as const;
function parseDamageComponents(text:string):Damage[]{
 const value:unknown=JSON.parse(text);if(!Array.isArray(value)||value.length>100)throw Error("Invalid damage");
 return value.map(d=>{if(!d||typeof d!=="object"||!damageTypes.includes(d.damageType)||!["normal","advantage","disadvantage"].includes(d.rollMode)||!Number.isSafeInteger(d.amount)||d.amount<0||d.amount>1000||d.modifier!==undefined&&(!Number.isFinite(d.modifier)||Math.abs(d.modifier)>1000)||d.antiArmor!==undefined&&typeof d.antiArmor!=="boolean")throw Error("Invalid damage component");return d as Damage;});
}
function DamageComponents({value,onChange}:{value:string;onChange:(v:string)=>void}){
 let components:Damage[]=[];let valid=true;try{components=parseDamageComponents(value);}catch{valid=false;}
 const change=(next:Damage[])=>onChange(JSON.stringify(next,null,2));
 const update=(i:number,patch:Partial<Damage>)=>change(components.map((d,j)=>i===j?{...d,...patch}:d));
 return <div className="cp-native-damage"><h4 className="cp-form-heading">Damage components</h4>{valid?components.map((d,i)=><div className="cp-fields cp-room-editor" key={i}><Select label="Damage type" value={d.damageType} options={[...damageTypes]} onChange={v=>update(i,{damageType:v as Damage["damageType"]})}/><Num label="Amount" value={d.amount} min={0} max={1000} onChange={amount=>update(i,{amount})}/><Select label="Roll mode" value={d.rollMode} options={["normal","advantage","disadvantage"]} onChange={v=>update(i,{rollMode:v as Damage["rollMode"]})}/><Num label="Modifier" value={d.modifier??0} min={-1000} max={1000} onChange={modifier=>update(i,{modifier})}/><label className="cp-check"><input type="checkbox" checked={d.antiArmor===true} onChange={e=>update(i,{antiArmor:e.target.checked})}/> Anti-armor</label><Action danger onClick={()=>change(components.filter((_,j)=>i!==j))}>Remove</Action></div>):<p className="cp-error">Invalid damage JSON. Correct it in Advanced JSON.</p>}{valid&&<Action disabled={components.length>=100} onClick={()=>change([...components,{damageType:"xd10",amount:1,rollMode:"normal"}])}>+ Add damage component</Action>}<details className="cp-disclosure"><summary>Advanced JSON</summary><Field label="Damage JSON" multiline value={value} onChange={onChange}/></details></div>;
}
