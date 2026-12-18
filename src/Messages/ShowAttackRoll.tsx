import { analyseStatRoll } from "helpers";
import { AttackRollResult, StatRollResult } from "Rules/types";
import { MessageContext } from "./types";
import { Button } from "UI/Atoms";
import { getDamageDescription, rollDamages } from "Services/damageServices";

export function ShowAttackRoll({
  roll,
  weaponId,
  weapon: weaponSnapshot,
  strength: strengthSnapshot,
  attackerName,
  context,
}: AttackRollResult & { context: MessageContext }) {
  const { rollDescritpion, rollValue, target, isSuccess, result, isCritical } =
    analyseStatRoll(roll);
  const weapon = weaponSnapshot ?? (
    context.type === "player"
      ? context.character.weapons.find((w) => w.id === weaponId)
      : undefined
  );
  const damages = weapon !== undefined ? weapon.damage : [];
  const strength = strengthSnapshot ?? (context.type === "player" ? context.character.strength : 0);
  const weaponLabel = [attackerName, weapon ? (weapon.name || weapon.weaponType) : "Weapon"].filter(Boolean).join(" · ");
  return (
    <div>
      <div><strong>{weaponLabel} attack:</strong> {rollDescritpion}</div>
      {result.map((r, i) => (
        <span
          key={i}
          className={`mx-1 ${r === rollValue ? "" : "text-mother-4"}`}
        >
          {r}
        </span>
      ))}
      <span>
        vs {target} - {isCritical ? "Critical " : ""}{isSuccess ? "Success" : "Failure"}!
      </span>
      <div>
        {isSuccess &&
          context.isOwnMessage &&
          damages.map((d) => (
            <Button
              dark
              rounded
              onClick={() => {
                context.log({
                  type: "DamageMessage",
                  props: { ...rollDamages(d, weapon!.critical, isCritical, "", strength) },
                });
              }}
            >
              Roll damage {getDamageDescription(d)}
            </Button>
          ))}
      </div>
    </div>
  );
}
