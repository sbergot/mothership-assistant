import { useEffect, useRef } from "react";
import { GameMessage, MessageContext } from "./types";
import { ShowMessage } from "./ShowMessage";
import { rollOutcome } from "./rollOutcome";

/** Results are scoped to one open action, not a second message history. */
export function RollResultPanel({ messages, context }: { messages: GameMessage[]; context: MessageContext }) {
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (messages.length) resultRef.current?.scrollIntoView?.({ block: "nearest", behavior: "auto" });
  }, [messages.length, messages[messages.length - 1]]);
  if (!messages.length) return null;
  return <div ref={resultRef} className="roll-popup-results" aria-live="polite" aria-label="Roll result">
    {messages.map((message, index) => {
      const outcome = rollOutcome(message);
      return <section className={`roll-popup-result roll-tone-${outcome.tone}`} key={index}>
        <div className="roll-popup-result-heading">
          <strong>{outcome.label}</strong>
          {outcome.value !== undefined && <span className="roll-popup-value">{outcome.value}{outcome.target !== undefined && <small> / {outcome.target}</small>}</span>}
        </div>
        <div className="roll-popup-detail">
          <ShowMessage message={message} context={context} />
        </div>
      </section>;
    })}
  </div>;
}
