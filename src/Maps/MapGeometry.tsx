import type { MapElement, Layers } from "./studioState";
import { hexCenters, layerKeys } from "./studioState";
import type { MapRecord, PublicMap, Point } from "./mapState";
import type { PointerEvent } from "react";

type BoardMap=MapRecord|PublicMap;
const px=(p:Point)=>({x:p.x*1000,y:p.y*1000});
export function GridOverlay({map}:{map:BoardMap}){
 if(!map.grid||map.gridMode==="none")return null;
 const stroke=map.gridColor,opacity=map.gridOpacity;
 if(map.gridMode==="square")return <div className="map-grid" style={{opacity,backgroundImage:`linear-gradient(to right,${stroke} 1px,transparent 1px),linear-gradient(to bottom,${stroke} 1px,transparent 1px)`,backgroundSize:`${100/map.cols}% ${100/map.rows}%`}}/>;
 const rx=1000/(map.cols+.5)/2,ry=1000/map.rows*2/3;
 return <svg className="map-vector-grid" viewBox="0 0 1000 1000" preserveAspectRatio="none" style={{opacity}} aria-hidden="true">{hexCenters(map.cols,map.rows).map((p,i)=><polygon key={i} points={[[0,-ry],[rx,-ry/2],[rx,ry/2],[0,ry],[-rx,ry/2],[-rx,-ry/2]].map(([x,y])=>`${p.x*1000+x},${p.y*1000+y}`).join(" ")} fill="none" stroke={stroke} strokeWidth="1" vectorEffect="non-scaling-stroke"/>)}</svg>;
}
export function GeometryShape({element:e,selected,onPointerDown}:{element:MapElement;selected?:boolean;onPointerDown?:(ev:PointerEvent<SVGGElement>)=>void}){
 const p=e.points.map(px),a=p[0],b=p[p.length-1],s=e.size,c=e.color;
 const rect={x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),width:Math.max(3,Math.abs(b.x-a.x)),height:Math.max(3,Math.abs(b.y-a.y))};
 const stroke={stroke:c,strokeWidth:s,strokeLinecap:"round" as const,strokeLinejoin:"round" as const};
 let body;
 switch(e.kind){
  case "wall":case "draw":case "paint": body=<polyline points={p.map(t=>`${t.x},${t.y}`).join(" ")} fill="none" {...stroke} strokeWidth={e.kind==="paint"?s*3:s}/>;break;
  case "room":body=<rect {...rect} fill={c} fillOpacity=".55" stroke={c} strokeWidth={s}/>;break;
  case "polygon":body=<polygon points={p.map(t=>`${t.x},${t.y}`).join(" ")} fill={c} fillOpacity=".55" {...stroke}/>;break;
  case "door":body=<><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#141a20" strokeWidth={s+9}/><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} {...stroke} strokeDasharray={e.open?"10 12":undefined} strokeWidth={s+3}/><circle cx={a.x} cy={a.y} r={5} fill={c}/><circle cx={b.x} cy={b.y} r={5} fill={c}/></>;break;
  case "text":body=<text x={a.x} y={a.y} fill={c} fontSize={s*3+12} fontWeight="bold" dominantBaseline="middle">{e.text||"Label"}</text>;break;
  case "light":body=<><circle cx={a.x} cy={a.y} r={s*10} fill={c} fillOpacity=".14"/><circle cx={a.x} cy={a.y} r={s*5} fill={c} fillOpacity=".19"/><circle cx={a.x} cy={a.y} r={6} fill={c}/></>;break;
  case "stamp":body=<g transform={`translate(${a.x},${a.y})`}><rect x={-s*5} y={-s*4} width={s*10} height={s*8} rx="3" fill="#222b30" stroke={c} strokeWidth="4"/><text fill={c} textAnchor="middle" dominantBaseline="central" fontSize={Math.max(12,s*2.7)} fontWeight="bold">{e.stamp==="Hazard"?"!":e.stamp.slice(0,3).toUpperCase()}</text></g>;break;
 }
 return <g className={`map-geometry-shape ${selected?"is-selected":""} ${onPointerDown?"is-editable":""}`} data-element-id={e.id} aria-label={`Map object: ${e.kind==="text"?e.text:e.kind==="stamp"?e.stamp:e.kind}`} role={onPointerDown?"button":undefined} onPointerDown={onPointerDown}>{body}</g>;
}
export function MapGeometry({elements,layers,selected,preview,interactive,activeLayer,onStart}:{elements:MapElement[];layers:Layers;selected?:string;preview?:MapElement|null;interactive:boolean;activeLayer?:import("./studioState").LayerKey;onStart?:(ev:PointerEvent<SVGGElement>,e:MapElement)=>void}){
 return <svg className={`map-geometry ${interactive?"is-interactive":""}`} viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-label="Map geometry">
 {layerKeys.filter(k=>!["background","fog","tokens"].includes(k)&&layers[k].visible).map(k=><g key={k} opacity={layers[k].opacity}>{elements.filter(e=>e.layer===k).map(e=><GeometryShape key={e.id} element={preview?.id===e.id?preview:e} selected={selected===e.id} onPointerDown={interactive&&e.layer===activeLayer&&!layers[e.layer].locked?(ev)=>onStart?.(ev,e):undefined}/>)}</g>)}
 {preview&&!elements.some(e=>e.id===preview.id)&&<g opacity=".65"><GeometryShape element={preview}/></g>}
 </svg>;
}
