import {routeDistance,routeVisible,routeBlocked} from "./tacticalState";
import "./tactical.css";
import {geometryDetailScale} from "./mapDimensions";
import {pickGeometry,nearestWall,snapWallPoint,doorAlongWall,propagateJoints} from "./structure";
import type {RoomPlan} from "./smartRooms";
import {mapPoint,editingTarget,toolKeys,resizeSelection,smartMove,type Corner} from "./interactionState";
import {bounds,moveGroup,transformObjects} from "./studioEditing";
import {CommandPalette,type Command} from "./CommandPalette";
import {calibrateGrid} from "./gridState";
import "./workspace053.css";
import {selectBox,snapStructure} from "./studioEditing";
import {tokenPixels,snapTokenPoint} from "./tokenFootprint";
import {canSignal,type MapSignal,type MapSignalRequest} from "./mapSignals";
import {cameraRect,defaultCamera,panCamera,zoomAt,readCamera,saveCamera,cameraKey,clampZoom,MAX_MAP_ZOOM,type Camera} from "./cameraState";
import {LightingOverlay} from "./LightingOverlay";
import {gridDistance,gridMetrics,snapGrid,brushCell,brushVertices} from "./gridState";
import {fogProfile,maskPath,FOG_SIZE,type FogRegion} from "./fogState";
import { GridOverlay,MapGeometry } from "./MapGeometry";
import {editable,newElement,translateElement,type MapElement,type ElementKind,type LayerKey} from "./studioState";
import { Fragment,useEffect, useRef, useState, type PointerEvent } from "react";
import { snapPoint, type MapRecord, type PublicMap, type Point, type PublicMarker, type Marker } from "./mapState";

