import {useRegistry} from "Content/registry";
import {activeEntries,rollEntry,sourceKey} from "Content/pack";
import type {Log} from "Messages/types";
import { CustomEntry, Game } from "Rules/types";
import { ReadWriteGame } from "./types";
import { Table } from "UI/Organisms/Table";
import { Column } from "UI/Organisms/Table";
import { updateInList } from "helpers";
import {
  AllowedIcon,
  ButtonIcon,
  DiceIcon,
  EyeIcon,
  EyeSlashIcon,
  ForbiddenIcon,
} from "UI/Icons";
import { Button } from "UI/Atoms";
import { useCallback, useMemo, useState } from "react";
import { simpleRoll } from "Services/diceServices";
import { toDict } from "Services/storageServices";

interface Props extends ReadWriteGame {
  log?:Log["log"];
}

type EntryType = "monsters" | "npcs" | "customEntries";

interface Table {
  title: string;
  type: EntryType;
  entries: CustomEntry[];
}

function getColumns(
  category: string,
  idSelected: string | null,
  updateRow: (elt: CustomEntry) => void
): Column<CustomEntry>[] {
  return [
    {
      name: category,
      cell({ elt }) {
        const color = elt.id === idSelected ? "text-mother-5" : "text-mother-1";
        return (
          <>
            <span>{elt.name}</span>
            <span className={`transition-colors ${color}`}>
              {" "}
              - <DiceIcon />
            </span>
          </>
        );
      },
    },
    {
      name: "vis.",
      className: "w-16",
      cell({ elt }) {
        return (
          <div className="text-center">
            <ButtonIcon
              onClick={() =>
                updateRow({ ...elt, visibleToAll: !elt.visibleToAll })
              }
            >
              {elt.visibleToAll ? <EyeIcon /> : <EyeSlashIcon />}
            </ButtonIcon>
          </div>
        );
      },
    },
    {
      name: "excl.",
      className: "w-16",
      cell({ elt }) {
        return (
          <div className="text-center">
            <ButtonIcon
              onClick={() => updateRow({ ...elt, excluded: !elt.excluded })}
            >
              {elt.excluded ? <ForbiddenIcon /> : <AllowedIcon />}
            </ButtonIcon>
          </div>
        );
      },
    },
  ];
}

function getTables(game: Game) {
  const tables: Table[] = [];
  if (game.monsters.length > 0) {
    tables.push({
      title: "monsters",
      type: "monsters",
      entries: game.monsters,
    });
  }
  if (game.npcs.length > 0) {
    tables.push({ title: "npcs", type: "npcs", entries: game.npcs });
  }
  const others = game.customEntries.filter((c) => !!c.category);
  if (others.length > 0) {
    const byCat: Record<string, CustomEntry[]> = {};
    others.forEach((customEntry) => {
      const category = customEntry.category!;
      if (byCat[category] === undefined) {
        byCat[category] = [];
      }
      byCat[category].push(customEntry);
    });
    Object.entries(byCat).forEach(([category, items]) =>
      tables.push({ title: category, type: "customEntries", entries: items })
    );
  }
  return tables;
}

export function DmTables({ game, setGame, log }: Props) {
  const registry=useRegistry();
  const content=activeEntries(registry,Array.isArray(game.contentPacks)?game.contentPacks:[]).filter(x=>["table","action"].includes(x.entry.kind));
  const [packResult,setPackResult]=useState("");
  const [packSearch,setPackSearch]=useState("");
  const [packSelection,setPackSelection]=useState("");
  const visibleContent=content.filter(x=>[x.entry.name,x.packId].some(v=>v.toLowerCase().includes(packSearch.toLowerCase())));
  const chosenContent=visibleContent.find(x=>sourceKey(x)===packSelection);

  const [selected, setSelected] = useState<string | null>(null);
  const tables = useMemo(() => getTables(game), [game]);

  const updateElt = (elt: CustomEntry, type: EntryType) => {
    setGame((oldGame) => {
      const newGame = {
        ...oldGame,
        [type]: updateInList(oldGame[type], elt.id, () => elt),
      };
      return newGame;
    });
  };

  const allCollumns = toDict(
    tables.map((t) => ({
      columns: getColumns(t.title, selected, (elt) => updateElt(elt, t.type)),
      title: t.title,
    })),
    (c) => c.title
  );

  return (
    <div className="flex flex-col gap-4">
      {content.length>0&&<section className="cp-workspace"><header className="cp-header"><div><h2>Campaign roll tables & actions</h2><small>{content.length} active entries · Warden-only rolls</small></div></header><div className="cp-toolbar"><input className="input cp-search" aria-label="Search campaign tables" placeholder="Search roll tables or actions…" value={packSearch} onChange={e=>{setPackSearch(e.target.value);setPackResult("");}}/></div><div className="cp-pack-layout"><div className="cp-list-panel"><div className="cp-results">{visibleContent.map(x=><button type="button" className={"cp-row "+(sourceKey(x)===packSelection?"active":"")} key={sourceKey(x)} onClick={()=>{setPackSelection(sourceKey(x));setPackResult("");}}><span className="cp-kind-icon" aria-hidden="true">⚄</span><span className="cp-row-label"><strong>{x.entry.name}</strong><small>{x.entry.kind==="table"?"Roll table":"Dice action"} · {x.packId}</small></span></button>)}</div></div><div className="cp-pane">{chosenContent?<><h3>{chosenContent.entry.name}</h3><p className="cp-description">{chosenContent.entry.description}</p><p className="cp-muted">{chosenContent.entry.kind==="table"?chosenContent.entry.options.length+" equally likely results":"Roll d"+chosenContent.entry.dice}</p><button type="button" className="cp-btn primary" onClick={()=>{const result=rollEntry(chosenContent.entry);setPackResult(chosenContent.entry.name+": "+result);log?.({type:"SimpleMessage",props:{content:result},wardenOnly:true});}}>Roll privately</button>{packResult&&<p className="cp-result" role="status">{packResult}</p>}</>:<p className="cp-muted">Select a table or action to roll.</p>}</div></div></section>}

      {tables.map((t) => (
        <div key={t.title} className="flex flex-col gap-2 items-start">
          <Button
            dark
            rounded
            onClick={() => {
              const entries = t.entries.filter((e) => !e.excluded);
              if(!entries.length)return;
              const roll = simpleRoll(entries.length);
              const result = entries[roll].id;
              setSelected(result);
            }}
          >
            roll {t.title}
          </Button>
          <Table columns={allCollumns[t.title].columns} rows={t.entries} />
        </div>
      ))}
    </div>
  );
}
