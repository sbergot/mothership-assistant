import { Npc } from "Rules/types";
import { Rating, Gauge, BlockWithTitle, EntryHeader } from "UI/Molecules";
import { PortraitPicker } from "UI/Organisms/PortraitPicker";
import { Button } from "UI/Atoms";

interface Props {
  npc: Npc;
  setNpc(setter: (m: Npc) => Npc): void;
  deleteNpc(): void;
  onTransfer?(): void;
}

export function NpcShort({ npc, setNpc, deleteNpc, onTransfer }: Props) {
  const header = (
    <EntryHeader
      title={npc.name}
      visible={npc.visibleToAll}
      onToggleVisibility={() => {
        setNpc((m) => ({ ...m, visibleToAll: !m.visibleToAll }));
      }}
      onDelete={deleteNpc}
      setTitle={(s) => setNpc((npc) => ({ ...npc, name: s }))}
    />
  );
  return (
    <BlockWithTitle light title={header} className="w-full min-w-0">
      <div className="flex flex-col gap-2">
        <PortraitPicker compact value={npc.thumbnailPath} onChange={(thumbnailPath) => setNpc((m) => ({ ...m, thumbnailPath }))} />
        <div className="flex justify-center gap-4">
          <Rating
            title="Combat"
            value={npc.combat}
            onUpdate={(v) => setNpc((m) => ({ ...m, combat: v }))}
          />
          <Rating
            title="Instinct"
            value={npc.instinct}
            onUpdate={(v) => setNpc((m) => ({ ...m, instinct: v }))}
          />
        </div>
        <div className="flex flex-wrap justify-center gap-x-4">
          <Gauge
            title="Wounds"
            limitName="Maximum"
            onChange={(n) => setNpc((m) => ({ ...m, wounds: n }))}
            current={npc.wounds}
            limit={npc.maxWounds}
            onChangeLimit={(n) => setNpc((m) => ({ ...m, maxWounds: n }))}
          />
        </div>
        <div>
          <textarea
            value={npc.description}
            placeholder="description"
            className="input h-24 resize-y"
            onChange={(e) =>
              setNpc((m) => ({ ...m, description: e.target.value }))
            }
          />
        </div>
        {onTransfer && <Button dark onClick={onTransfer}>Transfer to contractor</Button>}
      </div>
    </BlockWithTitle>
  );
}