export type MapTool="route"|"pan"|"select"|"pin"|"token"|"reveal"|"hide"|"measure"|ElementKind|"erase"|"grid"|"calibrate"|"fogRect"|"fogPoly"|"placeLight"|"wallChain"|"corridor"|"smartRoom"|"module"|"assetPlace";
type BoardMap=MapRecord|PublicMap;
type BoardMarker=Marker|PublicMarker;
interface Props {
  map:BoardMap; tool:MapTool; selected:string; warden:boolean;
  onSelect(id:string):void;
  studio?:boolean; activeLayer?:LayerKey; drawColor?:string; drawSize?:number; drawText?:string; stamp?:string; selectedElement?:string; selectedElements?:string[]; onBoxSelect?(ids:string[]):void;
  onElementSelect?(id:string,additive?:boolean):void; onElementChange?(element:MapElement):void; onElementErase?(id:string):void;
  autoLayerSelect?:boolean;moduleSelection?:boolean; anchoredDoor?:boolean; connectWalls?:boolean;
  buildRoom?(a:Point,b:Point):RoomPlan;onRoomCommit?(plan:RoomPlan):void;
  modulePreview?(p:Point):RoomPlan;onModuleCommit?(plan:RoomPlan):void;
  stampFootprint?:{w:number;h:number;rotation:number};assetGhost?:{image:string;w:number;h:number;rotation:number};onAssetPlace?(p:Point):void;
  onDoorInsert?(door:MapElement):void;onNotice?(message:string):void;
  onBatchChange?(elements:MapElement[]):void; onGridSettings?():void; calibrationError?:string; calibrationSpan?:{columns:number;rows:number}; onDuplicate?():void; onDeleteSelection?():void;
  onAssetDrop?(id:string,point:Point,mode?: "token"|"prop"):void; onMarkerErase?(id:string):void;
 onPlace?(point:Point):void; onFog?(cells:string[]):void;
  onCalibration?(a:Point,b:Point):void; onFogRegion?(region:FogRegion):void; fogAudience?:string; onLightPlace?(p:Point):void;
  signal?:MapSignal|null;onSignal?(request:MapSignalRequest):void;
  immersive?:boolean; cameraScope?:string; onToolChange?(tool:MapTool):void; onInspect?():void; onArtwork?(id:string):void; onRoll?():void; onToggleLock?(id:string):void; onToggleShare?(id:string):void; onUndo?():void; onRedo?():void;
  onResizeMarker?(id:string,w:number,h:number):void;
  canMove?(marker:BoardMarker):boolean; onMove?(id:string,point:Point,path?:Point[]):void; onExplore?(id:string):void;onFlashlight?(id:string):void;onNavigate?(id:string):void;onJournal?(id:string):void; moveNotice?:string;
}
function legacyFogPath(cols:number,rows:number,revealed:Set<string>){
 const path:string[]=[];for(let y=0;y<rows;y++){let x=0;while(x<cols){if(revealed.has(`${x}:${y}`)){x++;continue;}const start=x;while(x<cols&&!revealed.has(`${x}:${y}`))x++;path.push(`M${start} ${y}h${x-start}v1h-${x-start}Z`);}}return path.join("");
}
export function MapBoard({map,tool,selected,warden,onSelect,onPlace,onFog,canMove,onMove,onResizeMarker,studio=false,activeLayer="terrain",drawColor="#9ca8aa",drawSize=5,drawText="",stamp="Crate",selectedElement,selectedElements,onBoxSelect,onElementSelect,onElementChange,onElementErase,autoLayerSelect=true,moduleSelection=false,anchoredDoor=false,connectWalls=true,buildRoom,onRoomCommit,modulePreview,onModuleCommit,stampFootprint,assetGhost,onAssetPlace,onDoorInsert,onNotice,onBatchChange,onGridSettings,calibrationError,calibrationSpan,onDuplicate,onDeleteSelection,onAssetDrop,onMarkerErase,onCalibration,onFogRegion,fogAudience="",onLightPlace,immersive=false,cameraScope=warden?"warden":"player",onToolChange,onInspect,onArtwork,onRoll,onToggleLock,onToggleShare,onUndo,onRedo,signal,onSignal,onExplore,onFlashlight,onNavigate,onJournal,moveNotice}:Props){
  const viewport=useRef<HTMLDivElement>(null),board=useRef<HTMLDivElement>(null);
  const key=cameraKey(cameraScope,map.id);
  const [size,setSize]=useState({width:640,height:440}),[camera,setCamera]=useState(()=>readCamera(key));
  const [palette,setPalette]=useState(false),[cursor,setCursor]=useState<Point|null>(null),[batchPreview,setBatchPreview]=useState<MapElement[]>([]),[guides,setGuides]=useState<{x?:number;y?:number}>({});
  const [smart,setSmart]=useState(()=>{try{return localStorage.getItem("mothership.map.smartGuides")!=="false";}catch{return true;}});
  const [waypoints,setWaypoints]=useState<Point[]>([]);
  useEffect(()=>setWaypoints([]),[tool,selected,map.id]);
  const [gridPreview,setGridPreview]=useState(true);
  const transform=useRef<{pointer:number;corner:Corner;vertex?:number;original:MapElement[];draft:MapElement[]}|null>(null);
  const batchDrag=useRef<{original:MapElement[];draft:MapElement[];start:Point;pointer:number}|null>(null);
  const [construction,setConstruction]=useState<RoomPlan|null>(null);
  const [roomOutline,setRoomOutline]=useState<Point[]|null>(null);
  const roomDrag=useRef<{pointer:number;start:Point;draft:RoomPlan}|null>(null);
  const doorHost=useRef<ReturnType<typeof nearestWall>>(undefined);
  const tokenResize=useRef<{id:string;pointer:number;x:number;y:number;w:number;h:number}|null>(null);
  const latestResize=useRef<{id:string;w:number;h:number}|null>(null);
  const [resizePreview,setResizePreview]=useState<{id:string;w:number;h:number}|null>(null);
  const zoom=camera.zoom,space=useRef(false),[localGrid,setLocalGrid]=useState(()=>{try{return localStorage.getItem("mothership.map.gridDisplay."+cameraScope)!=="false";}catch{return true;}});
  useEffect(()=>{try{localStorage.setItem("mothership.map.gridDisplay."+cameraScope,String(localGrid));}catch{}},[localGrid,cameraScope]);
  const [signalMode,setSignalMode]=useState<"ping"|"focus"|null>(null),[pulse,setPulse]=useState<Point|null>(null);
  const [menu,setMenu]=useState<{id:string;x:number;y:number}|null>(null);
  const touches=useRef(new Map<number,Point>()),pinch=useRef<{distance:number;mid:Point}|null>(null);
  const panToken=useRef<string>("");
  const [panning,setPanning]=useState(false);
  const [showLighting,setShowLighting]=useState(true),[showFog,setShowFog]=useState(true);
  const [preview,setPreview]=useState<{id:string;point:Point}|null>(null);
  const [paint,setPaint]=useState<string[]>([]),[measure,setMeasure]=useState<Point[]>([]);
  const [elementPreview,setElementPreview]=useState<MapElement|null>(null),[poly,setPoly]=useState<Point[]>([]);
  const elementDrag=useRef<{id:number;start:Point;original:MapElement;draft:MapElement;moving:boolean}|null>(null);
  const dragging=useRef<{kind:"pan"|"marker"|"fog"|"fogRect"|"box";id:number;start:Point;origin:Point;camera?:Camera;marker?:string;cells:Set<string>;moved:boolean}|null>(null);
  useEffect(()=>{
    const node=viewport.current;if(!node)return;
    const observer=new ResizeObserver(()=>setSize({width:node.clientWidth,height:node.clientHeight}));
    observer.observe(node);return()=>observer.disconnect();
  },[]);
  useEffect(()=>{setMeasure([]);setPreview(null);setPaint([]);dragging.current=null;setMenu(null);},[map.id]);
  useEffect(()=>{const timer=window.setTimeout(()=>saveCamera(key,camera),120);return()=>window.clearTimeout(timer);},[key,camera]);
  const savedCamera=useRef(camera);savedCamera.current=camera;useEffect(()=>()=>saveCamera(key,savedCamera.current),[key]);
  useEffect(()=>{setMeasure([]);setPoly([]);setElementPreview(null);elementDrag.current=null;cancel();setCursor(null);if(!immersive&&["calibrate","fogRect","fogPoly","placeLight"].includes(tool))viewport.current?.scrollIntoView({block:"nearest"});},[tool,map.id]);
  const rect=cameraRect(camera,size,map,immersive?0:32),{width,height}=rect;
  const latest=useRef({camera,size,map,immersive});latest.current={camera,size,map,immersive};
  function zoomBy(factor:number,client?:Point){
   const el=viewport.current;if(!el)return;const r=el.getBoundingClientRect();
   const offset=client?{x:client.x-r.left-r.width/2,y:client.y-r.top-r.height/2}:{x:0,y:0};
   setCamera(c=>zoomAt(c,c.zoom*factor,offset,cameraRect(c,latest.current.size,latest.current.map,latest.current.immersive?0:32)));
  }
  useEffect(()=>{
   const el=viewport.current;if(!el)return;
   const wheel=(e:WheelEvent)=>{if(e.ctrlKey||e.metaKey||!e.deltaY)return;e.preventDefault();if(dragging.current||elementDrag.current||transform.current||batchDrag.current||tokenResize.current||roomDrag.current)return;const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?el.clientHeight:1);zoomBy(Math.exp(-Math.max(-1000,Math.min(1000,dy))*.002),{x:e.clientX,y:e.clientY});};
   el.addEventListener("wheel",wheel,{passive:false});return()=>el.removeEventListener("wheel",wheel);
  },[]);
  useEffect(()=>{
   const allowed=(e:KeyboardEvent)=>{const t=e.target as HTMLElement|null;return !document.querySelector('[aria-modal="true"]')&&!editingTarget(t)&&(immersive||t===viewport.current||viewport.current?.contains(t));};
   const down=(e:KeyboardEvent)=>{const k=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&k==="k"&&!document.querySelector('[aria-modal="true"]')&&(immersive||viewport.current?.contains(e.target as Node))){e.preventDefault();cancel();setPalette(true);return;}if(!allowed(e))return;if(k===" "){space.current=true;e.preventDefault();return;}if(k==="escape"){const busy=!!(dragging.current||elementDrag.current||transform.current||batchDrag.current||tokenResize.current||roomDrag.current||poly.length||menu||signalMode);cancel();setMenu(null);setSignalMode(null);if(busy)e.preventDefault();else if(["smartRoom","module","assetPlace","route"].includes(tool)){onToolChange?.("select");e.preventDefault();}return;}if((e.ctrlKey||e.metaKey)&&k==="z"&&onUndo){e.preventDefault();e.shiftKey?onRedo?.():onUndo();return;}if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(["arrowleft","arrowright","arrowup","arrowdown"].includes(k)&&tool==="select"&&studio&&selection.length&&onBatchChange){
     if(e.repeat){e.preventDefault();return;}
     const grid=gridMetrics(map),dx=k==="arrowleft"?-1:k==="arrowright"?1:0,dy=k==="arrowup"?-1:k==="arrowdown"?1:0;
     const x=e.shiftKey||!map.snap?1/map.width:grid.stepX,y=e.shiftKey||!map.snap?1/map.height:grid.stepY;onBatchChange(moveGroup(selection,dx*x,dy*y));e.preventDefault();
    }else if(k in toolKeys&&(studio||["v","h","m"].includes(k))){onToolChange?.(toolKeys[k as keyof typeof toolKeys]);e.preventDefault();}
    else if(k==="f"||k==="home"){setCamera(defaultCamera());e.preventDefault();}
    else if(k==="+"||k==="="||k==="-"){zoomBy(k==="-"?1/1.2:1.2);e.preventDefault();}
    else if(k==="g"){setLocalGrid(v=>!v);e.preventDefault();}
    else if(k==="enter"&&poly.length){if(tool==="wallChain"&&poly.length>=2||tool==="polygon"&&poly.length>=3){onElementChange?.(newElement(tool==="wallChain"?"wall":"polygon",poly,activeLayer,drawColor,drawSize,drawText,stamp));setPoly([]);setElementPreview(null);e.preventDefault();}else if(tool==="fogPoly"&&poly.length>=3){onFogRegion?.({kind:"polygon",points:poly});setPoly([]);e.preventDefault();}}
   };
   const up=(e:KeyboardEvent)=>{if(e.key===" ")space.current=false;};const blur=()=>{space.current=false;cancel();};
   window.addEventListener("keydown",down);window.addEventListener("keyup",up);window.addEventListener("blur",blur);
   return()=>{window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",blur);};
  });
  useEffect(()=>{
   setPulse(null);if(!signal||signal.mapId!==map.id||Date.now()-signal.receivedAt>=4000||!warden&&!canSignal(map,signal))return;
   setPulse({x:signal.x,y:signal.y});if(signal.focus&&!warden)setCamera(c=>({...c,center:{x:signal.x,y:signal.y}}));
   const timer=setTimeout(()=>setPulse(null),Math.max(1,4000-(Date.now()-signal.receivedAt)));return()=>clearTimeout(timer);
  },[signal?.id,map.id]);
  const selection=studio&&warden?map.elements.filter(e=>(moduleSelection||e.layer===activeLayer)&&editable(map.layers,e.layer)&&!e.locked&&!e.hidden&&(selectedElements?selectedElements.includes(e.id):e.id===selectedElement)):[];
  const visibleSelection=batchPreview.length?selection.map(e=>batchPreview.find(v=>v.id===e.id)||e):selection;
  const selectedMarker=map.layers.tokens.visible?map.markers.find(m=>m.id===selected):undefined;
  const focusToken=(m:BoardMarker)=>setCamera(c=>({...c,center:{x:m.x,y:m.y},zoom:Math.max(c.zoom,1.5)}));
  const isPan=(e:PointerEvent)=>e.button===1||e.button===2||space.current||tool==="pan";
  const route=selectedMarker&&waypoints.length?[{x:selectedMarker.x,y:selectedMarker.y},...waypoints]:[];
  const invalidRoute=route.length>1&&!warden&&(!routeVisible(map,route)||routeBlocked(map,route));
  function startPan(e:PointerEvent<HTMLDivElement>){
    e.preventDefault();setMenu(null);setPanning(true);panToken.current=(e.target as HTMLElement).closest?.("[data-marker-id]")?.getAttribute("data-marker-id")??"";
    dragging.current={kind:"pan",id:e.pointerId,start:{x:e.clientX,y:e.clientY},origin:camera.center,camera,cells:new Set(),moved:false};e.currentTarget.setPointerCapture(e.pointerId);
  }
  function touchStart(e:PointerEvent<HTMLDivElement>){
   if(e.pointerType!=="touch"||!["pan","select"].includes(tool))return false;
   touches.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(touches.current.size===2){const [a,b]=[...touches.current.values()];cancel();pinch.current={distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),mid:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}};e.currentTarget.setPointerCapture(e.pointerId);return true;}
   return touches.current.size>1;
  }

  function point(e:PointerEvent):Point {
    const el=board.current!,rect=el.getBoundingClientRect();
    return mapPoint({x:e.clientX,y:e.clientY},{left:rect.left+el.clientLeft,top:rect.top+el.clientTop,width:el.clientWidth,height:el.clientHeight});
  }
  function inside(e:PointerEvent){const r=board.current!.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;}
  function start(e:PointerEvent<HTMLDivElement>){
    if(touchStart(e))return;
    if(transform.current||batchDrag.current||tokenResize.current||roomDrag.current)return;
    if(e.button===0||e.button===1||e.button===2)viewport.current?.focus({preventScroll:true});
    if(isPan(e)){startPan(e);return;}
    if(e.button!==0)return;
    setMenu(null);
    if(!inside(e))return;
    const p=point(e);
    if(onSignal&&(signalMode||e.altKey)){const request={mapId:map.id,...p,focus:warden&&signalMode==="focus"};setSignalMode(null);if(warden||canSignal(map,request))onSignal(request);return;}
    if(tool==="route"){if(selectedMarker&&canMove?.(selectedMarker))setWaypoints(v=>v.length<32?[...v,snapTokenPoint(map,p,selectedMarker.style)]:v);return;}
    if(warden&&tool==="calibrate"){if(poly.length===1){onCalibration?.(poly[0],p);setPoly([]);}else setPoly([p]);return;}
    if(warden&&tool==="placeLight"){if(editable(map.layers,"lighting"))onLightPlace?.(p);return;}
    if(warden&&tool==="fogPoly"&&editable(map.layers,"fog")){setPoly(v=>[...v,p]);return;}
    if(warden&&tool==="fogRect"&&editable(map.layers,"fog")){dragging.current={kind:"fogRect",id:e.pointerId,start:p,origin:p,cells:new Set(),moved:false};setPoly([p,p]);e.currentTarget.setPointerCapture(e.pointerId);return;}
    if(studio&&warden){
      if(tool==="smartRoom"&&buildRoom){const q=snapGrid(map,p,true),draft=buildRoom(q,q);roomDrag.current={pointer:e.pointerId,start:q,draft};setConstruction(draft);setRoomOutline([q,q]);e.currentTarget.setPointerCapture(e.pointerId);return;}
      if(tool==="module"&&modulePreview){const plan=modulePreview(snapGrid(map,p,true));if(plan.error)onNotice?.(plan.error);else onModuleCommit?.(plan);return;}
      if(tool==="assetPlace"&&onAssetPlace){onAssetPlace(p);return;}
      if(tool==="stamp"&&stampFootprint){const e=fixtureAt(p);if(!e)onNotice?.("Fixture extends beyond map or object layer is locked.");else onElementChange?.(e);return;}
      if(tool==="select"||tool==="erase"){
       const hit=pickGeometry(map.elements,map.layers,p,width,height,tool==="erase"||!autoLayerSelect?activeLayer:undefined,geometryDetailScale(map));
       if(hit){
        if(tool==="erase"){onElementErase?.(hit.id);return;}
        onSelect("");onElementSelect?.(hit.id,e.shiftKey||e.ctrlKey||e.metaKey);
        if(e.shiftKey||e.ctrlKey||e.metaKey)return;
        const matching=hit.group?map.elements.filter(v=>v.group===hit.group):[];
        const original=selection.some(v=>v.id===hit.id)?selection:matching.length&&matching.every(v=>v.layer===hit.layer)?matching.filter(v=>!v.hidden&&!v.locked&&editable(map.layers,v.layer)):[hit];
        batchDrag.current={pointer:e.pointerId,start:p,original,draft:original};e.currentTarget.setPointerCapture(e.pointerId);return;
       }
      }
      if(tool==="select"&&e.shiftKey&&onBoxSelect){dragging.current={kind:"box",id:e.pointerId,start:p,origin:p,cells:new Set(),moved:false};setPoly([p,p]);e.currentTarget.setPointerCapture(e.pointerId);return;}
      if(tool==="polygon"||tool==="wallChain"){
        if(!editable(map.layers,activeLayer))return;
        const q=snapGrid(map,p,true);const next=[...poly,tool==="wallChain"&&connectWalls?snapWallPoint(map.elements,map.layers,p,width,height)===p?q:snapWallPoint(map.elements,map.layers,p,width,height):q];setPoly(next);
        setElementPreview(newElement(tool==="wallChain"?"wall":"polygon",next,activeLayer,drawColor,drawSize,drawText,stamp));return;
      }
      if(["draw","wall","room","corridor","door","paint","text","stamp","light"].includes(tool)){
        if(!editable(map.layers,activeLayer))return;
        const raw=tool==="draw"||tool==="paint"?p:snapGrid(map,p,["wall","room","door","corridor"].includes(tool));
        doorHost.current=tool==="door"&&anchoredDoor?nearestWall(map.elements,map.layers,p,width,height,16):undefined;
        if(tool==="door"&&anchoredDoor&&!doorHost.current){onNotice?.("Start the hatch on an unlocked visible wall, or choose Free door.");return;}
        const structural=tool==="wall"&&connectWalls?snapWallPoint(map.elements,map.layers,p,width,height):p;
        const q=doorHost.current?.point??(structural===p?raw:structural);
        const element={...newElement(tool==="corridor"?"room":tool as ElementKind,[q,q],activeLayer,drawColor,drawSize,drawText,stamp),...(tool==="corridor"?{name:"Corridor"}:{}),...(tool==="door"?{doorType:"standard"}:{})};
        if(["text","stamp","light"].includes(tool)){onElementChange?.({...element,points:[q]});return;}
        elementDrag.current={id:e.pointerId,start:p,original:element,draft:element,moving:false};setElementPreview(element);
        e.currentTarget.setPointerCapture(e.pointerId);return;
      }
      if(tool==="erase")return;
      onElementSelect?.("");
    }
    if((tool==="pin"||tool==="token")&&editable(map.layers,"tokens")){onPlace?.(snapPoint(map,p));return;}
    if(tool==="measure"){setMeasure(current=>current.length===1?[current[0],p]:[p]);return;}
    if((tool==="reveal"||tool==="hide")&&editable(map.layers,"fog")){const cells=new Set([brushCell(map,p)]);dragging.current={kind:"fog",id:e.pointerId,start:p,origin:p,cells,moved:false};setPaint([...cells]);e.currentTarget.setPointerCapture(e.pointerId);return;}
    onSelect("");
  }
  function markerStart(e:PointerEvent<HTMLButtonElement>,marker:BoardMarker){
    if(e.button!==0||space.current||tool==="pan"||signalMode||e.altKey)return;
    if(tool==="erase"&&studio&&editable(map.layers,"tokens")&&activeLayer==="tokens"&&!marker.style.locked){e.stopPropagation();onMarkerErase?.(marker.id);return;}
    if(!["select","pan"].includes(tool))return;
    if(studio&&activeLayer!=="tokens"&&!autoLayerSelect)return;
    onElementSelect?.("");
    e.stopPropagation();viewport.current?.focus({preventScroll:true});onSelect(marker.id);
    if(!canMove?.(marker)||marker.style.locked||!editable(map.layers,"tokens")||e.button!==0)return;
    dragging.current={kind:"marker",id:e.pointerId,start:{x:e.clientX,y:e.clientY},origin:{x:marker.x,y:marker.y},marker:marker.id,cells:new Set(),moved:false};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function fixtureAt(p:Point):MapElement|null{
   if(!stampFootprint||!editable(map.layers,"objects"))return null;
   const {w,h,rotation}=stampFootprint,grid=gridMetrics(map),at=snapTokenPoint(map,p,{widthCells:w,heightCells:h} as Marker["style"]);
   const a={x:at.x-w*grid.stepX/2,y:at.y-h*grid.stepY/2},b={x:at.x+w*grid.stepX/2,y:at.y+h*grid.stepY/2};
   if(a.x<-.00001||a.y<-.00001||b.x>1.00001||b.y>1.00001)return null;
   return {...newElement("stamp",[a,b],"objects",drawColor,drawSize,"",stamp),facing:rotation,shared:false};
  }
  function move(e:PointerEvent){
    if(inside(e)&&(tool==="module"||tool==="assetPlace"||tool==="stamp")){const p=point(e);setCursor(p);if(tool==="module")setConstruction(modulePreview?.(snapGrid(map,p,true))??null);}
    const rd=roomDrag.current;if(rd&&rd.pointer===e.pointerId&&buildRoom){const q=snapGrid(map,point(e),true);rd.draft=buildRoom(rd.start,q);setConstruction(rd.draft);setRoomOutline([rd.start,q]);return;}
    if(tool==="calibrate"){if(board.current&&inside(e))setCursor(point(e));else setCursor(null);}
    const bd=batchDrag.current;if(bd&&bd.pointer===e.pointerId){const p=point(e),a=snapPoint(map,bd.start),b=snapPoint(map,p);const dx=map.snap?b.x-a.x:p.x-bd.start.x,dy=map.snap?b.y-a.y:p.y-bd.start.y;const result=smart&&(!map.snap||map.gridMode==="none")?smartMove(bd.original,map.elements.filter(v=>v.layer===activeLayer),dx,dy,width,height):{elements:moveGroup(bd.original,dx,dy),guides:{}};bd.draft=result.elements;setBatchPreview(connectedPreview(result.elements));setGuides(result.guides);return;}
    if(e.pointerType==="touch"&&touches.current.has(e.pointerId)){touches.current.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinch.current&&touches.current.size===2){const [a,b]=[...touches.current.values()],distance=Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2},old=pinch.current;const el=viewport.current!.getBoundingClientRect();setCamera(c=>{const dims=cameraRect(c,size,map,immersive?0:32),z=zoomAt(c,c.zoom*distance/old.distance,{x:old.mid.x-el.left-el.width/2,y:old.mid.y-el.top-el.height/2},dims);return panCamera(z,mid.x-old.mid.x,mid.y-old.mid.y,cameraRect(z,size,map,immersive?0:32));});pinch.current={distance,mid};return;}}
    const ed=elementDrag.current;
    if(ed&&ed.id===e.pointerId){
      const p=point(e);
      if(ed.moving){const at=snapPoint(map,p),orig=snapPoint(map,ed.start);ed.draft=translateElement(ed.original,at.x-orig.x,at.y-orig.y);}
      else if(ed.original.kind==="draw"||ed.original.kind==="paint"){
        if(ed.draft.points.length<500){const last=ed.draft.points[ed.draft.points.length-1];if(Math.hypot(last.x-p.x,last.y-p.y)>.002)ed.draft={...ed.draft,points:[...ed.draft.points,p]};}
      } else if(ed.original.kind==="door"&&doorHost.current){ed.draft={...ed.original,points:doorAlongWall(doorHost.current,p,width,height,Math.min(width*gridMetrics(map).stepX,height*gridMetrics(map).stepY)*.65)};}
      else {const target=ed.original.kind==="wall"&&connectWalls?snapWallPoint(map.elements,map.layers,p,width,height):p;ed.draft={...ed.original,points:[ed.original.points[0],target===p?snapGrid(map,p,["wall","room","door"].includes(ed.original.kind)):target]};}
      setElementPreview(ed.draft);return;
    }
    const d=dragging.current;if(!d||d.id!==e.pointerId)return;
    if(d.kind==="fogRect"||d.kind==="box"){setPoly([d.origin,point(e)]);return;}
    if(d.kind==="pan"){const dx=e.clientX-d.start.x,dy=e.clientY-d.start.y;if(Math.hypot(dx,dy)>3)d.moved=true;if(d.moved&&d.camera)setCamera(panCamera(d.camera,dx,dy,cameraRect(d.camera,size,map,immersive?0:32)));return;}
    if(d.kind==="marker"){
      if(Math.hypot(e.clientX-d.start.x,e.clientY-d.start.y)>3)d.moved=true;
      if(d.moved)setPreview({id:d.marker!,point:snapTokenPoint(map,{x:d.origin.x+(e.clientX-d.start.x)/width,y:d.origin.y+(e.clientY-d.start.y)/height},map.markers.find(m=>m.id===d.marker)!.style)});
    }
    if(d.kind==="fog"&&inside(e)){
      const p=point(e),steps=Math.max(1,Math.ceil(gridDistance(map,p,d.start)*2));
      for(let i=0;i<=steps;i++)d.cells.add(brushCell(map,{x:d.start.x+(p.x-d.start.x)*i/steps,y:d.start.y+(p.y-d.start.y)*i/steps}));
      d.start=p;setPaint([...d.cells]);
    }
  }
  function end(e:PointerEvent){
    touches.current.delete(e.pointerId);if(pinch.current){if(touches.current.size<2)pinch.current=null;return;}
    const rd=roomDrag.current;if(rd&&rd.pointer===e.pointerId){roomDrag.current=null;setConstruction(null);setRoomOutline(null);const plan=buildRoom?.(rd.start,snapGrid(map,point(e),true))??rd.draft;if(plan.error)onNotice?.(plan.error);else onRoomCommit?.(plan);return;}
    const bd=batchDrag.current;if(bd&&bd.pointer===e.pointerId){batchDrag.current=null;setBatchPreview([]);setGuides({});if(JSON.stringify(bd.original)!==JSON.stringify(bd.draft))onBatchChange?.(bd.draft);return;}
    const ed=elementDrag.current;if(ed&&ed.id===e.pointerId){elementDrag.current=null;setElementPreview(null);
      if(ed.original.kind==="door"&&doorHost.current){const host=doorHost.current;doorHost.current=undefined;const door={...ed.draft,points:doorAlongWall(host,point(e),width,height,Math.min(width*gridMetrics(map).stepX,height*gridMetrics(map).stepY)*.65)};onDoorInsert?.(door);}
      else if(ed.moving||ed.draft.points.length>2||Math.hypot(ed.draft.points[0].x-ed.draft.points[1].x,ed.draft.points[0].y-ed.draft.points[1].y)>.001)onElementChange?.(ed.draft);
      return;
    }
    const d=dragging.current;if(!d||d.id!==e.pointerId)return;
    dragging.current=null;
    if(d.kind==="pan"){setPanning(false);if(e.button===2&&!d.moved&&panToken.current){onSelect(panToken.current);const r=viewport.current!.getBoundingClientRect();setMenu({id:panToken.current,x:Math.max(0,Math.min(r.width-180,e.clientX-r.left)),y:Math.max(0,Math.min(r.height-190,e.clientY-r.top))});}panToken.current="";return;}
    if(d.kind==="marker"&&d.moved)onMove?.(d.marker!,snapTokenPoint(map,{x:d.origin.x+(e.clientX-d.start.x)/width,y:d.origin.y+(e.clientY-d.start.y)/height},map.markers.find(m=>m.id===d.marker)!.style));
    if(d.kind==="fog")onFog?.([...d.cells]);
    if(d.kind==="box"){onBoxSelect?.(selectBox(map.elements.filter(v=>v.layer===activeLayer),d.origin,point(e)));setPoly([]);}
    if(d.kind==="fogRect"){onFogRegion?.({kind:"rect",points:[d.origin,point(e)]});setPoly([]);}
    setPreview(null);setPaint([]);
  }
  function connectedPreview(updates:MapElement[]){
   if(!connectWalls)return updates;
   const result=propagateJoints(map.elements,updates,map.layers);
   return result?result.filter((e,i)=>e!==map.elements[i]):updates;
  }
  function cancel(){setRoomOutline(null);roomDrag.current=null;doorHost.current=undefined;setConstruction(null);latestResize.current=null;transform.current=null;batchDrag.current=null;setBatchPreview([]);setGuides({});tokenResize.current=null;setResizePreview(null);setPanning(false);elementDrag.current=null;setElementPreview(null);dragging.current=null;setPreview(null);setPaint([]);setPoly([]);}
  const revealed=new Set(map.revealed);
  for(const cell of paint)tool==="reveal"?revealed.add(cell):revealed.delete(cell);
  const distance=measure.length===2?(gridDistance(map,measure[0],measure[1])*map.scale).toFixed(1):null;
  const advanced=map.fogState?fogProfile(map,fogAudience):null,g=gridMetrics(map);
  const calibrationDraft=tool==="calibrate"&&poly.length===1&&cursor&&calibrationSpan?calibrateGrid(poly[0],cursor,calibrationSpan.columns,calibrationSpan.rows):null;
  const commands:Command[]=[
    ...Object.entries(toolKeys).filter(([k])=>studio||["v","h","m"].includes(k)).filter(()=>!!onToolChange).map(([k,t])=>({label:t==="select"?"Select":t[0].toUpperCase()+t.slice(1),group:"Tools",hint:k.toUpperCase(),run:()=>onToolChange?.(t)})),
    ...(warden&&!studio&&onToolChange?[{label:"Add pin",group:"Tools",run:()=>onToolChange("pin")},{label:"Add token",group:"Tools",run:()=>onToolChange("token")},...(map.fog?[{label:"Reveal fog",group:"Tools",run:()=>onToolChange("reveal")},{label:"Conceal fog",group:"Tools",run:()=>onToolChange("hide")}]:[])]:[]),
    ...(onGridSettings?[{label:"Grid calibration",group:"Tools",run:onGridSettings}]:[]),
    ...(studio?[{label:"Smart room",group:"Tools",run:()=>onToolChange?.("smartRoom")},{label:"Wall chain",group:"Tools",run:()=>onToolChange?.("wallChain")},{label:"Polygon room",group:"Tools",run:()=>onToolChange?.("polygon")},...([{label:"Corridor",tool:"corridor"},{label:"Paint floor",tool:"paint"},{label:"Add pin",tool:"pin"},{label:"Add token",tool:"token"},{label:"Place light",tool:"light"},{label:"Reveal fog",tool:"reveal"},{label:"Conceal fog",tool:"hide"}] as {label:string;tool:MapTool}[]).map(t=>({label:t.label,group:"Tools",run:()=>onToolChange?.(t.tool)})),{label:"Toggle smart guides",group:"Editing",run:toggleSmart}]:[]),
    {label:"Fit map",group:"Camera",hint:"F",run:()=>setCamera(defaultCamera())},{label:"Zoom in",group:"Camera",hint:"+",run:()=>zoomBy(1.2)},{label:"Zoom out",group:"Camera",hint:"−",run:()=>zoomBy(1/1.2)},{label:"Toggle grid display",group:"Camera",hint:"G",run:()=>setLocalGrid(v=>!v)},
    ...(onUndo?[{label:"Undo",group:"Editing",hint:"Ctrl Z",run:onUndo}]:[]),...(onRedo?[{label:"Redo",group:"Editing",run:onRedo}]:[]),
    ...(onInspect?[{label:"Open inspector",group:"Workspace",run:onInspect}]:[]),...(onRoll?[{label:"Roll dice",group:"Session",run:onRoll}]:[]),
    ...(selectedMarker?[{label:"Focus selected token",group:"Camera",run:()=>focusToken(selectedMarker)}]:[]),
    ...(selectedMarker&&canMove?.(selectedMarker)&&onToolChange?[{label:"Plan movement route",group:"Tactical",run:()=>onToolChange("route")}]:[]),
    ...(selection.length&&onBatchChange?[{label:"Rotate selection 15°",group:"Editing",run:()=>onBatchChange(transformObjects(selection,1,15,map.width/map.height))}]:[]),
    ...(selection.length&&onDuplicate?[{label:"Duplicate selection",group:"Editing",run:onDuplicate}]:[])
  ];
  function toggleSmart(){setSmart(v=>{try{localStorage.setItem("mothership.map.smartGuides",String(!v));}catch{}return !v;});}
  const closePalette=()=>{setPalette(false);viewport.current?.focus({preventScroll:true});};
  const sb=visibleSelection.length?bounds(visibleSelection):null;
  const shapes=poly.map(p=>`${p.x*1000},${p.y*1000}`).join(" ");
  return <div className="map-board-shell">
    <div className="map-camera"><span>{map.gridMode==="none"?"Gridless":map.calibration?`${(g.stepX*map.width).toFixed(1)} × ${(g.stepY*map.height).toFixed(1)} px · aligned ${map.gridMode}`:`${map.cols} × ${map.rows} ${map.gridMode} grid`}</span><div className="map-camera-controls"><button type="button" className="map-command-button" title="Search map tools (Ctrl+K)" onClick={()=>{cancel();setPalette(true);}}>Commands <kbd>Ctrl K</kbd></button>{studio&&<button type="button" aria-pressed={smart} title="Snap edges and centers when grid snapping is off" onClick={toggleSmart}>Guides {smart?(map.snap&&map.gridMode!=="none"?"standby":"on"):"off"}</button>}{warden&&<><button type="button" title="Warden display only" aria-label="Toggle local lighting preview" aria-pressed={showLighting} onClick={()=>setShowLighting(v=>!v)}>{showLighting?"Lights on":"Lights off"}</button>{map.fog&&<button type="button" title="Warden display only" aria-label="Toggle local fog preview" aria-pressed={showFog} onClick={()=>setShowFog(v=>!v)}>{showFog?"Fog on":"Fog off"}</button>}</>}
      {onSignal&&<><button type="button" aria-pressed={signalMode==="ping"} onClick={()=>setSignalMode(m=>m==="ping"?null:"ping")}>{signalMode==="ping"?"Click map":"Ping"}</button>{warden&&<button type="button" aria-pressed={signalMode==="focus"} onClick={()=>setSignalMode(m=>m==="focus"?null:"focus")}>{signalMode==="focus"?"Click area":"Focus crew"}</button>}</>}<button type="button" aria-label="Zoom out" disabled={zoom<=.25} onClick={()=>zoomBy(1/1.2)}>−</button><span>{Math.round(zoom*100)}%</span><button type="button" aria-label="Zoom in" disabled={zoom>=MAX_MAP_ZOOM} onClick={()=>zoomBy(1.2)}>+</button><button type="button" onClick={()=>setCamera(defaultCamera())}>Fit</button>
    </div></div>
    {tool==="route"&&selectedMarker&&<div className="map-poly-bar tactical-route-bar"><span>{waypoints.length?routeDistance(map,route).toFixed(1)+" "+map.unit+" · "+waypoints.length+" waypoints":"Click to add waypoints"}</span>{invalidRoute&&<span role="alert">Route unavailable</span>}<button type="button" disabled={!waypoints.length||invalidRoute||!canMove?.(selectedMarker)} onClick={()=>{onMove?.(selectedMarker.id,waypoints[waypoints.length-1],waypoints);onToolChange?.("select");}}>Confirm move</button><button type="button" disabled={!waypoints.length} onClick={()=>setWaypoints(v=>v.slice(0,-1))}>Undo point</button><button type="button" onClick={()=>onToolChange?.("select")}>Cancel</button></div>}
    {studio&&(tool==="polygon"||tool==="wallChain")&&<div className="map-poly-bar"><span>{poly.length} vertices</span><button type="button" disabled={poly.length<(tool==="wallChain"?2:3)} onClick={()=>{onElementChange?.(newElement(tool==="wallChain"?"wall":"polygon",poly,activeLayer,drawColor,drawSize,drawText,stamp));setPoly([]);setElementPreview(null);}}>{tool==="wallChain"?"Finish wall chain":"Finish polygon"}</button><button type="button" onClick={()=>{setPoly([]);setElementPreview(null);}}>{tool==="wallChain"?"Cancel wall chain":"Cancel polygon"}</button></div>}
    {tool==="calibrate"&&<div className="map-poly-bar"><span>{poly.length?"Click opposite grid intersection":"Click first grid intersection"}</span><button type="button" aria-pressed={gridPreview} onClick={()=>setGridPreview(v=>!v)}>Live grid {gridPreview?"on":"off"}</button><button type="button" onClick={()=>setPoly([])}>Restart points</button><button type="button" onClick={()=>onToolChange?.("select")}>Cancel</button>{calibrationError&&<span role="alert">{calibrationError}</span>}</div>}
    {tool==="fogPoly"&&<div className="map-poly-bar"><span>{poly.length} vertices</span><button disabled={poly.length<3} type="button" onClick={()=>{onFogRegion?.({kind:"polygon",points:poly});setPoly([]);}}>Finish fog polygon</button><button type="button" onClick={()=>setPoly([])}>Cancel polygon</button></div>}
    <div ref={viewport} onDragOver={e=>{if(studio&&onAssetDrop)e.preventDefault();}} onDrop={e=>{e.preventDefault();if(!board.current||!onAssetDrop)return;const id=e.dataTransfer.getData("application/x-mothership-asset");if(id){const r=board.current.getBoundingClientRect();if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)onAssetDrop(id,mapPoint({x:e.clientX,y:e.clientY},r),e.dataTransfer.getData("application/x-mothership-asset-mode")==="prop"?"prop":"token");}}} className={`map-viewport tool-${tool}${panning?" is-panning":""}`} aria-label="Interactive map" tabIndex={0} onContextMenu={e=>e.preventDefault()} onPointerDown={start} onPointerMove={move} onPointerLeave={()=>{setCursor(null);if(!roomDrag.current)setConstruction(null);}} onPointerUp={end} onLostPointerCapture={()=>{if(dragging.current||elementDrag.current||batchDrag.current||transform.current||roomDrag.current)cancel();}} onPointerCancel={e=>{touches.current.delete(e.pointerId);pinch.current=null;cancel();}}>
      <div ref={board} className="map-stage" style={rect}>
        {map.layers.background.visible&&map.image&&<img className="map-background" alt="" draggable={false} src={map.image} style={{opacity:map.layers.background.opacity}}/>}
        <MapGeometry detail={geometryDetailScale(map)} elements={batchPreview.length?map.elements.map(e=>batchPreview.find(v=>v.id===e.id)||e):map.elements} layers={map.layers} selected={selectedElement} selectedIds={selectedElements} preview={elementPreview} extraPreview={tool==="stamp"&&cursor&&stampFootprint?(()=>{const e=fixtureAt(cursor);return e?[{...e,id:"fixture-preview"}]:[];})():construction?.elements} activeLayer={tool==="select"&&autoLayerSelect?undefined:activeLayer} interactive={studio&&warden&&["select","erase"].includes(tool)} onStart={()=>{}}/>
        {(!warden||showLighting)&&<LightingOverlay map={map} warden={warden}/>}
        {(localGrid||tool==="calibrate"&&gridPreview)&&<GridOverlay map={calibrationDraft&&gridPreview?{...map,grid:true,gridMode:"square",gridColor:"#63e1d5",gridOpacity:.9,calibration:calibrationDraft}:map}/>}
        {tool==="smartRoom"&&roomOutline&&<svg className="map-edit-preview" viewBox="0 0 1000 1000" preserveAspectRatio="none"><rect x={Math.min(roomOutline[0].x,roomOutline[1].x)*1000} y={Math.min(roomOutline[0].y,roomOutline[1].y)*1000} width={Math.abs(roomOutline[0].x-roomOutline[1].x)*1000} height={Math.abs(roomOutline[0].y-roomOutline[1].y)*1000} stroke={construction?.error?"#ee8071":"#7de2c7"} fill={construction?.error?"#ee80711a":"none"} strokeDasharray="5 3" vectorEffect="non-scaling-stroke" strokeWidth="2"/></svg>}
        {tool==="calibrate"&&cursor&&<svg className="map-edit-preview" viewBox="0 0 1000 1000" preserveAspectRatio="none"><path d={`M${cursor.x*1000} 0v1000 M0 ${cursor.y*1000}h1000`} stroke="#63e1d5" strokeWidth="1" vectorEffect="non-scaling-stroke" strokeDasharray="5 3"/></svg>}
        {selectedMarker&&((tool==="route"?route:selectedMarker.lastPath)?.length??0)>1&&<svg className="map-edit-preview tactical-path" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-label="Movement path"><polyline points={(tool==="route"?route:selectedMarker.lastPath??[]).map(p=>p.x*1000+","+p.y*1000).join(" ")} fill="none" stroke={invalidRoute?"#ee8071":"#72e0cb"} strokeWidth="3" vectorEffect="non-scaling-stroke" strokeDasharray={tool==="route"?"6 4":"3 5"}/>{(tool==="route"?route:selectedMarker.lastPath??[]).slice(1).map((p,i)=><circle key={i} cx={p.x*1000} cy={p.y*1000} r="5" fill="#e9c776" stroke="#13171d" vectorEffect="non-scaling-stroke"/>)}</svg>}
        {map.fog&&(!warden||showFog&&map.layers.fog.visible)&&advanced&&<svg className={`map-fog-mask ${warden?"is-warden":""}`} viewBox={`0 0 ${FOG_SIZE} ${FOG_SIZE}`} preserveAspectRatio="none" style={{opacity:warden?map.layers.fog.opacity:1}} aria-label="Fog of war"><path d={maskPath(advanced.visible,false)} fill={warden?"#0e1219b8":"#101319"}/><path d={maskPath(advanced.explored,false)} fill={warden?"#0b111c55":"#070b10"}/></svg>}
        {map.fog&&(!warden||showFog&&map.layers.fog.visible)&&!advanced&&<svg className="map-fog-mask" viewBox={`0 0 ${map.cols} ${map.rows}`} preserveAspectRatio="none" style={{opacity:warden?map.layers.fog.opacity:1}} aria-label="Fog of war"><path d={legacyFogPath(map.cols,map.rows,revealed)} fill={warden?"#0e1219b8":"#101319"}/></svg>}
        {studio&&warden&&elementPreview&&tool==="select"&&elementDrag.current&&<svg className="map-vector-grid map-edit-preview" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><path d={`M${elementPreview.points[0].x*1000} 0v1000 M0 ${elementPreview.points[0].y*1000}h1000`} stroke="#e4c578" strokeWidth="1" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" opacity=".8"/></svg>}{paint.length>0&&<svg className="map-vector-grid map-edit-preview" viewBox="0 0 1000 1000" preserveAspectRatio="none">{paint.map(c=><polygon key={c} points={brushVertices(map,c).map(p=>`${p.x*1000},${p.y*1000}`).join(" ")} fill={tool==="reveal"?"#ffe17b44":"#07101ba0"} stroke="#f4d779" strokeWidth="1"/>)}</svg>}
        {map.layers.tokens.visible&&map.markers.map(marker=>{const p=preview?.id===marker.id?preview.point:marker;const style=resizePreview?.id===marker.id?{...marker.style,widthCells:resizePreview.w,heightCells:resizePreview.h}:marker.style;const dims=marker.kind==="pin"?{width:28*marker.style.size,height:28*marker.style.size}:tokenPixels(map,style,width,height);return <Fragment key={marker.id}><button key={marker.id} type="button" data-marker-id={marker.id} onDoubleClick={()=>{onSelect(marker.id);if(marker.journalId&&onJournal)onJournal(marker.journalId);else onInspect?.();}} aria-label={`Map marker: ${marker.label}`} title={marker.label} className={`map-marker marker-${marker.kind} ${selected===marker.id?"is-selected":""} ${warden&&"shared" in marker&&!marker.shared?"is-private":""}`} style={{left:`${p.x*100}%`,top:`${p.y*100}%`,opacity:map.layers.tokens.opacity,pointerEvents:studio&&activeLayer!=="tokens"&&!(autoLayerSelect&&tool==="select")?"none":undefined}} onPointerDown={e=>markerStart(e,marker)} onClick={e=>{if(e.detail===0)onSelect(marker.id);}}><span className={marker.style.image?"map-token-image":""} style={{width:dims.width,height:dims.height,fontSize:Math.min(20,Math.max(7,Math.min(dims.width,dims.height)*.40)),transform:`rotate(${marker.style.rotation}deg)`,borderColor:marker.style.border,background:marker.style.image||marker.style.color!=="#26333b"?marker.style.color:undefined}}>
          {marker.style.image?<img src={marker.style.image} alt="" draggable={false}/>:marker.kind==="pin"?"◆":marker.kind==="hostile"?"!":marker.kind==="object"?"□":marker.label.slice(0,2).toUpperCase()||"?"}</span>
          {marker.style.showLabel&&<small style={{top:dims.height+3}}>{marker.label}</small>}
          {marker.style.showHealth&&<i className="map-token-health" style={{width:dims.width,top:-7}}><b style={{width:`${Math.min(100,100*marker.style.health/marker.style.maxHealth)}%`}}/></i>}
          {(marker.style.status||((warden||marker.style.showHealth)&&marker.linkedStatus))&&<em className="map-token-status" title={marker.style.status||marker.linkedStatus}>{(marker.style.status||marker.linkedStatus||"").slice(0,8)}</em>}</button>{warden&&onResizeMarker&&selected===marker.id&&marker.kind!=="pin"&&!marker.style.locked&&canMove?.(marker)&&tool==="select"&&<button type="button" className="token-resize-handle" aria-label="Resize token footprint" style={{left:`calc(${p.x*100}% + ${dims.width/2}px)`,top:`calc(${p.y*100}% + ${dims.height/2}px)`}} onPointerDown={e=>{e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);tokenResize.current={id:marker.id,pointer:e.pointerId,x:e.clientX,y:e.clientY,w:style.widthCells,h:style.heightCells};}} onPointerMove={e=>{e.stopPropagation();const d=tokenResize.current;if(!d||d.pointer!==e.pointerId)return;const unit=tokenPixels(map,{...style,widthCells:1,heightCells:1},width,height);const quant=(v:number)=>Math.max(.5,Math.min(8,Math.round(v*2)/2));latestResize.current={id:d.id,w:quant(d.w+2*(e.clientX-d.x)/unit.width),h:quant(d.h+2*(e.clientY-d.y)/unit.height)};setResizePreview(latestResize.current);}} onPointerUp={e=>{e.stopPropagation();const d=tokenResize.current;if(d&&latestResize.current)onResizeMarker(d.id,latestResize.current.w,latestResize.current.h);latestResize.current=null;tokenResize.current=null;setResizePreview(null);}} onPointerCancel={()=>{latestResize.current=null;tokenResize.current=null;setResizePreview(null);}}><span aria-hidden="true" className="float-resize-mark"/></button>}</Fragment>})}
        {(["calibrate","fogRect","fogPoly"].includes(tool)||dragging.current?.kind==="box")&&poly.length>0&&<svg className="map-vector-grid map-edit-preview" viewBox="0 0 1000 1000" preserveAspectRatio="none">{(tool==="fogRect"||dragging.current?.kind==="box")&&poly.length===2?<rect x={1000*Math.min(poly[0].x,poly[1].x)} y={1000*Math.min(poly[0].y,poly[1].y)} width={1000*Math.abs(poly[0].x-poly[1].x)} height={1000*Math.abs(poly[0].y-poly[1].y)} fill="#ffca4b44" stroke="#ffc94b" strokeWidth="2"/>:tool==="fogPoly"?<polygon points={shapes} fill="#ffca4b44" stroke="#ffc94b" strokeWidth="2"/>:null}{poly.map((p,i)=><g key={i}><circle cx={p.x*1000} cy={p.y*1000} r="7" stroke="#fff" strokeWidth="2" fill="#f3b936"/></g>)}</svg>}
        {tool==="select"&&sb&&onBatchChange&&<div className="map-selection-outline" style={{left:`${sb.left*100}%`,top:`${sb.top*100}%`,width:`${(sb.right-sb.left)*100}%`,height:`${(sb.bottom-sb.top)*100}%`}}>
          {!(visibleSelection.length===1&&["wall","door","polygon"].includes(visibleSelection[0].kind)&&visibleSelection[0].points.length<=30)&&sb.right-sb.left>.0001&&sb.bottom-sb.top>.0001&&(["nw","ne","sw","se"] as Corner[]).map(c=><button type="button" key={c} className={"map-selection-handle handle-"+c} aria-label={"Resize selection "+c} onPointerDown={e=>{if(e.button!==0||space.current)return;e.stopPropagation();e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);transform.current={pointer:e.pointerId,corner:c,original:selection,draft:selection};}} onPointerMove={e=>{const d=transform.current;if(!d||d.pointer!==e.pointerId)return;e.stopPropagation();d.draft=resizeSelection(d.original,d.corner,snapGrid(map,point(e),true),e.shiftKey);setBatchPreview(connectedPreview(d.draft));}} onPointerUp={e=>{e.stopPropagation();const d=transform.current;if(d&&d.pointer===e.pointerId&&JSON.stringify(d.original)!==JSON.stringify(d.draft))onBatchChange(d.draft);transform.current=null;setBatchPreview([]);}} onPointerCancel={cancel}/>)}
        </div>}
        {tool==="select"&&onBatchChange&&visibleSelection.length===1&&["wall","door","polygon"].includes(visibleSelection[0].kind)&&visibleSelection[0].points.length<=30&&visibleSelection[0].points.map((p,i)=><button type="button" key={i} className="map-vertex-handle" aria-label={"Move vertex "+(i+1)} style={{left:`${p.x*100}%`,top:`${p.y*100}%`}} onPointerDown={e=>{if(e.button!==0||space.current)return;e.stopPropagation();e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);transform.current={pointer:e.pointerId,corner:"se",vertex:i,original:selection,draft:selection};}} onPointerMove={e=>{const d=transform.current;if(!d||d.pointer!==e.pointerId||d.vertex===undefined)return;e.stopPropagation();const raw=point(e),snapped=connectWalls&&["wall","door"].includes(d.original[0].kind)?snapWallPoint(map.elements,map.layers,raw,width,height,d.original[0].id):raw;const next=snapped===raw?snapGrid(map,raw,true):snapped;d.draft=d.original.map(v=>({...v,points:v.points.map((q,j)=>j===d.vertex?next:q)}));setBatchPreview(connectedPreview(d.draft));}} onPointerUp={e=>{e.stopPropagation();const d=transform.current;if(d&&JSON.stringify(d.original)!==JSON.stringify(d.draft))onBatchChange(d.draft);transform.current=null;setBatchPreview([]);}} onPointerCancel={cancel}/>)}
        {(guides.x!==undefined||guides.y!==undefined)&&<svg className="map-smart-guides" viewBox="0 0 1000 1000" preserveAspectRatio="none"><path d={(guides.x===undefined?"":`M${guides.x*1000} 0v1000 `)+(guides.y===undefined?"":`M0 ${guides.y*1000}h1000`)} stroke="#63e1d5" strokeWidth="1.5" strokeDasharray="4 3" vectorEffect="non-scaling-stroke"/></svg>}
        {tool==="assetPlace"&&assetGhost&&cursor&&<div className="studio-asset-ghost" style={{left:`${snapTokenPoint(map,cursor,{widthCells:assetGhost.w,heightCells:assetGhost.h} as Marker["style"]).x*100}%`,top:`${snapTokenPoint(map,cursor,{widthCells:assetGhost.w,heightCells:assetGhost.h} as Marker["style"]).y*100}%`,width:assetGhost.w*g.stepX*width,height:assetGhost.h*g.stepY*height*(map.gridMode==="hex"?4/3:1)}}><img src={assetGhost.image} alt="" style={{transform:`rotate(${assetGhost.rotation}deg)`}}/></div>}
        {pulse&&(warden||canSignal(map,{mapId:map.id,...pulse,focus:false}))&&<div className="map-ping" role="status" aria-label="Map ping" style={{left:`${pulse.x*100}%`,top:`${pulse.y*100}%`}}/>}
        {measure.length>0&&<div className="map-measure">{measure.map((p,i)=><i key={i} style={{left:`${p.x*100}%`,top:`${p.y*100}%`}}/>)}{distance&&<b className="map-measure-line" style={{left:`${measure[0].x*100}%`,top:`${measure[0].y*100}%`,width:Math.hypot((measure[1].x-measure[0].x)*width,(measure[1].y-measure[0].y)*height),transform:`rotate(${Math.atan2((measure[1].y-measure[0].y)*height,(measure[1].x-measure[0].x)*width)}rad)`}}/>}{distance&&<span style={{left:`${(measure[0].x+measure[1].x)/2*100}%`,top:`${(measure[0].y+measure[1].y)/2*100}%`}}>{distance} {map.unit}</span>}</div>}
      </div>
      {menu&&selectedMarker&&menu.id===selectedMarker.id&&<div className="map-context-menu" style={{left:menu.x,top:menu.y}} onPointerDown={e=>e.stopPropagation()}><strong>{selectedMarker.label}</strong><button type="button" onClick={()=>{focusToken(selectedMarker);setMenu(null);}}>Focus token</button><button type="button" onClick={()=>{onInspect?.();setMenu(null);}}>Token details</button>{warden&&onArtwork&&<button type="button" disabled={!editable(map.layers,"tokens")} onClick={()=>{onArtwork(selectedMarker.id);setMenu(null);}}>Change artwork</button>}{onRoll&&<button type="button" onClick={()=>{onRoll();setMenu(null);}}>Roll dice</button>}<button type="button" onClick={()=>setMenu(null)}>Close</button></div>}
    </div>
    {construction&&["smartRoom","module"].includes(tool)&&<div className={"studio-construction-status"+(construction.error?" is-invalid":"")} role="status">{construction.detail}</div>}
    {palette&&<CommandPalette commands={commands} close={closePalette}/>}
    {studio&&tool==="select"&&selection.length>0&&<div className="map-selection-actions"><strong>{selection.length} selected</strong><span>{visibleSelection.length===1&&["wall","door","polygon"].includes(visibleSelection[0].kind)?"Drag cyan vertices · Arrow keys nudge":"Drag to move · Shift + resize to constrain"}</span>{onInspect&&<button type="button" onClick={onInspect}>Properties</button>}{onBatchChange&&<button type="button" onClick={()=>onBatchChange(transformObjects(selection,1,moduleSelection||selection.some(v=>v.kind==="stamp"&&v.points.length===2)?90:15,map.width/map.height))}>Rotate {moduleSelection||selection.some(v=>v.kind==="stamp"&&v.points.length===2)?"90°":"15°"}</button>}{onDuplicate&&<button type="button" onClick={onDuplicate}>Duplicate</button>}{onDeleteSelection&&<button type="button" onClick={onDeleteSelection}>Delete</button>}<button type="button" onClick={()=>onElementSelect?.("")}>Deselect</button></div>}
    {selectedMarker&&<div className={"map-token-hud tactical-hud"+(immersive?"":" tactical-inline")}><strong>{selectedMarker.label}</strong>{selectedMarker.style.showHealth&&<span className="tactical-health" data-health={selectedMarker.style.health===0?"critical":selectedMarker.style.health/selectedMarker.style.maxHealth<.4?"low":"normal"}>HP {selectedMarker.style.health}/{selectedMarker.style.maxHealth}</span>}{selectedMarker.style.status&&<span>{selectedMarker.style.status}</span>}{(warden||selectedMarker.style.showHealth)&&selectedMarker.linkedStatus&&<span className="tactical-status">{selectedMarker.linkedStatus}</span>}{canMove?.(selectedMarker)&&onToolChange&&<button type="button" aria-pressed={tool==="route"} onClick={()=>onToolChange(tool==="route"?"select":"route")}>Route</button>}{warden&&onExplore&&map.fog&&<button type="button" onClick={()=>onExplore(selectedMarker.id)} disabled={!("shared" in selectedMarker&&selectedMarker.shared&&selectedMarker.kind==="crew"&&selectedMarker.characterId)||!editable(map.layers,"fog")}>Reveal nearby</button>}{warden&&onFlashlight&&<button type="button" disabled={!editable(map.layers,"lighting")} aria-pressed={map.lighting.sources.some(l=>l.kind==="flashlight"&&l.markerId===selectedMarker.id&&l.enabled)} onClick={()=>onFlashlight(selectedMarker.id)}>{map.lighting.sources.some(l=>l.kind==="flashlight"&&l.markerId===selectedMarker.id&&l.enabled)?"Light on":"Flashlight"}</button>}{selectedMarker.targetMapId&&onNavigate&&<button type="button" onClick={()=>onNavigate(selectedMarker.targetMapId!)}>Open destination</button>}{selectedMarker.journalId&&onJournal&&<button type="button" onClick={()=>onJournal(selectedMarker.journalId!)}>Journal</button>}<button type="button" onClick={()=>focusToken(selectedMarker)}>Focus</button>{onInspect&&<button type="button" onClick={onInspect}>Details</button>}{warden&&onArtwork&&<button type="button" disabled={!editable(map.layers,"tokens")} onClick={()=>onArtwork(selectedMarker.id)}>{selectedMarker.style.image?"Change image":"Add image"}</button>}{warden&&onToggleLock&&<button type="button" onClick={()=>onToggleLock(selectedMarker.id)}>{selectedMarker.style.locked?"Unlock":"Lock"}</button>}{warden&&onToggleShare&&<button type="button" onClick={()=>onToggleShare(selectedMarker.id)}>{"shared" in selectedMarker&&selectedMarker.shared?"Hide":"Share"}</button>}{onRoll&&<button type="button" onClick={onRoll}>Roll</button>}{moveNotice&&<span className="tactical-notice" role="status">{moveNotice}</span>}</div>}
    {immersive&&<div className="map-minimap"><span>Navigation</span><div className="map-mini-art" style={{aspectRatio:map.width/map.height,"--mini-aspect":map.width/map.height} as React.CSSProperties} role="button" tabIndex={0} aria-label="Minimap: click or drag to focus" onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setCamera(defaultCamera());}}} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);const r=e.currentTarget.getBoundingClientRect();setCamera(c=>({...c,center:{x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height}}));}} onPointerMove={e=>{if(!e.currentTarget.hasPointerCapture(e.pointerId))return;const r=e.currentTarget.getBoundingClientRect();setCamera(c=>({...c,center:{x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))}}));}}>
     {map.layers.background.visible&&map.image&&<img src={map.image} alt="" draggable={false}/>}
     <MapGeometry detail={geometryDetailScale(map)} elements={map.elements} layers={map.layers} interactive={false}/>
     {map.fog&&advanced&&<svg className="map-fog-mask" viewBox={`0 0 ${FOG_SIZE} ${FOG_SIZE}`} preserveAspectRatio="none"><path d={maskPath(advanced.visible,false)} fill={warden?"#0e1219b8":"#101319"}/></svg>}
     {map.fog&&!advanced&&<svg className="map-fog-mask" viewBox={`0 0 ${map.cols} ${map.rows}`} preserveAspectRatio="none"><path d={legacyFogPath(map.cols,map.rows,revealed)} fill={warden?"#0e1219b8":"#101319"}/></svg>}
     {map.layers.tokens.visible&&map.markers.map(m=><i key={m.id} style={{left:`${m.x*100}%`,top:`${m.y*100}%`,background:m.id===selected?"#e2c47a":"#d4dfe0"}}/>)}
     <div className="map-mini-view" style={{left:`${-rect.left/width*100}%`,top:`${-rect.top/height*100}%`,width:`${size.width/width*100}%`,height:`${size.height/height*100}%`}}/>
    </div></div>}
  </div>
}
