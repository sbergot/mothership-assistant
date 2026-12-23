import {useRegistry} from "Content/registry";
import {publicCatalog} from "Content/pack";
import {syncLinkedTokens} from "Maps/tacticalState";
import {uuidv4} from "Services/storageServices";
import {canSignal,validSignal,receivedSignal,type MapSignal,type MapSignalRequest} from "Maps/mapSignals";
import {projectJournal} from "Journal/journalState";
import { movePlayerToken, projectMaps, type MapRecord } from "Maps/mapState";
import { normalizeCampaign, publicCampaign, replaceRecord, updateCampaign } from "Campaign/campaignState";
import { MessagePanel } from "Messages/MessagePanel";
import { Character, CustomEntry, Game, RevealedElement } from "Rules/types";
import { DataConnection } from "peerjs";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AnyMessage,
  GameMessage,
  Log,
  RevealedElements,
  StampedMessage,
  SyncMessage,
} from "Messages/types";
import { Modes, ReadWriteGame } from "./types";
import { DmSessionRouting } from "./DmSessionRouting";
import { WardenView } from "Root/routes";
import { MobileLayout } from "UI/MobileLayout";
import { stamp } from "Services/messageServices";
import { admissionError, KnownPlayer, normalizeSessionSettings, playerSummary, receiptKey, rememberPlayer, rememberReceipt, SessionSettings } from "Services/sessionState";
import {applyCharacterDelta,applyCharacterDeltaEcho,characterDelta,validSessionCharacter} from "Services/characterSync";
import { SESSION_PROTOCOL_VERSION, CrewConnectionState, hostSessionCode, isStampedMessage, mergeSessionMessages, messageIdentity, playerConnectionKey, sendSessionMessage, SessionStatus, startPeerLifecycle } from "Services/sessionTransport";

interface Props extends ReadWriteGame {
  gameId: string;
  view: WardenView;
  onViewChange(view: WardenView): void;
  onHome(): void;
}
const wardenModes: Record<WardenView, Modes["mode"]> = { command: "DmCommand", missions: "DmMissions", world: "DmWorld", journal: "DmJournal", sessions: "DmCampaignSessions", campaign: "DmCampaignSettings", encounters: "DmEncounters", crew: "DmSheet", tables: "DmTables", roll: "DmRoll", timers: "DmTimers", connections: "DmConnections", library: "DmLibrary", ships: "DmShips", maps: "DmMaps", "map-studio": "DmMapStudio" };
const routeMode = (view: WardenView): Modes => ({ mode: wardenModes[view] } as Modes);

export interface ConnectionInfo {
  id: string;
  character: Character | null;
  state: CrewConnectionState;
  summary?: KnownPlayer;
}


function getRevealedElements(elts: CustomEntry[]): RevealedElement[] {
  return elts
    .filter((e) => e.visibleToAll)
    .map(({ name, description, category }) => ({
      name: category ? `${category}: ${name}` : name,
      description,
    }));
}

function getAllRevealedElements(game: Game): RevealedElement[] {
  return [
    ...getRevealedElements(game.monsters),
    ...getRevealedElements(game.npcs),
    ...getRevealedElements(game.customEntries),
    ...publicCampaign(game),
  ];
}

