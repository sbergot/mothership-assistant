import { Character } from "Rules/types";
import { Block, Button, Title } from "UI/Atoms";
import { CopyIcon } from "UI/Icons";

type ConnectionState = "opened" | "closed" | "error";
interface ConnectionInfo { id: string; character: Character | null; state: ConnectionState; }

export function DmConnections({ sessionCode, connections }: { sessionCode: string; connections: ConnectionInfo[] }) {
  const active = connections.filter((connection) => connection.state === "opened");
  return (
    <div className="flex flex-col gap-3">
      <Title>Session connections</Title>
      <Block variant="light">
        <div className="text-xs font-semibold normal-case tracking-normal text-mother-4">Share this code with players</div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <code className="min-w-0 flex-1 break-all rounded-md border border-mother-4 bg-white px-3 py-2 text-sm font-bold normal-case">{sessionCode || "Connecting to PeerJS…"}</code>
          <Button dark disabled={!sessionCode} onClick={() => navigator.clipboard?.writeText(sessionCode)}><CopyIcon /> Copy</Button>
        </div>
        <div className="mt-2 text-[11px] text-mother-4">Players select their character in the main menu, then enter this code under “Join session”. Keep this tab open while hosting.</div>
      </Block>
      <Block variant="light">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="text-sm font-bold normal-case tracking-normal">Players</div>
          <div className="text-[11px] text-mother-4">{active.length} connected · {connections.length} known</div>
        </div>
        {connections.length === 0 ? (
          <p className="py-4 text-center text-xs text-mother-4">No players connected yet. Share the session code to invite the crew.</p>
        ) : (
          <div className="flex flex-col gap-1">
            {connections.map((connection) => (
              <div key={connection.id} className="flex items-center justify-between gap-3 rounded-md border border-mother-3 bg-white px-3 py-2">
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold">{connection.character?.name ?? "Character not selected"}</div>
                  <div className="truncate text-[10px] text-mother-4">{connection.id}</div>
                </div>
                <span className={`shrink-0 rounded px-2 py-1 text-[11px] font-semibold normal-case ${connection.state === "opened" ? "bg-mother-6 text-white" : "bg-mother-2 text-mother-4"}`}>{connection.state}</span>
              </div>
            ))}
          </div>
        )}
      </Block>
    </div>
  );
}
