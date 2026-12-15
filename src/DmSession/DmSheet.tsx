import { ReactNode, useState } from "react";
import { Character } from "Rules/types";
import { CharacterShort } from "UI/Organisms/CharacterShort";
import { ContractorShort } from "UI/Organisms/ContractorShort";
import { Monsters } from "./Monsters";
import { NPCs } from "./NPCs";
import { ReadWriteGame, SetDmMode } from "./types";
import { CustomEntries } from "./CustomEntries";
import { Log } from "Messages/types";

interface Props extends ReadWriteGame, SetDmMode, Log {
  characters: Character[];
  setCharacter(id: string, setter: (character: Character) => Character): boolean;
}

type CrewView = "crew" | "threats" | "custom";

interface PanelProps {
  title: string;
  count?: number;
  children: ReactNode;
}

function WardenPanel({ title, count, children }: PanelProps) {
  return (
    <section className="min-w-0 rounded-xl border border-mother-3 bg-white p-3 shadow-sm sm:p-4">
      <header className="mb-3 flex min-h-8 items-center justify-between gap-3 border-b border-mother-3 pb-2">
        <h2 className="text-sm font-bold text-mother-6">{title}</h2>
        {count !== undefined && (
          <span className="shrink-0 rounded-full bg-mother-2 px-2 py-0.5 text-[11px] font-semibold text-mother-5">
            {count}
          </span>
        )}
      </header>
      {children}
    </section>
  );
}

const views: { id: CrewView; label: string }[] = [
  { id: "crew", label: "Crew" },
  { id: "threats", label: "Threats" },
  { id: "custom", label: "Custom Entries" },
];

export function DmSheet({
  game,
  setGame,
  characters,
  setCharacter,
  setMode,
  log,
}: Props) {
  const [activeView, setActiveView] = useState<CrewView>("crew");
  const contractors = characters.flatMap((character) => character.contractors ?? []);
  const counts: Record<CrewView, number> = {
    crew: characters.length + contractors.length,
    threats: game.monsters.length + game.npcs.length,
    custom: game.customEntries.length,
  };

  return (
    <div className="min-w-0 space-y-3">
      <nav
        className="warden-subnav flex flex-wrap items-center gap-1.5 rounded-xl border border-mother-3 bg-white p-1.5 shadow-sm"
        aria-label="Crew workspace sections"
      >
        {views.map((view) => {
          const selected = activeView === view.id;
          return (
            <button
              key={view.id}
              type="button"
              aria-current={selected ? "page" : undefined}
              onClick={() => setActiveView(view.id)}
              className={`inline-flex min-h-9 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-mother-4 ${
                selected
                  ? "bg-mother-5 text-white shadow-sm"
                  : "text-mother-5 hover:bg-mother-2"
              }`}
            >
              {view.label}
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${selected ? "bg-white/15 text-white" : "bg-mother-2 text-mother-4"}`}>
                {counts[view.id]}
              </span>
            </button>
          );
        })}
      </nav>

      {activeView === "crew" && (
        <div className="grid min-w-0 grid-cols-1 items-start gap-3 xl:grid-cols-2">
          <WardenPanel title="Player Characters" count={characters.length}>
            {characters.length > 0 ? (
              <div className="grid min-w-0 grid-cols-1 gap-2 2xl:grid-cols-2">
                {characters.map((character) => (
                  <CharacterShort key={character.id} character={character} onTitleClick={() => {}} />
                ))}
              </div>
            ) : (
              <p className="rounded-lg bg-mother-2 px-3 py-4 text-xs text-mother-4">
                No player characters are connected yet. Share the session code from Connections to invite players.
              </p>
            )}
          </WardenPanel>

          <WardenPanel title="Contractors" count={contractors.length}>
            {contractors.length > 0 ? (
              <div className="grid min-w-0 grid-cols-1 gap-2 2xl:grid-cols-2">
                {contractors.map((contractor) => (
                  <ContractorShort key={contractor.id} contractor={contractor} onTitleClick={() => {}} />
                ))}
              </div>
            ) : (
              <p className="rounded-lg bg-mother-2 px-3 py-4 text-xs text-mother-4">
                Contractors attached to connected characters will appear here. You can promote an NPC to contractor from Threats.
              </p>
            )}
          </WardenPanel>
        </div>
      )}

      {activeView === "threats" && (
        <div className="grid min-w-0 grid-cols-1 items-start gap-3 xl:grid-cols-2">
          <WardenPanel title="Monsters" count={game.monsters.length}>
            <Monsters game={game} setGame={setGame} setMode={setMode} log={log} />
          </WardenPanel>
          <WardenPanel title="NPCs" count={game.npcs.length}>
            <NPCs game={game} setGame={setGame} characters={characters} setCharacter={setCharacter} />
          </WardenPanel>
        </div>
      )}

      {activeView === "custom" && (
        <WardenPanel title="Custom Entries" count={game.customEntries.length}>
          <CustomEntries game={game} setGame={setGame} />
        </WardenPanel>
      )}
    </div>
  );
}