function useDmConnection(
  gameId: string,
  game: Game,
  revealedElements: RevealedElement[],
  setGame: ReadWriteGame["setGame"]
) {
  const sessionCode = hostSessionCode(gameId);
  const registry=useRegistry();
  const activationKey=JSON.stringify(Array.isArray(game.contentPacks)?game.contentPacks:[]);
  const catalog=useMemo(()=>publicCatalog(registry,JSON.parse(activationKey)),[registry,activationKey]);
  const catalogKey=useMemo(()=>JSON.stringify(catalog),[catalog]);
  const catalogRef=useRef(catalog);catalogRef.current=catalog;

  const [status, setStatus] = useState<SessionStatus>("connecting");
  const [detail, setDetail] = useState("");
  const settings = useRef<SessionSettings>(normalizeSessionSettings(game.session));
  const records = useRef(new Map<string, ConnectionInfo>((settings.current.players ?? []).map(p => [p.id, {id: p.id, character: null, summary: p, state: p.blocked ? "blocked" : "closed"}])));
  const [connections, setConnections] = useState<ConnectionInfo[]>(() => [...records.current.values()]);
  const channels = useRef(new Map<string, DataConnection>());
  const [mapSignal,setMapSignal]=useState<MapSignal|null>(null);
  const signalRates=useRef(new Map<string,number>());
  const history = useRef(game.messages.filter(isStampedMessage));
  const [transientMessages, setTransientMessages] = useState(history.current);
  // Keep the current private revision in Warden memory only. Each admitted channel
  // receives its own projection; no generic map snapshot is broadcast.
  const mapKey=JSON.stringify(game.campaign?.maps??[]);
  const privateMaps=useRef<{key:string;maps:MapRecord[]}>({key:mapKey,maps:normalizeCampaign(game.campaign).maps});
  if(privateMaps.current.key!==mapKey)privateMaps.current={key:mapKey,maps:normalizeCampaign(game.campaign).maps};
  const journalKey=JSON.stringify([game.campaign?.journal??[],game.campaign?.missions??[],game.campaign?.sessions??[],game.campaign?.world??[],game.campaign?.maps?.map(m=>[m.id,m.name,m.shared])??[]]);
  const privateJournal=useRef({key:journalKey,campaign:normalizeCampaign(game.campaign)});
  if(privateJournal.current.key!==journalKey)privateJournal.current={key:journalKey,campaign:normalizeCampaign(game.campaign)};
  const revealedRef = useRef(revealedElements);
  revealedRef.current = revealedElements;
  const setGameRef = useRef(setGame);
  setGameRef.current = setGame;
  const lifecycleRef = useRef<ReturnType<typeof startPeerLifecycle> | null>(null);

  function setSession(update: (value: SessionSettings) => SessionSettings) {
    settings.current = update(settings.current);
    const next = settings.current;
    setGameRef.current(g => ({...g, session: next}));
  }
  function publish() { setConnections([...records.current.values()]); }
  function mark(id: string, state: CrewConnectionState, character?: Character) {
    const previous = records.current.get(id);
    const summary = settings.current.players?.find(p => p.id === id);
    records.current.set(id, { id, state: summary?.blocked ? "blocked" : state, summary, character: character ?? previous?.character ?? null });
    publish();
  }
  function broadcast(message: StampedMessage | SyncMessage) {
    for (const [id, channel] of channels.current) {
      if (records.current.get(id)?.state === "opened" && !sendSessionMessage(channel, message)) {
        channels.current.delete(id);
        mark(id, "closed");
        channel.close();
      }
    }
  }

  useEffect(()=>{broadcast({type:"ContentCatalogResponse",props:{entries:catalogRef.current}});},[catalogKey]);
  function sendAll(stamped: StampedMessage, origin?: DataConnection, playerId?: string) {
    const key = messageIdentity(stamped);
    const receipt = playerId ? receiptKey(playerId, stamped) : undefined;
    const duplicate = history.current.some(message => messageIdentity(message) === key)
      || (receipt && settings.current.receipts?.includes(receipt));
    const acknowledge = () => {
      if (origin && stamped.messageId) sendSessionMessage(origin, {type: "SessionMessageAck", props: {messageId: stamped.messageId}});
    };
    if (duplicate) {
      // Explicit acknowledgment still works after the visible history is pruned.
      acknowledge();
      if (origin && !stamped.wardenOnly) {
        const previous = history.current.find(message => messageIdentity(message) === key);
        if (previous && !previous.wardenOnly && previous.authorId === stamped.authorId) sendSessionMessage(origin, previous);
      }
      return;
    }
    history.current = mergeSessionMessages(history.current, [stamped]);
    if (!stamped.transient) {
      if (receipt) settings.current = rememberReceipt(settings.current, receipt);
      const next = settings.current;
      setGameRef.current(g => ({...g, session: next, messages: mergeSessionMessages(g.messages, [stamped])}));
    }
    setTransientMessages(history.current);
    if (!stamped.wardenOnly) broadcast(stamped);
    acknowledge();
  }

  function blockPlayer(id: string, blocked: boolean) {
    const known = settings.current.players?.find(p => p.id === id);
    if (!known) return;
    setSession(value => rememberPlayer(value, {...known, blocked}));
    const channel = channels.current.get(id);
    if (blocked && channel) {
      channels.current.delete(id);
      sendSessionMessage(channel, {type: "SessionRejected", props: {reason: "The Warden removed your character. Ask the Warden to allow rejoining, then retry."}});
      setTimeout(() => channel.close(), 400);
    }
    mark(id, blocked ? "blocked" : "closed");
  }

  function releaseRegistration(id:string) {
    const info=records.current.get(id);
    if(!info?.summary||info.state==="opened"||info.state==="connecting"||info.state==="blocked"||channels.current.has(id))return;
    setSession(value=>({...value,players:(value.players??[]).filter(p=>p.id!==id)}));
    records.current.delete(id);publish();
  }

  function log(message: GameMessage) {
    sendAll(stamp({ id: "warden", name: "warden" }, message));
  }

  function updateConnectedCharacter(characterId: string, setter: (character: Character) => Character): boolean {
    const match = [...records.current.values()].find((info) => info.state === "opened" && info.character?.id === characterId);
    if (!match?.character) return false;
    const connection = channels.current.get(match.id);
    if (!connection?.open) return false;
    const next = setter(match.character);
    const update:SyncMessage = (connection.metadata?.protocolVersion??0)>=4 ? {type:"CharacterPatch",props:{characterId,changes:characterDelta(match.character,next)}} : {type:"UpdateChar",props:{character:{...next,personalNotes:""}}};
    if (!sendSessionMessage(connection, update)) return false;
    setSession(value => rememberPlayer(value, playerSummary(match.id, next, value.players?.find(p => p.id === match.id))));
    mark(match.id, "opened", next);
    return true;
  }

  async function sendMaps(id:string,channel:DataConnection){
    const info=records.current.get(id),characterId=info?.character?.id,revision=privateMaps.current;
    if(info?.state!=="opened"||!characterId||!channel.open)return;
    const journals=privateJournal.current;
    let maps:Awaited<ReturnType<typeof projectMaps>>;
    try{maps=await projectMaps(revision.maps,undefined,characterId,new Set(projectJournal(journals.campaign,characterId).map(n=>n.id)));}catch{maps=[];}
    // A slower redaction must never undo a newer concealment or cross a reconnect.
    if(privateJournal.current!==journals||privateMaps.current!==revision||channels.current.get(id)!==channel||records.current.get(id)?.state!=="opened"||records.current.get(id)?.character?.id!==characterId||!channel.open)return;
    sendSessionMessage(channel,{type:"CampaignMapsResponse",props:{maps}});
  }
  useEffect(()=>{for(const [id,channel] of channels.current)void sendMaps(id,channel);},[mapKey,journalKey]);

  function sendMapSignal(request:MapSignalRequest,sender?:string){
    if(!validSignal(request))return;
    const map=privateMaps.current.maps.find(m=>m.id===request.mapId);
    if(!map?.shared||sender&&!canSignal(map,request,sender))return;
    const rateKey=sender??"warden";if(Date.now()-(signalRates.current.get(rateKey)??0)<350)return;signalRates.current.set(rateKey,Date.now());
    const props:MapSignalRequest={mapId:request.mapId,x:request.x,y:request.y,focus:!sender&&request.focus};
    setMapSignal(receivedSignal(props,uuidv4()));
    for(const [id,channel] of channels.current){const info=records.current.get(id);if(info?.state==="opened"&&info.character?.id&&channel.open&&canSignal(map,props,info.character.id))sendSessionMessage(channel,{type:"CampaignMapSignal",props});}
  }
  function sendJournal(id:string,channel:DataConnection){
    const info=records.current.get(id);
    if(info?.state!=="opened"||!info.character?.id||channels.current.get(id)!==channel||!channel.open)return;
    const entries=projectJournal(privateJournal.current.campaign,info.character.id);
    sendSessionMessage(channel,{type:"CampaignJournalResponse",props:{entries}});
  }
  useEffect(()=>{for(const [id,channel] of channels.current)sendJournal(id,channel);},[journalKey]);

  function updateRevealedElements(game: Game) {
    revealedRef.current = getAllRevealedElements(game);
    broadcast({ type: "RevealedElementsResponse", props: { revealedElements: revealedRef.current } });
  }

  useEffect(() => {
    const lastSeen = new Map<string, number>();
    const handshakeTimers = new Map<DataConnection, ReturnType<typeof setTimeout>>();
    const candidates=new Map<string,DataConnection>();
    // Each replacement owns its own handlers; delayed close events cannot remove the new player.
    function attach(channel: DataConnection) {
      const id = playerConnectionKey(channel.metadata, channel.peer);
      const old=channels.current.get(id);
      // A second tab cannot evict an admitted player until its own registration is valid.
      const incumbent=old&&records.current.get(id)?.state==="opened"?old:undefined;
      const priorCandidate=candidates.get(id);
      const isCurrent=()=>channels.current.get(id)===channel||candidates.get(id)===channel;
      const clearHandshake=()=>{clearTimeout(handshakeTimers.get(channel));handshakeTimers.delete(channel);};
      function close(state:CrewConnectionState){
        clearHandshake();
        if(candidates.get(id)===channel){candidates.delete(id);}
        else if(channels.current.get(id)===channel){
          channels.current.delete(id);lastSeen.delete(id);
          if(settings.current.players?.some(p=>p.id===id))mark(id,state);
          else{records.current.delete(id);publish();}
        }else return;
        channel.close();
      }
      function refuse(reason:string){
        clearHandshake();
        if(candidates.get(id)===channel)candidates.delete(id);
        else if(channels.current.get(id)===channel){
          channels.current.delete(id);lastSeen.delete(id);
          if(settings.current.players?.some(p=>p.id===id))mark(id,"closed");
          else{records.current.delete(id);publish();}
        }
        sendSessionMessage(channel,{type:"SessionRejected",props:{reason}});
        setTimeout(()=>channel.close(),400);
      }
      if(incumbent){
        candidates.set(id,channel);
        if(priorCandidate&&priorCandidate!==channel){clearTimeout(handshakeTimers.get(priorCandidate));handshakeTimers.delete(priorCandidate);priorCandidate.close();}
      }else{
        channels.current.set(id,channel);mark(id,"connecting");
        if(old&&old!==channel){clearTimeout(handshakeTimers.get(old));handshakeTimers.delete(old);old.close();}
      }
      lastSeen.set(id,Date.now());
      handshakeTimers.set(channel, setTimeout(() => close("error"), 25000));

      channel.on("data", (data) => {
        if (!isCurrent() || !data || typeof data !== "object") return;
        const message = data as AnyMessage;
        lastSeen.set(id, Date.now());
        if (message.type === "UpdateChar") {
          const character = message.props?.character;
          if (!validSessionCharacter(character)) {refuse("Invalid character data. Update the app or create a valid character.");return;}
          if (channel.metadata?.characterId && channel.metadata.characterId !== character.id) {
            refuse("The supplied character does not match the connection identity."); return;
          }
          const duplicateCharacter = [...records.current.values()].find(record => record.id !== id && record.state === "opened" && record.character?.id === character.id);
          if (duplicateCharacter) { refuse("This character is already connected from another browser. Leave that session before retrying."); return; }
          const denied = admissionError(settings.current, id, character.id);
          if (denied) { refuse(denied); return; }
          const wasAdmitted=channels.current.get(id)===channel&&records.current.get(id)?.state==="opened";
          const previous = records.current.get(id)?.character;
          if (previous && previous.id !== character.id && records.current.get(id)?.state === "opened") return;
          clearHandshake();
          if(candidates.get(id)===channel){
            const previousChannel=channels.current.get(id);
            candidates.delete(id);channels.current.set(id,channel);
            if(previousChannel&&previousChannel!==channel){
              sendSessionMessage(previousChannel,{type:"SessionRejected",props:{reason:"This character connected from another tab. Close that tab before retrying here."}});
              setTimeout(()=>previousChannel.close(),400);
            }
          }
          setSession(value => rememberPlayer(value, playerSummary(id, character, value.players?.find(p => p.id === id))));
          mark(id, "opened", {...character,personalNotes:""});
          if(!wasAdmitted){
            // Host initiates the handshake; requests remain supported for older clients.
            sendSessionMessage(channel,{type:"MessageHistoryResponse",props:{sessionVersion:SESSION_PROTOCOL_VERSION,messages:history.current.filter(item=>!item.wardenOnly)}});
            sendSessionMessage(channel,{type:"RevealedElementsResponse",props:{revealedElements:revealedRef.current}});
            sendJournal(id,channel);void sendMaps(id,channel);
            sendSessionMessage(channel,{type:"ContentCatalogResponse",props:{entries:catalogRef.current}});
          }
          return;
        }
        // A data channel is not a joined player until a character was received.
        if (channels.current.get(id)!==channel||records.current.get(id)?.state !== "opened") return;
        if(message.type==="CharacterPatch"){
          const current=records.current.get(id)?.character;
          if(!current||message.props?.characterId!==current.id)return;
          const next=applyCharacterDelta(current,message.props.changes);
          setSession(value=>rememberPlayer(value,playerSummary(id,next,value.players?.find(p=>p.id===id))));
          mark(id,"opened",next);
          // Echo the accepted fields with the client's sequence. Ordered server
          // echoes converge even when both sides edit the same field.
          if(Number.isSafeInteger(message.props.sequence))sendSessionMessage(channel,{type:"CharacterPatch",props:{characterId:current.id,changes:applyCharacterDeltaEcho(current,next,message.props.changes),sequence:message.props.sequence}});
        } else if (message.type === "MessageHistoryRequest") {
          sendSessionMessage(channel, { type: "MessageHistoryResponse", props: { sessionVersion: SESSION_PROTOCOL_VERSION, messages: history.current.filter((item) => !item.wardenOnly) } });
        } else if (message.type === "RevealedElementsRequest") {
          sendSessionMessage(channel, { type: "RevealedElementsResponse", props: { revealedElements: revealedRef.current } });
        } else if (message.type === "CampaignJournalRequest") {
          sendJournal(id,channel);
        } else if (message.type === "CampaignMapsRequest") {
          void sendMaps(id,channel);
        } else if (message.type === "CampaignMapPingRequest") {
          const characterId=records.current.get(id)?.character?.id;if(characterId)sendMapSignal(message.props,characterId);
        } else if (message.type === "CampaignMapMove") {
          const characterId=records.current.get(id)?.character?.id;
          if(characterId){let accepted=false;setGameRef.current(g=>{const c=normalizeCampaign(g.campaign),maps=movePlayerToken(c.maps,characterId,message.props);accepted=maps!==c.maps;return accepted?{...g,campaign:{...c,maps}}:g;});sendSessionMessage(channel,{type:"CampaignMapMoveResult",props:{accepted}});}
        } else if (message.type === "SessionPing") {
          sendSessionMessage(channel, { type: "SessionPong", props: {} });
        } else if (isStampedMessage(message)) {
          const author = records.current.get(id)?.character;
          if (author) sendAll({ ...message, author: author.name, authorId: author.id, wardenOnly: false }, channel, id);
        }
      });
      channel.on("close", () => close("closed"));
      channel.on("error", () => close("error"));
      channel.on("iceStateChanged", (state) => { if (state === "failed" || state === "closed") close("closed"); });
    }

    function reset() {
      const old = [...channels.current.values(),...candidates.values()];
      channels.current.clear();candidates.clear();
      lastSeen.clear();
      for (const timer of handshakeTimers.values()) clearTimeout(timer);
      handshakeTimers.clear();
      for (const [id, record] of records.current) records.current.set(id, { ...record, state: record.summary?.blocked ? "blocked" : "closed" });
      publish();
      old.forEach((channel) => channel.close());
    }

    const lifecycle = startPeerLifecycle(sessionCode, {
      onStatus(next, reason) { setStatus(next); setDetail(reason); },
      onOpen(_peer, ready) { ready(); },
      onReset: reset,
      onConnection: attach,
    });
    lifecycleRef.current = lifecycle;
    const heartbeat = setInterval(() => {
      for (const [id, channel] of channels.current) {
        // Only modern clients send heartbeats; older versions still use ICE/close events.
        if (channel.metadata?.characterId && Date.now() - (lastSeen.get(id) ?? 0) > 180000) {
          channels.current.delete(id);
          lastSeen.delete(id);
          mark(id, "closed");
          channel.close();
        }
      }
    }, 10000);
    const onOnline = () => {if(!lifecycle.isConnected())lifecycle.retry();};
    window.addEventListener("online", onOnline);
    return () => {
      clearInterval(heartbeat);
      window.removeEventListener("online", onOnline);
      const old = [...channels.current.values(),...candidates.values()];
      channels.current.clear();candidates.clear();
      for (const timer of handshakeTimers.values()) clearTimeout(timer);
      handshakeTimers.clear();
      lifecycleRef.current = null;
      lifecycle.stop();
      old.forEach((channel) => channel.close());
    };
  }, [sessionCode]);

  return { mapSignal,sendMapSignal,sessionCode, connections, status, detail, setSession, blockPlayer, releaseRegistration, retryConnection: () => lifecycleRef.current?.retry(), log, updateRevealedElements, updateConnectedCharacter, messages: transientMessages };
}

