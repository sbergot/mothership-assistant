import {selectBox,snapStructure} from "./studioEditing";
import {tokenPixels,snapTokenPoint} from "./tokenFootprint";
import {canSignal,type MapSignal,type MapSignalRequest} from "./mapSignals";
import {cameraRect,defaultCamera,panCamera,zoomAt,readCamera,saveCamera,cameraKey,clampZoom,type Camera} from "./cameraState";
import {LightingOverlay} from "./LightingOverlay";
import {gridDistance,gridMetrics,snapGrid,brushCell,brushVertices} from "./gridState";
import {fogProfile,maskPath,FOG_SIZE,type FogRegion} from "./fogState";
import { GridOverlay,MapGeometry } from "./MapGeometry";
import {editable,newElement,translateElement,type MapElement,type ElementKind,type LayerKey} from "./studioState";
import { Fragment,useEffect, useRef, useState, type PointerEvent } from "react";
import { allCells, snapPoint, type MapRecord, type PublicMap, type Point, type PublicMarker, type Marker } from "./mapState";

export type MapTool="pan"|"select"|"pin"|"token"|"reveal"|"hide"|"measure"|ElementKind|"erase"|"grid"|"calibrate"|"fogRect"|"fogPoly"|"placeLight"|"wallChain"|"corridor";
type BoardMap=MapRecord|PublicMap;
type BoardMarker=Marker|PublicMarker;
interface Props {
  map:BoardMap; tool:MapTool; selected:string; warden:boolean;
  onSelect(id:string):void;
  studio?:boolean; activeLayer?:LayerKey; drawColor?:string; drawSize?:number; drawText?:string; stamp?:string; selectedElement?:string; selectedElements?:string[]; onBoxSelect?(ids:string[]):void;
  onElementSelect?(id:string,additive?:boolean):void; onElementChange?(element:MapElement):void; onElementErase?(id:string):void;
  onAssetDrop?(id:string,point:Point):void; onMarkerErase?(id:string):void;
 onPlace?(point:Point):void; onFog?(cells:string[]):void;
  onCalibration?(a:Point,b:Point):void; onFogRegion?(region:FogRegion):void; fogAudience?:string; onLightPlace?(p:Point):void;
  signal?:MapSignal|null;onSignal?(request:MapSignalRequest):void;
  immersive?:boolean; cameraScope?:string; onToolChange?(tool:MapTool):void; onInspect?():void; onRoll?():void; onToggleLock?(id:string):void; onToggleShare?(id:string):void; onUndo?():void; onRedo?():void;
  onResizeMarker?(id:string,w:number,h:number):void;
  canMove?(marker:BoardMarker):boolean; onMove?(id:string,point:Point):void;
}
export function MapBoard({map,tool,selected,warden,onSelect,onPlace,onFog,canMove,onMove,onResizeMarker,studio=false,activeLayer="terrain",drawColor="#9ca8aa",drawSize=5,drawText="",stamp="Crate",selectedElement,selectedElements,onBoxSelect,onElementSelect,onElementChange,onElementErase,onAssetDrop,onMarkerErase,onCalibration,onFogRegion,fogAudience="",onLightPlace,immersive=false,cameraScope=warden?"warden":"player",onToolChange,onInspect,onRoll,onToggleLock,onToggleShare,onUndo,onRedo,signal,onSignal}:Props){
  const viewport=useRef<HTMLDivElement>(null),board=useRef<HTMLDivElement>(null);
  const key=cameraKey(cameraScope,map.id);
  const [size,setSize]=useState({width:640,height:440}),[camera,setCamera]=useState(()=>readCamera(key));
  const tokenResize=useRef<{id:string;pointer:number;x:number;y:number;w:number;h:number}|null>(null);
  const [resizePreview,setResizePreview]=useState<{id:string;w:number;h:number}|null>(null);
  const zoom=camera.zoom,space=useRef(false),[localGrid,setLocalGrid]=useState(true);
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
  useEffect(()=>{setMeasure([]);setPoly([]);setElementPreview(null);elementDrag.current=null;if(!immersive&&["calibrate","fogRect","fogPoly","placeLight"].includes(tool))viewport.current?.scrollIntoView({block:"nearest"});},[tool,map.id,activeLayer]);
  const rect=cameraRect(camera,size,map,immersive?0:32),{width,height}=rect;
  const latest=useRef({camera,size,map,immersive});latest.current={camera,size,map,immersive};
  function zoomBy(factor:number,client?:Point){
   const el=viewport.current;if(!el)return;const r=el.getBoundingClientRect();
   const offset=client?{x:client.x-r.left-r.width/2,y:client.y-r.top-r.height/2}:{x:0,y:0};
   setCamera(c=>zoomAt(c,c.zoom*factor,offset,cameraRect(c,latest.current.size,latest.current.map,latest.current.immersive?0:32)));
  }
  useEffect(()=>{
   const el=viewport.current;if(!el)return;
   const wheel=(e:WheelEvent)=>{if(e.ctrlKey||e.metaKey||!e.deltaY)return;e.preventDefault();if(dragging.current||elementDrag.current)return;const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?el.clientHeight:1);zoomBy(Math.exp(-Math.max(-1000,Math.min(1000,dy))*.002),{x:e.clientX,y:e.clientY});};
   el.addEventListener("wheel",wheel,{passive:false});return()=>el.removeEventListener("wheel",wheel);
  },[]);
  useEffect(()=>{
   const allowed=(e:KeyboardEvent)=>{const t=e.target as HTMLElement|null;return !document.querySelector('[aria-modal="true"]')&&!t?.closest("input,textarea,select,button,[contenteditable=true]")&&(immersive||t===viewport.current||viewport.current?.contains(t));};
   const down=(e:KeyboardEvent)=>{if(!allowed(e))return;const k=e.key.toLowerCase();if(k===" "){space.current=true;e.preventDefault();return;}if(k==="escape"){const busy=!!(dragging.current||elementDrag.current||poly.length||menu||signalMode);cancel();setMenu(null);setSignalMode(null);if(busy)e.preventDefault();return;}if((e.ctrlKey||e.metaKey)&&k==="z"&&onUndo){e.preventDefault();e.shiftKey?onRedo?.():onUndo();return;}if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(k==="v"||k==="h"||k==="m"){onToolChange?.(k==="v"?"select":k==="h"?"pan":"measure");e.preventDefault();}
    else if(k==="f"||k==="home"){setCamera(defaultCamera());e.preventDefault();}
    else if(k==="+"||k==="="||k==="-"){zoomBy(k==="-"?1/1.2:1.2);e.preventDefault();}
    else if(k==="g"){setLocalGrid(v=>!v);e.preventDefault();}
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
  const selectedMarker=map.layers.tokens.visible?map.markers.find(m=>m.id===selected):undefined;
  const focusToken=(m:BoardMarker)=>setCamera(c=>({...c,center:{x:m.x,y:m.y},zoom:Math.max(c.zoom,1.5)}));
  const isPan=(e:PointerEvent)=>e.button===1||e.button===2||space.current||tool==="pan";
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
    return {x:Math.max(0,Math.min(1,(e.clientX-rect.left-el.clientLeft)/Math.max(1,el.clientWidth))),y:Math.max(0,Math.min(1,(e.clientY-rect.top-el.clientTop)/Math.max(1,el.clientHeight)))};
  }
  function inside(e:PointerEvent){const r=board.current!.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;}
  function start(e:PointerEvent<HTMLDivElement>){
    if(touchStart(e))return;
    if(e.button===0||e.button===1||e.button===2)viewport.current?.focus({preventScroll:true});
    if(isPan(e)){startPan(e);return;}
    if(e.button!==0)return;
    setMenu(null);
    if(!inside(e))return;
    const p=point(e);
    if(onSignal&&(signalMode||e.altKey)){const request={mapId:map.id,...p,focus:warden&&signalMode==="focus"};setSignalMode(null);if(warden||canSignal(map,request))onSignal(request);return;}
    if(warden&&tool==="calibrate"){if(poly.length===1){onCalibration?.(poly[0],p);setPoly([]);}else setPoly([p]);return;}
    if(warden&&tool==="placeLight"){if(editable(map.layers,"lighting"))onLightPlace?.(p);return;}
    if(warden&&tool==="fogPoly"&&editable(map.layers,"fog")){setPoly(v=>[...v,p]);return;}
    if(warden&&tool==="fogRect"&&editable(map.layers,"fog")){dragging.current={kind:"fogRect",id:e.pointerId,start:p,origin:p,cells:new Set(),moved:false};setPoly([p,p]);e.currentTarget.setPointerCapture(e.pointerId);return;}
    if(studio&&warden){
      if(tool==="select"&&e.shiftKey&&onBoxSelect){dragging.current={kind:"box",id:e.pointerId,start:p,origin:p,cells:new Set(),moved:false};setPoly([p,p]);e.currentTarget.setPointerCapture(e.pointerId);return;}
      if(tool==="polygon"||tool==="wallChain"){
        if(!editable(map.layers,activeLayer))return;
        const q=snapGrid(map,p,true);const next=[...poly,tool==="wallChain"?snapStructure(map.elements,q):q];setPoly(next);
        setElementPreview(newElement(tool==="wallChain"?"wall":"polygon",next,activeLayer,drawColor,drawSize,drawText,stamp));return;
      }
      if(["draw","wall","room","corridor","door","paint","text","stamp","light"].includes(tool)){
        if(!editable(map.layers,activeLayer))return;
        const raw=tool==="draw"||tool==="paint"?p:snapGrid(map,p,["wall","room","door","corridor"].includes(tool));const q=tool==="wall"||tool==="door"?snapStructure(map.elements,raw,tool==="door"):raw;
        const element={...newElement(tool==="corridor"?"room":tool as ElementKind,[q,q],activeLayer,drawColor,drawSize,drawText,stamp),...(tool==="corridor"?{name:"Corridor"}:{})};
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
    if(studio&&activeLayer!=="tokens")return;
    onElementSelect?.("");
    e.stopPropagation();onSelect(marker.id);
    if(!canMove?.(marker)||marker.style.locked||!editable(map.layers,"tokens")||e.button!==0)return;
    dragging.current={kind:"marker",id:e.pointerId,start:{x:e.clientX,y:e.clientY},origin:{x:marker.x,y:marker.y},marker:marker.id,cells:new Set(),moved:false};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function elementStart(e:PointerEvent<SVGGElement>,element:MapElement){
    if(e.button!==0||space.current||signalMode||e.altKey)return;
    if(!studio||!warden||!["select","erase"].includes(tool)||element.layer!==activeLayer||!editable(map.layers,element.layer))return;
    e.stopPropagation();
    if(tool==="erase"){onElementErase?.(element.id);return;}
    onSelect("");onElementSelect?.(element.id,e.shiftKey||e.ctrlKey||e.metaKey);if(e.shiftKey||e.ctrlKey||e.metaKey||element.locked)return;
    const p=point(e);elementDrag.current={id:e.pointerId,start:p,original:element,draft:element,moving:true};e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e:PointerEvent){
    if(e.pointerType==="touch"&&touches.current.has(e.pointerId)){touches.current.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinch.current&&touches.current.size===2){const [a,b]=[...touches.current.values()],distance=Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2},old=pinch.current;const el=viewport.current!.getBoundingClientRect();setCamera(c=>{const dims=cameraRect(c,size,map,immersive?0:32),z=zoomAt(c,c.zoom*distance/old.distance,{x:old.mid.x-el.left-el.width/2,y:old.mid.y-el.top-el.height/2},dims);return panCamera(z,mid.x-old.mid.x,mid.y-old.mid.y,cameraRect(z,size,map,immersive?0:32));});pinch.current={distance,mid};return;}}
    const ed=elementDrag.current;
    if(ed&&ed.id===e.pointerId){
      const p=point(e);
      if(ed.moving){const at=snapPoint(map,p),orig=snapPoint(map,ed.start);ed.draft=translateElement(ed.original,at.x-orig.x,at.y-orig.y);}
      else if(ed.original.kind==="draw"||ed.original.kind==="paint"){
        if(ed.draft.points.length<500){const last=ed.draft.points[ed.draft.points.length-1];if(Math.hypot(last.x-p.x,last.y-p.y)>.002)ed.draft={...ed.draft,points:[...ed.draft.points,p]};}
      } else ed.draft={...ed.original,points:[ed.original.points[0],(ed.original.kind==="wall"||ed.original.kind==="door"?snapStructure(map.elements,snapGrid(map,p,true),ed.original.kind==="door"):snapGrid(map,p,["wall","room","door"].includes(ed.original.kind)))]};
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
    const ed=elementDrag.current;if(ed&&ed.id===e.pointerId){elementDrag.current=null;setElementPreview(null);
      if(ed.moving||ed.draft.points.length>2||Math.hypot(ed.draft.points[0].x-ed.draft.points[1].x,ed.draft.points[0].y-ed.draft.points[1].y)>.001)onElementChange?.(ed.draft);
      return;
    }
    const d=dragging.current;if(!d||d.id!==e.pointerId)return;
    dragging.current=null;
    if(d.kind==="pan"){setPanning(false);if(e.button===2&&!d.moved&&panToken.current){onSelect(panToken.current);const r=viewport.current!.getBoundingClientRect();setMenu({id:panToken.current,x:Math.max(0,Math.min(r.width-180,e.clientX-r.left)),y:Math.max(0,Math.min(r.height-135,e.clientY-r.top))});}panToken.current="";return;}
    if(d.kind==="marker"&&d.moved)onMove?.(d.marker!,snapTokenPoint(map,{x:d.origin.x+(e.clientX-d.start.x)/width,y:d.origin.y+(e.clientY-d.start.y)/height},map.markers.find(m=>m.id===d.marker)!.style));
    if(d.kind==="fog")onFog?.([...d.cells]);
    if(d.kind==="box"){onBoxSelect?.(selectBox(map.elements.filter(v=>v.layer===activeLayer),d.origin,point(e)));setPoly([]);}
    if(d.kind==="fogRect"){onFogRegion?.({kind:"rect",points:[d.origin,point(e)]});setPoly([]);}
    setPreview(null);setPaint([]);
  }
  function cancel(){tokenResize.current=null;setResizePreview(null);setPanning(false);elementDrag.current=null;setElementPreview(null);dragging.current=null;setPreview(null);setPaint([]);setPoly([]);}
  const revealed=new Set(map.revealed);
  for(const cell of paint)tool==="reveal"?revealed.add(cell):revealed.delete(cell);
  const distance=measure.length===2?(gridDistance(map,measure[0],measure[1])*map.scale).toFixed(1):null;
  const advanced=map.fogState?fogProfile(map,fogAudience):null,g=gridMetrics(map);
  const shapes=poly.map(p=>`${p.x*1000},${p.y*1000}`).join(" ");
  return <div className="map-board-shell">
    <div className="map-camera"><span>{map.gridMode==="none"?"Gridless":map.calibration?`${(g.stepX*map.width).toFixed(1)} × ${(g.stepY*map.height).toFixed(1)} px · aligned ${map.gridMode}`:`${map.cols} × ${map.rows} ${map.gridMode} grid`}</span><div className="map-camera-controls">{warden&&<><button type="button" title="Warden display only" aria-label="Toggle local lighting preview" aria-pressed={showLighting} onClick={()=>setShowLighting(v=>!v)}>{showLighting?"Lights on":"Lights off"}</button>{map.fog&&<button type="button" title="Warden display only" aria-label="Toggle local fog preview" aria-pressed={showFog} onClick={()=>setShowFog(v=>!v)}>{showFog?"Fog on":"Fog off"}</button>}</>}
      {onSignal&&<><button type="button" aria-pressed={signalMode==="ping"} onClick={()=>setSignalMode(m=>m==="ping"?null:"ping")}>{signalMode==="ping"?"Click map":"Ping"}</button>{warden&&<button type="button" aria-pressed={signalMode==="focus"} onClick={()=>setSignalMode(m=>m==="focus"?null:"focus")}>{signalMode==="focus"?"Click area":"Focus crew"}</button>}</>}<button type="button" aria-label="Zoom out" disabled={zoom<=.25} onClick={()=>zoomBy(1/1.2)}>−</button><span>{Math.round(zoom*100)}%</span><button type="button" aria-label="Zoom in" disabled={zoom>=8} onClick={()=>zoomBy(1.2)}>+</button><button type="button" onClick={()=>setCamera(defaultCamera())}>Fit</button>
    </div></div>
    {studio&&(tool==="polygon"||tool==="wallChain")&&<div className="map-poly-bar"><span>{poly.length} vertices</span><button type="button" disabled={poly.length<(tool==="wallChain"?2:3)} onClick={()=>{onElementChange?.(newElement(tool==="wallChain"?"wall":"polygon",poly,activeLayer,drawColor,drawSize,drawText,stamp));setPoly([]);setElementPreview(null);}}>{tool==="wallChain"?"Finish wall chain":"Finish polygon"}</button><button type="button" onClick={()=>{setPoly([]);setElementPreview(null);}}>{tool==="wallChain"?"Cancel wall chain":"Cancel polygon"}</button></div>}
    {tool==="calibrate"&&<div className="map-poly-bar"><span>{poly.length?"Click opposite grid intersection":"Click first grid intersection"}</span><button type="button" onClick={()=>setPoly([])}>Restart points</button></div>}
    {tool==="fogPoly"&&<div className="map-poly-bar"><span>{poly.length} vertices</span><button disabled={poly.length<3} type="button" onClick={()=>{onFogRegion?.({kind:"polygon",points:poly});setPoly([]);}}>Finish fog polygon</button><button type="button" onClick={()=>setPoly([])}>Cancel polygon</button></div>}
    <div ref={viewport} onDragOver={e=>{if(studio&&onAssetDrop)e.preventDefault();}} onDrop={e=>{e.preventDefault();if(!board.current||!onAssetDrop)return;const id=e.dataTransfer.getData("application/x-mothership-asset");if(id){const r=board.current.getBoundingClientRect();if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)onAssetDrop(id,snapPoint(map,{x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height}));}}} className={`map-viewport tool-${tool}${panning?" is-panning":""}`} aria-label="Interactive map" tabIndex={0} onContextMenu={e=>e.preventDefault()} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={e=>{touches.current.delete(e.pointerId);pinch.current=null;cancel();}}>
      <div ref={board} className="map-stage" style={rect}>
        {map.layers.background.visible&&map.image&&<img className="map-background" alt="" draggable={false} src={map.image} style={{opacity:map.layers.background.opacity}}/>}
        <MapGeometry elements={map.elements} layers={map.layers} selected={selectedElement} selectedIds={selectedElements} preview={elementPreview} activeLayer={activeLayer} interactive={studio&&warden&&["select","erase"].includes(tool)} onStart={elementStart}/>
        {(!warden||showLighting)&&<LightingOverlay map={map} warden={warden}/>}
        {localGrid&&<GridOverlay map={map}/>}
        {map.fog&&(!warden||showFog&&map.layers.fog.visible)&&advanced&&<svg className={`map-fog-mask ${warden?"is-warden":""}`} viewBox={`0 0 ${FOG_SIZE} ${FOG_SIZE}`} preserveAspectRatio="none" style={{opacity:warden?map.layers.fog.opacity:1}} aria-label="Fog of war"><path d={maskPath(advanced.visible,false)} fill={warden?"#0e1219b8":"#101319"}/><path d={maskPath(advanced.explored,false)} fill={warden?"#0b111c55":"#070b10"}/></svg>}
        {map.fog&&(!warden||showFog&&map.layers.fog.visible)&&!advanced&&<div style={{opacity:warden?map.layers.fog.opacity:1}} className={`map-fog ${warden?"is-warden":""}`}>{allCells(map).filter(cell=>!revealed.has(cell)).map(cell=>{const [x,y]=cell.split(":").map(Number);return <div key={cell} style={{left:`${x/map.cols*100}%`,top:`${y/map.rows*100}%`,width:`${100/map.cols}%`,height:`${100/map.rows}%`}}/>;})}</div>}
        {studio&&warden&&elementPreview&&tool==="select"&&elementDrag.current&&<svg className="map-vector-grid map-edit-preview" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><path d={`M${elementPreview.points[0].x*1000} 0v1000 M0 ${elementPreview.points[0].y*1000}h1000`} stroke="#e4c578" strokeWidth="1" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" opacity=".8"/></svg>}{paint.length>0&&<svg className="map-vector-grid map-edit-preview" viewBox="0 0 1000 1000" preserveAspectRatio="none">{paint.map(c=><polygon key={c} points={brushVertices(map,c).map(p=>`${p.x*1000},${p.y*1000}`).join(" ")} fill={tool==="reveal"?"#ffe17b44":"#07101ba0"} stroke="#f4d779" strokeWidth="1"/>)}</svg>}
        {map.layers.tokens.visible&&map.markers.map(marker=>{const p=preview?.id===marker.id?preview.point:marker;const style=resizePreview?.id===marker.id?{...marker.style,widthCells:resizePreview.w,heightCells:resizePreview.h}:marker.style;const dims=marker.kind==="pin"?{width:28*marker.style.size,height:28*marker.style.size}:tokenPixels(map,style,width,height);return <Fragment key={marker.id}><button key={marker.id} type="button" data-marker-id={marker.id} onDoubleClick={()=>{onSelect(marker.id);onInspect?.();}} aria-label={`Map marker: ${marker.label}`} title={marker.label} className={`map-marker marker-${marker.kind} ${selected===marker.id?"is-selected":""} ${warden&&"shared" in marker&&!marker.shared?"is-private":""}`} style={{left:`${p.x*100}%`,top:`${p.y*100}%`,opacity:map.layers.tokens.opacity,pointerEvents:studio&&activeLayer!=="tokens"?"none":undefined}} onPointerDown={e=>markerStart(e,marker)} onClick={e=>{if(e.detail===0)onSelect(marker.id);}}><span className={marker.style.image?"map-token-image":""} style={{width:dims.width,height:dims.height,fontSize:Math.min(20,Math.max(7,Math.min(dims.width,dims.height)*.40)),transform:`rotate(${marker.style.rotation}deg)`,borderColor:marker.style.border,background:marker.style.image||marker.style.color!=="#26333b"?marker.style.color:undefined}}>
          {marker.style.image?<img src={marker.style.image} alt="" draggable={false}/>:marker.kind==="pin"?"◆":marker.kind==="hostile"?"!":marker.kind==="object"?"□":marker.label.slice(0,2).toUpperCase()||"?"}</span>
          {marker.style.showLabel&&<small style={{top:dims.height+3}}>{marker.label}</small>}
          {marker.style.showHealth&&<i className="map-token-health" style={{width:dims.width,top:-7}}><b style={{width:`${Math.min(100,100*marker.style.health/marker.style.maxHealth)}%`}}/></i>}
          {marker.style.status&&<em className="map-token-status" title={marker.style.status}>{marker.style.status.slice(0,8)}</em>}</button>{warden&&onResizeMarker&&selected===marker.id&&marker.kind!=="pin"&&!marker.style.locked&&canMove?.(marker)&&tool==="select"&&<button type="button" className="token-resize-handle" aria-label="Resize token footprint" style={{left:`calc(${p.x*100}% + ${dims.width/2}px)`,top:`calc(${p.y*100}% + ${dims.height/2}px)`}} onPointerDown={e=>{e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);tokenResize.current={id:marker.id,pointer:e.pointerId,x:e.clientX,y:e.clientY,w:style.widthCells,h:style.heightCells};}} onPointerMove={e=>{e.stopPropagation();const d=tokenResize.current;if(!d||d.pointer!==e.pointerId)return;const unit=tokenPixels(map,{...style,widthCells:1,heightCells:1},width,height);const quant=(v:number)=>Math.max(.5,Math.min(8,Math.round(v*2)/2));setResizePreview({id:d.id,w:quant(d.w+2*(e.clientX-d.x)/unit.width),h:quant(d.h+2*(e.clientY-d.y)/unit.height)});}} onPointerUp={e=>{e.stopPropagation();const d=tokenResize.current;if(d&&resizePreview)onResizeMarker(d.id,resizePreview.w,resizePreview.h);tokenResize.current=null;setResizePreview(null);}} onPointerCancel={()=>{tokenResize.current=null;setResizePreview(null);}}><span aria-hidden="true" className="float-resize-mark"/></button>}</Fragment>})}
        {(["calibrate","fogRect","fogPoly"].includes(tool)||dragging.current?.kind==="box")&&poly.length>0&&<svg className="map-vector-grid map-edit-preview" viewBox="0 0 1000 1000" preserveAspectRatio="none">{(tool==="fogRect"||dragging.current?.kind==="box")&&poly.length===2?<rect x={1000*Math.min(poly[0].x,poly[1].x)} y={1000*Math.min(poly[0].y,poly[1].y)} width={1000*Math.abs(poly[0].x-poly[1].x)} height={1000*Math.abs(poly[0].y-poly[1].y)} fill="#ffca4b44" stroke="#ffc94b" strokeWidth="2"/>:tool==="fogPoly"?<polygon points={shapes} fill="#ffca4b44" stroke="#ffc94b" strokeWidth="2"/>:null}{poly.map((p,i)=><g key={i}><circle cx={p.x*1000} cy={p.y*1000} r="7" stroke="#fff" strokeWidth="2" fill="#f3b936"/></g>)}</svg>}
        {pulse&&(warden||canSignal(map,{mapId:map.id,...pulse,focus:false}))&&<div className="map-ping" role="status" aria-label="Map ping" style={{left:`${pulse.x*100}%`,top:`${pulse.y*100}%`}}/>}
        {measure.length>0&&<div className="map-measure">{measure.map((p,i)=><i key={i} style={{left:`${p.x*100}%`,top:`${p.y*100}%`}}/>)}{distance&&<b className="map-measure-line" style={{left:`${measure[0].x*100}%`,top:`${measure[0].y*100}%`,width:Math.hypot((measure[1].x-measure[0].x)*width,(measure[1].y-measure[0].y)*height),transform:`rotate(${Math.atan2((measure[1].y-measure[0].y)*height,(measure[1].x-measure[0].x)*width)}rad)`}}/>}{distance&&<span style={{left:`${(measure[0].x+measure[1].x)/2*100}%`,top:`${(measure[0].y+measure[1].y)/2*100}%`}}>{distance} {map.unit}</span>}</div>}
      </div>
      {menu&&selectedMarker&&menu.id===selectedMarker.id&&<div className="map-context-menu" style={{left:menu.x,top:menu.y}} onPointerDown={e=>e.stopPropagation()}><strong>{selectedMarker.label}</strong><button type="button" onClick={()=>{focusToken(selectedMarker);setMenu(null);}}>Focus token</button><button type="button" onClick={()=>{onInspect?.();setMenu(null);}}>Token details</button>{onRoll&&<button type="button" onClick={()=>{onRoll();setMenu(null);}}>Roll dice</button>}<button type="button" onClick={()=>setMenu(null)}>Close</button></div>}
    </div>
    {immersive&&selectedMarker&&<div className="map-token-hud"><strong>{selectedMarker.label}</strong>{selectedMarker.style.showHealth&&<span>HP {selectedMarker.style.health}/{selectedMarker.style.maxHealth}</span>}{selectedMarker.style.status&&<span>{selectedMarker.style.status}</span>}<button type="button" onClick={()=>focusToken(selectedMarker)}>Focus</button>{onInspect&&<button type="button" onClick={onInspect}>Details</button>}{warden&&onToggleLock&&<button type="button" onClick={()=>onToggleLock(selectedMarker.id)}>{selectedMarker.style.locked?"Unlock":"Lock"}</button>}{warden&&onToggleShare&&<button type="button" onClick={()=>onToggleShare(selectedMarker.id)}>{"shared" in selectedMarker&&selectedMarker.shared?"Hide":"Share"}</button>}{onRoll&&<button type="button" onClick={onRoll}>Roll</button>}</div>}
    {immersive&&<div className="map-minimap"><span>Navigation</span><div className="map-mini-art" style={{aspectRatio:map.width/map.height}} role="button" tabIndex={0} aria-label="Minimap: click or drag to focus" onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setCamera(defaultCamera());}}} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);const r=e.currentTarget.getBoundingClientRect();setCamera(c=>({...c,center:{x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height}}));}} onPointerMove={e=>{if(!e.currentTarget.hasPointerCapture(e.pointerId))return;const r=e.currentTarget.getBoundingClientRect();setCamera(c=>({...c,center:{x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))}}));}}>
     {map.layers.background.visible&&map.image&&<img src={map.image} alt="" draggable={false}/>}
     <MapGeometry elements={map.elements} layers={map.layers} interactive={false}/>
     {map.fog&&advanced&&<svg className="map-fog-mask" viewBox={`0 0 ${FOG_SIZE} ${FOG_SIZE}`} preserveAspectRatio="none"><path d={maskPath(advanced.visible,false)} fill={warden?"#0e1219b8":"#101319"}/></svg>}
     {map.fog&&!advanced&&<div className="map-fog">{allCells(map).filter(cell=>!revealed.has(cell)).map(cell=>{const [x,y]=cell.split(":").map(Number);return <div key={cell} style={{left:`${x/map.cols*100}%`,top:`${y/map.rows*100}%`,width:`${100/map.cols}%`,height:`${100/map.rows}%`}}/>;})}</div>}
     {map.layers.tokens.visible&&map.markers.map(m=><i key={m.id} style={{left:`${m.x*100}%`,top:`${m.y*100}%`,background:m.id===selected?"#e2c47a":"#d4dfe0"}}/>)}
     <div className="map-mini-view" style={{left:`${-rect.left/width*100}%`,top:`${-rect.top/height*100}%`,width:`${size.width/width*100}%`,height:`${size.height/height*100}%`}}/>
    </div></div>}
  </div>
}
