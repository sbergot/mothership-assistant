import {describe,it,expect} from "vitest";
import {newMap,newMarker,normalizeMaps,projectMaps,movePlayerToken,cellAt,snapPoint,parsePublicMaps,publicMapMetadata} from "./mapState";
import {normalizeCampaign} from "Campaign/campaignState";
const image="data:image/png;base64,AAAA";
const redacted="data:image/png;base64,BBBB";
function fixture(){
  const m={...newMap("Deck"),id:"deck",image,cols:4,rows:4,shared:true,fog:true,revealed:["0:0","1:0"],notes:"top secret",markers:[
    {...newMarker({x:.125,y:.125},"crew"),id:"crew",label:"Crew",shared:true,movable:true,characterId:"player",notes:"private crew"},
    {...newMarker({x:.375,y:.125},"pin"),id:"secret",label:"private pin"},
    {...newMarker({x:.875,y:.875},"hostile"),id:"hidden",label:"hidden enemy",shared:true}
  ]};
  return m;
}
describe("campaign interactive maps",()=>{
  it("migrates previous campaigns and preserves map records",()=>{
    expect(normalizeCampaign({version:1}).maps).toEqual([]);
    const map=fixture();expect(normalizeCampaign({maps:[map]}).maps).toEqual([map]);
    expect(normalizeMaps([{...map,cols:400,rows:-3,image:"https://bad"}])[0]).toMatchObject({cols:96,rows:2,image:""});
  });
  it("projects only published map content and redacted pixels",async()=>{
    const map=fixture(),privateMap={...map,id:"private",shared:false};
    const result=await projectMaps([map,privateMap],async()=>redacted);
    expect(result).toHaveLength(1);expect(result[0].image).toBe(redacted);
    expect(result[0].markers.map(m=>m.id)).toEqual(["crew"]);
    const serialized=JSON.stringify(result);expect(serialized).not.toContain("top secret");expect(serialized).not.toContain("private crew");expect(serialized).not.toContain("private pin");expect(serialized).not.toContain("hidden enemy");expect(serialized).not.toContain(image);
    expect(publicMapMetadata([map])[0].image).toBe("");
    expect(parsePublicMaps(result)).toEqual(result);
  });
  it("fails closed if the redaction fails or no cells are revealed",async()=>{
    const map=fixture();expect((await projectMaps([map],async()=>{throw new Error("decode");}))[0].image).toBe("");
    expect((await projectMaps([{...map,revealed:[]}],async()=>redacted))[0].image).toBe("");
    expect((await projectMaps([{...map,fog:false}]))[0].image).toBe(image);
  });
  it("authorizes only the assigned character and visible destinations",()=>{
    const maps=[fixture()];const move={mapId:"deck",markerId:"crew",x:.38,y:.1};
    expect(movePlayerToken(maps,"someone else",move)).toBe(maps);
    expect(movePlayerToken(maps,"player",{...move,x:.9,y:.9})).toBe(maps);
    expect(movePlayerToken(maps,"player",{...move,x:NaN})).toBe(maps);
    expect(movePlayerToken(maps,"player",{...move,x:2})).toBe(maps);
    expect(movePlayerToken(maps,"player",{...move,markerId:"hidden"})).toBe(maps);
    expect(movePlayerToken(maps,"player",move)[0].markers[0]).toMatchObject({x:.375,y:.125});
    const privateMaps=[{...maps[0],shared:false}];expect(movePlayerToken(privateMaps,"player",move)).toBe(privateMaps);
  });
  it("handles cell edges and snapped points",()=>{
    expect(cellAt({cols:4,rows:4},{x:1,y:1})).toBe("3:3");
    expect(snapPoint({cols:4,rows:4,snap:true},{x:1,y:1})).toEqual({x:.875,y:.875});
  });
});
