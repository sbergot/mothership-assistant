import { Block, Title } from "UI/Atoms";
import { ReadWriteCharacter } from "./types";

export function Notes({ character, setCharacter }: ReadWriteCharacter) {
  return (
    <Block variant="light" small className="sheet-panel sheet-notes-panel">
      <Title>Notes</Title>
      <textarea
        aria-label="Character notes"
        className="input character-notes"
        value={character.personalNotes ?? ""}
        placeholder="Personal notes, history, reminders..."
        onChange={(event) =>
          setCharacter((current) => ({ ...current, personalNotes: event.target.value }))
        }
      />
    </Block>
  );
}
