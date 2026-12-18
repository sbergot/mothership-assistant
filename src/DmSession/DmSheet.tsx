import { useState } from "react";
import { Character } from "Rules/types";
import { Monsters } from "./Monsters";
import { NPCs } from "./NPCs";
import { ReadWriteGame, SetDmMode } from "./types";
import { CustomEntries } from "./CustomEntries";
import { Log } from "Messages/types";

interface Props extends ReadWriteGame, SetDmMode, Log {
  characters: Character[];
  setCharacter(id: string, setter: (character: Character) => Character): boolean;
}

type CrewView = "players" | "contractors" | "monsters" | "npcs" | "custom";
const views: { id: CrewView; label: string }[] = [
  { id: "players", label: "Players" }, { id: "contractors", label: "Contractors" },
  { id: "monsters", label: "Monsters" }, { id: "npcs", label: "NPCs" }, { id: "custom", label: "Custom entries" },
];

function Metric({ label, value, warning }: { label: string; value: string | number; warning?: boolean }) {
  return <div className={`warden-metric ${warning ? "is-warning" : ""}`}><span>{label}</span><strong>{value}</strong></div>;
}

export function DmSheet({ game, setGame, characters, setCharacter, setMode, log }: Props) {
  const [activeView, setActiveView] = useState<CrewView>("players");
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const matches = (name: string) => name.toLowerCase().includes(query);
  const contractors = characters.flatMap((owner) => (owner.contractors ?? []).map((contractor) => ({ owner, contractor })));
  const counts: Record<CrewView, number> = {
    players: characters.length, contractors: contractors.length, monsters: game.monsters.length,
    npcs: game.npcs.length, custom: game.customEntries.length,
  };
  const filteredPlayers = characters.filter((character) => matches(character.name));
  const filteredContractors = contractors.filter(({ owner, contractor }) => matches(contractor.name) || matches(owner.name));

  return <div className="warden-command">
    <nav className="warden-command-tabs" aria-label="Crew workspace sections">
      {views.map((view) => <button key={view.id} type="button" aria-current={activeView === view.id ? "page" : undefined}
        onClick={() => { setActiveView(view.id); setSearch(""); }}>
        {view.id === "custom" ? "Custom" : view.label} <span>{counts[view.id]}</span>
      </button>)}
    </nav>
    <section className="warden-command-panel" aria-label={views.find((view) => view.id === activeView)?.label}>
      <div className="warden-command-toolbar">
        <h2>{views.find((view) => view.id === activeView)?.label}</h2>
        <input aria-label="Filter roster" className="input" type="search" placeholder="Search by name…" value={search} onChange={(event) => setSearch(event.target.value)} />
      </div>
      {activeView === "players" && (
        filteredPlayers.length ? <div className="warden-roster">
          {filteredPlayers.map((character) => <details className="warden-roster-entry" key={character.id}>
            <summary>
              <div className="warden-roster-name"><strong>{character.name || "Unnamed character"}</strong><span>{character.characterClass} · {character.contractors.length} contractor{character.contractors.length === 1 ? "" : "s"}</span></div>
              <div className="warden-roster-metrics">
                <Metric label="HP" value={`${character.health}/${character.maxHealth}`} warning={character.health <= Math.max(1, character.maxHealth / 3)} />
                <Metric label="Wounds" value={`${character.wounds}/${character.maxWounds}`} warning={character.wounds > 0} />
                <Metric label="Stress" value={character.stress} warning={character.stress >= 10} />
              </div>
              <span className="warden-roster-chevron" aria-hidden="true">⌄</span>
            </summary>
            <div className="warden-roster-details">
              {(["strength", "speed", "intellect", "combat", "sanity", "fear", "body"] as const).map((stat) => <Metric key={stat} label={stat} value={character[stat]} />)}
              <Metric label="Bleeding" value={character.bleeding} warning={character.bleeding > 0} />
              <Metric label="Credits" value={character.credits} />
            </div>
          </details>)}
        </div> : <p className="sheet-empty-state">{query ? "No players match this search." : "No players connected. Open Connections to share the session code."}</p>
      )}
      {activeView === "contractors" && (
        filteredContractors.length ? <div className="warden-roster">
          {filteredContractors.map(({ owner, contractor }) => <details className="warden-roster-entry" key={`${owner.id}:${contractor.id}`}>
            <summary>
              <div className="warden-roster-name"><strong>{contractor.name || "Unnamed contractor"}</strong><span>{owner.name} · {contractor.occupation || "Contractor"}</span></div>
              <div className="warden-roster-metrics">
                <Metric label="Wounds" value={`${contractor.wounds}/${contractor.maxWounds}`} warning={contractor.wounds > 0} />
                <Metric label="Combat" value={contractor.combat} />
                <Metric label="Loyalty" value={contractor.loyalty} warning={contractor.unpaid} />
              </div><span className="warden-roster-chevron" aria-hidden="true">⌄</span>
            </summary>
            <div className="warden-roster-details"><Metric label="Instinct" value={contractor.instinct} /><Metric label="Salary" value={contractor.salary} /><Metric label="Pay" value={contractor.unpaid ? "Unpaid" : "Current"} warning={contractor.unpaid} /></div>
          </details>)}
        </div> : <p className="sheet-empty-state">{query ? "No contractors match this search." : "Contractors attached to connected players appear here."}</p>
      )}
      {activeView === "monsters" && <Monsters game={game} setGame={setGame} setMode={setMode} log={log} query={query} />}
      {activeView === "npcs" && <NPCs game={game} setGame={setGame} characters={characters} setCharacter={setCharacter} query={query} />}
      {activeView === "custom" && <CustomEntries game={game} setGame={setGame} query={query} />}
    </section>
  </div>;
}
