import { analysePanicRoll, analyseSaveRoll, analyseStatRoll } from "helpers";
import { GameMessage } from "./types";

export type RollTone = "critical-success" | "success" | "failure" | "critical-failure" | "warning" | "neutral";
export interface RollOutcome { label: string; tone: RollTone; value?: number; target?: number }

function check(analysis: { isSuccess: boolean; isCritical?: boolean; rollValue: number; target: number }): RollOutcome {
  const critical = !!analysis.isCritical;
  return {
    label: (critical ? "Critical " : "") + (analysis.isSuccess ? "success" : "failure"),
    tone: analysis.isSuccess ? (critical ? "critical-success" : "success") : (critical ? "critical-failure" : "failure"),
    value: analysis.rollValue,
    target: analysis.target,
  };
}

export function rollOutcome(message: GameMessage): RollOutcome {
  switch (message.type) {
    case "StatRollMessage": return check(analyseStatRoll(message.props));
    case "AttackRollMessage": return check(analyseStatRoll(message.props.roll));
    case "SaveRollMessage":
    case "RestRollMessage": return check(analyseSaveRoll(message.props));
    case "PanicRollMessage": {
      const result = analysePanicRoll(message.props);
      return { ...check(result), label: result.isSuccess ? "Panic avoided" : "Panic triggered" };
    }
    case "PanicEffectMessage": return { label: "Panic effect", tone: "warning", value: message.props.result };
    case "WoundEffectMessage": return { label: "Wound effect", tone: "warning", value: message.props.woundRoll.result };
    case "DamageMessage": return { label: "Damage rolled", tone: "warning", value: message.props.amount.result };
    case "DeathCheckMessage": return { label: message.props.rollValue >= 5 ? "Death" : "Critical condition", tone: "critical-failure", value: message.props.rollValue };
    case "GenericRollMessage": return { label: "Roll result", tone: "neutral", value: message.props.result.result };
    case "SimpleMessage": return { label: message.props.outcome === "success" ? "Success" : message.props.outcome === "failure" ? "Failure" : "Effect", tone: message.props.outcome ?? "neutral" };
  }
}
