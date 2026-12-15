import { GameMessage } from "Messages/types";
import { allWoundTablesDict } from "Rules/Data/wounds";
import {
  CriticalType,
  NormalizedCriticalType,
  Character,
  InflictedDamage,
  Damage,
  WoundType,
  WithHealth,
  WithWound,
  RollMode,
} from "Rules/types";
import { applyRollMode, roll } from "./diceServices";

export function woundTypeToCriticalType(wt: WoundType): CriticalType {
  if (wt === "bleeding") {
    return "Bleeding";
  }
  if (wt === "blunt") {
    return "Blunt Force";
  }
  if (wt === "fire") {
    return "Fire/Explosives";
  }
  if (wt === "gore") {
    return "Gore";
  }
  if (wt === "gunshot") {
    return "Gunshot";
  }
  throw new Error("Unknown wound type");
}

export function deNormalizeCriticalType(
  normalizedCriticalType: NormalizedCriticalType
): CriticalType {
  const { rollMode, woundType } = normalizedCriticalType;
  if (woundType === "bleeding") {
    if (rollMode === "normal") {
      return "Bleeding";
    }
    if (rollMode === "advantage") {
      return "Bleeding [+]";
    }
    if (rollMode === "disadvantage") {
      return "Bleeding [-]";
    }
  }
  if (woundType === "blunt") {
    if (rollMode === "normal") {
      return "Blunt Force";
    }
    if (rollMode === "advantage") {
      return "Blunt Force [+]";
    }
    if (rollMode === "disadvantage") {
      return "Blunt Force [-]";
    }
  }
  if (woundType === "fire") {
    if (rollMode === "normal") {
      return "Fire/Explosives";
    }
    if (rollMode === "advantage") {
      return "Fire/Explosives [+]";
    }
    if (rollMode === "disadvantage") {
      return "Fire/Explosives [-]";
    }
  }
  if (woundType === "gore") {
    if (rollMode === "normal") {
      return "Gore";
    }
    if (rollMode === "advantage") {
      return "Gore [+]";
    }
    if (rollMode === "disadvantage") {
      return "Gore [-]";
    }
  }
  if (woundType === "gunshot") {
    if (rollMode === "normal") {
      return "Gunshot";
    }
    if (rollMode === "advantage") {
      return "Gunshot [+]";
    }
    if (rollMode === "disadvantage") {
      return "Gunshot [-]";
    }
  }

  throw new Error("unknown critical type");
}

export function normalizeCriticalType(
  criticalType: CriticalType
): NormalizedCriticalType[] {
  if (criticalType === "Bleeding") {
    return [{ woundType: "bleeding", rollMode: "normal" }];
  }
  if (criticalType === "Bleeding [-]") {
    return [{ woundType: "bleeding", rollMode: "disadvantage" }];
  }
  if (criticalType === "Bleeding [+]") {
    return [{ woundType: "bleeding", rollMode: "advantage" }];
  }
  if (criticalType === "Blunt Force") {
    return [{ woundType: "blunt", rollMode: "normal" }];
  }
  if (criticalType === "Blunt Force [-]") {
    return [{ woundType: "blunt", rollMode: "disadvantage" }];
  }
  if (criticalType === "Blunt Force [+]") {
    return [{ woundType: "blunt", rollMode: "advantage" }];
  }
  if (criticalType === "Fire/Explosives") {
    return [{ woundType: "fire", rollMode: "normal" }];
  }
  if (criticalType === "Fire/Explosives [-]") {
    return [{ woundType: "fire", rollMode: "disadvantage" }];
  }
  if (criticalType === "Fire/Explosives [+]") {
    return [{ woundType: "fire", rollMode: "advantage" }];
  }
  if (criticalType === "Gore") {
    return [{ woundType: "gore", rollMode: "normal" }];
  }
  if (criticalType === "Gore [-]") {
    return [{ woundType: "gore", rollMode: "disadvantage" }];
  }
  if (criticalType === "Gore [+]") {
    return [{ woundType: "gore", rollMode: "advantage" }];
  }
  if (criticalType === "Gunshot") {
    return [{ woundType: "gunshot", rollMode: "normal" }];
  }
  if (criticalType === "Gunshot [-]") {
    return [{ woundType: "gunshot", rollMode: "disadvantage" }];
  }
  if (criticalType === "Gunshot [+]") {
    return [{ woundType: "gunshot", rollMode: "advantage" }];
  }
  if (criticalType === "Bleeding + Gore") {
    return [
      { woundType: "bleeding", rollMode: "normal" },
      { woundType: "gore", rollMode: "normal" },
    ];
  }
  if (criticalType === "Bleeding [+] or Gore [+]") {
    return [{ woundType: "gore", rollMode: "advantage" }];
  }

  throw new Error("unknown critical type");
}

