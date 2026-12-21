import {useCatalog} from "Content/registry";
import {gear} from "Content/pack";
import {useMemo} from "react";
import useLocalStorage from "Services/useLocalStorage";
import { allContractors } from "Rules/Data/contractors";
import { allEquipment } from "Rules/Data/equipment";
import { allWeapons } from "Rules/Data/weapons";
import { allArmors } from "Rules/data";
import { Armor, Contractor, Equipment, WeaponExt } from "Rules/types";

export type LibraryTable = "weapons" | "armors" | "equipment" | "contractors";

export interface LibraryState {
  version: 1;
  weapons: WeaponExt[];
  armors: Armor[];
  equipment: Equipment[];
  contractors: Contractor[];
}

export function createDefaultLibrary(): LibraryState {
  return {
    version: 1,
    weapons: allWeapons.map((item, index) => ({
      ...item,
      id: `base-weapon-${index}-${item.baseType || "weapon"}`,
      damage: item.damage.map((d) => ({ ...d })),
    })),
    armors: allArmors.map((item, index) => ({
      ...item,
      id: `base-armor-${index}-${item.armorType}`,
    })),
    equipment: allEquipment.map((item, index) => ({
      ...item,
      id: `base-equipment-${index}-${item.baseType || "equipment"}`,
    })),
    contractors: allContractors.map((item, index) => ({
      ...item,
      id: `base-contractor-${index}-${item.type}`,
      equipment: item.equipment.map((x) => ({ ...x })),
      armor: item.armor.map((x) => ({ ...x })),
      weapons: item.weapons.map((x) => ({ ...x, damage: x.damage.map((d) => ({ ...d })) })),
      items: item.items.map((x) => ({ ...x })),
    })),
  };
}

function ensureUniqueIds<T extends { id?: string }>(items: T[], prefix: string): (T & { id: string })[] {
  const used = new Set<string>();
  return items.map((item, index) => {
    const sourceId = typeof item.id === "string" && item.id ? item.id : `${prefix}-${index}`;
    let id = sourceId;
    let suffix = 1;
    while (used.has(id)) id = `${prefix}-${index}-${suffix++}`;
    used.add(id);
    return { ...item, id };
  });
}

export function normalizeLibrary(value: unknown): LibraryState {
  const defaults = createDefaultLibrary();
  if (!value || typeof value !== "object") return defaults;
  const raw = value as Partial<LibraryState>;
  return {
    version: 1,
    weapons: ensureUniqueIds(Array.isArray(raw.weapons) ? raw.weapons : defaults.weapons, "weapon"),
    armors: ensureUniqueIds(Array.isArray(raw.armors) ? raw.armors : defaults.armors, "armor"),
    equipment: ensureUniqueIds(Array.isArray(raw.equipment) ? raw.equipment : defaults.equipment, "equipment"),
    contractors: ensureUniqueIds(Array.isArray(raw.contractors) ? raw.contractors : defaults.contractors, "contractor"),
  };
}

export function parseLibraryImport(body: string): LibraryState {
  const parsed = JSON.parse(body) as unknown;
  const candidate = parsed && typeof parsed === "object" && "library" in parsed
    ? (parsed as { library: unknown }).library
    : parsed;
  const normalized = normalizeLibrary(candidate);
  const hasTable = ["weapons", "armors", "equipment", "contractors"].some(
    (key) => Array.isArray((candidate as Record<string, unknown> | null)?.[key])
  );
  if (!hasTable) throw new Error("This file does not contain a Mothership library.");
  return normalized;
}

export function useLibrary(includePacks = true) {
  const [storedLibrary, setStoredLibrary] = useLocalStorage<LibraryState>(
    "mothership-library",
    createDefaultLibrary()
  );
  const catalog=useCatalog();
  const library=useMemo(()=>{
    const base=normalizeLibrary(storedLibrary);
    if(!includePacks)return base;
    for(const entry of catalog){const item=gear(entry);if(!item)continue;
      if(entry.entry.kind==="weapon")base.weapons.push(item as WeaponExt);
      if(entry.entry.kind==="armor")base.armors.push(item as Armor);
      if(entry.entry.kind==="equipment")base.equipment.push(item as Equipment);
    }
    return base;
  },[storedLibrary,catalog,includePacks]);
  return { library, setLibrary: setStoredLibrary };
}

export function downloadJson(filename: string, value: unknown) {
  const blob = new Blob([JSON.stringify(value, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function makeUniqueBaseType(value: string) {
  const normalized = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${normalized || "custom-item"}-${Math.random().toString(36).slice(2, 7)}`;
}
