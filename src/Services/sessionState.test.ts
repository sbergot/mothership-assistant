import { describe, it, expect, vi } from "vitest";
import { admissionError, outboxKey, readOutbox, saveOutbox, rememberPlayer, rememberReceipt, normalizeSessionSettings, receiptKey, MAX_SESSION_RECEIPTS, KnownPlayer } from "./sessionState";
import { stamp } from "./messageServices";

const known: KnownPlayer = { id:"browser/player", characterId:"player", name:"Ripley", characterClass:"Marine", health:10, maxHealth:15, lastSeen:"2026-01-01T00:00:00.000Z" };
const roll = stamp({id:"player",name:"Ripley"}, {type:"SimpleMessage",props:{content:"test"}});
function memoryStorage() {
  const values = new Map<string,string>();
  return {getItem:(key:string)=>values.get(key) ?? null, setItem:(key:string, value:string)=>{values.set(key,value)}, removeItem:(key:string)=>{values.delete(key)}};
}
describe("persistent session admission", () => {
  it("accepts older games and sanitizes malformed imported settings", () => {
    expect(normalizeSessionSettings(undefined)).toEqual({});
    const settings = normalizeSessionSettings({locked:"true",players:[null,known,{id:"bad"}],receipts:[1,"valid"]});
    expect(settings.locked).toBe(false);
    expect(settings.players).toHaveLength(1);
    expect(settings.receipts).toEqual(["valid"]);
  });
  it("allows recognized players to reconnect while locked but refuses new identities", () => {
    const settings = rememberPlayer({locked:true}, known);
    expect(admissionError(settings, known.id, known.characterId)).toBeUndefined();
    expect(admissionError(settings, "stranger", "other")).toMatch(/locked/);
    expect(admissionError(settings, known.id, "different")).toMatch(/match/);
    expect(admissionError({locked:false}, "stranger", "other")).toBeUndefined();
  });
  it("prevents a different browser from claiming a reserved character even when the session is unlocked",()=>{
    const settings=rememberPlayer({locked:false},known);
    expect(admissionError(settings,"new-browser",known.characterId)).toMatch(/registered to another browser/);
    expect(admissionError(settings,known.id,known.characterId)).toBeUndefined();
  });
  it("removal survives serializing the session, and allowing rejoin restores access", () => {
    let settings = rememberPlayer({locked:true}, {...known, blocked:true});
    settings = JSON.parse(JSON.stringify(settings));
    expect(admissionError(settings, known.id, known.characterId)).toMatch(/removed/);
    settings = rememberPlayer(settings, {...known, blocked:false});
    expect(settings.players).toHaveLength(1);
    expect(admissionError(settings, known.id, known.characterId)).toBeUndefined();
  });
  it("stores bounded receipts separately from displayed chat, scoped to player", () => {
    const key = receiptKey(known.id, roll);
    expect(key).not.toBe(receiptKey("other", roll));
    let state = rememberReceipt({receipts:Array.from({length:MAX_SESSION_RECEIPTS},(_,i)=>String(i))}, key);
    expect(state.receipts).toHaveLength(MAX_SESSION_RECEIPTS);
    state = JSON.parse(JSON.stringify(rememberReceipt(state,key)));
    expect(state.receipts!.filter(id=>id===key)).toHaveLength(1);
  });
});
describe("durable player outbox", () => {
  it("restores rolls on refresh and clears acknowledged messages only", () => {
    const store = memoryStorage();
    const key = outboxKey(" MS-ABC ", "player");
    const queue = new Map([[roll.messageId!, roll]]);
    expect(saveOutbox(store,key,queue)).toBe(true);
    const restored = readOutbox(store,outboxKey("ms-abc","player"));
    expect(restored.get(roll.messageId!)).toEqual(roll);
    expect(readOutbox(store,outboxKey("ms-abc","another")).size).toBe(0);
    expect(readOutbox(store,outboxKey("ms-other","player")).size).toBe(0);
    restored.delete(roll.messageId!);
    expect(saveOutbox(store,key,restored)).toBe(true);
    expect(readOutbox(store,key).size).toBe(0);
  });
  it("reports failed persistence and tolerates corrupt storage", () => {
    expect(saveOutbox({setItem:()=>{throw Error("quota")},removeItem:vi.fn()}, "key",new Map([[roll.messageId!,roll]]))).toBe(false);
    expect(readOutbox({getItem:()=>"{broken"},"key").size).toBe(0);
  });
});
