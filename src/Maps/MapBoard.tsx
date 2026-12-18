import { useEffect, useRef, useState, type PointerEvent } from "react";
import { allCells, cellAt, snapPoint, type MapRecord, type PublicMap, type Point, type PublicMarker, type Marker } from "./mapState";

export type MapTool="pan"|"select"|"pin"|"token"|"reveal"|"hide"|"measure";
type BoardMap=MapRecord|PublicMap;
type BoardMarker=Marker|PublicMarker;
interface Props {
  map:BoardMap; tool:MapTool; selected:string; warden:boolean;
  onSelect(id:string):void; onPlace?(point:Point):void; onFog?(cells:string[]):void;
  canMove?(marker:BoardMarker):boolean; onMove?(id:string,point:Point):void;
}
export function MapBoard({map,tool,selected,warden,onSelect,onPlace,onFog,canMove,onMove}:Props){
  const viewport=useRef<HTMLDivElement>(null),board=useRef<HTMLDivElement>(null);
  const [size,setSize]=useState({width:640,height:440}),[zoom,setZoom]=useState(1),[pan,setPan]=useState({x:0,y:0});
  const [preview,setPreview]=useState<{id:string;point:Point}|null>(null);
  const [paint,setPaint]=useState<string[]>([]),[measure,setMeasure]=useState<Point[]>([]);
  const dragging=useRef<{kind:"pan"|"marker"|"fog";id:number;start:Point;origin:Point;marker?:string;cells:Set<string>;moved:boolean}|null>(null);
  useEffect(()=>{
    const node=viewport.current;if(!node)return;
    const observer=new ResizeObserver(()=>setSize({width:node.clientWidth,height:node.clientHeight}));
    observer.observe(node);return()=>observer.disconnect();
  },[]);
  useEffect(()=>{setZoom(1);setPan({x:0,y:0});setMeasure([]);setPreview(null);setPaint([]);dragging.current=null;},[map.id]);
  useEffect(()=>{setMeasure([]);},[tool]);
  const fit=Math.min(Math.max(1,size.width-32)/map.width,Math.max(1,size.height-32)/map.height);
  const width=map.width*fit*zoom,height=map.height*fit*zoom;
  function point(e:PointerEvent):Point {
    const rect=board.current!.getBoundingClientRect();
    return {x:Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width)),y:Math.max(0,Math.min(1,(e.clientY-rect.top)/rect.height))};
  }
  function inside(e:PointerEvent){const r=board.current!.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;}
  function start(e:PointerEvent<HTMLDivElement>){
    if(e.button!==0)return;
    if(tool==="pan"){dragging.current={kind:"pan",id:e.pointerId,start:{x:e.clientX,y:e.clientY},origin:pan,cells:new Set(),moved:false};e.currentTarget.setPointerCapture(e.pointerId);return;}
    if(!inside(e))return;
    const p=point(e);
    if(tool==="pin"||tool==="token"){onPlace?.(snapPoint(map,p));return;}
    if(tool==="measure"){setMeasure(current=>current.length===1?[current[0],p]:[p]);return;}
    if(tool==="reveal"||tool==="hide"){const cells=new Set([cellAt(map,p)]);dragging.current={kind:"fog",id:e.pointerId,start:p,origin:p,cells,moved:false};setPaint([...cells]);e.currentTarget.setPointerCapture(e.pointerId);return;}
    onSelect("");
  }
  function markerStart(e:PointerEvent<HTMLButtonElement>,marker:BoardMarker){
    if(!["select","pan"].includes(tool))return;
    e.stopPropagation();onSelect(marker.id);
    if(!canMove?.(marker)||e.button!==0)return;
    dragging.current={kind:"marker",id:e.pointerId,start:{x:e.clientX,y:e.clientY},origin:{x:marker.x,y:marker.y},marker:marker.id,cells:new Set(),moved:false};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e:PointerEvent){
    const d=dragging.current;if(!d||d.id!==e.pointerId)return;
    if(d.kind==="pan"){setPan({x:d.origin.x+e.clientX-d.start.x,y:d.origin.y+e.clientY-d.start.y});return;}
    if(d.kind==="marker"){
      if(Math.hypot(e.clientX-d.start.x,e.clientY-d.start.y)>3)d.moved=true;
      if(d.moved)setPreview({id:d.marker!,point:snapPoint(map,{x:d.origin.x+(e.clientX-d.start.x)/width,y:d.origin.y+(e.clientY-d.start.y)/height})});
    }
    if(d.kind==="fog"&&inside(e)){
      const p=point(e),steps=Math.max(1,Math.ceil(Math.hypot((p.x-d.start.x)*map.cols,(p.y-d.start.y)*map.rows)*2));
      for(let i=0;i<=steps;i++)d.cells.add(cellAt(map,{x:d.start.x+(p.x-d.start.x)*i/steps,y:d.start.y+(p.y-d.start.y)*i/steps}));
      d.start=p;setPaint([...d.cells]);
    }
  }
  function end(e:PointerEvent){
    const d=dragging.current;if(!d||d.id!==e.pointerId)return;
    dragging.current=null;
    if(d.kind==="marker"&&d.moved)onMove?.(d.marker!,snapPoint(map,{x:d.origin.x+(e.clientX-d.start.x)/width,y:d.origin.y+(e.clientY-d.start.y)/height}));
    if(d.kind==="fog")onFog?.([...d.cells]);
    setPreview(null);setPaint([]);
  }
  function cancel(){dragging.current=null;setPreview(null);setPaint([]);}
  const revealed=new Set(map.revealed);
  for(const cell of paint)tool==="reveal"?revealed.add(cell):revealed.delete(cell);
  const distance=measure.length===2?Math.hypot((measure[1].x-measure[0].x)*map.cols,(measure[1].y-measure[0].y)*map.rows).toFixed(1):null;
  return <div className="map-board-shell">
    <div className="map-camera"><span>{map.cols} × {map.rows} grid</span><div className="map-camera-controls">
      <button type="button" aria-label="Zoom out" disabled={zoom<=.5} onClick={()=>setZoom(z=>Math.max(.5,z-.25))}>−</button><span>{Math.round(zoom*100)}%</span><button type="button" aria-label="Zoom in" disabled={zoom>=4} onClick={()=>setZoom(z=>Math.min(4,z+.25))}>+</button><button type="button" onClick={()=>{setZoom(1);setPan({x:0,y:0});}}>Fit</button>
    </div></div>
    <div ref={viewport} className={`map-viewport tool-${tool}`} aria-label="Interactive map" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel}>
      <div ref={board} className="map-stage" style={{width,height,left:(size.width-width)/2+pan.x,top:(size.height-height)/2+pan.y}}>
        {map.image&&<img className="map-background" alt="" draggable={false} src={map.image}/>}
        {map.grid&&<div className="map-grid" style={{backgroundSize:`${100/map.cols}% ${100/map.rows}%`}}/>}
        {map.fog&&<div className={`map-fog ${warden?"is-warden":""}`}>{allCells(map).filter(cell=>!revealed.has(cell)).map(cell=>{const [x,y]=cell.split(":").map(Number);return <div key={cell} style={{left:`${x/map.cols*100}%`,top:`${y/map.rows*100}%`,width:`${100/map.cols}%`,height:`${100/map.rows}%`}}/>;})}</div>}
        {map.markers.map(marker=>{const p=preview?.id===marker.id?preview.point:marker;return <button key={marker.id} type="button" aria-label={`Map marker: ${marker.label}`} title={marker.label} className={`map-marker marker-${marker.kind} ${selected===marker.id?"is-selected":""} ${warden&&"shared" in marker&&!marker.shared?"is-private":""}`} style={{left:`${p.x*100}%`,top:`${p.y*100}%`}} onPointerDown={e=>markerStart(e,marker)} onClick={e=>{if(e.detail===0)onSelect(marker.id);}}><span>{marker.kind==="pin"?"◆":marker.kind==="hostile"?"!":marker.kind==="object"?"□":marker.label.slice(0,2).toUpperCase()||"?"}</span><small>{marker.label}</small></button>})}
        {measure.length>0&&<div className="map-measure">{measure.map((p,i)=><i key={i} style={{left:`${p.x*100}%`,top:`${p.y*100}%`}}/>)}{distance&&<b className="map-measure-line" style={{left:`${measure[0].x*100}%`,top:`${measure[0].y*100}%`,width:Math.hypot((measure[1].x-measure[0].x)*width,(measure[1].y-measure[0].y)*height),transform:`rotate(${Math.atan2((measure[1].y-measure[0].y)*height,(measure[1].x-measure[0].x)*width)}rad)`}}/>}{distance&&<span style={{left:`${(measure[0].x+measure[1].x)/2*100}%`,top:`${(measure[0].y+measure[1].y)/2*100}%`}}>{distance} cells</span>}</div>}
      </div>
    </div>
  </div>
}
