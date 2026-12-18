import { RollLog } from "Messages/types";
import { Weapon } from "Rules/types";
import { spendAmmoForWeapon } from "Services/characterServices";
import { rollDamages } from "Services/damageServices";
import { Block, Button, Title } from "UI/Atoms";
import { WriteBaseChar } from "./types";

export function RollDamage({ weapon, strength = 0, setCharacter, log, onRollStart, back }: WriteBaseChar & RollLog & { weapon: Weapon; strength?: number; back(): void }) {
  const hasAmmo = weapon.magazineSize !== null;
  const canRoll = (!hasAmmo || (weapon.shots ?? 0) > 0) && weapon.damage.length > 0;
  return <Block variant="light">
    <Title>{weapon.name || weapon.weaponType}</Title>
    <p className="text-center">{weapon.damageString} · {weapon.weaponRange} range</p>
    <div className="mt-3 flex flex-wrap justify-center gap-2">
      <Button dark disabled={!canRoll} onClick={() => {
        if (!canRoll) return;
        onRollStart?.();
        if (hasAmmo) setCharacter((c) => spendAmmoForWeapon(c, weapon.id));
        log({ type: "DamageMessage", props: rollDamages(weapon.damage[0], weapon.critical, false, "", strength) });
      }}>Roll damage</Button>
      <Button onClick={back}>Back</Button>
    </div>
    {!canRoll && <p className="mt-2 text-center">No ammunition or damage dice available.</p>}
  </Block>;
}