export function DmSession({ gameId, game, setGame, view, onViewChange, onHome }: Props) {
  const revealedElements: RevealedElement[] = getAllRevealedElements(game);
  const { mapSignal,sendMapSignal,sessionCode, connections, status, detail, retryConnection, log, messages, updateRevealedElements, updateConnectedCharacter, setSession, blockPlayer, releaseRegistration } =
    useDmConnection(gameId, game, revealedElements, setGame);
  const [action, setAction] = useState<{ view: WardenView; mode: Modes } | null>(null);
  const mode = action?.view === view ? action.mode : routeMode(view);
  useEffect(() => { setAction(null); }, [view]);
  function setMode(next: Modes) {
    const section = (Object.keys(wardenModes) as WardenView[]).find((key) => wardenModes[key] === next.mode);
    if (section) { setAction(null); if (section !== view) onViewChange(section); }
    else setAction({ view, mode: next });
  }
  const timerRef = useRef(game.timers);
  timerRef.current = game.timers;

  const revealedKey = JSON.stringify(revealedElements);
  useEffect(() => { updateRevealedElements(game); }, [revealedKey]);
  const setGameAndUpdate = setGame;

  useEffect(() => {
    if (game.timers.some((t) => !t.isPaused)) {
      setGame((g) => ({
        ...g,
        timers: g.timers.map((t) => ({ ...t, isPaused: true })),
      }));
    }
  }, []);

  useEffect(() => {
    const finishedTimers = game.timers
      .filter((t) => t.currentTimeInMSec >= t.intervalInSec * 1000)
      .map((t) => t.id);
    if (finishedTimers.length > 0) {
      setGame((g) => {
        return {
          ...g,
          timers: timerRef.current.map((t) => {
            if (!finishedTimers.includes(t.id)) {
              return t;
            }
            return {
              ...t,
              currentTimeInMSec: 0,
              isPaused: t.isRecurring ? t.isPaused : true,
            };
          }),
        };
      });
      game.timers
        .filter((t) => t.currentTimeInMSec >= t.intervalInSec * 1000)
        .forEach((t) => {
          log({
            type: "SimpleMessage",
            props: { content: `timer ${t.title} finished!` },
            transient: true,
            wardenOnly: !t.isPublic,
          });
        });
    }
  }, [game]);
  useEffect(() => {
    let previousTick = new Date();
    let previousRunningTimerIds = timerRef.current
      .filter((t) => !t.isPaused)
      .map((t) => t.id);
    const intervalId = setInterval(() => {
      const nextRunningTimerIds = timerRef.current
        .filter((t) => !t.isPaused)
        .map((t) => t.id);
      const timersToUpdate = nextRunningTimerIds.filter((t) =>
        previousRunningTimerIds.includes(t)
      );
      previousRunningTimerIds = nextRunningTimerIds;

      const nextTick = new Date();
      const delta = nextTick.getTime() - previousTick.getTime();
      previousTick = nextTick;

      if (!timersToUpdate.length) return;
      setGame((g) => {
        return {
          ...g,
          timers: timerRef.current.map((t) => {
            if (!timersToUpdate.includes(t.id)) {
              return t;
            }
            return { ...t, currentTimeInMSec: t.currentTimeInMSec + delta };
          }),
        };
      });
    }, 1000);
    return () => clearInterval(intervalId);
  }, []);

  const characters: Character[] = connections
    .filter((connection) => connection.state === "opened")
    .map((connection) => connection.character)
    .filter((character): character is Character => character !== null);

  const linkedEntities=[...characters.map(c=>({id:c.id,name:c.name,kind:"crew" as const,health:c.health,maxHealth:c.maxHealth,wounds:c.wounds})),...game.npcs.map(n=>({id:n.id,name:n.name,kind:"npc" as const,wounds:n.wounds})),...game.monsters.map(n=>({id:n.id,name:n.name,kind:"hostile" as const,health:n.health,maxHealth:n.maxHealth,wounds:n.wounds}))];
  const linkedKey=JSON.stringify(linkedEntities),linkedMapsKey=JSON.stringify(game.campaign?.maps??[]);
  useEffect(()=>{setGame(g=>{const c=normalizeCampaign(g.campaign),maps=syncLinkedTokens(c.maps,linkedEntities);return maps===c.maps?g:updateCampaign(g,old=>({...old,maps}));});},[linkedKey,linkedMapsKey]);

  // Record attendance throughout an active campaign session, including mid-session joins.
  const playing = normalizeCampaign(game.campaign).sessions.find(s => s.phase === "active");
  const attending = characters.map(c => c.name || "Unnamed character").sort();
  const attendanceKey = JSON.stringify(attending);
  useEffect(() => {
    if (!playing || attending.every(name => playing.attendees.includes(name))) return;
    setGame(g => updateCampaign(g, c => ({...c,sessions:replaceRecord(c.sessions, playing.id, s => s.phase === "active" ? {...s,attendees:[...new Set([...s.attendees,...attending])]} : s)})));
  }, [playing?.id, attendanceKey]);
  const commonContext: Log & RevealedElements = { log, revealedElements };

  const leftPart = (
    <DmSessionRouting
      gameId={gameId}
      mapSignal={mapSignal}
      sendMapSignal={sendMapSignal}
      game={game}
      setGame={setGameAndUpdate}
      characters={characters}
      setCharacter={updateConnectedCharacter}
      sessionCode={sessionCode}
      connectionStatus={status}
      connectionDetail={detail}
      retryConnection={retryConnection}
      onHome={onHome}
      connections={connections}
      setSession={setSession}
      blockPlayer={blockPlayer}
      releaseRegistration={releaseRegistration}
      mode={mode}
      setMode={setMode}
      log={log}
    />
  );

  const rightPart = (
    <MessagePanel
      messages={messages}
      authorId={"warden"}
      contextType="warden"
      commonContext={commonContext}
      wardenContext={{ setMode }}
      onSendChat={(content, privateNote) => log({type: "SimpleMessage", props: {content, category: privateNote ? "chat" : "announcement"}, wardenOnly: privateNote})}
    />
  );

  return <MobileLayout leftPart={leftPart} rightPart={rightPart} />;
}
