import { MessagePanel } from "Messages/MessagePanel";
import { Character, CustomEntry, Game, RevealedElement } from "Rules/types";
import { DataConnection, Peer } from "peerjs";
import { useEffect, useRef, useState } from "react";
import {
  AnyMessage,
  ConnectionMetadata,
  GameMessage,
  Log,
  RevealedElements,
  StampedMessage,
  SyncMessage,
} from "Messages/types";
import { getDebouncer } from "helpers";
import { Modes, ReadWriteGame } from "./types";
import { DmSessionRouting } from "./DmSessionRouting";
import { WardenView } from "Root/routes";
import { MobileLayout } from "UI/MobileLayout";
import { stamp } from "Services/messageServices";

interface Props extends ReadWriteGame {
  view: WardenView;
  onViewChange(view: WardenView): void;
  onHome(): void;
}
const wardenModes: Record<WardenView, Modes["mode"]> = { crew: "DmSheet", tables: "DmTables", roll: "DmRoll", timers: "DmTimers", connections: "DmConnections", library: "DmLibrary", ships: "DmShips" };
const routeMode = (view: WardenView): Modes => ({ mode: wardenModes[view] } as Modes);

type ConnectionState = "opened" | "closed" | "error";

const MAX_MESSAGE_NBR = 500;

interface ConnectionInfo {
  id: string;
  character: Character | null;
  state: ConnectionState;
}

const gameSyncDebouncer = getDebouncer(500);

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
  ];
}

function rotateArray<T>(arr: T[], limit: number): T[] {
  return arr.slice(Math.max(arr.length - limit, 0));
}

