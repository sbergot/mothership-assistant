import { GameMessage, StampedMessage } from "Messages/types";
import { useState } from "react";
import { uuidv4 } from "./storageServices";

function getNow(): string {
  const now = new Date();
  return now.toISOString();
}

export function stamp(
  character: { id: string; name: string },
  m: GameMessage
): StampedMessage {
  return {
    ...m,
    author: character.name,
    authorId: character.id,
    time: getNow(),
    messageId: uuidv4(),
  };
}

export function useLog(author: string, authorId: string) {
  const [messages, setMessages] = useState<StampedMessage[]>([]);

  function log(m: GameMessage) {
    setMessages((ms) => [...ms, stamp({ id: authorId, name: author }, m)]);
  }

  return { messages, log };
}
