import { Block } from "UI/Atoms";
import { Character } from "Rules/types";
import { ReadWriteCharacter } from "./types";
import { StringProperties } from "BaseTypes";
import { PortraitPicker } from "UI/Organisms/PortraitPicker";

function Field({
  character,
  setCharacter,
  field,
}: ReadWriteCharacter & { field: StringProperties<Character> }) {
  return (
    <input
      className="input"
      value={character[field]}
      onChange={(e) => setCharacter((char) => ({ ...char, [field]: e.target.value }))}
    />
  );
}

export function Identity({ character, setCharacter }: ReadWriteCharacter) {
  return (
    <Block variant="dark" small className="sheet-identity-panel">
      <div className="sheet-identity-layout">
        <div className="sheet-portrait-column">
          <PortraitPicker compact value={character.thumbnailPath} onChange={(thumbnailPath) => setCharacter((current) => ({ ...current, thumbnailPath }))} />
        </div>
        <div className="sheet-identity-fields">
          <div>
            <label>Character name</label>
            <Field character={character} setCharacter={setCharacter} field="name" />
          </div>
          <div>
            <label>Pronouns</label>
            <Field character={character} setCharacter={setCharacter} field="pronouns" />
          </div>
          <div>
            <label>Class</label>
            <div className="sheet-class-value flex min-h-8 items-center rounded-lg border border-mother-3 bg-mother-2 px-3 py-2 text-sm font-semibold capitalize">
              {character.characterClass}
            </div>
          </div>
          <div>
            <label>High score</label>
            <input
              className="input"
              type="number"
              value={character.highScore}
              onChange={(e) => setCharacter((c: Character) => ({ ...c, highScore: parseInt(e.target.value) }))}
            />
          </div>
        </div>
      </div>
    </Block>
  );
}
