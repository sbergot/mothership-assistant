import { Block, Button, Divider, Title } from "UI/Atoms";
import { ReadBaseChar, SetMode } from "./types";

export function Armor({ character, setMode }: ReadBaseChar & SetMode) {
  return (
    <Block variant="light" small className="sheet-panel sheet-armor-panel">
      <Title>Armor</Title>
      <div className="sheet-chip-list flex flex-wrap items-center gap-2">
        {character.armor.map((a) => (
          <Button key={a.id} className="sheet-dark-button sheet-chip" onClick={() => setMode({ mode: "ViewArmor", armorId: a.id })} dark>
            {a.name} (AP {a.armorPoints}) · {a.destroyed ? "Destroyed" : a.equipped ? "Equipped" : "Stored"}
          </Button>
        ))}
        <Button className="sheet-outline-button" onClick={() => {setMode({ mode: "AddArmor" })}}>Add armor</Button>
      </div>
    </Block>
  );
}