export function rollWound(
  character: Character,
  log: (m: GameMessage) => void,
  woundRolls: NormalizedCriticalType[]
): Character {
  let newChar = { ...character };
  woundRolls.forEach((wr) => {
    const woundTable = allWoundTablesDict[wr.woundType];
    const woundRoll = applyRollMode(wr.rollMode, () => roll(1, 10));
    const woundEffect = woundTable.effects[woundRoll.result - 1];
    log({
      type: "WoundEffectMessage",
      props: { type: wr.woundType, woundRoll },
    });
    newChar = woundEffect.effect(newChar, log);
  });
  return newChar;
}

export function applyWoundDamage<T extends WithWound>(
  character: T,
  damage: InflictedDamage
): T {
  let newChar = { ...character };

  if (damage.inflicted === "health") {
    newChar.wounds += Math.floor(damage.amount.result / 10) + 1;
  }

  if (damage.inflicted === "wounds") {
    newChar.wounds += damage.amount.result;
  }

  return newChar;
}

export function applyHealthDamage<T extends WithWound & WithHealth>(
  character: T,
  damage: InflictedDamage
): { newChar: T; woundsNbr: number } {
  let newChar = { ...character };
  let woundsNbr = 0;
  if (damage.inflicted === "health") {
    let damageLeft = damage.amount.result;
    while (damageLeft >= newChar.health) {
      damageLeft -= newChar.health;
      newChar.health = newChar.maxHealth;
      newChar.wounds += 1;
      woundsNbr += 1;
    }
    newChar.health -= damageLeft;
  }

  if (damage.inflicted === "wounds") {
    woundsNbr = damage.amount.result;
    newChar.wounds += damage.amount.result;
  }

  return { newChar, woundsNbr };
}

export function applyArmorToDamage(
  character: Character,
  damage: InflictedDamage,
  log: (m: GameMessage) => void
): { character: Character; damage: InflictedDamage } {
  if (damage.inflicted !== "health") return { character, damage };
  const armor = character.armor.find((item) => item.equipped && !item.destroyed);
  if (!armor) return { character, damage };

  const reduction = Math.max(0, armor.damageReduction ?? 0);
  const afterReduction = Math.max(0, damage.amount.result - reduction);
  let remainingDamage = afterReduction;
  let armorMessage = "";
  let updatedArmor = armor;

  if (damage.antiArmor) {
    updatedArmor = { ...armor, equipped: false, destroyed: true };
    armorMessage = `Anti-Armor (AA) destroys ${armor.name}. Damage Reduction ${reduction} applies first; ${remainingDamage} damage penetrates.`;
  } else if (armor.armorPoints > 0 && afterReduction >= armor.armorPoints) {
    updatedArmor = { ...armor, equipped: false, destroyed: true };
    remainingDamage = Math.max(0, afterReduction - armor.armorPoints);
    armorMessage = `${armor.name} is destroyed. Damage Reduction ${reduction} applies first; AP ${armor.armorPoints} absorbs the threshold; ${remainingDamage} damage penetrates.`;
  } else {
    remainingDamage = 0;
    armorMessage = `${armor.name} holds. Damage Reduction ${reduction} applies first; AP ${armor.armorPoints} blocks the hit.`;
  }

  log({ type: "SimpleMessage", props: { content: armorMessage } });
  return {
    character: {
      ...character,
      armor: character.armor.map((item) => item.id === armor.id ? updatedArmor : item),
    },
    damage: { ...damage, amount: { ...damage.amount, result: remainingDamage } },
  };
}

export function applyDamage(
  character: Character,
  log: (m: GameMessage) => void,
  damage: InflictedDamage
): Character {
  const armorResolution = applyArmorToDamage(character, damage, log);
  let { newChar, woundsNbr } = applyHealthDamage(armorResolution.character, armorResolution.damage);

  for (let i = 0; i < woundsNbr; i++) {
    const woundRolls = normalizeCriticalType(damage.criticalType);
    newChar = rollWound(newChar, log, woundRolls);
  }

  return newChar;
}

