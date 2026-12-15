import { useMemo, useState } from "react";
import { Ship, ShipCargoItem, ShipCrewMember, ShipSystem, ShipSystemStatus } from "Rules/types";
import { ReadWriteGame } from "./types";
import { Block, Button, SelectField, Title } from "UI/Atoms";
import { uuidv4 } from "Services/storageServices";
import { roll } from "Services/diceServices";

const defaultSystems = (): ShipSystem[] => ["Life Support", "Power", "Propulsion", "Jump Drive", "Communications", "Sensors", "Navigation", "Weapons"].map((name) => ({ id: uuidv4(), name, status: "operational", notes: "" }));

function newShip(): Ship {
  return {
    id: uuidv4(), name: "New vessel", registry: "", model: "", manufacturer: "", shipClass: "",
    status: "Operational", currentLocation: "", destination: "", hullPoints: 10, maxHullPoints: 10,
    fuel: 100, maxFuel: 100, maxCrew: 4, crew: [], cargoCapacity: 10, cargo: [],
    lifeSupportOnline: true, oxygenReserve: null, systems: defaultSystems(), monthlyUpkeep: 0, debt: 0, notes: "",
  };
}

export function ShipManagement({ game, setGame }: ReadWriteGame) {
  const ships = game.ships ?? [];
  const [selectedId, setSelectedId] = useState(ships[0]?.id ?? "");
  const [crewName, setCrewName] = useState("");
  const [crewRole, setCrewRole] = useState("");
  const [crewUsesOxygen, setCrewUsesOxygen] = useState(true);
  const [crewInCryosleep, setCrewInCryosleep] = useState(false);
  const [cargoName, setCargoName] = useState("");
  const [cargoQuantity, setCargoQuantity] = useState("1");
  const [cargoDescription, setCargoDescription] = useState("");
  const [systemName, setSystemName] = useState("");
  const [strenuousCrew, setStrenuousCrew] = useState("0");
  const selectedShip = useMemo(() => ships.find((ship) => ship.id === selectedId), [ships, selectedId]);
  const shipCrew = selectedShip?.crew ?? [];
  const shipCargo = selectedShip?.cargo ?? [];
  const shipSystems = selectedShip?.systems ?? [];

  function updateShip(setter: (ship: Ship) => Ship) {
    if (!selectedShip) return;
    setGame((current) => ({ ...current, ships: (current.ships ?? []).map((ship) => ship.id === selectedShip.id ? setter(ship) : ship) }));
  }

  function addShip() {
    const ship = newShip();
    setGame((current) => ({ ...current, ships: [...(current.ships ?? []), ship] }));
    setSelectedId(ship.id);
  }

  function addCrew() {
    if (!crewName.trim() || !selectedShip) return;
    const member: ShipCrewMember = { id: uuidv4(), name: crewName.trim(), role: crewRole.trim(), notes: "", usesOxygen: crewUsesOxygen, inCryosleep: crewInCryosleep };
    updateShip((ship) => ({ ...ship, crew: [...(ship.crew ?? []), member] }));
    setCrewName(""); setCrewRole(""); setCrewUsesOxygen(true); setCrewInCryosleep(false);
  }

  function addCargo() {
    if (!cargoName.trim() || !selectedShip) return;
    const item: ShipCargoItem = { id: uuidv4(), name: cargoName.trim(), quantity: Math.max(1, Number(cargoQuantity) || 1), description: cargoDescription };
    updateShip((ship) => ({ ...ship, cargo: [...(ship.cargo ?? []), item] }));
    setCargoName(""); setCargoQuantity("1"); setCargoDescription("");
  }

  function addSystem() {
    if (!systemName.trim() || !selectedShip) return;
    const system: ShipSystem = { id: uuidv4(), name: systemName.trim(), status: "operational", notes: "" };
    updateShip((ship) => ({ ...ship, systems: [...(ship.systems ?? []), system] }));
    setSystemName("");
  }

  function rollEmergencyOxygen() {
    if (!selectedShip) return;
    const reserve = roll(1, 10) * Math.max(0, selectedShip.maxCrew ?? 0);
    updateShip((ship) => ({ ...ship, oxygenReserve: reserve }));
  }

  function advanceOxygen24Hours() {
    if (!selectedShip || selectedShip.oxygenReserve == null || selectedShip.lifeSupportOnline) return;
    const oxygenUsers = (selectedShip.crew ?? []).filter((member) => member.usesOxygen !== false && !member.inCryosleep).length;
    updateShip((ship) => ({ ...ship, oxygenReserve: Math.max(0, (ship.oxygenReserve ?? 0) - oxygenUsers) }));
  }

  function applyStrenuousActivity(strenuousCount: number) {
    if (!selectedShip || selectedShip.oxygenReserve == null || selectedShip.lifeSupportOnline) return;
    const oxygenUsers = (selectedShip.crew ?? []).filter((member) => member.usesOxygen !== false && !member.inCryosleep).length;
    updateShip((ship) => ({ ...ship, oxygenReserve: Math.max(0, (ship.oxygenReserve ?? 0) - (Math.min(oxygenUsers, Math.max(0, strenuousCount)) * 2)) }));
  }

  const breathingCrew = shipCrew.filter((member) => member.usesOxygen !== false && !member.inCryosleep).length;
  const oxygen = selectedShip?.oxygenReserve ?? null;
  const oxygenCritical = oxygen !== null && breathingCrew > 0 && oxygen < breathingCrew;
  const oxygenDisadvantage = oxygen !== null && breathingCrew > 0 && oxygen < breathingCrew * 2;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div><Title>Ship management</Title><p className="text-[11px] text-mother-4">Track vessels, crew, cargo, upkeep, damage and life support for this campaign.</p></div>
        <Button dark onClick={addShip}>Add ship</Button>
      </div>
      <Block variant="light">
        {ships.length === 0 ? <p className="py-4 text-center text-xs text-mother-4">No vessels registered. Add a ship to begin the campaign roster.</p> : (
          <div className="flex flex-wrap gap-2">
            {ships.map((ship) => <Button key={ship.id} dark={selectedId === ship.id} light={selectedId !== ship.id} onClick={() => setSelectedId(ship.id)}>{ship.name || "Unnamed vessel"}</Button>)}
          </div>
        )}
      </Block>
      {selectedShip && <>
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          <Block variant="light">
            <div className="mb-2 flex items-center justify-between gap-2"><Title>Vessel registry</Title><Button light onClick={() => { if (!window.confirm(`Delete ${selectedShip.name}?`)) return; const remaining = ships.filter((ship) => ship.id !== selectedShip.id); setGame((current) => ({ ...current, ships: remaining })); setSelectedId(remaining[0]?.id ?? ""); }}>Delete ship</Button></div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Field label="Ship name" value={selectedShip.name ?? ""} onChange={(value) => updateShip((ship) => ({ ...ship, name: value }))} />
              <Field label="Registry / call sign" value={selectedShip.registry ?? ""} onChange={(value) => updateShip((ship) => ({ ...ship, registry: value }))} />
              <Field label="Manufacturer" value={selectedShip.manufacturer ?? ""} onChange={(value) => updateShip((ship) => ({ ...ship, manufacturer: value }))} />
              <Field label="Model" value={selectedShip.model ?? ""} onChange={(value) => updateShip((ship) => ({ ...ship, model: value }))} />
              <Field label="Class / type" value={selectedShip.shipClass ?? ""} onChange={(value) => updateShip((ship) => ({ ...ship, shipClass: value }))} />
              <SelectField label="Operational status" value={selectedShip.status ?? "Operational"} onChange={(value) => updateShip((ship) => ({ ...ship, status: value }))} options={["Operational", "Damaged", "Disabled", "Adrift", "Docked", "Destroyed"].map((value) => ({ value, label: value }))} />
              <Field label="Current location" value={selectedShip.currentLocation ?? ""} onChange={(value) => updateShip((ship) => ({ ...ship, currentLocation: value }))} />
              <Field label="Destination" value={selectedShip.destination ?? ""} onChange={(value) => updateShip((ship) => ({ ...ship, destination: value }))} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <NumberField label="Hull" value={selectedShip.hullPoints ?? 0} onChange={(value) => updateShip((ship) => ({ ...ship, hullPoints: value }))} />
              <NumberField label="Max hull" value={selectedShip.maxHullPoints ?? 0} onChange={(value) => updateShip((ship) => ({ ...ship, maxHullPoints: value }))} />
              <NumberField label="Fuel" value={selectedShip.fuel ?? 0} onChange={(value) => updateShip((ship) => ({ ...ship, fuel: value }))} />
              <NumberField label="Max fuel" value={selectedShip.maxFuel ?? 0} onChange={(value) => updateShip((ship) => ({ ...ship, maxFuel: value }))} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <NumberField label="Crew capacity" value={selectedShip.maxCrew ?? 0} onChange={(value) => updateShip((ship) => ({ ...ship, maxCrew: value }))} />
              <NumberField label="Cargo capacity" value={selectedShip.cargoCapacity ?? 0} onChange={(value) => updateShip((ship) => ({ ...ship, cargoCapacity: value }))} />
              <NumberField label="Monthly upkeep (cr)" value={selectedShip.monthlyUpkeep ?? 0} onChange={(value) => updateShip((ship) => ({ ...ship, monthlyUpkeep: value }))} />
              <NumberField label="Debt (cr)" value={selectedShip.debt ?? 0} onChange={(value) => updateShip((ship) => ({ ...ship, debt: value }))} />
            </div>
            <div className="mt-3"><Field label="Warden notes" value={selectedShip.notes ?? ""} multiline onChange={(value) => updateShip((ship) => ({ ...ship, notes: value }))} /></div>
            <p className="mt-2 text-[10px] text-mother-4">Hull, fuel, class, cargo capacity, upkeep and system tracks are campaign-defined fields, not universal 1E ship statistics.</p>
          </Block>
          <div className="flex flex-col gap-3">
            <Block variant="light">
              <Title>Life support & oxygen</Title>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs">Life support: <strong>{selectedShip.lifeSupportOnline ? "Online" : "Offline"}</strong></div>
                <Button dark={!!selectedShip.lifeSupportOnline} light={!selectedShip.lifeSupportOnline} onClick={() => updateShip((ship) => ({ ...ship, lifeSupportOnline: !ship.lifeSupportOnline, systems: (ship.systems ?? []).map((system) => system.name.toLowerCase() === "life support" ? { ...system, status: ship.lifeSupportOnline ? "offline" : "operational" } : system) }))}>{selectedShip.lifeSupportOnline ? "Take offline" : "Restore life support"}</Button>
              </div>
              <div className="mt-3 flex flex-wrap items-end gap-2">
                <div className="min-w-0 flex-1"><NumberField label="Remaining oxygen reserve (crew-days)" value={oxygen ?? 0} onChange={(value) => updateShip((ship) => ({ ...ship, oxygenReserve: value }))} /></div>
                {!selectedShip.lifeSupportOnline && <Button dark onClick={rollEmergencyOxygen}>Roll 1d10 × max crew</Button>}
              </div>
              {oxygen === null && <p className="mt-2 text-[11px] text-mother-4">When Life Support goes offline, roll 1d10 and multiply by maximum crew capacity to determine the remaining oxygen supply.</p>}
              {oxygen !== null && <>
                <div className="mt-2 rounded-md border border-mother-3 bg-white p-2 text-xs">
                  <div>Breathing crew: <strong>{breathingCrew}</strong> · Oxygen reserve: <strong>{oxygen}</strong></div>
                  {selectedShip.lifeSupportOnline ? <p className="mt-1 text-mother-4">Life Support is online; the reserve is not currently being depleted.</p> : oxygenCritical ? <p className="mt-1 font-bold text-red-700">Critical: each breathing passenger must make a Body Save or a Death Save.</p> : oxygenDisadvantage ? <p className="mt-1 font-semibold">Low oxygen: all rolls are at Disadvantage.</p> : <p className="mt-1 text-mother-4">No oxygen threshold currently triggered.</p>}
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                  <NumberField label="Crew performing strenuous activity" value={Number(strenuousCrew) || 0} onChange={(value) => setStrenuousCrew(String(value))} />
                  <div className="flex flex-wrap gap-1"><Button dark disabled={selectedShip.lifeSupportOnline} onClick={advanceOxygen24Hours}>Advance 24 hours</Button><Button light disabled={selectedShip.lifeSupportOnline} onClick={() => applyStrenuousActivity(Number(strenuousCrew) || 0)}>Apply strenuous activity</Button></div>
                </div>
                <p className="mt-2 text-[10px] text-mother-4">Rules reference: when Life Support is offline, subtract each breathing crewmember every 24 hours; strenuous activity reduces the reserve by an additional 2 per active crewmember. Androids and crew in cryosleep do not consume oxygen.</p>
              </>}
            </Block>
            <Block variant="light">
              <Title>Ship systems</Title>
              <div className="flex flex-col gap-2">
                {shipSystems.map((system) => <div key={system.id} className="grid grid-cols-1 items-end gap-1 rounded-md border border-mother-3 bg-white p-2 sm:grid-cols-[minmax(0,1fr)_9rem_auto]">
                  <div><div className="text-xs font-semibold">{system.name}</div><input className="input mt-1" value={system.notes} placeholder="System notes" onChange={(event) => updateShip((ship) => ({ ...ship, systems: (ship.systems ?? []).map((item) => item.id === system.id ? { ...item, notes: event.target.value } : item) }))} /></div>
                  <SelectField value={system.status} onChange={(value) => updateShip((ship) => ({ ...ship, systems: (ship.systems ?? []).map((item) => item.id === system.id ? { ...item, status: value as ShipSystemStatus } : item) }))} options={[{ value: "operational", label: "Operational" }, { value: "damaged", label: "Damaged" }, { value: "offline", label: "Offline" }]} />
                  <Button light onClick={() => updateShip((ship) => ({ ...ship, systems: (ship.systems ?? []).filter((item) => item.id !== system.id) }))}>Remove</Button>
                </div>)}
                <div className="flex gap-2"><input className="input" placeholder="Add a system / module" value={systemName} onChange={(event) => setSystemName(event.target.value)} /><Button dark disabled={!systemName.trim()} onClick={addSystem}>Add</Button></div>
              </div>
            </Block>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          <Block variant="light">
            <Title>Crew manifest ({shipCrew.length}/{selectedShip.maxCrew ?? 0})</Title>
            <div className="flex flex-col gap-1">
              {shipCrew.map((member) => <div key={member.id} className="flex items-center justify-between gap-2 rounded-md border border-mother-3 bg-white px-2 py-2"><div className="min-w-0"><div className="text-xs font-semibold">{member.name}</div><div className="text-[10px] text-mother-4">{member.role || "Unassigned role"}{member.usesOxygen === false ? " · Android / no oxygen" : ""}{member.inCryosleep ? " · Cryosleep" : ""}</div></div><Button light onClick={() => updateShip((ship) => ({ ...ship, crew: (ship.crew ?? []).filter((item) => item.id !== member.id) }))}>Remove</Button></div>)}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"><input className="input" placeholder="Crew member" value={crewName} onChange={(event) => setCrewName(event.target.value)} /><input className="input" placeholder="Role" value={crewRole} onChange={(event) => setCrewRole(event.target.value)} /><Button dark disabled={!crewName.trim() || shipCrew.length >= (selectedShip.maxCrew ?? 0)} onClick={addCrew}>Add crew</Button></div>
              <div className="flex flex-wrap gap-3 text-[10px] text-mother-4"><label className="flex items-center gap-1"><input type="checkbox" checked={crewUsesOxygen} onChange={(event) => setCrewUsesOxygen(event.target.checked)} /> Consumes oxygen</label><label className="flex items-center gap-1"><input type="checkbox" checked={crewInCryosleep} onChange={(event) => setCrewInCryosleep(event.target.checked)} /> In cryosleep</label></div>
            </div>
          </Block>
          <Block variant="light">
            <Title>Cargo manifest</Title>
            <div className="flex flex-col gap-1">
              {shipCargo.map((item) => <div key={item.id} className="flex items-center justify-between gap-2 rounded-md border border-mother-3 bg-white px-2 py-2"><div className="min-w-0"><div className="text-xs font-semibold">{item.name} × {item.quantity}</div><div className="text-[10px] text-mother-4">{item.description}</div></div><Button light onClick={() => updateShip((ship) => ({ ...ship, cargo: (ship.cargo ?? []).filter((cargo) => cargo.id !== item.id) }))}>Remove</Button></div>)}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_5rem_auto]"><input className="input" placeholder="Cargo item" value={cargoName} onChange={(event) => setCargoName(event.target.value)} /><input className="input" type="number" min="1" value={cargoQuantity} onChange={(event) => setCargoQuantity(event.target.value)} /><Button dark disabled={!cargoName.trim()} onClick={addCargo}>Add cargo</Button></div>
              <input className="input" placeholder="Cargo description / mass / restrictions" value={cargoDescription} onChange={(event) => setCargoDescription(event.target.value)} />
            </div>
          </Block>
        </div>
      </>}
      <Block variant="dark">
        <Title variant="light">Warden guidance · Ships & Space</Title>
        <p className="text-xs text-mother-2">The Warden’s Operations Manual frames ship combat as a last resort, a social encounter and a natural disaster. Ship rounds are encounters; ship-to-ship combat should last no more than 2–3 rounds, and most conflicts should end after one. Use this sheet to track consequences and ship state, not to replace Warden rulings.</p>
      </Block>
    </div>
  );
}

function Field({ label, value, onChange, multiline }: { label: string; value: string; onChange(value: string): void; multiline?: boolean }) {
  return <label className="flex min-w-0 flex-col gap-1"><span className="text-xs font-semibold normal-case tracking-normal text-mother-4">{label}</span>{multiline ? <textarea className="input min-h-16 resize-y" value={value} onChange={(event) => onChange(event.target.value)} /> : <input className="input" value={value} onChange={(event) => onChange(event.target.value)} />}</label>;
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange(value: number): void }) {
  return <label className="flex min-w-0 flex-col gap-1"><span className="text-xs font-semibold normal-case tracking-normal text-mother-4">{label}</span><input className="input" type="number" min="0" step="1" value={value} onChange={(event) => onChange(Math.max(0, Number(event.target.value) || 0))} /></label>;
}
