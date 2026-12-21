import Peer, { DataConnection, PeerJSOption } from "peerjs";
import { AnyMessage, ConnectionMetadata, StampedMessage } from "Messages/types";
import { RelayPeer, usingLocalRelay } from "./relayPeer";
import { uuidv4 } from "./storageServices";

export const SESSION_PROTOCOL_VERSION = 4;
export const transportLabel = () => usingLocalRelay() ? "Local / LAN relay" : "Internet / WebRTC";
export type SessionStatus = "connecting" | "connected" | "error" | "disconnected" | "offline" | "rejected";
export type CrewConnectionState = "connecting" | "opened" | "closed" | "error" | "blocked";
export const MAX_SESSION_MESSAGES = 500;

/** The repository ID is random and remains stable through reloads and navigation. */
export function hostSessionCode(gameId: string): string {
  // Normal repository IDs are UUIDs. Encode legacy IDs without collisions or invalid PeerJS characters.
  return "ms-" + ( /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(gameId)
    ? gameId.toLowerCase() : Array.from(new TextEncoder().encode(gameId), (byte) => byte.toString(16).padStart(2, "0")).join(""));
}

export function normalizeSessionCode(code: string): string {
  const clean = code.trim();
  return /^ms-[0-9a-f-]+$/i.test(clean) ? clean.toLowerCase() : clean;
}

export function playerConnectionKey(metadata: unknown, peerId: string): string {
  const value = metadata as Partial<ConnectionMetadata> | undefined;
  if (typeof value?.browserId === "string" && value.browserId && typeof value.characterId === "string" && value.characterId) {
    return JSON.stringify([value.browserId, value.characterId]);
  }
  return JSON.stringify([peerId]);
}

export function messageIdentity(message: StampedMessage): string {
  return message.messageId || JSON.stringify([message.authorId, message.time, message.type, message.props]);
}

export function mergeSessionMessages(...lists: StampedMessage[][]): StampedMessage[] {
  const byId = new Map<string, StampedMessage>();
  for (const list of lists) for (const message of list) byId.set(messageIdentity(message), message);
  return [...byId.values()].sort((a, b) => a.time.localeCompare(b.time)).slice(-MAX_SESSION_MESSAGES);
}

export function isStampedMessage(data: unknown): data is StampedMessage {
  if (!data || typeof data !== "object") return false;
  const message = data as Partial<StampedMessage>;
  return typeof message.type === "string" && [
    "GenericRollMessage", "StatRollMessage", "AttackRollMessage", "SaveRollMessage", "RestRollMessage",
    "PanicRollMessage", "DeathCheckMessage", "PanicEffectMessage", "DamageMessage", "WoundEffectMessage", "SimpleMessage"
  ].includes(message.type) && typeof message.author === "string" && typeof message.authorId === "string" &&
    typeof message.time === "string" && Number.isFinite(Date.parse(message.time)) &&
    (message.messageId === undefined || (typeof message.messageId === "string" && message.messageId.length <= 256)) && !!message.props && typeof message.props === "object" &&
    (message.type !== "SimpleMessage" || typeof (message.props as { content?: unknown }).content === "string");
}

export function sendSessionMessage(connection: DataConnection | null | undefined, message: AnyMessage): boolean {
  if (!connection?.open) return false;
  try { connection.send(message); return true; } catch { return false; }
}

export function readBrowserId(): string {
  try {
    const saved = localStorage.getItem("browser_id");
    if (saved) return saved;
    const id = uuidv4();
    localStorage.setItem("browser_id", id);
    return id;
  } catch { return uuidv4(); }
}

export function peerOptions(): PeerJSOption {
  const env = import.meta.env;
  const options: PeerJSOption = {};
  if (env.VITE_PEER_HOST) {
    options.host = env.VITE_PEER_HOST;
    options.port = Number(env.VITE_PEER_PORT || (window.location.protocol === "https:" ? 443 : 80));
    options.path = env.VITE_PEER_PATH || "/";
    options.secure = env.VITE_PEER_SECURE === undefined ? window.location.protocol === "https:" : env.VITE_PEER_SECURE === "true";
    if (env.VITE_PEER_KEY) options.key = env.VITE_PEER_KEY;
  }
  if (env.VITE_ICE_SERVERS) {
    const iceServers = JSON.parse(env.VITE_ICE_SERVERS) as RTCIceServer[];
    if (!Array.isArray(iceServers)) throw new Error("VITE_ICE_SERVERS must be a JSON array.");
    options.config = { iceServers };
  }
  return options;
}

type Lifecycle = {
  onStatus(status: SessionStatus, detail: string): void;
  onOpen(peer: Peer, ready: () => void): void;
  onReset(): void;
  onConnection?(connection: DataConnection): void;
};

/**
 * Own a single PeerJS instance per attempt. Old asynchronous callbacks are ignored.
 * Both signaling and the player-to-Warden handshake must complete within the timeout.
 */
