import React from "react";
import {afterEach,describe,expect,it,vi} from "vitest";
import {renderToString} from "react-dom/server";
import useLocalStorage,{readStored} from "./useLocalStorage";
afterEach(()=>{vi.unstubAllGlobals();});
describe("bundler-independent storage startup",()=>{
 it("returns an ordinary React hook tuple and reads saved state without writing",()=>{
  const write=vi.fn();vi.stubGlobal("window",{localStorage:{getItem:()=>JSON.stringify({name:"Saved crew"}),setItem:write}});
  function Probe(){const [value,setValue]=useLocalStorage("characters",{name:"Empty"});return React.createElement("span",null,value.name+":"+typeof setValue);}
  expect(renderToString(React.createElement(Probe))).toContain("Saved crew");expect(write).not.toHaveBeenCalled();
 });
 it("does not mutate invalid JSON or unavailable storage on read",()=>{
  const setItem=vi.fn();vi.stubGlobal("window",{localStorage:{getItem:()=>"{broken",setItem}});
  expect(readStored("characters",{})).toEqual({});expect(setItem).not.toHaveBeenCalled();
  vi.stubGlobal("window",{get localStorage(){throw new Error("blocked");}});
  expect(readStored("characters",{})).toEqual({});
 });
});
