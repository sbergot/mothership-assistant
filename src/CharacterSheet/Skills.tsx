import { Block, Button, Divider, Title } from "UI/Atoms";
import { Skill, SkillInTraining } from "UI/Molecules";
import { ReadCharacter, SetMode } from "./types";
import { allSkillsDict } from "Rules/Data/skills";

export function Skills({ character, setMode }: ReadCharacter & SetMode) {
  return (
    <Block variant="light" small className="sheet-panel sheet-skills-panel">
      <Title>Skills</Title>
      
      <div className="sheet-skill-list flex flex-wrap items-center gap-2">
        {character.skills.map((s) => (
          <Skill
            key={s.type}
            skill={allSkillsDict[s.type]}
            onClick={() => setMode({ mode: "ViewSkill", skill: s })}
          />
        ))}
        {character.skillInProgress === null && (
          <Button className="sheet-outline-button"
            onClick={() => {
              setMode({ mode: "SelectSkill" });
            }}
          >
            Train skill
          </Button>
        )}
        {character.skillInProgress !== null && (
          <SkillInTraining
            character={character}
            onClick={() => setMode({ mode: "TrainSkill" })}
          />
        )}
      </div>
    </Block>
  );
}
