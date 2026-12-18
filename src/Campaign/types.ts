import type { MapRecord } from "Maps/mapState";
/** Campaign records are saved with the existing Warden game. All records default to private. */
export type CampaignStatus = "active" | "paused" | "completed";
export type MissionStatus = "planned" | "active" | "completed" | "failed";
export type ObjectiveStatus = "open" | "completed" | "failed";
export type SessionPhase = "planned" | "active" | "ended";
export type WorldKind = "location" | "faction";
export type ParticipantKind = "player" | "monster" | "npc" | "custom";
export type ParticipantStatus = "ready" | "out";
export interface Objective { id: string; title: string; status: ObjectiveStatus; shared: boolean; }
export interface Mission {
  id: string; title: string; status: MissionStatus; briefing: string; notes: string;
  locationId: string; reward: string; shared: boolean; objectives: Objective[];
}
export interface WorldEntry {
  id: string; name: string; kind: WorldKind; details: string; notes: string;
  status: string; shared: boolean;
}
export interface JournalEntry {
  id: string; title: string; body: string; createdAt: string; kind: "note" | "event" | "clue" | "handout";
  shared: boolean; missionId: string;
}
export interface CampaignSession {
  id: string; title: string; date: string; phase: SessionPhase; missionId: string;
  agenda: string; recap: string; privateNotes: string; shared: boolean;
  startedAt: string; endedAt: string; attendees: string[];
}
export interface EncounterParticipant {
  id: string; kind: ParticipantKind; sourceId: string; name: string; status: ParticipantStatus; notes: string;
}
export interface Encounter {
  id: string; title: string; phase: SessionPhase; round: number; activeId: string;
  notes: string; missionId: string; participants: EncounterParticipant[];
  startedAt: string; endedAt: string;
}
export interface Campaign {
  version: 1;
  status: CampaignStatus; briefing: string; notes: string; shared: boolean;
  currentLocationId: string; missions: Mission[]; world: WorldEntry[]; journal: JournalEntry[];
  sessions: CampaignSession[]; encounters: Encounter[]; maps: MapRecord[];
}
export type CampaignGroup = "Briefing" | "Missions" | "World" | "Journal" | "Recaps";
