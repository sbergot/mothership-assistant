import { SetMode } from "CharacterSheet/types";
import { Block, Button, Title } from "UI/Atoms";
import { Rating } from "UI/Molecules";
import { ReadWriteContractor } from "./types";
import { RollLog } from "Messages/types";
import { simpleRoll } from "Services/diceServices";
import { useState } from "react";

export function ContractorStats({ contractor, setContractor, setMode, log, onRollStart }: ReadWriteContractor & SetMode & RollLog) {
  const [motivationConflict, setMotivationConflict] = useState(false);
  function rollLoyalty(disadvantage = false) {
    const atDisadvantage = disadvantage || !!contractor.unpaid;
    const rolls = atDisadvantage ? [simpleRoll(100), simpleRoll(100)] : [simpleRoll(100)];
    const result = Math.max(...rolls);
    const success = !motivationConflict && result < contractor.loyalty && result < 90;
    const conflict = motivationConflict ? " Motivation overrides Loyalty; the contractor follows their own agenda." : "";
    const payment = contractor.unpaid ? " Unpaid: Disadvantage applies." : "";
    onRollStart?.();
    log({ type: "SimpleMessage", props: { outcome: success ? "success" : "failure", content: `${contractor.name} Loyalty Save${atDisadvantage ? " [-]" : ""}: ${rolls.map((value) => value + 1).join(" / ")} vs ${contractor.loyalty} — ${success ? "SUCCESS: they help the crew." : "FAILURE: they act in their own interest."}${payment}${conflict}` } });
  }
  return (
    <Block variant="light">
      <Title>Contractor stats</Title>
      <div className="flex justify-center gap-4">
        <Rating title="Combat" value={contractor.combat} />
        <Rating title="Instinct" value={contractor.instinct} />
        <Rating title="Loyalty" value={contractor.loyalty} />
      </div>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <Button dark onClick={() => rollLoyalty(false)}>Roll Loyalty Save</Button>
        <Button light onClick={() => rollLoyalty(true)}>Roll Loyalty Save [-]</Button>
        <Button light disabled={!contractor.motivation.trim()} onClick={() => setMotivationConflict((value) => !value)}>{motivationConflict ? "Clear motivation conflict" : "Motivation conflict"}</Button>
        <Button light onClick={() => setContractor((current) => ({ ...current, loyalty: current.loyalty + 1, unpaid: false }))}>Survived & paid: +1 Loyalty</Button>
        <Button light onClick={() => setMode({ mode: "EditStats" })}>Edit stats</Button>
      </div>
      <p className="mt-2 text-center text-[10px] text-mother-4">Non-payment or partial payment imposes Disadvantage; unpaid contractors roll at Disadvantage automatically. A motivation conflict overrides Loyalty entirely. Increase Loyalty by 1 after a job survived and paid in full.</p>
    </Block>
  );
}
