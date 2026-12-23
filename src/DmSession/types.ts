import { Game, InflictedDamage } from "Rules/types";

interface DmSessionMode<T extends string> {
  mode: T;
}

export type Modes =
  | DmSessionMode<"DmCommand">
  | DmSessionMode<"DmMissions">
  | DmSessionMode<"DmWorld">
  | DmSessionMode<"DmJournal">
  | DmSessionMode<"DmCampaignSessions">
  | DmSessionMode<"DmCampaignSettings">
  | DmSessionMode<"DmEncounters">
  | DmSessionMode<"DmMaps">
  | DmSessionMode<"DmMapStudio">
  | DmSessionMode<"DmSheet">
  | DmSessionMode<"DmRoll">
  | DmSessionMode<"DmTables">
  | DmSessionMode<"DmTimers">
  | DmSessionMode<"DmConnections">
  | DmSessionMode<"DmLibrary">
  | DmSessionMode<"DmShips">
  | DmSessionMode<"DealDamage"> & { damage: InflictedDamage }
  | DmSessionMode<"AddAttack"> & { monsterId: string, attackId?: string }
  | DmSessionMode<"ListAttacks"> & { monsterId: string };

export interface ReadWriteGame {
  game: Game;
  setGame(setter: (c: Game) => Game): void;
}

export interface SetDmMode {
  setMode(mode: Modes): void;
}