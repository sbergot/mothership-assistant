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
    <Block variant="light">
      <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label>Character name</label>
            <Field character={character} setCharacter={setCharacter} field="name" />
          </div>
          <div>
            <label>Pronouns</label>
            <Field character={character} setCharacter={setCharacter} field="pronouns" />
          </div>
          <div>
            <label>Class</label>
            <div className="flex min-h-10 items-center rounded-xl border border-mother-3 bg-mother-2 px-3 py-2 text-sm font-semibold">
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
        <div className="sm:min-w-[220px]">
          <label>Portrait</label>
          <PortraitPicker compact value={character.thumbnailPath} onChange={(thumbnailPath) => setCharacter((current) => ({ ...current, thumbnailPath }))} />
        </div>
      </div>
    </Block>
  );
}
