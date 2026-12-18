import { RollLog } from "Messages/types";
import { roll } from "Services/diceServices";
import { Block, Button } from "UI/Atoms";

export function DeathCheck({ log, onRollStart, back }: RollLog & { back(): void }) {
  return <Block variant="light">
    <p className="text-center">Roll a d10 to resolve the death check.</p>
    <div className="mt-3 flex justify-center gap-2">
      <Button dark onClick={() => {
        onRollStart?.();
        log({ type: "DeathCheckMessage", props: { rollValue: roll(1, 10) } });
      }}>Roll death check</Button>
      <Button onClick={back}>Back</Button>
    </div>
  </Block>;
}
