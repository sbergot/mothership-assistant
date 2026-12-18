import { describe, expect, it } from "vitest";
import { rollOutcome } from "./rollOutcome";
import type { GameMessage } from "./types";

function stat(value: number): GameMessage {
  return { type: "StatRollMessage", props: { stat: { name: "combat", value: 50 }, skill: null, rollMode: "normal", result: [value] } };
}
describe("roll popup severity", () => {
  it.each([[22,"critical-success"],[24,"success"],[54,"failure"],[66,"critical-failure"]] as const)("classifies a %s check as %s", (result,tone) => {
    expect(rollOutcome(stat(result))).toMatchObject({tone, value:result, target:50});
  });
  it("uses the chosen die with advantage, not simply the first roll", () => {
    expect(rollOutcome({type:"StatRollMessage",props:{stat:{name:"combat",value:50},skill:null,rollMode:"advantage",result:[66,22]}})).toMatchObject({tone:"critical-success",value:22});
  });
  it("labels failed panic and damage distinctly", () => {
    expect(rollOutcome({type:"PanicRollMessage",props:{stress:10,rollMode:"normal",result:[5]}})).toMatchObject({tone:"failure",label:"Panic triggered"});
    expect(rollOutcome({type:"DamageMessage",props:{amount:{result:8,rolls:[8]},criticalType:"Bleeding",inflicted:"health"}})).toMatchObject({tone:"warning",value:8});
  });
});
