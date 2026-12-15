import { Button } from "UI/Atoms";
import { Modes, SetDmMode } from "./types";

interface Props extends SetDmMode { mode: Modes; }

const tabs: { mode: Modes["mode"]; label: string }[] = [
  { mode: "DmSheet", label: "Crew" },
  { mode: "DmTables", label: "Tables" },
  { mode: "DmRoll", label: "Roll" },
  { mode: "DmTimers", label: "Timers" },
  { mode: "DmConnections", label: "Connections" },
  { mode: "DmLibrary", label: "Library" },
  { mode: "DmShips", label: "Ships" },
];

export function DmSessionTabs({ mode, setMode }: Props) {
  return (
    <nav className="mb-4 flex flex-wrap gap-1.5 rounded-2xl border border-mother-3 bg-white p-2 shadow-sm" aria-label="Warden tools">
      {tabs.map((tab) => (
        <Button key={tab.mode} dark={mode.mode === tab.mode} light={mode.mode !== tab.mode} onClick={() => setMode({ mode: tab.mode } as Modes)}>{tab.label}</Button>
      ))}
    </nav>
  );
}