export function startPeerLifecycle(id: string | undefined, callbacks: Lifecycle, createPeer = (peerId?: string) => usingLocalRelay() ? new RelayPeer(peerId) as unknown as Peer : peerId ? new Peer(peerId, peerOptions()) : new Peer(peerOptions())) {
  let active = true;
  let paused = false;
  let peer: Peer | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  let failures = 0;
  let generation = 0;
  let resetting = false;
  let signalingTimer: ReturnType<typeof setTimeout> | undefined;
  let confirmed = false;

  function disposePeer() {
    clearTimeout(deadline); clearTimeout(signalingTimer);
    confirmed = false;
    const previous = peer;
    peer = null;
    generation++;
    if (previous && !previous.destroyed) previous.destroy();
  }

  function retry(detail = "Reconnecting to session…", immediate = false, status: SessionStatus = "disconnected") {
    if (!active || paused || resetting) return;
    resetting = true;
    clearTimeout(retryTimer);
    callbacks.onReset();
    disposePeer();
    resetting = false;
    callbacks.onStatus(status, detail);
    const delay = immediate ? 0 : Math.min(1500 * 2 ** Math.min(failures++, 4), 24000);
    retryTimer = setTimeout(connect, delay);
  }

  function connect() {
    if (!active || paused) return;
    callbacks.onStatus("connecting", id ? "Opening Warden session…" : "Contacting Warden…");
    const attempt = ++generation;
    let opened = false;
    try {
      const current = createPeer(id);
      peer = current;
      const isCurrent = () => active && generation === attempt && peer === current;
      const ready = () => {
        if (!isCurrent()) return;
        clearTimeout(deadline);
        failures = 0; confirmed = true;
        callbacks.onStatus("connected", id ? "Session is ready. Players can join." : "Connected to the Warden.");
      };
      deadline = setTimeout(() => {
        if (isCurrent()) retry(id ? "Signaling server timed out; retrying." : "Warden did not respond. Check the code, keep the Warden open, and check the network.", false, "error");
      }, 20000);
      current.on("open", () => {
        if (!isCurrent()) return;
        clearTimeout(signalingTimer);
        if (!opened) { opened=true; callbacks.onOpen(current, ready); }
        else if (confirmed) ready();
      });
      // A PeerJS signaling outage does not necessarily break established WebRTC channels.
      // Re-register the same Peer instead of evicting every joined crew member.
      function recoverSignaling() {
        if (!isCurrent()) return;
        if (!confirmed || current.destroyed || typeof current.reconnect !== "function") { retry("Signaling disconnected; reconnecting…"); return; }
        clearTimeout(signalingTimer);
        callbacks.onStatus("connected","Signaling interrupted; existing channels remain active. Restoring new joins…");
        signalingTimer=setTimeout(()=>{
          if(!isCurrent())return;
          if(current.destroyed){retry("Signaling closed; reconnecting…");return;}
          if(current.disconnected){try{current.reconnect();}catch{}}
          if(current.disconnected)recoverSignaling();
        },2500);
      }
      current.on("connection", (connection) => {
        if (isCurrent() && callbacks.onConnection) callbacks.onConnection(connection);
        else connection.close();
      });
      current.on("disconnected", () => { if (isCurrent()) recoverSignaling(); });
      current.on("close", () => { if (isCurrent()) retry("Connection closed; reconnecting…"); });
      current.on("error", (error) => {
        if (!isCurrent()) return;
        const type = (error as Error & { type?: string }).type;
        // Peer-scoped offer/ICE failures must not tear down the Warden's other channels.
        if (id && confirmed && !current.destroyed && (type==="peer-unavailable"||type==="webrtc")) return;
        if (confirmed && !current.destroyed && current.disconnected && typeof current.reconnect==="function" && ["network","socket-error","socket-closed","disconnected"].includes(type??"")) { recoverSignaling(); return; }
        const detail = type === "peer-unavailable" ? "Warden not found. Check the current session code and make sure the Warden is hosting."
          : type === "unavailable-id" ? "This game is already hosted in another tab or device. Close the other host to reconnect."
          : `Connection error: ${error.message || type || "Unknown network error"}. Retrying…`;
        retry(detail, false, "error");
      });
    } catch (error) {
      retry(error instanceof Error ? error.message : "Could not initialize PeerJS.", false, "error");
    }
  }

  // Defer startup so React's development StrictMode cleanup cannot create a duplicate host.
  retryTimer = setTimeout(connect, 0);
  return {
    retry: () => { paused = false; failures = 0; retry("Retrying connection…", true, "connecting"); },
    lost: (detail: string) => retry(detail),
    pause: (detail: string) => {
      if (!active) return;
      paused = true; clearTimeout(retryTimer); callbacks.onReset(); disposePeer(); callbacks.onStatus("rejected", detail);
    },
    isPaused: () => paused,
    isConnected: () => confirmed,
    stop: () => { active = false; clearTimeout(retryTimer); disposePeer(); },
  };
}
