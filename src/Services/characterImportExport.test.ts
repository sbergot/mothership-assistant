import { describe, expect, test } from "vitest";
import { data } from "Rules/exportedChar";
import { normalizeCharacterImport, parseCharacterImport, toCompanionAppExport } from "./characterImportExport";

describe("Mothership Companion JSON adapter", () => {
  test("imports the bundled Companion-style character sample", () => {
    const character = normalizeCharacterImport(data);
    expect(character.name).toBe("SHALONDA WASKO");
    expect(character.characterClass).toBe("android");
    expect(character.skills.length).toBeGreaterThan(10);
    expect(character.weapons.length).toBeGreaterThan(0);
    expect(character.armor.length).toBeGreaterThan(0);
    expect(character.contractors.length).toBeGreaterThan(0);
    expect(character.contractors[0].loyalty).toBeGreaterThan(0);
  });

  test("accepts an exported object wrapped in a data property", () => {
    const characters = parseCharacterImport(JSON.stringify({ data }));
    expect(characters).toHaveLength(1);
    expect(characters[0].name).toBe("SHALONDA WASKO");
  });

  test("reconstructs the Revolver bonus and Anti-Armor from Companion weapon text", () => {
    const source = data as Record<string, unknown>;
    const character = normalizeCharacterImport({
      ...source,
      weapons: [
        { name: "Revolver", damageString: "1d10+1 DMG", damage: [{ damageType: "xd10", amount: 1, rollMode: null }] },
        { name: "Smart Rifle", damageString: "4d10 DMG (AA)", damage: [{ damageType: "xd10", amount: 4, rollMode: null }] },
      ],
    });
    expect(character.weapons[0].damage[0].modifier).toBe(1);
    expect(character.weapons[1].damage[0].antiArmor).toBe(true);
  });

  test("exports skills in the string-array shape used by Companion backups", () => {
    const character = normalizeCharacterImport(data);
    const exported = toCompanionAppExport(character);
    expect(Array.isArray(exported.skills)).toBe(true);
    expect((exported.skills as unknown[])[0]).toBe("linguistics");
    expect(Object.keys(exported).sort()).toEqual(Object.keys(data).sort());
    expect("destroyed" in ((exported.armor as Record<string, unknown>[])[0])).toBe(false);
  });
});
