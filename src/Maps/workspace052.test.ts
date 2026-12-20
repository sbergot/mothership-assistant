import {describe,it,expect} from "vitest";
import {clampWindow,normalizeLayout,snapWindow} from "./windowState";
import {tokenFootprint,tokenPixels,snapTokenPoint} from "./tokenFootprint";
import {newMap,newMarker,projectMaps,normalizeMaps} from "./mapState";
import {newElement,normalizeTokenStyle} from "./studioState";
import {copyObjects,moveGroup,selectBox,snapStructure,transformObjects} from "./studioEditing";
describe("floating workspace",()=>{
 it("clamps malformed rectangles into the visible mobile workspace",()=>{const r=clampWindow({x:1e6,y:-100,w:9999,h:9999},390,844,160);expect(r.x).toBe(8);expect(r.y).toBe(160);expect(r.x+r.w).toBeLessThanOrEqual(382);expect(r.y+r.h).toBeLessThanOrEqual(836);});
 it("normalizes persisted values and snaps to edges",()=>{expect(normalizeLayout(null)).toEqual({});const r=snapWindow({x:14,y:64,w:100,h:100},[],500,500,60);expect(r.x).toBe(8);expect(r.y).toBe(60);});
});
describe("token grid footprints",()=>{
 it("migrates legacy token sizes and uses calibration rather than screen pixels",()=>{const s=normalizeTokenStyle({size:2});expect(s.widthCells).toBe(2);expect(s.heightCells).toBe(2);const m={...newMap("test"),calibration:{stepX:.1,stepY:.05,offsetX:0,offsetY:0}};expect(tokenFootprint(m,s)).toEqual({width:.2,height:.1});expect(tokenPixels(m,s,1200,800)).toEqual({width:240,height:80});expect(tokenPixels(m,s,600,400)).toEqual({width:120,height:40});});
 it("snaps integer even footprint to grid edges and odd footprint to centers",()=>{const m={...newMap("test"),cols:10,rows:10};const s=normalizeTokenStyle({widthCells:2,heightCells:1});const p=snapTokenPoint(m,{x:.43,y:.43},s);expect(p.x).toBeCloseTo(.4);expect(p.y).toBeCloseTo(.45);});
 it("preserves widths through normalized saves and public projections",async()=>{const m={...newMap("test"),shared:true};m.markers=[{...newMarker({x:.5,y:.5},"crew"),shared:true,style:normalizeTokenStyle({widthCells:4,heightCells:2})}];const v=normalizeMaps([m])[0];expect(v.markers[0].style.widthCells).toBe(4);const pub=await projectMaps([v]);expect(pub[0].markers[0].style.heightCells).toBe(2);});
});
describe("Studio selection and metadata",()=>{
 it("rotates rooms as actual polygons without clipping their points",()=>{const r=newElement("room",[{x:.2,y:.2},{x:.5,y:.4}]);const [v]=transformObjects([r],1,15,1.5);expect(v.kind).toBe("polygon");expect(v.points.length).toBe(4);expect(v.points.every(p=>p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1)).toBe(true);});
 it("selects objects within a box without selecting hidden/locked items",()=>{const a=newElement("room",[{x:.1,y:.1},{x:.3,y:.3}]);expect(selectBox([a,{...a,id:"locked",locked:true}],{x:0,y:0},{x:.4,y:.4})).toEqual([a.id]);});
 it("duplicates geometry with new IDs and translates as a group without distorting spacing",()=>{const a=newElement("wall",[{x:.1,y:.1},{x:.3,y:.3}]);const b=newElement("wall",[{x:.7,y:.7},{x:.9,y:.9}]);expect(copyObjects([a])[0].id).not.toBe(a.id);const r=moveGroup([a,b],1,1);expect(r[1].points[1].x).toBeCloseTo(1);expect(r[1].points[0].x-r[0].points[0].x).toBeCloseTo(.6);});
 it("snaps a door to the nearest wall and omits hidden geometry from wire projection",async()=>{const m={...newMap("test"),shared:true};const wall=newElement("wall",[{x:.1,y:.5},{x:.9,y:.5}]);expect(snapStructure([wall],{x:.4,y:.51},true).y).toBeCloseTo(.5);m.elements=[{...wall,hidden:true,name:"SECRET"},newElement("room",[{x:.2,y:.2},{x:.4,y:.4}])];const result=await projectMaps([m]);expect(result[0].elements.length).toBe(1);expect(JSON.stringify(result)).not.toContain("SECRET");});
});
