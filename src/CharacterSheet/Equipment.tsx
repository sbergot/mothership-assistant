import { Block, Button, Divider, Title } from "UI/Atoms";
import { ReadBaseChar, SetMode } from "./types";
import { formatCredits } from "helpers";
import { BaseCharacter, Character } from "Rules/types";


function isCharacter(c: BaseCharacter): c is Character {
  return (c as any).credits != undefined;
}

export function Equipment({ character, setMode }: ReadBaseChar & SetMode) {
  return (
    <Block variant="light" small className="sheet-panel sheet-equipment-panel">
      <Title>Equipment</Title>
      <div className="sheet-chip-list flex flex-wrap items-center gap-2">
        {isCharacter(character) && (
          <Button
            dark
            className="sheet-dark-button sheet-chip"
            onClick={() => {
              setMode({ mode: "AddCredits" });
            }}
          >
            {formatCredits(character.credits)}
          </Button>
        )}
        {character.equipment.map((e) => (
          <Button
            key={e.id}
            dark
            className="sheet-dark-button sheet-chip"
            onClick={() =>
              setMode({ mode: "ViewEquipment", equipmentId: e.id })
            }
          >
            {e.name}
            {e.quantity > 1 ? ` x${e.quantity}` : ""}
          </Button>
        ))}
        <Button dark className="sheet-dark-button sheet-chip" onClick={() => setMode({ mode: "ViewTrinket" })}>
          Trinket
        </Button>
        <Button dark className="sheet-dark-button sheet-chip" onClick={() => setMode({ mode: "ViewPatch" })}>
          Patch
        </Button>
        <Button className="sheet-outline-button"
          onClick={() => {
            setMode({ mode: "AddEquipment" });
          }}
        >
          Add equipment
        </Button>
        <Button className="sheet-outline-button"
          onClick={() => {
            setMode({ mode: "AddCustomItem" });
          }}
        >
          Custom item
        </Button>
      </div>
    </Block>
  );
}