export function getRollModeSuffix(rollMode: RollMode): string {
  if (rollMode === "normal") { return ""; }
  if (rollMode === "advantage") { return " [+]"; }
  if (rollMode === "disadvantage") { return " [-]"; }
  throw new Error("unknown roll mode");
}

export function getDamageDescription(damages: Damage): string {
  if (damages.damageType === "d100") {
    return "d100 DMG";
  }
  if (damages.damageType === "d10x10") {
    return "d10x10 DMG";
  }
  if (damages.damageType === "d5MinusOneWounds") {
    return "d5 - 1 Wounds";
  }
  if (damages.damageType === "fixedDamage") {
    return `${damages.amount} DMG`;
  }
  if (damages.damageType === "fixedWounds") {
    return `${damages.amount} Wounds`;
  }
  if (damages.damageType === "strengthDiv10") {
    return "STR/10 DMG";
  }
  if (damages.damageType === "xd10") {
    return `${damages.amount}d10${damages.modifier ? `${damages.modifier > 0 ? "+" : ""}${damages.modifier}` : ""} DMG`;
  }
  if (damages.damageType === "xd20") {
    return `${damages.amount}d20${damages.modifier ? `${damages.modifier > 0 ? "+" : ""}${damages.modifier}` : ""} DMG`;
  }
  if (damages.damageType === "xd5") {
    return `${damages.amount}d5${damages.modifier ? `${damages.modifier > 0 ? "+" : ""}${damages.modifier}` : ""} DMG`;
  }

  throw new Error("unknown damage type");
}

export function innerRollDamages(
  damages: Damage,
  criticalType: CriticalType,
  strength = 0
): InflictedDamage {
  if (damages.damageType === "d100") {
    return {
      amount: applyRollMode(damages.rollMode, () => roll(1, 100)),
      inflicted: "health",
      criticalType,
      antiArmor: damages.antiArmor ?? false,
    };
  }
  if (damages.damageType === "d10x10") {
    return {
      amount: applyRollMode(damages.rollMode, () => roll(1, 10) * 10),
      inflicted: "health",
      criticalType,
      antiArmor: damages.antiArmor ?? false,
    };
  }
  if (damages.damageType === "d5MinusOneWounds") {
    return {
      amount: applyRollMode(damages.rollMode, () => roll(1, 5) - 1),
      inflicted: "wounds",
      criticalType,
    };
  }
  if (damages.damageType === "fixedDamage") {
    return {
      amount: { result: damages.amount, rolls: [damages.amount] },
      inflicted: "health",
      criticalType,
      antiArmor: damages.antiArmor ?? false,
    };
  }
  if (damages.damageType === "fixedWounds") {
    return {
      amount: { result: damages.amount, rolls: [damages.amount] },
      inflicted: "wounds",
      criticalType,
    };
  }
  if (damages.damageType === "strengthDiv10") {
    const amount = Math.floor(Math.max(0, strength) / 10);
    return {
      amount: { result: amount, rolls: [amount] },
      inflicted: "health",
      criticalType,
      antiArmor: damages.antiArmor ?? false,
    };
  }
  if (damages.damageType === "xd10" || damages.damageType === "xd20" || damages.damageType === "xd5") {
    const sides = damages.damageType === "xd10" ? 10 : damages.damageType === "xd20" ? 20 : 5;
    const rolled = applyRollMode(damages.rollMode, () => roll(damages.amount, sides));
    const modifier = damages.modifier ?? 0;
    return {
      amount: { result: rolled.result + modifier, rolls: rolled.rolls.map((value) => value + modifier) },
      inflicted: "health",
      criticalType,
      antiArmor: damages.antiArmor ?? false,
    };
  }

  throw new Error("unknown damage type");
}

export function rollDamages(
  damages: Damage,
  criticalType: CriticalType,
  isCritical: boolean,
  attackName: string = "",
  strength = 0
): InflictedDamage {
  const damage = innerRollDamages(damages, criticalType, strength);
  if (isCritical) {
    damage.amount.result *= 2;
    damage.amount.rolls = damage.amount.rolls.map((v) => v * 2);
  }
  if (attackName) {
    damage.name = attackName;
  }
  return damage;
}
