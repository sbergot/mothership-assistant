import {describe,it,expect} from "vitest";
import supplyManifest from "../../examples/demo.salvage/manifest.json";
import supplyEntries from "../../examples/demo.salvage/content.json";
import echoManifest from "../../examples/demo.echo/manifest.json";
import echoEntries from "../../examples/demo.echo/content.json";
import {activeEntries,parsePack,dependencyCheck,installPack,newEntry,parseEntry} from "./pack";
import {addToCampaign} from "./apply";
import {normalizeCampaign} from "Campaign/campaignState";
import type {Game} from "Rules/types";
const base:Game={title:"preserved",npcs:[],monsters:[],customEntries:[],messages:[],timers:[]};
describe("campaign content integration",()=>{
 it("copies original demo records privately into existing game and preserves original",()=>{
  const supply=parsePack({manifest:supplyManifest,entries:supplyEntries});
  const echo=parsePack({manifest:echoManifest,entries:echoEntries});
  const registry=installPack(installPack([],supply),echo);dependencyCheck(registry,[supply.manifest.id,echo.manifest.id]);
  let g=base;for(const x of activeEntries(registry,[supply.manifest.id,echo.manifest.id]).filter(x=>x.packId===echo.manifest.id))g=addToCampaign(g,x);
  expect(g.title).toBe("preserved");expect(base.npcs).toEqual([]);expect(g.npcs[0]).toMatchObject({name:"Caretaker Rill",visibleToAll:false});
  expect(g.monsters[0]).toMatchObject({name:"Filament Lurker",visibleToAll:false,health:18});
  const c=normalizeCampaign(g.campaign);expect(c.missions[0].shared).toBe(false);expect(c.maps[0].shared).toBe(false);
  expect(c.maps[0].elements.length).toBe(6);expect(c.maps[0].elements.every(e=>!e.shared)).toBe(true);
 });
 it("rejects out-of-map geometry",()=>expect(()=>parseEntry({...newEntry("map"),name:"Bad room",rooms:[{name:"overflow",x:11,y:7,width:5,height:5}]})).toThrow());
});
