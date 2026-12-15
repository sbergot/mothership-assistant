import { useState } from "react";
import { Log } from "Messages/types";
import { Contractor, RollMode, Weapon } from "Rules/types";
import { rollStat } from "Services/diceServices";
import { spendAmmoForWeapon } from "Services/characterServices";
import { Block, Button, Divider, Title } from "UI/Atoms";
import { WriteContractor } from "./types";

interface Props extends WriteContractor, Log {
  contractor: Contractor;
  weapon: Weapon;
  onComplete(): void;
  onCancel(): void;
}

export function ContractorAttackRoll({ contractor, setContractor, weapon, log, onComplete, onCancel }: Props) {
  const [rollMode, setRollMode] = useState<RollMode>("normal");

  function performAttack() {
    const result = rollStat({
      stat: { name: "combat", value: contractor.combat },
      skill: null,
      rollMode,
    });
    log({
      type: "AttackRollMessage",
      props: {
        weaponId: weapon.id,
        weapon,
        roll: result,
        strength: 0,
        attackerName: contractor.name,
      },
    });
    if (weapon.magazineSize !== null) {
      setContractor((current) => spendAmmoForWeapon(current, weapon.id));
    }
    onComplete();
  }

  return (
    <Block variant="light">
      <Title>{contractor.name} · {weapon.name || weapon.weaponType}</Title>
      <p className="mb-3 text-center text-sm text-mother-4">Combat {contractor.combat} · {weapon.damageString} · {weapon.weaponRange} range</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button light={rollMode !== "advantage"} rounded onClick={() => setRollMode((current) => current === "advantage" ? "normal" : "advantage")}>Advantage</Button>
        <Button light={rollMode !== "disadvantage"} rounded onClick={() => setRollMode((current) => current === "disadvantage" ? "normal" : "disadvantage")}>Disadvantage</Button>
      </div>
      <Divider />
      <div className="flex justify-center gap-2">
        <Button dark rounded onClick={performAttack} disabled={weapon.magazineSize !== null && (weapon.shots ?? 0) <= 0}>Roll attack</Button>
        <Button rounded onClick={onCancel}>Cancel</Button>
      </div>
    </Block>
  );
}
