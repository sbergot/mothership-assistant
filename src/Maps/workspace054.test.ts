import {describe,it,expect} from "vitest";
import {newMap,normalizeMaps,projectMaps} from "./mapState";
import {newElement,defaultLayers,normalizeElements} from "./studioState";
import {geometryHit,pickGeometry,weldWall,propagateJoints,insertDoor,splitWallSegment} from "./structure";
import {planRoom,defaultRoomOptions,roomTypes,commitModule,positionModule,joinRoom,type RoomType} from "./smartRooms";
import {bounds,transformObjects} from "./studioEditing";
import {createHistoryEntry,pushHistory,applyHistory,emptyHistory} from "./studioHistory";
const wall=(x1:number,y1:number,x2:number,y2:number)=>newElement("wall",[{x:x1,y:y1},{x:x2,y:y2}]);
const map=()=>({...newMap("Deck"),cols:20,rows:20,width:1000,height:1000});
describe("connected structure",()=>{
 it("selects thin walls over a floor at low and high zoom, with explicit layer isolation",()=>{
  const floor=newElement("room",[{x:.1,y:.1},{x:.9,y:.9}]),w=wall(.2,.3,.8,.3),layers=defaultLayers();
  for(const size of [250,800,2500]){const p={x:.5,y:.3+5/size};expect(geometryHit(w,p,size,size)).toBe(true);expect(pickGeometry([floor,w],layers,p,size,size)?.id).toBe(w.id);}
  expect(pickGeometry([floor,w],layers,{x:.5,y:.3},1000,1000,"terrain")?.id).toBe(floor.id);
  layers.walls.locked=true;expect(pickGeometry([floor,w],layers,{x:.5,y:.3},1000,1000)?.id).toBe(floor.id);
  expect(pickGeometry([{...w,hidden:true}],defaultLayers(),{x:.5,y:.3},1000,1000)).toBeUndefined();
 });
 it("welds a T junction and moves adjacent endpoints together",()=>{
  const a=wall(.1,.2,.9,.2),b=wall(.5,.2,.5,.5),layers=defaultLayers(),all=weldWall([a],b,layers);
  expect(all[0].points).toHaveLength(3);expect(all[0].points[1]).toEqual(b.points[0]);
  const next={...b,points:[{x:.55,y:.25},b.points[1]]};
  expect(propagateJoints(all,[next],layers)?.[0].points[1]).toEqual(next.points[0]);
  expect(propagateJoints([{...all[0],locked:true},b],[next],layers)).toBeNull();
  expect(splitWallSegment(a,0).points).toHaveLength(3);
 });
 it("cuts a real hatch opening without sharing a private host",()=>{
  const m=map(),host={...wall(.1,.4,.9,.4),shared:false},door=newElement("door",[{x:.4,y:.4},{x:.6,y:.4}]);
  const result=insertDoor({...m,elements:[host]},door)!;
  expect(result).toHaveLength(3);expect(result[2].shared).toBe(false);expect(result[2].points[0].x).toBeCloseTo(.4);expect(result[0].points[1].x).toBeCloseTo(.4);expect(result[1].points[0].x).toBeCloseTo(.6);
  expect(insertDoor({...m,elements:[{...host,locked:true}]},door)).toBeNull();
 });
});
describe("smart ship construction",()=>{
 for(const type of Object.keys(roomTypes) as RoomType[])it("plans an editable "+type,()=>{
  const m=map(),p=planRoom(m,{x:.1,y:.1},{x:.5,y:.4},{...defaultRoomOptions,type});
  expect(p.error).toBeUndefined();expect(p.elements.filter(e=>e.kind==="room")).toHaveLength(1);
  const fixtures=p.elements.filter(e=>e.kind==="stamp");if(type!=="empty")expect(fixtures.length).toBeGreaterThan(0);
  expect(p.elements.filter(e=>e.kind==="door")).toHaveLength(["airlock","corridor"].includes(type)?2:1);
  for(const e of fixtures){const r=bounds([e]);expect(r.left).toBeGreaterThan(.1);expect(r.right).toBeLessThan(.5);expect(r.top).toBeGreaterThan(.1);expect(r.bottom).toBeLessThan(.4);
   if(type==="corridor")expect(r.bottom<=.25-.55/20||r.top>=.25+.55/20).toBe(true);else expect(r.right<=.3-.55/20||r.left>=.3+.55/20).toBe(true);
   for(const f of fixtures.filter(f=>f.id!==e.id)){const q=bounds([f]);expect(r.left<q.right&&r.right>q.left&&r.top<q.bottom&&r.bottom>q.top).toBe(false);}
  }
  expect(p.elements.every(e=>!e.shared)).toBe(true);
  const committed=commitModule(p.elements);expect(new Set(committed.map(e=>e.id)).size).toBe(committed.length);expect(new Set(committed.map(e=>e.group)).size).toBe(1);expect(normalizeElements(committed)).toHaveLength(committed.length);
 });
 it("makes both horizontal and vertical narrow corridors",()=>{
  for(const end of [{x:.5,y:.15},{x:.15,y:.5}]){const p=planRoom(map(),{x:.1,y:.1},end,{...defaultRoomOptions,type:"corridor"});expect(p.error).toBeUndefined();expect(p.elements.filter(e=>e.kind==="door")).toHaveLength(2);}
 });
 it("rejects small rooms, overlap and locked layers",()=>{
  const m=map(),a={x:.1,y:.1},b={x:.5,y:.4},p=planRoom(m,a,b,defaultRoomOptions);
  expect(planRoom(m,a,{x:.15,y:.15},defaultRoomOptions).error).toBeTruthy();
  expect(planRoom({...m,elements:p.elements},a,b,defaultRoomOptions).error).toBeTruthy();
  m.layers.objects.locked=true;expect(planRoom(m,a,b,defaultRoomOptions).error).toBeTruthy();
 });
 it("shares one adjacent wall and cuts an aligned entrance instead of stacking walls",()=>{
  const m=map(),a=commitModule(planRoom(m,{x:.1,y:.1},{x:.4,y:.4},{...defaultRoomOptions,type:"empty",entrance:"south"}).elements);
  const b=commitModule(planRoom({...m,elements:a},{x:.4,y:.1},{x:.7,y:.4},{...defaultRoomOptions,type:"empty",entrance:"west"}).elements);
  const joined=joinRoom({...m,elements:a},b,true);expect(joined.error).toBeUndefined();
  const onBoundary=joined.elements.filter(e=>e.kind==="wall"&&e.points.every(p=>Math.abs(p.x-.4)<1e-6));
  expect(onBoundary).toHaveLength(2);expect(onBoundary.reduce((n,e)=>n+Math.abs(e.points[1].y-e.points[0].y),0)).toBeCloseTo(.3-1.05/20);
  expect(joinRoom({...m,elements:a},b,false).error).toBeTruthy();
 });
 it("places rotated modules with fresh IDs, private state and intact bounding boxes",()=>{
  const m=map(),p=planRoom(m,{x:.1,y:.1},{x:.5,y:.4},defaultRoomOptions),rot=positionModule(p.elements,{x:.6,y:.6},90,1);
  expect(rot.error).toBeUndefined();const box=bounds(rot.elements);expect(box.right-box.left).toBeCloseTo(.3);expect(box.bottom-box.top).toBeCloseTo(.4);
  expect(rot.elements.find(e=>e.kind==="stamp")?.facing).toBe(90);expect(positionModule(p.elements,{x:0,y:0},90,1).error).toBeTruthy();
  const a=commitModule(rot.elements,false),b=commitModule(rot.elements,false);expect(a.every(e=>!e.shared&&!b.some(v=>v.id===e.id))).toBe(true);
  expect(transformObjects(a,1,90).find(e=>e.kind==="stamp")?.facing).toBe(180);
 });
 it("never projects private modules or fog-concealed shared fixtures",async()=>{
  const m=map(),elements=commitModule(planRoom(m,{x:.1,y:.1},{x:.5,y:.4},defaultRoomOptions).elements);
  const secret={...m,shared:true,elements};expect((await projectMaps([secret]))[0].elements).toEqual([]);
  const published={...secret,elements:elements.map(e=>({...e,shared:true})),fog:true,revealed:[]};
  expect((await projectMaps([published]))[0].elements).toEqual([]);
  const visible=(await projectMaps([{...published,fog:false}]))[0].elements;expect(visible.length).toBe(elements.length);expect(visible.every(e=>!e.group&&!e.name)).toBe(true);
 });
});
describe("transactional history",()=>{
 it("undoes and redoes an entire normalized room, leaving external fields intact",()=>{
  const before=map(),after=normalizeMaps([{...before,elements:commitModule(planRoom(before,{x:.1,y:.1},{x:.5,y:.4},defaultRoomOptions).elements)}])[0],h=pushHistory(emptyHistory(),createHistoryEntry(before,after,"Build crew quarters"));
  const result=applyHistory({...after,description:"external note",shared:true},h,"undo");expect(result&&"map" in result&&result.map.elements).toEqual([]);
  if(!result||!("map" in result))throw Error("undo failed");
  expect(result.map.shared).toBe(true);expect(result.map.description).toBe("external note");
  const redo=applyHistory(result.map,result.history,"redo");expect(redo&&"map" in redo&&redo.map.elements).toEqual(after.elements);
  expect(applyHistory({...after,elements:[...after.elements,wall(0,0,.2,.2)]},h,"undo")).toHaveProperty("error");
 });
 it("coalesces repeated setting edits and ignores no-ops",()=>{
  const a=map(),b={...a,name:"D"},c={...a,name:"Deck 2"};
  let h=pushHistory(emptyHistory(),createHistoryEntry(a,b,"Name","name",100));h=pushHistory(h,createHistoryEntry(b,c,"Name","name",200));expect(h.past).toHaveLength(1);
  const result=applyHistory(c,h,"undo");expect(result&&"map" in result&&result.map.name).toBe(a.name);
  expect(pushHistory(h,createHistoryEntry(c,c,"None"))).toBe(h);
 });
});
