import { useState } from "react";
import { Block, Button, Title } from "UI/Atoms";
import { CopyIcon } from "UI/Icons";
import { transportLabel, SessionStatus } from "Services/sessionTransport";
import {localRelayAddresses,usingLocalRelay} from "Services/relayPeer";
import type { SessionSettings } from "Services/sessionState";
import type { ConnectionInfo } from "./DmSession";
import type { ReadWriteGame } from "./types";

export function DmConnections({ sessionCode, connections, status, detail, retry, game, setGame, setSession, blockPlayer, releaseRegistration }: ReadWriteGame & {
  sessionCode: string; connections: ConnectionInfo[]; status: SessionStatus; detail: string; retry(): void;
  setSession(update: (value: SessionSettings) => SessionSettings): void;
  blockPlayer(id: string, blocked: boolean): void;
  releaseRegistration(id:string):void;
}) {
  const active = connections.filter(c => c.state === "opened");
  const [copyStatus, setCopyStatus] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const ready = status === "connected";
  const locked = !!game.session?.locked;
  const localAddresses=localRelayAddresses();
  const loopback=["localhost","127.0.0.1","[::1]"].includes(window.location.hostname);
  const [inviteHost,setInviteHost]=useState("");
  const inviteUrl = new URL("/", window.location.origin);
  if(usingLocalRelay()&&loopback&&inviteHost&&localAddresses.includes(inviteHost))inviteUrl.hostname=inviteHost;
  inviteUrl.searchParams.set("session", sessionCode);
  async function copy(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setCopyStatus(label + " copied."); }
    catch { setCopyStatus("Select and copy the code or invite link manually."); }
  }
  const visible = connections.filter(c => {
    const name = c.character?.name || c.summary?.name || "";
    return name.toLowerCase().includes(search.toLowerCase()) && (filter === "all" || c.state === filter);
  });
  return (
    <div className="flex flex-col gap-3">
      <Title>Session management</Title>
      <Block variant="light">
        <div className="connection-status-line" role="status">
          <span className={`connection-status-indicator ${ready ? "is-ready" : "is-waiting"}`} />
          <strong>{ready ? "Ready to host" : status === "connecting" ? "Connecting" : "Connection interrupted"}</strong>
          <span className="ml-auto text-sm font-bold">{locked ? "Locked" : "Open to new players"}</span>
        </div>
        <p className="text-sm font-bold">{transportLabel()}</p><p className="my-2 text-sm">{detail || "Starting Warden signaling…"}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="min-w-0 text-sm font-bold">Session name<input className="input mt-1" value={game.title} onChange={e => setGame(g => ({...g, title: e.target.value}))} /></label>
          <label className="min-w-0 text-sm font-bold">Session description<textarea className="input mt-1 min-h-[3rem] resize-y" value={game.session?.description ?? ""} placeholder="Campaign, mission or table notes" onChange={e => { const description = e.target.value; setSession(s => ({...s, description})); }} /></label>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-mother-3 pt-3">
          <div className="min-w-0 flex-1"><strong className="text-sm">Session access</strong><p className="text-sm text-mother-4">{locked ? "Only previously registered, unblocked characters may join." : "Anyone with the code may request to join."}</p></div>
          <Button dark onClick={() => setSession(s => ({...s, locked: !s.locked}))}>{locked ? "Unlock session" : "Lock session"}</Button>
        </div>
        {(!ready||detail.startsWith("Signaling interrupted")) && <div className="mt-3"><Button dark onClick={retry}>Retry connection</Button></div>}
      </Block>
      <Block variant="light">
        <strong>Invite players</strong>
        <label className="mt-2 block text-sm font-bold" htmlFor="warden-session-code">Session code</label>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <input id="warden-session-code" readOnly value={sessionCode} className="input min-w-0 flex-1 text-sm font-bold" onFocus={e => e.target.select()} />
          <Button dark onClick={() => copy(sessionCode, "Session code")}><CopyIcon /> Copy code</Button>
        </div>
        {usingLocalRelay()&&loopback&&<label className="mt-2 block text-sm font-bold">Invite address<select className="input mt-1" value={inviteHost} onChange={e=>setInviteHost(e.target.value)}><option value="">Localhost (same machine only)</option>{localAddresses.map(address=><option key={address} value={address}>{address} (network interface)</option>)}</select></label>}
        {usingLocalRelay()&&loopback&&!inviteHost&&<p className="connection-notice mt-2">For other devices, select your reachable network interface or open the app using your host computer’s LAN address. Localhost is only for this computer.</p>}
        <label className="mt-2 block text-sm font-bold" htmlFor="warden-invite-link">Invite link</label>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <input id="warden-invite-link" readOnly value={inviteUrl.toString()} className="input min-w-0 flex-1 text-sm" onFocus={e => e.target.select()} />
          <Button dark onClick={() => copy(inviteUrl.toString(), "Invite link")}><CopyIcon /> Copy link</Button>
        </div>
        {copyStatus && <p role="status" className="mt-1 text-sm">{copyStatus}</p>}
        <p className="mt-2 text-sm text-mother-4">Share the invite with players. For LAN multiplayer use the host machine’s network address, not localhost. Keep the Warden page open; recognized players can reconnect automatically. Update all clients to v0.6.1. Lock the session after the crew joins to protect individual map visibility.</p>
      </Block>
      <Block variant="light">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <strong>Player roster</strong>
          <div className="text-sm text-mother-4">{active.length} connected · {connections.filter(c => !!c.summary).length} registered · {connections.filter(c => c.state === "blocked").length} removed</div>
        </div>
        <div className="mb-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <input aria-label="Search players" placeholder="Search players…" className="input" value={search} onChange={e => setSearch(e.target.value)} />
          <select aria-label="Filter players" className="input" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All players</option><option value="opened">Connected</option><option value="closed">Disconnected</option><option value="blocked">Removed</option><option value="connecting">Syncing</option><option value="error">Error</option></select>
        </div>
        {visible.length === 0 ? <p className="py-4 text-center text-sm text-mother-4">{connections.length ? "No players match your filter." : "No players registered yet. Share an invite to begin."}</p> :
          <div className="flex flex-col gap-2">{visible.map(connection => {
            const c = connection.character ?? connection.summary;
            const blocked = connection.state === "blocked";
            return <div key={connection.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-mother-3 bg-white px-3 py-2">
              <div className="min-w-0 flex-1">
                <div className="break-words font-semibold">{c?.name || "Awaiting character sync"}</div>
                {c && <div className="text-sm text-mother-4">{c.characterClass} · HP {c.health}/{c.maxHealth}</div>}
                {connection.summary && <div className="text-xs text-mother-4">Last sync: {new Date(connection.summary.lastSeen).toLocaleString()}</div>}
              </div>
              <span className={`connection-player-badge ${connection.state === "opened" ? "is-ready" : ""}`}>{blocked ? "Removed" : connection.state === "opened" ? "Connected" : connection.state === "connecting" ? "Syncing" : connection.state === "error" ? "Error" : "Disconnected"}</span>
              {connection.summary && <button className="session-roster-action" type="button" onClick={() => { if (blocked || window.confirm(`Remove ${c?.name || "this player"} and prevent automatic rejoining?`)) blockPlayer(connection.id, !blocked); }}>{blocked ? "Allow rejoin" : "Remove"}</button>}
              {connection.summary&&(connection.state==="closed"||connection.state==="error")&&<button className="session-roster-action" type="button" onClick={()=>{if(window.confirm("Release this disconnected registration? Unlock the session and verify the replacement browser belongs to this player. The character retains its map visibility profile."))releaseRegistration(connection.id);}}>Release registration</button>}
            </div>;
          })}</div>}
      </Block>
    </div>
  );
}
