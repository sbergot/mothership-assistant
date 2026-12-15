import { describe, expect, test } from "vitest";
import { data } from "Rules/exportedChar";
import { normalizeCharacterImport } from "./characterImportExport";
import { applyArmorToDamage } from "./damageServices";
import { InflictedDamage } from "Rules/types";

function armoredCharacter() {
  const character = normalizeCharacterImport(data);
  character.armor = [{
    id: "test-armor", armorType: "test", name: "Test Battle Dress", equipped: true,
    destroyed: false, armorPoints: 10, damageReduction: 3, cost: 0, oxygenSupply: 0,
    notes: "", armorSpeed: "normal",
  }];
  return character;
}

function damage(result: number, antiArmor = false, inflicted: "health" | "wounds" = "health"): InflictedDamage {
  return { amount: { result, rolls: [result] }, criticalType: "Gunshot", inflicted, antiArmor };
}

describe("Mothership 1E armor resolution", () => {
  test("applies DR before AP and blocks a hit below the AP threshold", () => {
    const result = applyArmorToDamage(armoredCharacter(), damage(8), () => undefined);
    expect(result.damage.amount.result).toBe(0);
    expect(result.character.armor[0].equipped).toBe(true);
    expect(result.character.armor[0].destroyed).toBe(false);
  });

  test("destroys armor at AP and applies only damage beyond the AP threshold", () => {
    const result = applyArmorToDamage(armoredCharacter(), damage(14), () => undefined);
    expect(result.damage.amount.result).toBe(1); // 14 DMG - 3 DR - 10 AP
    expect(result.character.armor[0].equipped).toBe(false);
    expect(result.character.armor[0].destroyed).toBe(true);
  });

  test("Anti-Armor destroys armor and bypasses AP while retaining DR", () => {
    const result = applyArmorToDamage(armoredCharacter(), damage(8, true), () => undefined);
    expect(result.damage.amount.result).toBe(5); // 8 DMG - 3 DR
    expect(result.character.armor[0].destroyed).toBe(true);
  });

  test("direct Wounds bypass armor and Damage Reduction", () => {
    const result = applyArmorToDamage(armoredCharacter(), damage(2, false, "wounds"), () => undefined);
    expect(result.damage.amount.result).toBe(2);
    expect(result.character.armor[0].equipped).toBe(true);
  });
});