function useDmConnection(
  messages: StampedMessage[],
  revealedElements: RevealedElement[],
  storeMessage: (m: StampedMessage) => void
) {
  const [sessionCode, setSessionCode] = useState("");
  const [connectionsState, setConnectionsState] = useState<
    Record<string, ConnectionInfo>
  >({});
  const connectionsStateRef = useRef(connectionsState);
  connectionsStateRef.current = connectionsState;
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const revealedElementsRef = useRef(revealedElements);
  revealedElementsRef.current = revealedElements;
  const debounceRef = useRef(false);
  const peerRef = useRef<Peer | null>(null);
  const playerConnectionsRef = useRef<Record<string, DataConnection>>({});
  const [transientMessages, setTransientMessages] =
    useState<StampedMessage[]>(messages);

  function initialize() {
    if (debounceRef.current) {
      return;
    }
    debounceRef.current = true;
    const peer = new Peer();
    peerRef.current = peer;
    playerConnectionsRef.current = {};
    setConnectionsState({});

    peer.on("open", function (id) {
      console.log("peer connected with id: " + id);
      setSessionCode(id);
    });

    peer.on("connection", function (c) {
      console.log("Peer connected");
      ready(c);
    });
    peer.on("disconnected", function () {
      console.log("Connection lost. Please reconnect");
    });
    peer.on("close", function () {
      console.log("Peer destroyed");
      playerConnectionsRef.current = {};
      setConnectionsState({});
    });
    peer.on("error", function (err) {
      console.log(err);
    });
    function ready(conn: DataConnection) {
      const metadata: ConnectionMetadata = conn.metadata;
      playerConnectionsRef.current[metadata.browserId] = conn;
      setConnectionsState((cs) => ({
        ...cs,
        [metadata.browserId]: {
          character: null,
          id: metadata.browserId,
          state: "opened",
        },
      }));

      conn.on("data", function (data) {
        console.debug("Data received", data);
        const typeData = data as AnyMessage;
        if (typeData.type === "UpdateChar") {
          const newChar = typeData.props.character;
          setConnectionsState((cs) => ({
            ...cs,
            [metadata.browserId]: {
              character: newChar,
              id: metadata.browserId,
              state: "opened",
            },
          }));
          return;
        }
        if (typeData.type === "MessageHistoryRequest") {
          const response: SyncMessage = {
            type: "MessageHistoryResponse",
            props: {
              messages: messagesRef.current.filter((m) => !m.wardenOnly),
            },
          };
          conn.send(response);
          return;
        }
        if (typeData.type === "MessageHistoryResponse") {
          return;
        }
        if (typeData.type === "RevealedElementsRequest") {
          const response: SyncMessage = {
            type: "RevealedElementsResponse",
            props: { revealedElements: revealedElementsRef.current },
          };
          conn.send(response);
          return;
        }
        if (typeData.type === "RevealedElementsResponse") {
          return;
        }
        sendAll(typeData);
      });

      conn.on("close", function () {
        console.log("Connection destroyed");
        delete playerConnectionsRef.current[metadata.browserId];
        setConnectionsState((cs) => ({
          ...cs,
          [metadata.browserId]: {
            character: null,
            id: metadata.browserId,
            state: "closed",
          },
        }));
      });

      conn.on("error", (e) => {
        console.error("connexion error", e);
        setConnectionsState((cs) => ({
          ...cs,
          [metadata.browserId]: {
            ...cs[metadata.browserId],
            state: "error",
          },
        }));
      });
    }
  }

  function sendAll(stamped: StampedMessage) {
    if (!stamped.transient) {
      storeMessage(stamped);
    }
    setTransientMessages((tms) =>
      rotateArray([...tms, stamped], MAX_MESSAGE_NBR)
    );
    if (playerConnectionsRef.current && !stamped.wardenOnly) {
      Object.values(playerConnectionsRef.current).forEach((c) => {
        c.send(stamped);
      });
    }
  }

  function log(m: GameMessage) {
    const stamped = stamp({ id: "warden", name: "warden" }, m);
    sendAll(stamped);
  }

  function updateConnectedCharacter(characterId: string, setter: (character: Character) => Character): boolean {
    const match = Object.entries(connectionsStateRef.current).find(([, info]) => info.state === "opened" && info.character?.id === characterId);
    if (!match) return false;
    const [browserId, info] = match;
    const connection = playerConnectionsRef.current[browserId];
    if (!connection || !info.character) return false;
    const nextCharacter = setter(info.character);
    const update: SyncMessage = { type: "UpdateChar", props: { character: nextCharacter } };
    try {
      connection.send(update);
      setConnectionsState((current) => ({ ...current, [browserId]: { ...current[browserId], character: nextCharacter } }));
      return true;
    } catch (error) {
      console.error("Could not update connected character", error);
      return false;
    }
  }

  function updateRevealedElements(c: Game) {
    const response: SyncMessage = {
      type: "RevealedElementsResponse",
      props: { revealedElements: getAllRevealedElements(c) },
    };
    if (playerConnectionsRef.current) {
      Object.values(playerConnectionsRef.current).forEach((c) => {
        c.send(response);
      });
    }
  }

  useEffect(() => {
    initialize();
    return () => {
      Object.values(playerConnectionsRef.current).forEach((connection) => connection.close());
      playerConnectionsRef.current = {};
      debounceRef.current = false;
      peerRef.current?.destroy();
      peerRef.current = null;
    };
  }, []);

  return {
    sessionCode,
    connections: Object.values(connectionsState),
    log,
    updateRevealedElements,
    updateConnectedCharacter,
    messages: transientMessages,
  };
}

export function DmSession({ game, setGame, view, onViewChange, onHome }: Props) {
  const revealedElements: RevealedElement[] = getAllRevealedElements(game);
  const { sessionCode, connections, log, messages, updateRevealedElements, updateConnectedCharacter } =
    useDmConnection(game.messages, revealedElements, (m) => {
      setGame((g) => ({
        ...g,
        messages: rotateArray([...g.messages, m], MAX_MESSAGE_NBR),
      }));
    });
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

  function setGameAndUpdate(setter: (c: Game) => Game) {
    function newSetter(c: Game): Game {
      const newGame = setter(c);
      gameSyncDebouncer(() => updateRevealedElements(newGame));
      return newGame;
    }
    setGame(newSetter);
  }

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

  const commonContext: Log & RevealedElements = { log, revealedElements };

  const leftPart = (
    <DmSessionRouting
      game={game}
      setGame={setGameAndUpdate}
      characters={characters}
      setCharacter={updateConnectedCharacter}
      sessionCode={sessionCode}
      onHome={onHome}
      connections={connections}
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
    />
  );

  return <MobileLayout leftPart={leftPart} rightPart={rightPart} />;
}
