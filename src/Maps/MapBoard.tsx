import {LightingOverlay} from "./LightingOverlay";
import {gridDistance,gridMetrics,snapGrid,brushCell,brushVertices} from "./gridState";
import {fogProfile,maskPath,FOG_SIZE,type FogRegion} from "./fogState";
import { GridOverlay,MapGeometry } from "./MapGeometry";
import {editable,newElement,translateElement,type MapElement,type ElementKind,type LayerKey} from "./studioState";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { allCells, snapPoint, type MapRecord, type PublicMap, type Point, type PublicMarker, type Marker } from "./mapState";

export type MapTool="pan"|"select"|"pin"|"token"|"reveal"|"hide"|"measure"|ElementKind|"erase"|"grid"|"calibrate"|"fogRect"|"fogPoly"|"placeLight";
type BoardMap=MapRecord|PublicMap;
type BoardMarker=Marker|PublicMarker;
interface Props {
  map:BoardMap; tool:MapTool; selected:string; warden:boolean;
  onSelect(id:string):void;
  studio?:boolean; activeLayer?:LayerKey; drawColor?:string; drawSize?:number; drawText?:string; stamp?:string; selectedElement?:string;
  onElementSelect?(id:string):void; onElementChange?(element:MapElement):void; onElementErase?(id:string):void;
  onAssetDrop?(id:string,point:Point):void; onMarkerErase?(id:string):void;
 onPlace?(point:Point):void; onFog?(cells:string[]):void;
  onCalibration?(a:Point,b:Point):void; onFogRegion?(region:FogRegion):void; fogAudience?:string; onLightPlace?(p:Point):void;
  canMove?(marker:BoardMarker):boolean; onMove?(id:string,point:Point):void;
}
export function MapBoard({map,tool,selected,warden,onSelect,onPlace,onFog,canMove,onMove,studio=false,activeLayer="terrain",drawColor="#9ca8aa",drawSize=5,drawText="",stamp="Crate",selectedElement,onElementSelect,onElementChange,onElementErase,onAssetDrop,onMarkerErase,onCalibration,onFogRegion,fogAudience="",onLightPlace}:Props){
  const viewport=useRef<HTMLDivElement>(null),board=useRef<HTMLDivElement>(null);
  const [size,setSize]=useState({width:640,height:440}),[zoom,setZoom]=useState(1),[pan,setPan]=useState({x:0,y:0});
  const [showLighting,setShowLighting]=useState(true),[showFog,setShowFog]=useState(true);
  const [preview,setPreview]=useState<{id:string;point:Point}|null>(null);
  const [paint,setPaint]=useState<string[]>([]),[measure,setMeasure]=useState<Point[]>([]);
  const [elementPreview,setElementPreview]=useState<MapElement|null>(null),[poly,setPoly]=useState<Point[]>([]);
  const elementDrag=useRef<{id:number;start:Point;original:MapElement;draft:MapElement;moving:boolean}|null>(null);
  const dragging=useRef<{kind:"pan"|"marker"|"fog"|"fogRect";id:number;start:Point;origin:Point;marker?:string;cells:Set<string>;moved:boolean}|null>(null);
  useEffect(()=>{
    const node=viewport.current;if(!node)return;
    const observer=new ResizeObserver(()=>setSize({width:node.clientWidth,height:node.clientHeight}));
    observer.observe(node);return()=>observer.disconnect();
  },[]);
  useEffect(()=>{setZoom(1);setPan({x:0,y:0});setMeasure([]);setPreview(null);setPaint([]);dragging.current=null;},[map.id]);
  useEffect(()=>{setMeasure([]);setPoly([]);setElementPreview(null);elementDrag.current=null;if(["calibrate","fogRect","fogPoly","placeLight"].includes(tool))viewport.current?.scrollIntoView({block:"nearest"});},[tool,map.id,activeLayer]);
  const fit=Math.min(Math.max(1,size.width-32)/map.width,Math.max(1,size.height-32)/map.height);
  const width=map.width*fit*zoom,height=map.height*fit*zoom;
  function point(e:PointerEvent):Point {
    const el=board.current!,rect=el.getBoundingClientRect();
    return {x:Math.max(0,Math.min(1,(e.clientX-rect.left-el.clientLeft)/Math.max(1,el.clientWidth))),y:Math.max(0,Math.min(1,(e.clientY-rect.top-el.clientTop)/Math.max(1,el.clientHeight)))};
  }
  function inside(e:PointerEvent){const r=board.current!.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;}
  function start(e:PointerEvent<HTMLDivElement>){
    if(e.button!==0)return;
    if(tool==="pan"){dragging.current={kind:"pan",id:e.pointerId,start:{x:e.clientX,y:e.clientY},origin:pan,cells:new Set(),moved:false};e.currentTarget.setPointerCapture(e.pointerId);return;}
    if(!inside(e))return;
    const p=point(e);
    if(warden&&tool==="calibrate"){if(poly.length===1){onCalibration?.(poly[0],p);setPoly([]);}else setPoly([p]);return;}
    if(warden&&tool==="placeLight"){if(editable(map.layers,"lighting"))onLightPlace?.(p);return;}
    if(warden&&tool==="fogPoly"&&editable(map.layers,"fog")){setPoly(v=>[...v,p]);return;}
    if(warden&&tool==="fogRect"&&editable(map.layers,"fog")){dragging.current={kind:"fogRect",id:e.pointerId,start:p,origin:p,cells:new Set(),moved:false};setPoly([p,p]);e.currentTarget.setPointerCapture(e.pointerId);return;}
    if(studio&&warden){
      if(tool==="polygon"){
        if(!editable(map.layers,activeLayer))return;
        const next=[...poly,snapGrid(map,p,true)];setPoly(next);
        setElementPreview(newElement("polygon",next,activeLayer,drawColor,drawSize,drawText,stamp));return;
      }
      if(["draw","wall","room","door","paint","text","stamp","light"].includes(tool)){
        if(!editable(map.layers,activeLayer))return;
        const q=tool==="draw"||tool==="paint"?p:snapGrid(map,p,["wall","room","door"].includes(tool));
        const element=newElement(tool as ElementKind,[q,q],activeLayer,drawColor,drawSize,drawText,stamp);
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
    if(tool==="erase"&&studio&&editable(map.layers,"tokens")&&activeLayer==="tokens"&&!marker.style.locked){e.stopPropagation();onMarkerErase?.(marker.id);return;}
    if(!["select","pan"].includes(tool))return;
    if(studio&&(activeLayer!=="tokens"||tool==="pan"))return;
    onElementSelect?.("");
    e.stopPropagation();onSelect(marker.id);
    if(!canMove?.(marker)||marker.style.locked||!editable(map.layers,"tokens")||e.button!==0)return;
    dragging.current={kind:"marker",id:e.pointerId,start:{x:e.clientX,y:e.clientY},origin:{x:marker.x,y:marker.y},marker:marker.id,cells:new Set(),moved:false};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function elementStart(e:PointerEvent<SVGGElement>,element:MapElement){
    if(!studio||!warden||!["select","erase"].includes(tool)||element.layer!==activeLayer||!editable(map.layers,element.layer))return;
    e.stopPropagation();
    if(tool==="erase"){onElementErase?.(element.id);return;}
    onSelect("");onElementSelect?.(element.id);
    const p=point(e);elementDrag.current={id:e.pointerId,start:p,original:element,draft:element,moving:true};e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e:PointerEvent){
    const ed=elementDrag.current;
    if(ed&&ed.id===e.pointerId){
      const p=point(e);
      if(ed.moving){const at=snapPoint(map,p),orig=snapPoint(map,ed.start);ed.draft=translateElement(ed.original,at.x-orig.x,at.y-orig.y);}
      else if(ed.original.kind==="draw"||ed.original.kind==="paint"){
        if(ed.draft.points.length<500){const last=ed.draft.points[ed.draft.points.length-1];if(Math.hypot(last.x-p.x,last.y-p.y)>.002)ed.draft={...ed.draft,points:[...ed.draft.points,p]};}
      } else ed.draft={...ed.original,points:[ed.original.points[0],snapGrid(map,p,["wall","room","door"].includes(ed.original.kind))]};
      setElementPreview(ed.draft);return;
    }
    const d=dragging.current;if(!d||d.id!==e.pointerId)return;
    if(d.kind==="fogRect"){setPoly([d.origin,point(e)]);return;}
    if(d.kind==="pan"){setPan({x:d.origin.x+e.clientX-d.start.x,y:d.origin.y+e.clientY-d.start.y});return;}
    if(d.kind==="marker"){
      if(Math.hypot(e.clientX-d.start.x,e.clientY-d.start.y)>3)d.moved=true;
      if(d.moved)setPreview({id:d.marker!,point:snapPoint(map,{x:d.origin.x+(e.clientX-d.start.x)/width,y:d.origin.y+(e.clientY-d.start.y)/height})});
    }
    if(d.kind==="fog"&&inside(e)){
      const p=point(e),steps=Math.max(1,Math.ceil(gridDistance(map,p,d.start)*2));
      for(let i=0;i<=steps;i++)d.cells.add(brushCell(map,{x:d.start.x+(p.x-d.start.x)*i/steps,y:d.start.y+(p.y-d.start.y)*i/steps}));
      d.start=p;setPaint([...d.cells]);
    }
  }
  function end(e:PointerEvent){
    const ed=elementDrag.current;if(ed&&ed.id===e.pointerId){elementDrag.current=null;setElementPreview(null);
      if(ed.moving||ed.draft.points.length>2||Math.hypot(ed.draft.points[0].x-ed.draft.points[1].x,ed.draft.points[0].y-ed.draft.points[1].y)>.001)onElementChange?.(ed.draft);
      return;
    }
    const d=dragging.current;if(!d||d.id!==e.pointerId)return;
    dragging.current=null;
    if(d.kind==="marker"&&d.moved)onMove?.(d.marker!,snapPoint(map,{x:d.origin.x+(e.clientX-d.start.x)/width,y:d.origin.y+(e.clientY-d.start.y)/height}));
    if(d.kind==="fog")onFog?.([...d.cells]);
    if(d.kind==="fogRect"){onFogRegion?.({kind:"rect",points:[d.origin,point(e)]});setPoly([]);}
    setPreview(null);setPaint([]);
  }
  function cancel(){elementDrag.current=null;setElementPreview(null);dragging.current=null;setPreview(null);setPaint([]);setPoly([]);}
  const revealed=new Set(map.revealed);
  for(const cell of paint)tool==="reveal"?revealed.add(cell):revealed.delete(cell);
  const distance=measure.length===2?(gridDistance(map,measure[0],measure[1])*map.scale).toFixed(1):null;
  const advanced=map.fogState?fogProfile(map,fogAudience):null,g=gridMetrics(map);
  const shapes=poly.map(p=>`${p.x*1000},${p.y*1000}`).join(" ");
  return <div className="map-board-shell">
    <div className="map-camera"><span>{map.gridMode==="none"?"Gridless":map.calibration?`${(g.stepX*map.width).toFixed(1)} × ${(g.stepY*map.height).toFixed(1)} px · aligned ${map.gridMode}`:`${map.cols} × ${map.rows} ${map.gridMode} grid`}</span><div className="map-camera-controls">{warden&&<><button type="button" title="Warden display only" aria-label="Toggle local lighting preview" aria-pressed={showLighting} onClick={()=>setShowLighting(v=>!v)}>{showLighting?"Lights on":"Lights off"}</button>{map.fog&&<button type="button" title="Warden display only" aria-label="Toggle local fog preview" aria-pressed={showFog} onClick={()=>setShowFog(v=>!v)}>{showFog?"Fog on":"Fog off"}</button>}</>}
      <button type="button" aria-label="Zoom out" disabled={zoom<=.5} onClick={()=>setZoom(z=>Math.max(.5,z-.25))}>−</button><span>{Math.round(zoom*100)}%</span><button type="button" aria-label="Zoom in" disabled={zoom>=4} onClick={()=>setZoom(z=>Math.min(4,z+.25))}>+</button><button type="button" onClick={()=>{setZoom(1);setPan({x:0,y:0});}}>Fit</button>
    </div></div>
    {studio&&tool==="polygon"&&<div className="map-poly-bar"><span>{poly.length} vertices</span><button type="button" disabled={poly.length<3} onClick={()=>{onElementChange?.(newElement("polygon",poly,activeLayer,drawColor,drawSize,drawText,stamp));setPoly([]);setElementPreview(null);}}>Finish polygon</button><button type="button" onClick={()=>{setPoly([]);setElementPreview(null);}}>Cancel polygon</button></div>}
    {tool==="calibrate"&&<div className="map-poly-bar"><span>{poly.length?"Click opposite grid intersection":"Click first grid intersection"}</span><button type="button" onClick={()=>setPoly([])}>Restart points</button></div>}
    {tool==="fogPoly"&&<div className="map-poly-bar"><span>{poly.length} vertices</span><button disabled={poly.length<3} type="button" onClick={()=>{onFogRegion?.({kind:"polygon",points:poly});setPoly([]);}}>Finish fog polygon</button><button type="button" onClick={()=>setPoly([])}>Cancel polygon</button></div>}
    <div ref={viewport} onDragOver={e=>{if(studio&&onAssetDrop)e.preventDefault();}} onDrop={e=>{e.preventDefault();if(!board.current||!onAssetDrop)return;const id=e.dataTransfer.getData("application/x-mothership-asset");if(id){const r=board.current.getBoundingClientRect();if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)onAssetDrop(id,snapPoint(map,{x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height}));}}} className={`map-viewport tool-${tool}`} aria-label="Interactive map" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel}>
      <div ref={board} className="map-stage" style={{width,height,left:(size.width-width)/2+pan.x,top:(size.height-height)/2+pan.y}}>
        {map.layers.background.visible&&map.image&&<img className="map-background" alt="" draggable={false} src={map.image} style={{opacity:map.layers.background.opacity}}/>}
        <MapGeometry elements={map.elements} layers={map.layers} selected={selectedElement} preview={elementPreview} activeLayer={activeLayer} interactive={studio&&warden&&["select","erase"].includes(tool)} onStart={elementStart}/>
        {(!warden||showLighting)&&<LightingOverlay map={map} warden={warden}/>}
        <GridOverlay map={map}/>
        {map.fog&&(!warden||showFog&&map.layers.fog.visible)&&advanced&&<svg className={`map-fog-mask ${warden?"is-warden":""}`} viewBox={`0 0 ${FOG_SIZE} ${FOG_SIZE}`} preserveAspectRatio="none" style={{opacity:warden?map.layers.fog.opacity:1}} aria-label="Fog of war"><path d={maskPath(advanced.visible,false)} fill={warden?"#0e1219b8":"#101319"}/><path d={maskPath(advanced.explored,false)} fill={warden?"#0b111c55":"#070b10"}/></svg>}
        {map.fog&&(!warden||showFog&&map.layers.fog.visible)&&!advanced&&<div style={{opacity:warden?map.layers.fog.opacity:1}} className={`map-fog ${warden?"is-warden":""}`}>{allCells(map).filter(cell=>!revealed.has(cell)).map(cell=>{const [x,y]=cell.split(":").map(Number);return <div key={cell} style={{left:`${x/map.cols*100}%`,top:`${y/map.rows*100}%`,width:`${100/map.cols}%`,height:`${100/map.rows}%`}}/>;})}</div>}
        {paint.length>0&&<svg className="map-vector-grid map-edit-preview" viewBox="0 0 1000 1000" preserveAspectRatio="none">{paint.map(c=><polygon key={c} points={brushVertices(map,c).map(p=>`${p.x*1000},${p.y*1000}`).join(" ")} fill={tool==="reveal"?"#ffe17b44":"#07101ba0"} stroke="#f4d779" strokeWidth="1"/>)}</svg>}
        {map.layers.tokens.visible&&map.markers.map(marker=>{const p=preview?.id===marker.id?preview.point:marker;return <button key={marker.id} type="button" aria-label={`Map marker: ${marker.label}`} title={marker.label} className={`map-marker marker-${marker.kind} ${selected===marker.id?"is-selected":""} ${warden&&"shared" in marker&&!marker.shared?"is-private":""}`} style={{left:`${p.x*100}%`,top:`${p.y*100}%`,opacity:map.layers.tokens.opacity,pointerEvents:studio&&activeLayer!=="tokens"?"none":undefined}} onPointerDown={e=>markerStart(e,marker)} onClick={e=>{if(e.detail===0)onSelect(marker.id);}}><span className={marker.style.image?"map-token-image":""} style={{width:28*marker.style.size,height:28*marker.style.size,transform:`rotate(${marker.style.rotation}deg)`,borderColor:marker.style.border,background:marker.style.image||marker.style.color!=="#26333b"?marker.style.color:undefined}}>
          {marker.style.image?<img src={marker.style.image} alt="" draggable={false}/>:marker.kind==="pin"?"◆":marker.kind==="hostile"?"!":marker.kind==="object"?"□":marker.label.slice(0,2).toUpperCase()||"?"}</span>
          {marker.style.showLabel&&<small style={{top:28*marker.style.size+3}}>{marker.label}</small>}
          {marker.style.showHealth&&<i className="map-token-health" style={{width:28*marker.style.size,top:-7}}><b style={{width:`${Math.min(100,100*marker.style.health/marker.style.maxHealth)}%`}}/></i>}
          {marker.style.status&&<em className="map-token-status" title={marker.style.status}>{marker.style.status.slice(0,8)}</em>}</button>})}
        {["calibrate","fogRect","fogPoly"].includes(tool)&&poly.length>0&&<svg className="map-vector-grid map-edit-preview" viewBox="0 0 1000 1000" preserveAspectRatio="none">{tool==="fogRect"&&poly.length===2?<rect x={1000*Math.min(poly[0].x,poly[1].x)} y={1000*Math.min(poly[0].y,poly[1].y)} width={1000*Math.abs(poly[0].x-poly[1].x)} height={1000*Math.abs(poly[0].y-poly[1].y)} fill="#ffca4b44" stroke="#ffc94b" strokeWidth="2"/>:tool==="fogPoly"?<polygon points={shapes} fill="#ffca4b44" stroke="#ffc94b" strokeWidth="2"/>:null}{poly.map((p,i)=><g key={i}><circle cx={p.x*1000} cy={p.y*1000} r="7" stroke="#fff" strokeWidth="2" fill="#f3b936"/></g>)}</svg>}
        {measure.length>0&&<div className="map-measure">{measure.map((p,i)=><i key={i} style={{left:`${p.x*100}%`,top:`${p.y*100}%`}}/>)}{distance&&<b className="map-measure-line" style={{left:`${measure[0].x*100}%`,top:`${measure[0].y*100}%`,width:Math.hypot((measure[1].x-measure[0].x)*width,(measure[1].y-measure[0].y)*height),transform:`rotate(${Math.atan2((measure[1].y-measure[0].y)*height,(measure[1].x-measure[0].x)*width)}rad)`}}/>}{distance&&<span style={{left:`${(measure[0].x+measure[1].x)/2*100}%`,top:`${(measure[0].y+measure[1].y)/2*100}%`}}>{distance} {map.unit}</span>}</div>}
      </div>
    </div>
  </div>
}
