import {describe,it,expect} from "vitest";
import {defaultLayers,normalizeElements,newElement,normalizeTokenStyle,editable,translateElement,elementRevealed,hexCenters} from "./studioState";
import {newMap,newMarker,normalizeMaps,projectMaps,movePlayerToken,snapPoint,parsePublicMaps} from "./mapState";
import {categorize,parsePages} from "./assetStore";
describe("Map Studio",()=>{
 it("migrates legacy maps to nine independent layers and styles",()=>{
  const legacy=normalizeMaps([{id:"old",name:"Deck",markers:[{id:"old-token",x:.5,y:.5}]}])[0];
  expect(Object.keys(legacy.layers)).toHaveLength(9);expect(legacy.layers.terrain).toEqual({visible:true,locked:false,opacity:1});
  expect(legacy.markers[0].style).toEqual(normalizeTokenStyle(null));expect(legacy.gridMode).toBe("square");
 });
 it("validates shapes and disallows GM annotation publication",()=>{
  const e=newElement("room",[{x:.1,y:.1},{x:.3,y:.4}]);
  expect(normalizeElements([e,e,{...e,id:"bad",layer:"tokens"}])).toEqual([e]);
  const secret={...newElement("text",[{x:.2,y:.2}]),shared:true,text:"secret"};
  expect(normalizeElements([secret])[0].shared).toBe(false);
  const paint=newElement("paint",[{x:.1,y:.1},{x:.3,y:.3}],"terrain","#ffffff",5,"SECRET GM ANNOTATION","Terminal");expect(paint.text).toBe("");expect(paint.stamp).toBe("");
  expect(translateElement(e,5,5).points[1]).toEqual({x:1,y:1});
 });
 it("checks locked layers and hex/gridless snapping",()=>{
  const layers=defaultLayers();layers.walls.locked=true;expect(editable(layers,"walls")).toBe(false);expect(editable(layers,"terrain")).toBe(true);
  const p={x:.3,y:.4};expect(snapPoint({...newMap("M"),gridMode:"none"},p)).toEqual(p);
  expect(hexCenters(5,5)).toContainEqual(snapPoint({...newMap("M"),gridMode:"hex",cols:5,rows:5},p));
 });
 it("filters hidden layers, secret shapes, and obscured geometry before transmission",async()=>{
  const m={...newMap("M"),shared:true,fog:true,cols:4,rows:4,revealed:["0:0"],image:"data:image/png;base64,AAAA"};
  const room=newElement("room",[{x:.05,y:.05},{x:.12,y:.12}]),wall=newElement("wall",[{x:.05,y:.05},{x:.9,y:.9}]),note={...newElement("text",[{x:.05,y:.05}]),text:"secret note",shared:true};
  m.elements=[room,wall,note,newElement("stamp",[{x:.1,y:.1}])];m.layers.objects.visible=false;m.layers.background.visible=false;
  expect(elementRevealed(room,m)).toBe(true);expect(elementRevealed(wall,m)).toBe(false);
  const result=await projectMaps([m]);expect(result[0].image).toBe("");expect(result[0].elements.map(x=>x.id)).toEqual([room.id]);expect(JSON.stringify(result)).not.toContain("secret note");
  expect(parsePublicMaps(result)).toEqual(result);
 });
 it("blocks movement for hidden, locked layer or locked token",()=>{
  const m={...newMap("M"),shared:true};m.markers=[{...newMarker({x:.1,y:.1},"crew"),shared:true,movable:true,characterId:"p"}];
  const move={mapId:m.id,markerId:m.markers[0].id,x:.8,y:.8};
  let maps=[m];m.layers.tokens.locked=true;expect(movePlayerToken(maps,"p",move)).toBe(maps);
  m.layers.tokens.locked=false;m.markers[0].style.locked=true;expect(movePlayerToken(maps,"p",move)).toBe(maps);
  m.markers[0].style.locked=false;m.layers.tokens.visible=false;expect(movePlayerToken(maps,"p",move)).toBe(maps);
 });
 it("categorizes folder paths and validates PDF page ranges",()=>{
  expect(categorize("Campaign/Characters/Pilot.png")).toBe("Characters");expect(categorize("Monsters/Alien.png")).toBe("Monsters");expect(categorize("NPCs/Doc.png")).toBe("NPCs");
  expect(parsePages("1,3-5,3",7)).toEqual([1,3,4,5]);expect(()=>parsePages("0-2",7)).toThrow();expect(()=>parsePages("2-50",100)).toThrow();
 });
});
