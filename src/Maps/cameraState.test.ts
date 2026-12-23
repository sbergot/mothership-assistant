import {describe,it,expect} from "vitest";
import {cameraRect,defaultCamera,normalizeCamera,panCamera,zoomAt} from "./cameraState";
import {canSignal,validSignal} from "./mapSignals";
import {applyFog} from "./fogState";
import {newMap} from "./mapState";
describe("map relative camera",()=>{
 it("fits without clipping and preserves center on resize",()=>{const c={zoom:2,center:{x:.23,y:.78}},map={width:1200,height:800};for(const size of [{width:1380,height:900},{width:390,height:844}]){const r=cameraRect(c,size,map,0);expect((size.width/2-r.left)/r.width).toBeCloseTo(.23);expect((size.height/2-r.top)/r.height).toBeCloseTo(.78);}const r=cameraRect(defaultCamera(),{width:1380,height:900},map,0);expect(r.width).toBeLessThanOrEqual(1380);expect(r.height).toBeLessThanOrEqual(900);});
 it("keeps cursor anchor invariant after zoom",()=>{const size={width:1380,height:900},map={width:1200,height:800},c={zoom:1.4,center:{x:.3,y:.65}},p={x:213,y:-137};const r=cameraRect(c,size,map);const next=zoomAt(c,3,p,r),b=cameraRect(next,size,map);expect((size.width/2+p.x-r.left)/r.width).toBeCloseTo((size.width/2+p.x-b.left)/b.width);expect((size.height/2+p.y-r.top)/r.height).toBeCloseTo((size.height/2+p.y-b.top)/b.height);});
 it("pans by screen delta at arbitrary zoom",()=>{const size={width:800,height:500},map={width:1000,height:500},c={zoom:3,center:{x:.5,y:.5}},r=cameraRect(c,size,map),n=cameraRect(panCamera(c,73,-25,r),size,map);expect(n.left-r.left).toBeCloseTo(73);expect(n.top-r.top).toBeCloseTo(-25);});
 it("validates malformed preferences and clamps zoom",()=>{expect(normalizeCamera({zoom:Infinity,center:{x:1,y:1}})).toEqual(defaultCamera());expect(normalizeCamera({zoom:99,center:{x:0,y:0}}).zoom).toBe(16);});
});
describe("map signal privacy",()=>{
 it("checks per-character fog and concealment",()=>{const m={...newMap("test"),shared:true,fog:true};const r={kind:"rect" as const,points:[{x:0,y:0},{x:.5,y:.5}]};const visible=applyFog(m,"alpha",r,true),p={mapId:m.id,x:.25,y:.25,focus:true};expect(canSignal(visible,p,"alpha")).toBe(true);expect(canSignal(visible,p,"beta")).toBe(false);expect(canSignal(applyFog(visible,"alpha",r,false),p,"alpha")).toBe(false);});
 it("rejects unpublished, hidden and malformed positions",()=>{const m=newMap("Test"),p={mapId:m.id,x:.1,y:.1,focus:true};expect(canSignal(m,p)).toBe(false);expect(canSignal({...m,shared:true,fog:true,revealed:[]},p)).toBe(false);expect(canSignal({...m,shared:true},p)).toBe(true);expect(validSignal({...p,x:NaN})).toBe(false);expect(validSignal({...p,x:1.1})).toBe(false);});
});
