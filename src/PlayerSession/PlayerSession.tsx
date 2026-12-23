import {CatalogContext} from "Content/registry";
import {parsePublicCatalog,type PublicEntry} from "Content/pack";
import {uuidv4} from "Services/storageServices";
import {validSignal,receivedSignal,type MapSignal,type MapSignalRequest} from "Maps/mapSignals";
import {parsePublicJournal,type PublicJournalEntry} from "Journal/journalState";
import { parsePublicMaps, type PublicMap, type MapMove } from "Maps/mapState";
import { CharacterSheet } from "CharacterSheet";
import { Modes, ReadWriteCharacter, SetMode } from "CharacterSheet/types";
import { MessagePanel } from "Messages/MessagePanel";
import { AnyMessage, GameMessage, Log, RevealedElements, StampedMessage, SyncMessage } from "Messages/types";
import { DataConnection } from "peerjs";
import { useEffect, useRef, useState } from "react";
import { Character, RevealedElement } from "Rules/types";
import { stamp } from "Services/messageServices";
import { PlayerView } from "Root/routes";
import { MobileLayout } from "UI/MobileLayout";
import { outboxKey, readOutbox, saveOutbox } from "Services/sessionState";
import {applyCharacterDelta,characterDelta,validSessionCharacter} from "Services/characterSync";
import { SESSION_PROTOCOL_VERSION, isStampedMessage, mergeSessionMessages, messageIdentity, normalizeSessionCode, readBrowserId, sendSessionMessage, SessionStatus, startPeerLifecycle } from "Services/sessionTransport";

