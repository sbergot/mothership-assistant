import { Block, Button, Title } from "UI/Atoms";
import { Rating } from "UI/Molecules";
import { ReadCharacter, SetMode } from "./types";

export function Stats({ character, setMode }: ReadCharacter & SetMode) {
  return (
    <>
      <Block variant="light" small className="sheet-panel sheet-stats-panel">
        <Title>Stats</Title>
        <div className="sheet-rating-row">
          <Rating title="Strength" value={character.strength} />
          <Rating title="Speed" value={character.speed} />
          <Rating title="Intellect" value={character.intellect} />
          <Rating title="Combat" value={character.combat} />
        </div>
      </Block>
      <Block variant="light" small className="sheet-panel sheet-saves-panel">
        <Title>Saves</Title>
        <div className="sheet-rating-row sheet-save-rating-row">
          <Rating title="Sanity" value={character.sanity} />
          <Rating title="Fear" value={character.fear} />
          <Rating title="Body" value={character.body} />
        </div>
        <details className="sheet-stat-actions">
          <summary>Stat & save actions</summary>
          <div className="flex flex-wrap justify-center gap-1.5 pt-2">
            <Button className="sheet-dark-button" onClick={() => setMode({ mode: "EditStats" })}>Edit</Button>
            <Button className="sheet-dark-button" onClick={() => setMode({ mode: "RollStat" })}>Stat check</Button>
            <Button className="sheet-dark-button" onClick={() => setMode({ mode: "RollSave" })}>Save check</Button>
            <Button className="sheet-dark-button" onClick={() => setMode({ mode: "RollRest" })}>Rest check</Button>
          </div>
        </details>
      </Block>
    </>
  );
}
