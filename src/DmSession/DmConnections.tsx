import { useState } from "react";
import { Block, Button, Title } from "UI/Atoms";
import { CopyIcon } from "UI/Icons";
import { SessionStatus } from "Services/sessionTransport";
import type { ConnectionInfo } from "./DmSession";

export function DmConnections({ sessionCode, connections, status, detail, retry }: {
  sessionCode: string; connections: ConnectionInfo[]; status: SessionStatus; detail: string; retry(): void;
}) {
  const active = connections.filter((connection) => connection.state === "opened");
  const [copyStatus, setCopyStatus] = useState("");
  const ready = status === "connected";
  async function copyCode() {
    try { await navigator.clipboard.writeText(sessionCode); setCopyStatus("Session code copied."); }
    catch { setCopyStatus("Select and copy the code manually."); }
  }
  return (
    <div className="flex flex-col gap-3">
      <Title>Session connections</Title>
      <Block variant="light">
        <div className="connection-status-line" role="status">
          <span className={`connection-status-indicator ${ready ? "is-ready" : "is-waiting"}`} />
          <strong>{ready ? "Ready to host" : status === "connecting" ? "Connecting" : "Connection interrupted"}</strong>
        </div>
        <p className="my-2 text-sm">{detail || "Starting Warden signaling…"}</p>
        <label className="text-sm font-bold normal-case tracking-normal" htmlFor="warden-session-code">Session code</label>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <input id="warden-session-code" readOnly value={sessionCode} className="input min-w-0 flex-1 text-sm font-bold" onFocus={(event) => event.target.select()} />
          <Button dark disabled={!ready} onClick={copyCode}><CopyIcon /> Copy</Button>
        </div>
        {copyStatus && <p role="status" className="mt-1 text-sm">{copyStatus}</p>}
        <p className="mt-2 text-sm text-mother-4">Players can join from the main menu or their character's Online tab. The code stays the same when you refresh or reopen this game. Keep this Warden page open; players reconnect automatically after interruptions.</p>
        {!ready && <div className="mt-3"><Button dark onClick={retry}>Retry connection</Button></div>}
      </Block>
      <Block variant="light">
        <div className="mb-2 flex items-center justify-between gap-2">
          <strong>Players</strong>
          <div className="text-sm text-mother-4">{active.length} connected · {connections.length} known</div>
        </div>
        {connections.length === 0 ? <p className="py-4 text-center text-sm text-mother-4">No players connected yet. Share the session code when the host is ready.</p> :
          <div className="flex flex-col gap-2">{connections.map((connection) => (
            <div key={connection.id} className="flex items-center justify-between gap-3 rounded-md border border-mother-3 bg-white px-3 py-2">
              <div className="min-w-0">
                <div className="truncate font-semibold">{connection.character?.name || "Awaiting character sync"}</div>
                {connection.character && <div className="text-sm text-mother-4">{connection.character.characterClass} · HP {connection.character.health}/{connection.character.maxHealth}</div>}
              </div>
              <span className={`connection-player-badge ${connection.state === "opened" ? "is-ready" : ""}`}>{connection.state === "opened" ? "Connected" : connection.state === "connecting" ? "Syncing" : connection.state === "error" ? "Error" : "Disconnected"}</span>
            </div>
          ))}</div>}
      </Block>
    </div>
  );
}
