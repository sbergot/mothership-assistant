import {describe,it,expect} from "vitest";
import {clampWindow,resizeWindow,resizeEdges,migrateWindowLayout,windowMinimum,dockLayout,WINDOW_TITLE_HEIGHT} from "./windowState";
import {blankDimensions,geometryDetailScale,presetDimensions,MAX_GRID_CELLS,MAX_CANVAS_SIZE,MAX_RASTER_SIZE} from "./mapDimensions";
import {newMap,normalizeMaps,parsePublicMaps,projectMaps,newMarker,allCells} from "./mapState";
import {gridMetrics,snapGrid,gridHexCenters} from "./gridState";
import {gridResize} from "./MapAdvancedControls";
import {applyFog,fogVisible} from "./fogState";
import {tokenFootprint} from "./tokenFootprint";
import {cameraRect,defaultCamera,clampZoom} from "./cameraState";
const start={x:200,y:160,w:300,h:240};
describe("floating panel refinements",()=>{
 it("resizes all eight edges and corners while anchoring the opposite side",()=>{
  for(const edge of resizeEdges){
   const r=resizeWindow(start,edge,40,30,1200,900,70);
   expect(r.x).toBe(edge.includes("w")?240:200);expect(r.y).toBe(edge.includes("n")?190:160);
   expect(r.x+r.w).toBe(edge.includes("e")?540:500);expect(r.y+r.h).toBe(edge.includes("s")?430:400);
  }
 });
 it("enforces role-specific minimum sizes while keeping the opposite side fixed",()=>{
  const min=windowMinimum("inspector"),r=resizeWindow(start,"nw",999,999,1200,900,70,min);
  expect(r.w).toBe(min.w);expect(r.h).toBe(min.h);expect(r.x+r.w).toBe(500);expect(r.y+r.h).toBe(400);
 });
 it("clamps to the viewport and keeps the toolbar clear",()=>{
  expect(resizeWindow(start,"nw",-999,-999,1200,900,70)).toMatchObject({x:8,y:70,w:492,h:330});
  expect(resizeWindow(start,"se",9999,9999,1200,900,70)).toMatchObject({x:200,y:160,w:992,h:732});
  const r=clampWindow({...start,w:900,h:900},375,600,92,windowMinimum("library"));
  expect(r.x+r.w).toBeLessThanOrEqual(367);expect(r.y+r.h).toBeLessThanOrEqual(592);
 });
 it("preserves expanded height when a collapsed docked window is moved or reopened",()=>{
  const layout={a:{...start,collapsed:true,dock:"left" as const},b:{...start,dock:"left" as const}};
  const r=dockLayout(layout,["a","b"],1000,800,80);
  expect(r.a.h).toBe(240);expect(r.b.y).toBe(80+WINDOW_TITLE_HEIGHT+6);
  expect(resizeWindow(r.a,"se",30,30,1000,800,80).h).toBe(240);
 });
 it("migrates only old oversized map selector and status sizes",()=>{
  const previous={library:{...start,w:900},publication:start,inspector:{...start,dock:"right" as const},chat:start};
  const r=migrateWindowLayout(previous);expect(r.library).toBeUndefined();expect(r.publication).toBeUndefined();
  expect(r.inspector.dock).toBe("right");expect(r.chat.w).toBe(300);
 });
});
describe("large map support",()=>{
 it("creates and normalizes the full 96×96 canvas without a raster",()=>{
  const m=newMap("Station","96x96");expect(m).toMatchObject({cols:96,rows:96,width:9600,height:9600});
  expect(normalizeMaps([m])[0]).toEqual(m);expect(allCells(m)).toHaveLength(9216);
  expect(blankDimensions(300,1)).toEqual({cols:MAX_GRID_CELLS,rows:2,width:MAX_CANVAS_SIZE,height:200});
  expect(presetDimensions("invalid")).toEqual({cols:12,rows:8,width:1200,height:800});
 });
 it("keeps raster dimensions bounded independently of virtual canvases",()=>{
  const m={...newMap("Image","96x96"),image:"data:image/png;base64,AAAA"};
  expect(normalizeMaps([m])[0]).toMatchObject({width:MAX_RASTER_SIZE,height:MAX_RASTER_SIZE,cols:96,rows:96});
 });
 it("snaps and sizes tokens against the larger grid and zooms to 16×",()=>{
  const m=newMap("Station","96x96"),token=newMarker({x:.5,y:.5},"crew");
  expect(gridMetrics(m).stepX).toBeCloseTo(1/96);
  const at=snapGrid(m,{x:.99,y:.99},true);expect(at.x).toBeCloseTo(95/96);expect(at.y).toBeCloseTo(95/96);
  expect(tokenFootprint(m,token.style).width).toBeCloseTo(1/96);expect(clampZoom(100)).toBe(16);
  const r=cameraRect({...defaultCamera(),zoom:16},{width:900,height:900},m,0);
  expect(r.width/96).toBeCloseTo(150);expect(geometryDetailScale(m)).toBeCloseTo(40/96);
  expect(gridHexCenters({...m,gridMode:"hex"})).toHaveLength(9216);
 });
 it("retains normalized fog and marker positions when changing grid dimensions",()=>{
  const m={...newMap("Test"),fog:true,shared:true,markers:[{...newMarker({x:.15,y:.15},"crew"),shared:true}]};
  const fogged=applyFog(m,"",{kind:"rect",points:[{x:0,y:0},{x:.3,y:.3}]},true);
  const larger=gridResize(fogged,{...blankDimensions(96,96),calibration:null});
  expect(larger.fogState).toEqual(fogged.fogState);expect(larger.markers).toEqual(m.markers);
  expect(fogVisible(larger,{x:.15,y:.15})).toBe(true);expect(fogVisible(larger,{x:.9,y:.9})).toBe(false);
 });
 it("round-trips large public maps without exposing hidden tokens",async()=>{
  const m={...newMap("Station","96x96"),shared:true,fog:true,markers:[{...newMarker({x:.1,y:.1},"crew"),shared:true},{...newMarker({x:.9,y:.9},"hostile"),shared:true}]};
  const visible=applyFog(m,"",{kind:"rect",points:[{x:0,y:0},{x:.25,y:.25}]},true);
  const result=await projectMaps([visible]);expect(result[0].cols).toBe(96);expect(result[0].width).toBe(9600);expect(result[0].markers.map(m=>m.kind)).toEqual(["crew"]);
  expect(parsePublicMaps(result)).toEqual(result);
 });
});
