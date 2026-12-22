import {DeckFloor,DeckFixture} from "./DeckArt";
import {memo} from "react";
import {gridMetrics,gridLines,gridHexCenters,hexVertices} from "./gridState";
import type { MapElement, Layers } from "./studioState";
import { layerKeys } from "./studioState";
import type { MapRecord, PublicMap, Point } from "./mapState";
import type { PointerEvent } from "react";

type BoardMap=MapRecord|PublicMap;
const px=(p:Point)=>({x:p.x*1000,y:p.y*1000});
function GridOverlayView({map}:{map:BoardMap}){
 if(!map.grid||map.gridMode==="none")return null;
 const stroke=map.gridColor,opacity=map.gridOpacity;
 const g=gridMetrics(map);
 if(map.gridMode==="square")return <svg className="map-vector-grid" viewBox="0 0 1000 1000" preserveAspectRatio="none" style={{opacity}} aria-hidden="true"><path d={[...gridLines(g.stepX,g.offsetX).map(x=>`M${x*1000} 0v1000`),...gridLines(g.stepY,g.offsetY).map(y=>`M0 ${y*1000}h1000`)].join(" ")} stroke={stroke} strokeWidth="1" vectorEffect="non-scaling-stroke" fill="none"/></svg>;
 return <svg className="map-vector-grid" viewBox="0 0 1000 1000" preserveAspectRatio="none" style={{opacity}} aria-hidden="true"><path d={gridHexCenters(map).map(p=>`M${hexVertices(map,p).map(v=>`${v.x*1000} ${v.y*1000}`).join("L")}Z`).join(" ")} fill="none" stroke={stroke} strokeWidth="1" vectorEffect="non-scaling-stroke"/></svg>;
}
export function GeometryShape({element:e,selected,onPointerDown,detail=1}:{element:MapElement;selected?:boolean;detail?:number;onPointerDown?:(ev:PointerEvent<SVGGElement>)=>void}){
 const p=e.points.map(px),a=p[0],b=p[p.length-1],s=e.size,c=e.color;
 const rect={x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),width:Math.max(3,Math.abs(b.x-a.x)),height:Math.max(3,Math.abs(b.y-a.y))};
 const stroke={stroke:c,strokeWidth:s*detail,strokeLinecap:"round" as const,strokeLinejoin:"round" as const};
 let body;
 switch(e.kind){
  case "wall":if(e.wallStyle==="bulkhead"){const path=p.map(t=>`${t.x},${t.y}`).join(" ");body=<><polyline points={path} fill="none" stroke="#10191e" strokeWidth={(s+7)*detail} strokeLinejoin="miter"/><polyline points={path} fill="none" stroke="#424f55" strokeWidth={(s+3)*detail} strokeLinejoin="miter"/><polyline points={path} fill="none" stroke={c} strokeWidth={Math.max(1,s-3)*detail} strokeLinejoin="miter"/><polyline points={path} fill="none" stroke="#1c2a30" strokeWidth={1.4*detail} strokeDasharray="9 16"/></>;break;}
  case "draw":case "paint": body=<polyline points={p.map(t=>`${t.x},${t.y}`).join(" ")} fill="none" {...stroke} strokeWidth={(e.kind==="paint"?s*3:s)*detail} strokeDasharray={e.wallStyle==="dashed"?"14 8":e.wallStyle==="reinforced"?"3 2":undefined}/>;break;
  case "room":body=e.material?<DeckFloor e={e} box={rect} detail={detail}/>:<rect {...rect} fill={c} fillOpacity=".55" stroke={c} strokeWidth={s*detail}/>;break;
  case "polygon":body=e.material?<DeckFloor e={e} box={rect} detail={detail} polygon={p.map(t=>`${t.x},${t.y}`).join(" ")}/>:<polygon points={p.map(t=>`${t.x},${t.y}`).join(" ")} fill={c} fillOpacity=".55" {...stroke}/>;break;
  case "door":if(e.doorType==="airlock"||e.doorType==="standard"){const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy),nx=l?-dy/l:0,ny=l?dx/l:0;const at=(t:number)=>({x:a.x+dx*t,y:a.y+dy*t});body=<><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#18252b" strokeWidth={(s+8)*detail}/><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#71878c" strokeWidth={(s+3)*detail} strokeDasharray={e.open?"3 8":undefined}/>{(e.open?[[0,.16],[.84,1]]:[[0,.49],[.51,1]]).map(([t1,t2],i)=><line key={i} x1={at(t1).x} y1={at(t1).y} x2={at(t2).x} y2={at(t2).y} stroke={c} strokeWidth={s*detail} strokeLinecap="butt"/>)}{[a,b].map((v,i)=><line key={i} x1={v.x-nx*7*detail} y1={v.y-ny*7*detail} x2={v.x+nx*7*detail} y2={v.y+ny*7*detail} stroke="#c3ccc6" strokeWidth={3*detail}/>)}<circle cx={at(.5).x+nx*8*detail} cy={at(.5).y+ny*8*detail} r={2.7*detail} fill={e.open?"#75dcb2":"#d4ad67"}/></>;break;}body=<><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#141a20" strokeWidth={(s+9)*detail}/><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} {...stroke} strokeDasharray={e.open?"10 12":undefined} strokeWidth={(s+(e.doorType==="blast"?9:e.doorType==="airlock"?6:3))*detail}/><circle cx={a.x} cy={a.y} r={5*detail} fill={c}/><circle cx={b.x} cy={b.y} r={5*detail} fill={c}/></>;break;
  case "text":body=<text x={a.x} y={a.y} fill={c} fontSize={(s*3+12)*detail} fontWeight="bold" dominantBaseline="middle">{e.text||"Label"}</text>;break;
  case "light":body=<><circle cx={a.x} cy={a.y} r={s*10*detail} fill={c} fillOpacity=".14"/><circle cx={a.x} cy={a.y} r={s*5*detail} fill={c} fillOpacity=".19"/><circle cx={a.x} cy={a.y} r={6*detail} fill={c}/></>;break;
  case "stamp":body=e.image&&e.points.length===2?<svg {...rect} viewBox="0 0 100 100" preserveAspectRatio="none" overflow="hidden"><rect width="100" height="100" fill="transparent"/><image href={e.image} width="100" height="100" preserveAspectRatio="none" transform={`translate(50 50) rotate(${e.facing||0}) scale(${1/(Math.abs(Math.cos((e.facing||0)*Math.PI/180))+Math.abs(Math.sin((e.facing||0)*Math.PI/180)))}) translate(-50 -50)`}/></svg>:e.points.length>=2?<DeckFixture e={e} box={rect}/>:<g transform={`translate(${a.x},${a.y}) scale(${detail})`}><rect x={-s*5} y={-s*4} width={s*10} height={s*8} rx="3" fill="#222b30" stroke={c} strokeWidth="4"/><text fill={c} textAnchor="middle" dominantBaseline="central" fontSize={Math.max(12,s*2.7)} fontWeight="bold">{e.stamp==="Hazard"?"!":e.stamp.slice(0,3).toUpperCase()}</text></g>;break;
 }
 return <g className={`map-geometry-shape ${selected?"is-selected":""} ${onPointerDown?"is-editable":""}`} opacity={e.opacity??1} data-element-id={e.id} aria-label={`Map object: ${e.kind==="text"?e.text:e.kind==="stamp"?e.stamp:e.kind}`} role={onPointerDown?"button":undefined} onPointerDown={onPointerDown}>{body}</g>;
}
export function MapGeometry({elements,layers,selected,selectedIds,preview,extraPreview,interactive,activeLayer,onStart,detail=1}:{elements:MapElement[];layers:Layers;selected?:string;selectedIds?:string[];preview?:MapElement|null;extraPreview?:MapElement[];interactive:boolean;detail?:number;activeLayer?:import("./studioState").LayerKey;onStart?:(ev:PointerEvent<SVGGElement>,e:MapElement)=>void}){
 return <svg className={`map-geometry ${interactive?"is-interactive":""}`} viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-label="Map geometry">
 {layerKeys.filter(k=>!["background","fog","tokens"].includes(k)&&layers[k].visible).map(k=><g key={k} opacity={layers[k].opacity}>{elements.filter(e=>e.layer===k&&!e.hidden&&(e.opacity??1)>0).map(e=><GeometryShape detail={detail} key={e.id} element={preview?.id===e.id?preview:e} selected={selected===e.id||selectedIds?.includes(e.id)} onPointerDown={interactive&&(!activeLayer||e.layer===activeLayer)&&!layers[e.layer].locked&&!e.locked?(ev)=>onStart?.(ev,e):undefined}/>)}</g>)}
 {extraPreview?.length?<g opacity=".8" pointerEvents="none">{layerKeys.flatMap(k=>extraPreview.filter(e=>e.layer===k).map(e=><GeometryShape detail={detail} key={e.id} element={e}/>))}</g>:null}
 {preview&&!elements.some(e=>e.id===preview.id)&&<g opacity=".65"><GeometryShape detail={detail} element={preview}/></g>}
 </svg>;
}

export const GridOverlay=memo(GridOverlayView);
