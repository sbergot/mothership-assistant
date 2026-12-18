import { AddArmor } from "CharacterSheet/AddArmor";
import { AddCustomItem } from "CharacterSheet/AddCustomItem";
import { AddEquipment } from "CharacterSheet/AddEquipment";
import { AddWeapon } from "CharacterSheet/AddWeapon";
import { Armor } from "CharacterSheet/Armor";
import { Equipment } from "CharacterSheet/Equipment";
import { Modes, Wallet, WriteCharacter } from "CharacterSheet/types";
import { ViewArmor } from "CharacterSheet/ViewArmor";
import { ViewEquipment } from "CharacterSheet/ViewEquipment";
import { ViewWeapon } from "CharacterSheet/ViewWeapon";
import { Weapons } from "CharacterSheet/Weapons";
import { RollLog } from "Messages/types";
import { useState } from "react";
import { Contractor } from "Rules/types";
import { Button } from "UI/Atoms";
import { ContractorIdentity } from "./ContractorIdentity";
import { ContractorStats } from "./ContractorStats";
import { ContractorStatus } from "./ContractorStatus";
import { EditContractorStats } from "./EditContractorStats";
import { RollDamage } from "../RollDamage";
import { ContractorAttackRoll } from "./ContractorAttackRoll";

interface Props extends WriteCharacter, RollLog {
  contractor: Contractor;
  wallet: Wallet;
  back(): void;
}

export function ContractorSheet({
  contractor,
  setCharacter,
  back,
  wallet,
  log,
  onRollStart,
}: Props) {
  const [mode, updateMode] = useState<Modes>({ mode: "CharacterSheet" });

  function setMode(next: Modes) { onRollStart?.(); updateMode(next); }

  function setContractor(setter: (c: Contractor) => Contractor) {
    setCharacter((char) => {
      return {
        ...char,
        contractors: char.contractors.map((c) => {
          if (c.id !== contractor.id) {
            return c;
          }
          return setter(c);
        }),
      };
    });
  }

  if (mode.mode === "AddWeapon") {
    return (
      <AddWeapon
        setCharacter={setContractor}
        setMode={setMode}
        wallet={wallet}
      />
    );
  }

  if (mode.mode === "ViewWeapon") {
    return (
      <ViewWeapon
        setCharacter={setContractor}
        setMode={setMode}
        weapon={contractor.weapons.find((c) => c.id === mode.weaponId)!}
        wallet={wallet}
      />
    );
  }

  if (mode.mode === "AddArmor") {
    return (
      <AddArmor
        character={contractor}
        setCharacter={setContractor}
        setMode={setMode}
        wallet={wallet}
      />
    );
  }

  if (mode.mode === "ViewArmor") {
    return (
      <ViewArmor
        character={contractor}
        setCharacter={setContractor}
        setMode={setMode}
        armor={contractor.armor.find((c) => c.id === mode.armorId)!}
      />
    );
  }

  if (mode.mode === "AddEquipment") {
    return (
      <AddEquipment
        setCharacter={setContractor}
        setMode={setMode}
        wallet={wallet}
      />
    );
  }

  if (mode.mode === "AddCustomItem") {
    return <AddCustomItem setCharacter={setContractor} setMode={setMode} />;
  }

  if (mode.mode === "ViewEquipment") {
    return (
      <ViewEquipment
        setCharacter={setContractor}
        setMode={setMode}
        equipment={contractor.equipment.find((c) => c.id === mode.equipmentId)!}
      />
    );
  }

  if (mode.mode === "RollDamage") {
    const weapon = contractor.weapons.find((item) => item.id === mode.weaponId);
    return weapon ? <RollDamage weapon={weapon} setCharacter={setContractor} log={log} onRollStart={onRollStart} back={() => setMode({ mode: "CharacterSheet" })} /> : <p>Weapon no longer available.</p>;
  }

  if (mode.mode === "RollAttack") {
    const weapon = contractor.weapons.find((item) => item.id === mode.weaponId);
    if (!weapon) {
      return <div className="sheet-empty-state">This contractor weapon is no longer available.</div>;
    }
    return (
      <ContractorAttackRoll
        contractor={contractor}
        setContractor={setContractor}
        weapon={weapon}
        log={log}
        onRollStart={onRollStart}
        onCancel={() => setMode({ mode: "CharacterSheet" })}
      />
    );
  }

  if (mode.mode === "EditStats") {
    return (
      <EditContractorStats
        contractor={contractor}
        setContractor={setContractor}
        back={() => setMode({ mode: "CharacterSheet" })}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ContractorIdentity
        contractor={contractor}
        setContractor={setContractor}
      />
      <ContractorStatus
        contractor={contractor}
        setContractor={setContractor}
        setMode={setMode}
      />
      <ContractorStats contractor={contractor} setContractor={setContractor} setMode={setMode} log={log} onRollStart={onRollStart} />
      <Weapons character={contractor} setMode={setMode} setCharacter={setContractor} log={log} />
      <Armor character={contractor} setMode={setMode} />
      <Equipment character={contractor} setMode={setMode} />
      <div className="flex justify-center gap-2">
        <Button onClick={back} dark>
          Back
        </Button>
        <Button
          onClick={() => {
            setCharacter((char) => ({
              ...char,
              contractors: char.contractors.filter(
                (c) => c.id !== contractor.id
              ),
            }));
            back();
          }}
          light
        >
          Remove contractor
        </Button>
      </div>
    </div>
  );
}
