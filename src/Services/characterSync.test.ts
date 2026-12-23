import {describe,it,expect} from "vitest";
import {characterDelta,applyCharacterDelta,applyCharacterDeltaEcho,validSessionCharacter} from "./characterSync";
import type {Character} from "Rules/types";
const base={id:"crew",name:"Crew",characterClass:"marine",health:15,maxHealth:15,stress:2,personalNotes:"Private",skills:[],equipment:[],weapons:[],armor:[],items:[],conditions:[],woundEffects:[],contractors:[]} as unknown as Character;
describe("v4 character synchronization",()=>{
 it("sends changed fields only, excluding personal notes and ID",()=>{
  expect(characterDelta(base,{...base,id:"other",health:9,personalNotes:"Secret"})).toEqual({health:9});
 });
 it("merges independent Warden damage and player stress edits",()=>{
  const damage=characterDelta(base,{...base,health:9});
  const stress=characterDelta(base,{...base,stress:5});
  expect(applyCharacterDelta(applyCharacterDelta(base,damage),stress)).toMatchObject({health:9,stress:5});
  expect(applyCharacterDelta(applyCharacterDelta(base,stress),damage)).toMatchObject({health:9,stress:5});
 });
 it("does not accept identity, private data, unknown keys, invalid types or nonfinite numbers",()=>{
  const next=applyCharacterDelta(base,JSON.parse('{"id":"other","personalNotes":"stolen","health":"bad","stress":9,"characterClass":"unknown","__proto__":{"bad":true},"fake":true}'));
  expect(next).toMatchObject({id:"crew",health:15,stress:9,personalNotes:"Private",characterClass:"marine"});
  expect(next).not.toHaveProperty("fake");expect(next).not.toHaveProperty("bad");
  expect(applyCharacterDelta(base,{health:Infinity}).health).toBe(15);
 });
 it("echoes canonical values for no-op and conflicting edits without leaking identity or notes",()=>{
  expect(applyCharacterDeltaEcho(base,{...base,health:9},{health:9,personalNotes:"untrusted",id:"bad"})).toEqual({health:9});
  expect(applyCharacterDeltaEcho(base,base,{health:15})).toEqual({health:15});
 });
 it("rejects malformed or incomplete registration",()=>{
  expect(validSessionCharacter(base)).toBe(true);
  expect(validSessionCharacter({...base,health:"15"})).toBe(false);
  expect(validSessionCharacter({...base,skills:undefined})).toBe(false);
 });
});