function usePlayerConnection(sessionCode: string, character: Character, onCharacterUpdate: (character: Character) => void) {
  const [browserId] = useState(readBrowserId);
  const queueKey = outboxKey(sessionCode, character.id);
  const [initialQueue] = useState(() => sessionCode ? readOutbox(localStorage, queueKey) : new Map<string, StampedMessage>());
  const [messages, setMessages] = useState<StampedMessage[]>(() => [...initialQueue.values()]);
  const [catalog,setCatalog]=useState<PublicEntry[]>([]);
  const [sharedJournal,setSharedJournal]=useState<PublicJournalEntry[]>([]);
  const [mapSignal,setMapSignal]=useState<MapSignal|null>(null);
  const [mapMoveResult,setMapMoveResult]=useState<{accepted:boolean;id:string}|null>(null);
  const [sharedMaps,setSharedMaps]=useState<PublicMap[]>([]);
  const [revealedElements, setRevealedElements] = useState<RevealedElement[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<SessionStatus>(sessionCode ? "connecting" : "offline");
  const [connectionDetail, setConnectionDetail] = useState("");
  const [pendingCount, setPendingCount] = useState(initialQueue.size);
  const [queueWarning, setQueueWarning] = useState("");
  const connRef = useRef<DataConnection | null>(null);
  const lifecycleRef = useRef<ReturnType<typeof startPeerLifecycle> | null>(null);
  const pendingRef = useRef(initialQueue);
  const readyRef = useRef(false);
  const protocolRef=useRef(0);
  const syncedCharacter=useRef<Character>(character);
  const sequenceRef=useRef(0);
  const pendingPatches=useRef(new Map<number,Partial<Character>>());
  const latestCharacter = useRef(character);
  latestCharacter.current = character;
  const latestCharacterUpdate = useRef(onCharacterUpdate);
  latestCharacterUpdate.current = onCharacterUpdate;

  function savePending() {
    setPendingCount(pendingRef.current.size);
    if (sessionCode) setQueueWarning(saveOutbox(localStorage, queueKey, pendingRef.current) ? "" : "Browser storage is unavailable or full. Pending messages are not safely saved; keep this page open until they are delivered.");
  }
  function acceptMessages(received: StampedMessage[]) {
    for (const message of received) if(message.authorId===latestCharacter.current.id)pendingRef.current.delete(messageIdentity(message));
    savePending();
    setMessages((current) => mergeSessionMessages(current, received));
  }

  function flushPending() {
    if (!readyRef.current) return;
    for (const message of pendingRef.current.values()) {
      if (!sendSessionMessage(connRef.current, message)) {
        lifecycleRef.current?.lost("Could not send session message; reconnecting…");
        break;
      }
    }
  }

  function log(message: GameMessage) {
    const stamped = stamp(latestCharacter.current, message);
    // Locally generated rolls must be visible immediately, even while offline.
    setMessages((current) => mergeSessionMessages(current, [stamped]));
    if (!sessionCode) return;
    const pending = pendingRef.current;
    pending.set(messageIdentity(stamped), stamped);
    savePending();
    if (readyRef.current && !sendSessionMessage(connRef.current, stamped)) lifecycleRef.current?.lost("Message delivery interrupted; reconnecting…");
  }

  useEffect(() => {
    setMapSignal(null);setMapMoveResult(null);setSharedMaps([]);setSharedJournal([]);setRevealedElements([]);setCatalog([]);
    if (!sessionCode) { setConnectionStatus("offline"); return; }
    let lastHeard = Date.now();
    let heartbeatSupported = false;
    let fallbackTimer:ReturnType<typeof setTimeout>|undefined;
    const lifecycle = startPeerLifecycle(undefined, {
      onStatus(status, detail) { setConnectionStatus(status); setConnectionDetail(detail); },
      onReset() {
        readyRef.current = false;
        protocolRef.current=0;pendingPatches.current.clear();
        heartbeatSupported = false;
        clearTimeout(fallbackTimer);
        setMapSignal(null);setMapMoveResult(null);setSharedMaps([]);setSharedJournal([]);setRevealedElements([]);setCatalog([]);
        connRef.current = null;
      },
      onOpen(peer, ready) {
        const conn = peer.connect(normalizeSessionCode(sessionCode), { reliable: true, metadata: { browserId, characterId: latestCharacter.current.id,protocolVersion:SESSION_PROTOCOL_VERSION } });
        if (!conn) { lifecycle.lost("Could not open Warden connection."); return; }
        connRef.current = conn;
        const isCurrent = () => connRef.current === conn && !peer.destroyed;
        const send = (message: SyncMessage) => sendSessionMessage(conn, message);
        conn.on("open", () => {
          if (!isCurrent()) return;
          lastHeard = Date.now();
          syncedCharacter.current=latestCharacter.current;
          if(!send({ type: "UpdateChar", props: { character: {...latestCharacter.current,personalNotes:""} } })){lifecycle.lost("Character registration failed.");return;}
          // v4 host pushes the initial snapshot immediately. Fallback for v3 peers.
          fallbackTimer=setTimeout(()=>{
            if(!isCurrent()||readyRef.current)return;
            send({type:"MessageHistoryRequest",props:{}});
            send({type:"RevealedElementsRequest",props:{}});
            send({type:"CampaignMapsRequest",props:{}});
            send({type:"CampaignJournalRequest",props:{}});
          },1500);
        });
        conn.on("data", (data) => {
          if (!isCurrent() || !data || typeof data !== "object") return;
          const message = data as AnyMessage;
          lastHeard = Date.now();
          if (message.type === "SessionRejected") {
            lifecycle.pause(typeof message.props?.reason === "string" ? message.props.reason : "The Warden refused the connection.");
          } else if (message.type === "SessionMessageAck") {
            if (typeof message.props?.messageId === "string" && pendingRef.current.delete(message.props.messageId)) savePending();
          } else if (message.type === "UpdateChar") {
            if (validSessionCharacter(message.props?.character)&&message.props.character.id === latestCharacter.current.id) {
              const next={...message.props.character,personalNotes:latestCharacter.current.personalNotes};
              syncedCharacter.current=next;
              latestCharacter.current = next;
              latestCharacterUpdate.current(next);
            }
          } else if(message.type==="CharacterPatch"){
            if(message.props?.characterId!==latestCharacter.current.id)return;
            const unsent=characterDelta(syncedCharacter.current,latestCharacter.current);
            if(typeof message.props.sequence==="number")pendingPatches.current.delete(message.props.sequence);
            // Reapply newer optimistic edits until the Warden confirms them.
            let baseline=applyCharacterDelta(syncedCharacter.current,message.props.changes);
            for(const patch of pendingPatches.current.values())baseline=applyCharacterDelta(baseline,patch);
            syncedCharacter.current=baseline;
            const next={...applyCharacterDelta(baseline,unsent),personalNotes:latestCharacter.current.personalNotes};
            latestCharacter.current=next;latestCharacterUpdate.current(next);
          } else if (message.type === "MessageHistoryResponse") {
            if (!Array.isArray(message.props?.messages)) return;
            protocolRef.current=message.props.sessionVersion??0;
            heartbeatSupported = protocolRef.current >= 2;
            acceptMessages(message.props.messages.filter(isStampedMessage));
            if (!readyRef.current) {
              clearTimeout(fallbackTimer);
              readyRef.current = true;
              ready();
              syncCharacter(latestCharacter.current);
              // Stamp at the point of confirmation so a retry never claims a join before acknowledgment.
              sendSessionMessage(conn, stamp(latestCharacter.current, { type: "SimpleMessage", props: { content: `${latestCharacter.current.name} joined the session` }, transient: true }));
              flushPending();
            }
          } else if(message.type==="ContentCatalogResponse"){
            setCatalog(parsePublicCatalog(message.props?.entries));
          } else if (message.type === "CampaignJournalResponse") {
            setSharedJournal(parsePublicJournal(message.props?.entries));
          } else if (message.type === "CampaignMapSignal") {
            if(validSignal(message.props))setMapSignal(receivedSignal(message.props,uuidv4()));
          } else if (message.type === "CampaignMapMoveResult") {
            if(typeof message.props?.accepted==="boolean")setMapMoveResult({accepted:message.props.accepted,id:uuidv4()});
          } else if (message.type === "CampaignMapsResponse") {
            setSharedMaps(parsePublicMaps(message.props?.maps));
          } else if (message.type === "RevealedElementsResponse") {
            if (Array.isArray(message.props?.revealedElements)) setRevealedElements(message.props.revealedElements);
          } else if (isStampedMessage(message)) {
            acceptMessages([message]);
          }
        });
        conn.on("close", () => { if (isCurrent()) lifecycle.lost("Warden connection closed. Reconnecting…"); });
        conn.on("error", () => { if (isCurrent()) lifecycle.lost("Data connection interrupted. Reconnecting…"); });
        conn.on("iceStateChanged", (state) => {
          if (isCurrent() && (state === "failed" || state === "closed")) lifecycle.lost("WebRTC connection lost. Reconnecting…");
        });
      },
    });
    lifecycleRef.current = lifecycle;
    const heartbeat = setInterval(() => {
      if (!readyRef.current || !heartbeatSupported) return;
      if (Date.now() - lastHeard > 120000) lifecycle.lost("Warden stopped responding. Reconnecting…");
      else if (!sendSessionMessage(connRef.current, { type: "SessionPing", props: {} })) lifecycle.lost("Warden connection lost. Reconnecting…");
      else if (pendingRef.current.size) flushPending();
    }, 10000);
    const onOnline = () => { if (!lifecycle.isPaused()&&!lifecycle.isConnected()) lifecycle.retry(); };
    window.addEventListener("online", onOnline);
    const onVisible=()=>{if(document.visibilityState==="visible"&&readyRef.current){lastHeard=Date.now();if(!sendSessionMessage(connRef.current,{type:"SessionPing",props:{}}))lifecycle.lost("Checking connection after tab resumed…");}};
    document.addEventListener("visibilitychange",onVisible);
    return () => {
      clearInterval(heartbeat);clearTimeout(fallbackTimer);
      document.removeEventListener("visibilitychange",onVisible);
      window.removeEventListener("online", onOnline);
      readyRef.current = false;pendingPatches.current.clear();
      connRef.current = null;
      lifecycleRef.current = null;
      lifecycle.stop();
    };
  }, [sessionCode, browserId]);

  function syncCharacter(next:Character){
    if(!readyRef.current)return;
    const changes=characterDelta(syncedCharacter.current,next);
    if(!Object.keys(changes).length)return;
    const sequence=++sequenceRef.current;
    const modern=protocolRef.current>=4;
    if(modern&&pendingPatches.current.size>=256){lifecycleRef.current?.lost("Character confirmations delayed; reconnecting…");return;}
    const message:SyncMessage=modern?{type:"CharacterPatch",props:{characterId:next.id,changes,sequence}}:{type:"UpdateChar",props:{character:{...next,personalNotes:""}}};
    if(sendSessionMessage(connRef.current,message)){if(modern)pendingPatches.current.set(sequence,changes);syncedCharacter.current=next;}
    else lifecycleRef.current?.lost("Character sync interrupted. Reconnecting…");
  }
  useEffect(()=>syncCharacter(character),[character]);

  function requestMapMove(move:MapMove){if(readyRef.current&&!sendSessionMessage(connRef.current,{type:"CampaignMapMove",props:move}))lifecycleRef.current?.lost("Map connection interrupted. Reconnecting…");}
  function sendMapSignal(request:MapSignalRequest){if(readyRef.current)sendSessionMessage(connRef.current,{type:"CampaignMapPingRequest",props:{...request,focus:false}});}
  return { catalog,mapSignal,sendMapSignal,sharedMaps,sharedJournal,mapMoveResult,requestMapMove,log, messages, connectionStatus, connectionDetail, pendingCount, queueWarning, revealedElements, retryConnection: () => lifecycleRef.current?.retry() };
}

interface Props extends ReadWriteCharacter {
  sessionCode: string;
  view: PlayerView;
  onViewChange(view: PlayerView): void;
  onHome(): void;
  onSessionChange(code: string): void;
}

export function PlayerSession({ character, setCharacter, sessionCode, view, onViewChange, onHome, onSessionChange }: Props) {
  const { catalog,mapSignal,sendMapSignal,sharedMaps,sharedJournal,mapMoveResult,requestMapMove,log, messages, connectionStatus, connectionDetail, pendingCount, queueWarning, revealedElements, retryConnection } = usePlayerConnection(
    sessionCode,
    character,
    (updatedCharacter) => setCharacter(() => updatedCharacter)
  );

  const previousStress = useRef(character.stress);
  useEffect(() => {
    const previous = previousStress.current;
    previousStress.current = character.stress;
    if (character.stress > 20 && character.stress > previous) log({ type: "SimpleMessage", props: { content: "Max stress exceeded! Please reduce stress level to 20. The most relevant stat or save is reduced by the same amount of points." } });
  }, [character.stress]);
  const wrappedSetCharacter = setCharacter;

  const [mode, setMode] = useState<Modes>({ mode: "CharacterSheet" });
  useEffect(() => {
    const closeAction = () => setMode({ mode: "CharacterSheet" });
    window.addEventListener("popstate", closeAction);
    return () => window.removeEventListener("popstate", closeAction);
  }, []);
  const playerContext: ReadWriteCharacter & SetMode = {
    character,
    setCharacter: wrappedSetCharacter,
    setMode,
  };

  function chatLog(message: GameMessage) {
    log(message);
    setMode((current) => ({ mode: "RollResults", messages: current.mode === "RollResults" ? [...current.messages, message] : [message] }));
  }
  const commonContext: Log & RevealedElements = { log: chatLog, revealedElements };

  const leftPart = (
    <CharacterSheet
      character={character}
      setCharacter={wrappedSetCharacter}
      log={log}
      mode={mode}
      setMode={setMode}
      connectionStatus={connectionStatus}
      connectionDetail={connectionDetail}
      pendingCount={pendingCount}
      queueWarning={queueWarning}
      revealedElements={revealedElements}
      mapSignal={mapSignal}
      sendMapSignal={sendMapSignal}
      sharedMaps={sharedMaps}
      mapMoveResult={mapMoveResult}
      sharedJournal={sharedJournal}
      requestMapMove={requestMapMove}
      retryConnection={retryConnection}
      onSessionChange={onSessionChange}
      sessionCode={sessionCode}
      view={view}
      onViewChange={onViewChange}
      onHome={onHome}
    />
  );

  const rightPart = (
    <MessagePanel
      messages={messages}
      authorId={character.id}
      contextType="player"
      commonContext={commonContext}
      playerContext={playerContext}
      onSendChat={(content) => log({ type: "SimpleMessage", props: { content, category: "chat" } })}
    />
  );

  return <CatalogContext.Provider value={sessionCode?catalog:null}><MobileLayout leftPart={leftPart} rightPart={rightPart} /></CatalogContext.Provider>;
}
