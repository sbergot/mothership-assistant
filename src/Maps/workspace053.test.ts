import {describe,it,expect} from "vitest";
import {mapPoint,resizeSelection,smartMove} from "./interactionState";
import {newElement} from "./studioState";
import {dockLayout,normalizeLayout} from "./windowState";
import {readStored} from "Services/useLocalStorage";
const room=(x:number,y:number,w:number,h:number)=>newElement("room",[{x,y},{x:x+w,y:y+h}]);
describe("shared interaction",()=>{
 it("maps screen coordinates consistently and clamps outside",()=>{expect(mapPoint({x:250,y:200},{left:100,top:100,width:300,height:200})).toEqual({x:.5,y:.5});expect(mapPoint({x:0,y:900},{left:100,top:100,width:300,height:200})).toEqual({x:0,y:1});});
 it("resizes from opposite fixed corner and preserves aspect on shift",()=>{const r=room(.2,.2,.2,.1),[v]=resizeSelection([r],"se",{x:.6,y:.4},true);expect(v.points[0]).toEqual(r.points[0]);expect(v.points[1].x).toBeCloseTo(.6);expect(v.points[1].y).toBeCloseTo(.4);});
 it("clamps transforms inside map and disallows inversion",()=>{const r=room(.2,.2,.2,.2);expect(resizeSelection([r],"se",{x:5,y:-1},false)[0].points[1].x).toBe(1);expect(resizeSelection([r],"se",{x:-1,y:-1},false)[0].points[1].x).toBeGreaterThan(.2);});
 it("snaps within screen pixel tolerance, not to hidden elements",()=>{const r=room(.1,.1,.1,.1),other=room(.4,.1,.1,.1);const result=smartMove([r],[other],.195,0,1000,1000);expect(result.guides.x).toBeCloseTo(.4);expect(result.elements[0].points[1].x).toBeCloseTo(.4);expect(smartMove([r],[{...other,hidden:true}],.195,0,1000,1000).guides.x).toBeUndefined();});
 it("scales an entire selection without changing IDs or privacy metadata",()=>{const a=room(.1,.1,.1,.1),b={...room(.3,.3,.1,.1),shared:false};const r=resizeSelection([a,b],"se",{x:.7,y:.7},false);expect(r[1].id).toBe(b.id);expect(r[1].shared).toBe(false);expect(r[1].points[1].x).toBeCloseTo(.7);});
});
describe("docking",()=>{
 it("keeps retained edge windows separate and inside screen",()=>{const l=normalizeLayout({a:{x:1,y:3,w:350,h:800,dock:"right"},b:{x:1,y:3,w:250,h:200,dock:"right"}});const a=dockLayout(l,["a","b"],1000,800,80);expect(a.a.y+a.a.h).toBeLessThan(a.b.y);expect(a.b.y+a.b.h).toBeLessThanOrEqual(792);expect(a.a.x+a.a.w).toBe(992);});
 it("does not reserve space for closed windows",()=>{const l=normalizeLayout({a:{w:200,h:300,dock:"left",closed:true},b:{w:200,h:300,dock:"left"}});const result=dockLayout(l,["a","b"],900,800,60);expect(result.a).toBeUndefined();expect(result.b.y).toBe(60);});
});
describe("startup",()=>{it("can read without browser storage",()=>expect(readStored("missing",{version:1})).toEqual({version:1}));});
