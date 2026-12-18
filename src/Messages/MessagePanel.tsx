import { useEffect, useRef, useState } from "react";
import { Block, Button, RoundButton } from "UI/Atoms";
import { ShowMessage } from "./ShowMessage";
import {
  ContextType,
  Log,
  MessageContext,
  PlayerMessageContext,
  RevealedElements,
  StampedMessage,
  WardenMessageContext,
} from "./types";
import { ReadWriteCharacter, SetMode } from "CharacterSheet/types";
import { SetDmMode } from "DmSession/types";
import { ChatIcon, NewsIcon } from "UI/Icons";
import { RevealedElementDisplay } from "UI/Organisms/RevealedElementDisplay";

interface Props {
  messages: StampedMessage[];
  authorId: string;
  contextType: ContextType;
  commonContext: Log & RevealedElements;
  playerContext?: ReadWriteCharacter & SetMode;
  wardenContext?: SetDmMode;
  onSendChat?(content: string, privateNote?: boolean): void;
}

function showLocalTime(t: string): string {
  const date = new Date(t);
  return date.toLocaleString();
}

export function MessagePanel({
  messages,
  authorId,
  contextType,
  commonContext,
  playerContext,
  wardenContext,
  onSendChat,
}: Props) {
  const messagesEnd = useRef<HTMLDivElement | null>(null);
  const [clearTime, setClearTime] = useState<Date>(new Date(0));
  const [draft, setDraft] = useState("");
  const [privateNote, setPrivateNote] = useState(false);
  const [filter, setFilter] = useState("all");
  const [tab, setTab] = useState<"messages" | "data">("messages");

  useEffect(() => {
    if (messagesEnd.current) {
      messagesEnd.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "nearest",
      });
    }
  }, [messages]);

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="mb-0 flex shrink-0 justify-end gap-2">
        <RoundButton
          light={tab !== "data"}
          onClick={() => {
            setTab("data");
          }}
        >
          <NewsIcon />
        </RoundButton>
        <RoundButton
          light={tab !== "messages"}
          onClick={() => {
            setTab("messages");
          }}
        >
          <ChatIcon />
        </RoundButton>
      </div>
      {tab === "messages" && <div className="flex flex-wrap items-center justify-between gap-2"><label className="text-sm font-bold">Show <select className="input inline-block w-auto" aria-label="Filter session messages" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All activity</option><option value="rolls">Rolls & events</option><option value="chat">Chat & announcements</option>{contextType === "warden" && <option value="private">Private activity</option>}</select></label><button className="text-sm underline" onClick={() => setClearTime(new Date(0))}>Show history</button></div>}
      <div className="flex min-h-[18rem] max-h-[70vh] min-w-0 flex-col gap-2 overflow-y-auto rounded-2xl border-2 border-mother-5 bg-white p-4">
        {tab === "messages" && (
          <>
            {messages
              .filter((m) => new Date(m.time) > clearTime && (filter === "all" || (filter === "private" && m.wardenOnly) || (filter === "chat" && m.type === "SimpleMessage" && !!m.props.category) || (filter === "rolls" && !(m.type === "SimpleMessage" && m.props.category))))
              .map((m, i) => {
                const stamp = `${m.author} - ${showLocalTime(m.time)}`;
                const isOwnMessage = m.authorId === authorId;
                const context: MessageContext =
                  contextType === "player"
                    ? ({
                        type: "player",
                        isOwnMessage,
                        ...commonContext,
                        ...playerContext!,
                      } satisfies PlayerMessageContext)
                    : ({
                        type: "warden",
                        isOwnMessage,
                        ...commonContext,
                        ...wardenContext!,
                      } satisfies WardenMessageContext);
                return m.type === "SimpleMessage" ? (
                  <div key={i} className="text-sm">
                    <span className="text-mother-4">{stamp}{m.wardenOnly ? " · Private" : ""}</span> -{" "}
                    {m.props.content}
                  </div>
                ) : (
                  <Block key={i} variant="light">
                    <div>
                      <div className="text-sm text-mother-4">{stamp}</div>
                      <ShowMessage message={m} context={context} />
                    </div>
                  </Block>
                );
              })}
            <Button dark rounded onClick={() => setClearTime(new Date())}>
              Hide activity
            </Button>
          </>
        )}
        {tab === "data" &&
          commonContext.revealedElements.map((e) => (
            <RevealedElementDisplay elt={e} />
          ))}
        <div style={{ float: "left", clear: "both" }} ref={messagesEnd}></div>
      </div>
      {tab === "messages" && onSendChat && <form className="flex flex-col gap-2" onSubmit={e => { e.preventDefault(); const content = draft.trim(); if (content) { onSendChat(content, privateNote); setDraft(""); } }}>
        {contextType === "warden" && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={privateNote} onChange={e => setPrivateNote(e.target.checked)} /> Warden-only note</label>}
        <div className="flex items-center gap-2"><input className="input min-w-0 flex-1" aria-label="Chat message" placeholder={privateNote ? "Private note…" : "Message the session…"} maxLength={2000} value={draft} onChange={e => setDraft(e.target.value)} /><Button dark submit onClick={() => {}} disabled={!draft.trim()}>Send</Button></div>
      </form>}
    </div>
  );
}
