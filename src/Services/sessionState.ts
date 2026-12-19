import type { Character } from "Rules/types";
import type { StampedMessage } from "Messages/types";
import { isStampedMessage, messageIdentity, normalizeSessionCode } from "./sessionTransport";

export interface KnownPlayer {
  id: string;
  characterId: string;
  name: string;
  characterClass: string;
  health: number;
  maxHealth: number;
  lastSeen: string;
  blocked?: boolean;
}

export interface SessionSettings {
  description?: string;
  locked?: boolean;
  players?: KnownPlayer[];
  receipts?: string[];
}

/** Older backups lack settings; discard malformed imported roster and receipt rows. */
export function normalizeSessionSettings(raw: unknown): SessionSettings {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const value = raw as Partial<SessionSettings>;
  const players = Array.isArray(value.players) ? value.players.filter(p => p && typeof p.id === "string" && typeof p.characterId === "string" && typeof p.name === "string" && typeof p.characterClass === "string" && Number.isFinite(p.health) && Number.isFinite(p.maxHealth) && typeof p.lastSeen === "string" && Number.isFinite(Date.parse(p.lastSeen))) : [];
  return {
    description: typeof value.description === "string" ? value.description : "",
    locked: value.locked === true,
    players: [...new Map(players.map(p => [p.id, {...p, blocked: p.blocked === true}])).values()],
    receipts: Array.isArray(value.receipts) ? value.receipts.filter(r => typeof r === "string").slice(-MAX_SESSION_RECEIPTS) : [],
  };
}

export function playerSummary(id: string, c: Character, previous?: KnownPlayer): KnownPlayer {
  return { id, characterId: c.id, name: c.name, characterClass: c.characterClass, health: c.health, maxHealth: c.maxHealth, lastSeen: new Date().toISOString(), blocked: previous?.blocked };
}

export function rememberPlayer(settings: SessionSettings, player: KnownPlayer): SessionSettings {
  return {...settings, players: [...(settings.players ?? []).filter(p => p.id !== player.id), player]};
}

export function admissionError(settings: SessionSettings, id: string, characterId: string): string | undefined {
  const known = settings.players?.find(p => p.id === id);
  if (known?.blocked) return "The Warden removed your character from this session. Ask the Warden to allow rejoining, then retry.";
  if (known && known.characterId !== characterId) return "This connection does not match your registered character.";
  // Per-character fog is private. Do not let a new browser claim an already
  // registered character ID while that character is offline.
  if (!known && settings.players?.some(p=>p.characterId===characterId)) return "This character is registered to another browser. Ask the Warden to release its disconnected registration before moving devices.";
  if (settings.locked && !known) return "The Warden has locked this session to previously joined characters. Ask the Warden to unlock it, then retry.";
}

export const MAX_SESSION_RECEIPTS = 5000;
export function receiptKey(playerId: string, message: StampedMessage): string {
  return JSON.stringify([playerId, messageIdentity(message)]);
}
export function rememberReceipt(settings: SessionSettings, key: string): SessionSettings {
  return {...settings, receipts: [...(settings.receipts ?? []).filter(id => id !== key), key].slice(-MAX_SESSION_RECEIPTS)};
}

export function outboxKey(session: string, characterId: string): string {
  return "mothership.outbox.v1." + JSON.stringify([normalizeSessionCode(session), characterId]);
}
export function readOutbox(storage: Pick<Storage, "getItem">, key: string): Map<string, StampedMessage> {
  try {
    const raw = JSON.parse(storage.getItem(key) ?? "[]");
    if (Array.isArray(raw)) return new Map(raw.filter(isStampedMessage).map(m => [messageIdentity(m), m]));
  } catch { /* Corrupted or unavailable storage must not stop play. */ }
  return new Map();
}
export function saveOutbox(storage: Pick<Storage, "setItem" | "removeItem">, key: string, messages: Map<string, StampedMessage>): boolean {
  try {
    if (messages.size) storage.setItem(key, JSON.stringify([...messages.values()]));
    else storage.removeItem(key);
    return true;
  } catch { return false; }
}
