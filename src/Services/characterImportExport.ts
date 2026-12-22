import {inspectImage} from "Content/artwork";
import { Character, CharacterSkill, Contractor, Equipment, Armor, Weapon, SkillType, CharacterClass, RollMode } from "Rules/types";

type JsonRecord = Record<string, unknown>;

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

function record(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function first(source: JsonRecord, keys: string[]): unknown {
  for (const key of keys) {
    if (source[key] !== undefined && source[key] !== null) return source[key];
  }
  return undefined;
}

function text(source: JsonRecord, keys: string[], fallback = ""): string {
  const value = first(source, keys);
  return value === undefined ? fallback : String(value);
}

function number(source: JsonRecord, keys: string[], fallback = 0): number {
  const value = first(source, keys);
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function bool(source: JsonRecord, keys: string[], fallback = false): boolean {
  const value = first(source, keys);
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value.toLowerCase() === "true" || value === "1";
  return fallback;
}

function array(source: JsonRecord, keys: string[]): unknown[] {
  const value = first(source, keys);
  return Array.isArray(value) ? value : [];
}

function normalizeSkill(value: unknown): CharacterSkill | null {
  if (typeof value === "string") {
    return { type: value as SkillType, lossOfConfidence: false };
  }
  const source = record(value);
  const skill = text(source, ["type", "key", "skill", "name"]);
  if (!skill) return null;
  return {
    type: skill as SkillType,
    lossOfConfidence: bool(source, ["lossOfConfidence", "lost", "disabled"], false),
  };
}

function normalizeEquipment(value: unknown): Equipment {
  const source = record(value);
  return {
    id: newId(),
    ...safeArtwork(source.artwork),
    name: text(source, ["name", "title", "itemName"], "Unknown equipment"),
    description: text(source, ["description", "notes"]),
    equipped: bool(source, ["equipped", "isEquipped"], true),
    quantity: Math.max(0, number(source, ["quantity", "amount", "count"], 1)),
    cost: number(source, ["cost", "price"], 0),
    baseType: text(source, ["baseType", "type", "key"], "customEquipment"),
  };
}

function normalizeArmor(value: unknown): Armor {
  const source = record(value);
  const name = text(source, ["name", "armorName", "title"], "Custom armor");
  return {
    id: newId(),
    ...safeArtwork(source.artwork),
    armorType: text(source, ["armorType", "type", "baseType"], name),
    name,
    equipped: bool(source, ["equipped", "isEquipped"], true),
    destroyed: bool(source, ["destroyed", "broken"], false),
    armorPoints: number(source, ["armorPoints", "ap", "AP"], 0),
    damageReduction: number(source, ["damageReduction", "dr"], 0),
    cost: number(source, ["cost", "price"], 0),
    oxygenSupply: number(source, ["oxygenSupply", "oxygen", "o2"], 0),
    notes: text(source, ["notes", "special", "description"]),
    armorSpeed: (text(source, ["armorSpeed", "speed"], "normal").toLowerCase() as RollMode) || "normal",
  };
}


function normalizeArmorList(values: unknown[]): Armor[] {
  let equippedFound = false;
  return values.map(normalizeArmor).map((armor) => {
    if (!armor.equipped || armor.destroyed || equippedFound) return { ...armor, equipped: false };
    equippedFound = true;
    return armor;
  });
}

function normalizeWeapon(value: unknown): Weapon {
  const source = record(value);
  const range = text(source, ["weaponRange", "range"], "close").toLowerCase();
  const rawDamage = array(source, ["damage", "damageRolls"]);
  const damageString = text(source, ["damageString", "damageText", "damageDescription"]);
  const hasAntiArmor = damageString.toUpperCase().includes("(AA)") || bool(source, ["antiArmor", "aa"], false);
  const parsedModifier = Number(damageString.match(/\d+d\d+\s*\+\s*(\d+)/i)?.[1] ?? 0) || undefined;
  const damage = rawDamage.map((entry, index) => {
    const item = record(entry);
    const rawMode = text(item, ["rollMode", "mode"], "normal").toLowerCase();
    return {
      damageType: text(item, ["damageType", "type"], "xd10") as Weapon["damage"][number]["damageType"],
      amount: number(item, ["amount", "dice", "value"], 1),
      modifier: number(item, ["modifier", "bonus", "flatBonus"], index === 0 ? parsedModifier ?? 0 : 0) || undefined,
      antiArmor: bool(item, ["antiArmor", "aa"], hasAntiArmor),
      rollMode: (rawMode === "advantage" || rawMode === "disadvantage" ? rawMode : "normal") as RollMode,
    };
  });
  const shotsValue = first(source, ["shots", "ammo", "currentAmmo"]);
  const magazineValue = first(source, ["magazines", "magazineCount"]);
  const magazineSizeValue = first(source, ["magazineSize", "clipSize"]);
  return {
    id: newId(),
    ...safeArtwork(source.artwork),
    name: text(source, ["name", "customName"]),
    equipped: bool(source, ["equipped", "isEquipped"], true),
    cost: number(source, ["cost", "price"], 0),
    weaponRange: (range === "extreme" ? "extreme" : range === "adjacent" ? "adjacent" : range === "long" ? "long" : "close"),
    damageString: text(source, ["damageString", "damageText", "damageDescription"]),
    shots: shotsValue === null ? null : shotsValue === undefined ? null : Number(shotsValue),
    magazineSize: magazineSizeValue === null ? null : magazineSizeValue === undefined ? null : Number(magazineSizeValue),
    magazines: magazineValue === null ? null : magazineValue === undefined ? null : Number(magazineValue),
    critical: text(source, ["critical", "wound", "criticalType"], "Gunshot") as Weapon["critical"],
    special: text(source, ["special", "notes", "description"]),
    weaponType: text(source, ["weaponType", "category", "type"], "Weapon"),
    damage: damage.length ? damage : [],
    baseType: text(source, ["baseType", "key"], "customWeapon"),
  };
}

function normalizeContractor(value: unknown): Contractor {
  const source = record(value);
  return {
    id: newId(),
    name: text(source, ["name", "characterName"], "Unnamed contractor"),
    pronouns: text(source, ["pronouns"]),
    thumbnailPath: text(source, ["thumbnailPath", "portrait", "image"], undefined as unknown as string) || undefined,
    equipment: array(source, ["equipment", "gear"]).map(normalizeEquipment),
    armor: normalizeArmorList(array(source, ["armor", "armour"])),
    weapons: array(source, ["weapons"]).map(normalizeWeapon),
    items: array(source, ["items", "customItems"]).map((item) => {
      const x = record(item);
      return { id: newId(), title: text(x, ["title", "name"], "Item"), subtitle: text(x, ["subtitle"]) || null, description: text(x, ["description"]) || null, cost: number(x, ["cost", "price"], 0), quantity: number(x, ["quantity", "amount"], 1) };
    }),
    wounds: number(source, ["wounds", "currentWounds"], 0),
    maxWounds: number(source, ["maxWounds", "maximumWounds"], 1),
    type: text(source, ["type", "contractorType"], "custom"),
    templateId: text(source, ["templateId"], "") || undefined,
    unpaid: bool(source, ["unpaid", "notPaid"], false),
    occupation: text(source, ["occupation", "job", "role"], "Contractor"),
    salary: number(source, ["salary", "monthlySalary"], 0),
    combat: number(source, ["combat"], 0),
    instinct: number(source, ["instinct"], 0),
    loyalty: number(source, ["loyalty"], 20),
    motivation: text(source, ["motivation"]),
    description: text(source, ["description", "notes"]),
    beneficiary: text(source, ["beneficiary"]) || undefined,
    hazardPayMonths: number(source, ["hazardPayMonths"], 0),
    probability: {
      min: number(record(first(source, ["probability"])), ["min"], 0),
      max: number(record(first(source, ["probability"])), ["max"], 0),
    },
  };
}

export function normalizeCharacterImport(value: unknown): Character {
  const source = record(value);
  const character = {
    id: newId(), characterClass: "teamster" as CharacterClass, name: "", pronouns: "", personalNotes: "",
    thumbnailPath: undefined, strength: 0, speed: 0, intellect: 0, combat: 0, sanity: 0, fear: 0, body: 0,
    stress: 2, minStress: 2, maxWounds: 0, wounds: 0, maxHealth: 0, health: 0, bleeding: 0, credits: 0,
    trinket: "", patch: "", traumaResponse: "", highScore: 0, bonusStat: "speed" as Character["bonusStat"],
    skillInProgress: null, skillTrainingYearsRemaining: 0, skillTrainingMonthsRemaining: 0, skills: [],
    equipment: [], armor: [], weapons: [], items: [], conditions: [], creationComplete: false, woundEffects: [], contractors: [],
  };
  const rawSkills = array(source, ["skills", "characterSkills"]);
  const skills = rawSkills.map(normalizeSkill).filter((skill): skill is CharacterSkill => skill !== null);
  const classValue = text(source, ["characterClass", "class", "character_class"], "teamster").toLowerCase();
  const characterClass = (["marine", "teamster", "android", "scientist"].includes(classValue) ? classValue : "teamster") as CharacterClass;
  const thumbnail = text(source, ["thumbnailPath", "portrait", "image"], "");
  const contractors = array(source, ["contractors"]).map(normalizeContractor);
  return {
    ...character,
    id: newId(),
    name: text(source, ["name", "characterName"], "Imported character"),
    pronouns: text(source, ["pronouns"]),
    personalNotes: text(source, ["personalNotes", "notes", "backstory"]),
    thumbnailPath: thumbnail || undefined,
    characterClass,
    strength: number(source, ["strength", "str"], 0),
    speed: number(source, ["speed", "spd"], 0),
    intellect: number(source, ["intellect", "int"], 0),
    combat: number(source, ["combat", "cmb"], 0),
    sanity: number(source, ["sanity", "sanitySave"], 0),
    fear: number(source, ["fear", "fearSave"], 0),
    body: number(source, ["body", "bodySave"], 0),
    stress: number(source, ["stress", "currentStress"], 2),
    minStress: number(source, ["minStress", "minimumStress"], 2),
    maxWounds: number(source, ["maxWounds", "maximumWounds"], 2),
    wounds: number(source, ["wounds", "currentWounds"], 0),
    maxHealth: number(source, ["maxHealth", "maximumHealth"], 10),
    health: number(source, ["health", "currentHealth"], 10),
    bleeding: number(source, ["bleeding"], 0),
    credits: number(source, ["credits", "money"], 0),
    trinket: text(source, ["trinket"]),
    patch: text(source, ["patch"]),
    traumaResponse: text(source, ["traumaResponse", "trauma_response"]),
    highScore: number(source, ["highScore", "highscore"], 0),
    bonusStat: text(source, ["bonusStat", "bonus_stat"], "speed") as Character["bonusStat"],
    skillInProgress: (first(source, ["skillInProgress", "skill_in_progress"]) as Character["skillInProgress"]) ?? null,
    skillTrainingYearsRemaining: number(source, ["skillTrainingYearsRemaining", "trainingYearsRemaining"], 0),
    skillTrainingMonthsRemaining: number(source, ["skillTrainingMonthsRemaining", "trainingMonthsRemaining"], 0),
    skills,
    equipment: array(source, ["equipment", "gear"]).map(normalizeEquipment),
    armor: normalizeArmorList(array(source, ["armor", "armour"])),
    weapons: array(source, ["weapons"]).map(normalizeWeapon),
    items: array(source, ["items", "customItems"]).map((item) => {
      const x = record(item);
      return { id: newId(), title: text(x, ["title", "name"], "Item"), subtitle: text(x, ["subtitle"]) || null, description: text(x, ["description"]) || null, cost: number(x, ["cost", "price"], 0), quantity: number(x, ["quantity", "amount"], 1) };
    }),
    conditions: array(source, ["conditions"]).map((condition) => {
      const x = typeof condition === "string" ? { conditionType: condition } : record(condition);
      return { conditionType: text(x, ["conditionType", "type", "name"], "phobia") as Character["conditions"][number]["conditionType"] };
    }),
    creationComplete: bool(source, ["creationComplete", "complete"], true),
    woundEffects: array(source, ["woundEffects"]).map((effect) => {
      const x = record(effect);
      return { description: text(x, ["description", "effect"]), woundType: text(x, ["woundType", "type"], "blunt") as Character["woundEffects"][number]["woundType"] };
    }),
    contractors,
  };
}

export function parseCharacterImport(body: string): Character[] {
  const parsed = JSON.parse(body) as unknown;
  const root = record(parsed);
  const candidates = Array.isArray(parsed)
    ? parsed
    : array(root, ["characters", "characterList", "data"]);
  if (candidates.length > 0) {
    return candidates.map((candidate) => {
      const wrapped = record(candidate);
      return normalizeCharacterImport(wrapped.character ?? wrapped.value ?? candidate);
    });
  }
  const nested = first(root, ["character", "data", "payload"]);
  const source = nested ?? parsed;
  const normalized = normalizeCharacterImport(source);
  if (!normalized.name || normalized.name === "Imported character") {
    throw new Error("No character record was found in this JSON file.");
  }
  return [normalized];
}

/** Export the shape used by the official Companion App's JSON character backup. */
function companionArmorExport(armor: Armor): JsonRecord {
  const { destroyed: _destroyed, ...compatible } = armor;
  return compatible;
}

function companionWeaponExport(weapon: Weapon): JsonRecord {
  const { damage, ...compatible } = weapon;
  return {
    ...compatible,
    damage: damage.map((component) => ({
      damageType: component.damageType,
      amount: component.amount,
      rollMode: component.rollMode === "normal" ? null : component.rollMode,
    })),
  };
}

function companionContractorExport(contractor: Contractor): JsonRecord {
  const { probability: _probability, hazardPayMonths: _hazardPayMonths, beneficiary: _beneficiary, description: _description, templateId: _templateId, unpaid: _unpaid, ...compatible } = contractor;
  return {
    ...compatible,
    armor: contractor.armor.map(companionArmorExport),
    weapons: contractor.weapons.map(companionWeaponExport),
  };
}

export function toCompanionAppExport(character: Character): JsonRecord {
  const { bleeding: _bleeding, ...compatible } = character;
  return {
    ...compatible,
    skills: character.skills.map((skill) => skill.type),
    armor: character.armor.map(companionArmorExport),
    weapons: character.weapons.map(companionWeaponExport),
    contractors: character.contractors.map(companionContractorExport),
  };
}

function safeArtwork(value:unknown):{artwork?:string}{try{return {artwork:inspectImage(value,"artwork").url};}catch{return {};}}
