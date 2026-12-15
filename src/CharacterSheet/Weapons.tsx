import { Block, Button, Title } from "UI/Atoms";
import { Weapon as WeaponType } from "Rules/types";
import { ReadWriteBaseChar, SetMode, WriteBaseChar } from "./types";
import { spendAmmoForWeapon } from "Services/characterServices";
import { Log } from "Messages/types";
import { rollDamages } from "Services/damageServices";

export function Weapons({
  character,
  setCharacter,
  setMode,
  log,
  strength,
}: ReadWriteBaseChar & SetMode & Log & { strength?: number }) {
  const weapons = character.weapons.filter((weapon) => weapon.baseType !== "unarmed" || strength !== undefined);

  return (
    <Block variant="light" small className="sheet-panel sheet-weapons-panel">
      <Title>Weapons</Title>
      <div className="sheet-item-grid">
        {weapons.map((weapon) => (
          <Weapon
            key={weapon.id}
            weapon={weapon}
            setMode={setMode}
            setCharacter={setCharacter}
            log={log}
            strength={strength}
          />
        ))}
        {weapons.length === 0 && <p className="sheet-empty-state">No weapons equipped.</p>}
      </div>
      <div className="sheet-panel-actions">
        <Button className="sheet-outline-button" onClick={() => setMode({ mode: "AddWeapon" })}>
          Add weapon
        </Button>
      </div>
    </Block>
  );
}

interface WeaponProps extends SetMode, WriteBaseChar, Log {
  weapon: WeaponType;
  strength?: number;
}

function Weapon({ weapon, setCharacter, setMode, log, strength = 0 }: WeaponProps) {
  const hasAmmo = weapon.magazineSize !== null;
  const currentShots = weapon.shots ?? 0;
  const magazineSize = weapon.magazineSize ?? 0;
  const reloads = weapon.magazines ?? 0;

  function dealDamage() {
    if (hasAmmo && currentShots <= 0) return;
    if (hasAmmo) setCharacter((character) => spendAmmoForWeapon(character, weapon.id));
    log({
      type: "DamageMessage",
      props: { ...rollDamages(weapon.damage[0], weapon.critical, false, "", strength) },
    });
  }

  return (
    <article className="sheet-weapon-card">
      <button
        type="button"
        className="sheet-weapon-title"
        onClick={() => setMode({ mode: "ViewWeapon", weaponId: weapon.id })}
        title="Customize weapon"
      >
        {weapon.name || weapon.weaponType}
      </button>
      <div className="sheet-weapon-summary">
        <strong>{weapon.damageString}</strong>
        <span>{weapon.weaponRange} range</span>
      </div>
      {hasAmmo && (
        <div className="sheet-ammo-row">
          <div className="sheet-ammo-block">
            <span className="sheet-ammo-heading">Shots</span>
            <div className="sheet-ammo-count" aria-label={`Shots ${currentShots} of ${magazineSize}`}>
              <span className="sheet-ammo-value-group">
                <strong>{currentShots}</strong>
                <small>Remaining</small>
              </span>
              <i>/</i>
              <span className="sheet-ammo-value-group">
                <strong>{magazineSize}</strong>
                <small>Maximum</small>
              </span>
            </div>
          </div>
          <div className="sheet-ammo-block">
            <span className="sheet-ammo-heading">Reloads</span>
            <div className="sheet-reloads-count">
              <strong>{reloads}</strong>
            </div>
          </div>
        </div>
      )}
      <div className="sheet-weapon-actions">
        <Button
          className="sheet-dark-button"
          onClick={() => setMode({ mode: "RollAttack", weaponId: weapon.id })}
          disabled={hasAmmo && currentShots === 0}
        >
          Attack
        </Button>
        <Button className="sheet-dark-button" onClick={dealDamage} disabled={hasAmmo && currentShots === 0}>
          Damage
        </Button>
      </div>
    </article>
  );
}
