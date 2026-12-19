import {describe,it,expect} from "vitest";
import {newMap,newMarker,projectMaps,parsePublicMaps,normalizeMaps,movePlayerToken} from "./mapState";
import {calibrateGrid,gridDistance,gridMetrics,snapGrid,brushCell,brushVertices,gridHexCenters} from "./gridState";
import {applyFog,ensureFog,fogProfile,fogVisible,hideLayerFor,resetAudience,tokenRegion,roomRegion,EMPTY_MASK,FULL_MASK} from "./fogState";
import {newLight} from "./lightingState";
import {newElement} from "./studioState";

const rect=(x:number,y:number,x2:number,y2:number)=>({kind:"rect" as const,points:[{x,y},{x:x2,y:y2}]});
const image="data:image/png;base64,AAAA";
const fixture=()=>({...newMap("Deck"),id:"deck",image,shared:true,fog:true,markers:[
 {...newMarker({x:.25,y:.25},"crew"),id:"alpha",label:"Alpha",characterId:"alice",shared:true,movable:true},
 {...newMarker({x:.75,y:.75},"hostile"),id:"secret",label:"SECRET HOSTILE",shared:true,style:{...newMarker({x:.75,y:.75},"hostile").style,image:"data:image/png;base64,CCCC"}}
],elements:[{...newElement("room",[{x:.6,y:.6},{x:.85,y:.85}]),id:"room-secret"}]});
describe("calibrated map geometry",()=>{
 it("calibrates independent axes and offset from measured intersections",()=>{
  const c=calibrateGrid({x:.07,y:.04},{x:.47,y:.64},4,3)!;
  expect(c.stepX).toBeCloseTo(.1);expect(c.stepY).toBeCloseTo(.2);expect(c.offsetX).toBeCloseTo(.07);expect(c.offsetY).toBeCloseTo(.04);
  const m={...newMap("Map"),calibration:c};
  expect(snapGrid(m,{x:.18,y:.28}).x).toBeCloseTo(.22);
  expect(snapGrid(m,{x:.18,y:.28},true).y).toBeCloseTo(.24);
  expect(gridDistance(m,{x:.07,y:.04},{x:.37,y:.44})).toBeCloseTo(Math.sqrt(13));
  expect(brushCell(m,{x:.02,y:.02})).toBe("-1:-1");
  expect(normalizeMaps([m])[0].calibration).toEqual(c);
  expect(calibrateGrid({x:.1,y:.1},{x:.1,y:.8},2,2)).toBeNull();
 });
 it("shares calibrated hex centers and outline vertices with the fog brush",()=>{
  const m={...newMap("Hex"),gridMode:"hex" as const,calibration:{stepX:.1,stepY:.12,offsetX:.02,offsetY:.03}};
  const center=gridHexCenters(m).find(p=>p.x>.4&&p.x<.6&&p.y>.4&&p.y<.6)!;
  const dest=snapGrid(m,{x:center.x+.01,y:center.y-.01});
  expect(dest).toEqual(center);const cell=brushCell(m,center);expect(cell).toMatch(/^hex:/);expect(brushVertices(m,cell)).toHaveLength(6);
  const visible=applyFog({...m,fog:true},"",{kind:"cells",cells:[cell]},true);
  expect(fogVisible(visible,center)).toBe(true);expect(fogVisible(visible,{x:.9,y:.9})).toBe(false);
 });
 it("keeps historical fog when calibration changes",()=>{
  const original={...fixture(),cols:4,rows:4,revealed:["0:0"]},m={...original,fogState:ensureFog(original),calibration:calibrateGrid({x:.02,y:.02},{x:.4,y:.4},3,3),cols:10,rows:10};
  expect(fogVisible(m,{x:.125,y:.125})).toBe(true);
  expect(fogVisible(m,{x:.3,y:.3})).toBe(false);
  expect(gridMetrics(m).stepX).toBeCloseTo(.38/3);
 });
});
describe("advanced recipient fog and lighting",()=>{
 it("tracks visibility independently, remembers exploration, and supports global edits",()=>{
  let m=applyFog(fixture(),"alice",rect(0,0,.5,.5),true);
  expect(fogVisible(m,{x:.25,y:.25},"alice")).toBe(true);
  expect(fogVisible(m,{x:.25,y:.25},"bob")).toBe(false);
  m=applyFog(m,"alice",rect(0,0,.3,.3),false);
  expect(fogVisible(m,{x:.25,y:.25},"alice")).toBe(false);
  expect(fogProfile(m,"alice").explored).not.toBe(EMPTY_MASK);
  m=applyFog(m,"",{kind:"all"},true);
  expect(fogProfile(m,"alice").visible).toBe(FULL_MASK);expect(fogProfile(m,"bob").visible).toBe(FULL_MASK);
  m=applyFog(m,"alice",{kind:"all"},false);expect(fogProfile(m,"alice").visible).toBe(EMPTY_MASK);
  expect(fogProfile(resetAudience(m,"alice"),"alice").visible).toBe(FULL_MASK);
 });
 it("reveals polygons and radius around tokens, respecting grid calibration",()=>{
  let m=applyFog(fixture(),"alice",{kind:"polygon",points:[{x:0,y:0},{x:.7,y:0},{x:0,y:.7}]},true);
  expect(fogVisible(m,{x:.15,y:.15},"alice")).toBe(true);expect(fogVisible(m,{x:.6,y:.6},"alice")).toBe(false);
  m=applyFog(m,"bob",tokenRegion(m,{x:.75,y:.75},2),true);
  expect(fogVisible(m,{x:.75,y:.75},"bob")).toBe(true);expect(fogVisible(m,{x:.25,y:.25},"bob")).toBe(false);
 });
 it("reveals rectangular and polygonal room geometry including borders without revealing distant areas",async()=>{
  const room=newElement("room",[{x:.1,y:.1},{x:.3,y:.3}]);
  const polygon=newElement("polygon",[{x:.5,y:.5},{x:.8,y:.5},{x:.5,y:.8}]);
  let m={...fixture(),elements:[room,polygon]};
  m=applyFog(m,"alice",roomRegion(room),true);m=applyFog(m,"alice",roomRegion(polygon),true);
  const result=(await projectMaps([m],async()=>"","alice"))[0];
  expect(result.elements.map(e=>e.id)).toEqual([room.id,polygon.id]);
  expect(fogVisible(m,{x:.9,y:.9},"alice")).toBe(false);
  expect(fogVisible(m,{x:.76,y:.76},"alice")).toBe(false);
 });
 it("projects only recipient-authorized objects, lights, masks and background",async()=>{
  let m=applyFog(fixture(),"alice",rect(0,0,.5,.5),true);
  m=applyFog(m,"bob",rect(.5,.5,1,1),true);
  m={...m,lighting:{ambient:.2,sources:[{...newLight({x:.25,y:.25},"flashlight"),id:"a-light",markerId:"alpha"},{...newLight({x:.75,y:.75},"emergency"),id:"secret-light",name:"SECRET LIGHT"}]}};
  m=hideLayerFor(m,"bob","background",true);
  const redact=async (map:typeof m)=>{expect(map.fogState?.players).toEqual([]);return "data:image/png;base64,BBBB";};
  const a=(await projectMaps([m],redact,"alice"))[0],b=(await projectMaps([m],redact,"bob"))[0];
  expect(a.image).not.toBe(image);expect(b.image).toBe("");expect(a.markers.map(t=>t.id)).toEqual(["alpha"]);expect(b.markers.map(t=>t.id)).toEqual(["secret"]);
  expect(a.elements).toEqual([]);expect(b.elements.map(e=>e.id)).toEqual(["room-secret"]);
  expect(a.lighting.sources.map(l=>l.id)).toEqual(["a-light"]);expect(a.lighting.sources[0].markerId).toBe("");expect(b.lighting.sources.map(l=>l.id)).toEqual(["secret-light"]);
  expect(JSON.stringify(a)).not.toContain("SECRET");expect(JSON.stringify(a)).not.toContain("bob");expect(JSON.stringify(a)).not.toContain("CCCC");
  expect(a.fogState?.players).toEqual([]);expect(b.fogState?.players).toEqual([]);
  expect(parsePublicMaps([a])).toEqual([a]);expect(parsePublicMaps([b])).toEqual([b]);expect(normalizeMaps([m])[0]).toEqual(m);
 });
 it("does not allow movement through another recipient's reveal or hidden token layer",()=>{
  let m=applyFog(fixture(),"alice",rect(0,0,.5,.5),true);
  m=applyFog(m,"bob",rect(.5,.5,1,1),true);
  const maps=[m],dest={mapId:m.id,markerId:"alpha",x:.75,y:.75};
  expect(movePlayerToken(maps,"alice",dest)).toBe(maps);
  const hidden=[hideLayerFor(m,"alice","tokens",true)];
  expect(movePlayerToken(hidden,"alice",{...dest,x:.3,y:.3})).toBe(hidden);
 });
 it("keeps fog closed when advanced profiles are malformed",async()=>{
  const m=normalizeMaps([{...fixture(),fogState:{base:{visible:"invalid",explored:"invalid"},players:[]}}])[0];
  expect(fogProfile(m).visible).toBe(EMPTY_MASK);
  expect((await projectMaps([m],async()=>image))[0].image).toBe("");
 });
});
