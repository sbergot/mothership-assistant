import type {PublicEntry} from "Content/pack";
import type {MapSignalRequest} from "Maps/mapSignals";
import type { PublicJournalEntry } from "Journal/journalState";
import type { PublicMap, MapMove } from "Maps/mapState";
import {
  ReadCharacter,
  ReadWriteCharacter,
  SetMode,
} from "CharacterSheet/types";
import { SetDmMode } from "DmSession/types";
import {
  AttackRollResult,
  DeathCheckResult,
  GenericRollResult,
  InflictedDamage,
  PanicEffect,
  PanicRollResult,
  RevealedElement,
  SaveRollResult,
  StatRollResult,
  WoundEffectEntry,
} from "Rules/types";

export type ContextType = "player" | "warden";

export interface Message<T extends string, P> {
  type: T;
  props: P;
  transient?: boolean;
  wardenOnly?: boolean;
}

export interface SimpleMessage {
  content: string;
  outcome?: "success" | "failure";
  category?: "chat" | "announcement";
}

export interface MessageHistory {
  sessionVersion?: number;
  messages: StampedMessage[];
}

export interface RevealedElements {
  revealedElements: RevealedElement[];
}

export type SyncMessage =
  | Message<"ContentCatalogResponse", {entries:PublicEntry[]}>
  | Message<"UpdateChar", ReadCharacter>
  | Message<"CharacterPatch", {characterId:string;changes:Partial<ReadCharacter["character"]>;sequence?:number}>
  | Message<"RevealedElementsRequest", {}>
  | Message<"RevealedElementsResponse", RevealedElements>
  | Message<"CampaignJournalRequest", {}>
  | Message<"CampaignJournalResponse", { entries: PublicJournalEntry[] }>
  | Message<"CampaignMapsRequest", {}>
  | Message<"CampaignMapsResponse", { maps: PublicMap[] }>
  | Message<"CampaignMapMove", MapMove>
  | Message<"CampaignMapMoveResult", {accepted:boolean}>
  | Message<"CampaignMapPingRequest", MapSignalRequest>
  | Message<"CampaignMapSignal", MapSignalRequest>
  | Message<"MessageHistoryRequest", {}>
  | Message<"MessageHistoryResponse", MessageHistory>
  | Message<"SessionPing", {}>
  | Message<"SessionPong", {}>
  | Message<"SessionRejected", { reason: string }>
  | Message<"SessionMessageAck", { messageId: string }>;

export type GameMessage =
  | Message<"GenericRollMessage", GenericRollResult>
  | Message<"StatRollMessage", StatRollResult>
  | Message<"AttackRollMessage", AttackRollResult>
  | Message<"SaveRollMessage", SaveRollResult>
  | Message<"RestRollMessage", SaveRollResult>
  | Message<"PanicRollMessage", PanicRollResult>
  | Message<"DeathCheckMessage", DeathCheckResult>
  | Message<"PanicEffectMessage", PanicEffect>
  | Message<"DamageMessage", InflictedDamage>
  | Message<"WoundEffectMessage", WoundEffectEntry>
  | Message<"SimpleMessage", SimpleMessage>;

export interface BaseMessageContext extends Log {
  isOwnMessage: boolean;
}

export interface PlayerMessageContext
  extends BaseMessageContext,
    ReadWriteCharacter,
    SetMode {
  type: "player";
}

export interface WardenMessageContext extends BaseMessageContext, SetDmMode {
  type: "warden";
}

export type MessageContext = PlayerMessageContext | WardenMessageContext;

export type StampedMessage = GameMessage & {
  authorId: string;
  author: string;
  time: string;
  messageId?: string;
};

export type AnyMessage = StampedMessage | SyncMessage;

export interface Log {
  log(m: GameMessage): void;
}

export interface RollLog extends Log {
  onRollStart?(): void;
}

export interface ConnectionMetadata {
  browserId: string;
  characterId?: string;
  protocolVersion?: number;
}
