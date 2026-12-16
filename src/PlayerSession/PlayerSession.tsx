import { CharacterSheet } from "CharacterSheet";
import { Modes, ReadWriteCharacter, SetMode } from "CharacterSheet/types";
import { useBrowserId } from "helpers";
import { MessagePanel } from "Messages/MessagePanel";
import {
  AnyMessage,
  GameMessage,
  Log,
  RevealedElements,
  StampedMessage,
  SyncMessage,
} from "Messages/types";
import Peer, { DataConnection } from "peerjs";
import { useEffect, useRef, useState } from "react";
import { Character, RevealedElement } from "Rules/types";
import { stamp, useLog } from "Services/messageServices";
import { PlayerView } from "Root/routes";
import { MobileLayout } from "UI/MobileLayout";

type ConnectionStatus =
  | "connecting"
  | "connected"
  | "error"
  | "disconnected"
  | "offline";

function usePlayerConnection(sessionCode: string, character: Character, onCharacterUpdate: (character: Character) => void) {
  const browserId = useBrowserId();
  const [messages, setMessages] = useState<StampedMessage[]>([]);
  const [revealedElements, setRevealedElements] = useState<RevealedElement[]>([]);
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>("connecting");
  const peerRef = useRef<Peer | null>(null);
  const connRef = useRef<DataConnection | null>(null);
  const stub = useLog(character.name, character.id);
  const latestCharacter = useRef(character);
  latestCharacter.current = character;
  const latestCharacterUpdate = useRef(onCharacterUpdate);
  latestCharacterUpdate.current = onCharacterUpdate;

  function initialize() {
    // Create own peer object with connection to shared PeerJS server
    let peer = new Peer();

    peerRef.current = peer;

    peer.on("open", function (id) {
      if (peerRef.current !== peer) return;
      console.log("peer connected with id: " + id);
      join(sessionCode);
    });
    peer.on("connection", function (c) {
      // Disallow incoming connections
      c.on("open", function () {
        c.send("Sender does not accept incoming connections");
        setTimeout(function () {
          c.close();
        }, 500);
      });
    });
    peer.on("disconnected", function () {
      if (peerRef.current !== peer) return;
      console.log("Connection lost. Please reconnect");
      setConnectionStatus("disconnected");
      peer.reconnect();
    });
    peer.on("close", function () {
      if (peerRef.current !== peer) return;
      peerRef.current = null;
      setConnectionStatus("disconnected");
      console.log("Peer destroyed. Please refresh");
    });
    peer.on("error", function (err) {
      if (peerRef.current !== peer) return;
      setConnectionStatus("error");
      console.log(err);
    });
  }

  function join(serverId: string) {
    // Close old connection
    if (connRef.current) {
      console.log("closing previous connection");
      setConnectionStatus("disconnected");
      connRef.current.close();
    }

    // Create connection to destination peer specified in the input field
    let conn = peerRef.current!.connect(serverId, {
      reliable: true,
      metadata: { browserId },
    });
    connRef.current = conn;

    conn.on("open", function () {
      if (connRef.current !== conn) return;
      console.log("Connected to: " + conn.peer);

      log({
        type: "SimpleMessage",
        props: { content: `${latestCharacter.current.name} joined the session` },
        transient: true,
      });

      setConnectionStatus("connected");
      syncLog({ type: "UpdateChar", props: { character: latestCharacter.current } });
      syncLog({ type: "MessageHistoryRequest", props: {} });
      syncLog({ type: "RevealedElementsRequest", props: {} });
    });
    // Handle incoming data (messages only since this is the signal sender)
    conn.on("data", function (data) {
      if (connRef.current !== conn) return;
      console.debug("data received", data);
      const typeData = data as AnyMessage;
      if (typeData.type === "UpdateChar") {
        latestCharacterUpdate.current(typeData.props.character);
        return;
      }
      if (typeData.type === "MessageHistoryRequest") {
        return;
      }
      if (typeData.type === "MessageHistoryResponse") {
        setMessages(typeData.props.messages);
        return;
      }
      if (typeData.type === "RevealedElementsRequest") {
        return;
      }
      if (typeData.type === "RevealedElementsResponse") {
        setRevealedElements(typeData.props.revealedElements);
        return;
      }
      setMessages((m) => [...m, typeData]);
    });
    conn.on("close", function () {
      if (connRef.current !== conn) return;
      console.log("Connection closed");
      setConnectionStatus("disconnected");
      connRef.current = null;
    });
    conn.on("error", (e) => {
      if (connRef.current !== conn) return;
      setConnectionStatus("error");
      console.error("connexion error", e);
    });
  }

  function log(m: GameMessage) {
    if (connRef.current?.open) {
      connRef.current.send(stamp(latestCharacter.current, m));
    }
  }

  function syncLog(m: SyncMessage) {
    if (connRef.current?.open) {
      connRef.current.send(m);
    }
  }

  useEffect(() => {
    if (!sessionCode) {
      setConnectionStatus("offline");
      return;
    }
    initialize();
    return () => {
      const connection = connRef.current;
      const peer = peerRef.current;
      connRef.current = null;
      peerRef.current = null;
      connection?.close();
      peer?.destroy();
    };
  }, []);

  useEffect(() => {
    syncLog({ type: "UpdateChar", props: { character } });
  }, [character]);

  return !!sessionCode
    ? { log, messages, connectionStatus, revealedElements }
    : { log: stub.log, messages: stub.messages, connectionStatus, revealedElements };
}

interface Props extends ReadWriteCharacter {
  sessionCode: string;
  view: PlayerView;
  onViewChange(view: PlayerView): void;
  onHome(): void;
}

export function PlayerSession({ character, setCharacter, sessionCode, view, onViewChange, onHome }: Props) {
  const { log, messages, connectionStatus, revealedElements } = usePlayerConnection(
    sessionCode,
    character,
    (updatedCharacter) => setCharacter(() => updatedCharacter)
  );

  function wrappedSetCharacter(setter: (c: Character) => Character): void {
    function wrappedSetter(oldChar: Character): Character {
      const newChar = setter(oldChar);
      if (newChar.stress > 20 && newChar.stress > oldChar.stress) {
        log({ type: "SimpleMessage", props: { content: "Max stress exceeded! Please reduce stress level to 20. The most relevant stat or save is reduced by the same amount of points." } })
      }
      return newChar;
    }
    setCharacter(wrappedSetter);
  }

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

  const commonContext: Log & RevealedElements = { log, revealedElements };

  const leftPart = (
    <CharacterSheet
      character={character}
      setCharacter={wrappedSetCharacter}
      log={log}
      mode={mode}
      setMode={setMode}
      connectionStatus={connectionStatus}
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
    />
  );

  return <MobileLayout leftPart={leftPart} rightPart={rightPart} />;
}
