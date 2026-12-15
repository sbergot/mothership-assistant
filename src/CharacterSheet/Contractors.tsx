import { Block, Button, Divider, Title } from "UI/Atoms";
import { ReadCharacter, SetMode } from "./types";
import { ContractorShort } from "UI/Organisms/ContractorShort";

export function Contractors({ character, setMode }: ReadCharacter & SetMode) {
  return (
    <Block variant="light" small className="sheet-panel sheet-contractors-panel">
      <Title>Contractors</Title>
      <div className="sheet-chip-list flex flex-wrap items-center gap-2">
        {character.contractors.map((c) => (
          <ContractorShort
            key={c.id}
            contractor={c}
            onTitleClick={() =>
              setMode({ mode: "ViewContractor", contractorId: c.id })
            }
          />
        ))}
      </div>
      <div className="flex justify-center items-center mt-2">
        <Button className="sheet-outline-button"
          onClick={() => {
            setMode({ mode: "AddContractor" });
          }}
        >
          Add contractor
        </Button>
      </div>
    </Block>
  );
}
