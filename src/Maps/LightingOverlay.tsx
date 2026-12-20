import {memo} from "react";
import {useId} from "react";
import type {MapRecord,PublicMap} from "./mapState";
import {gridMetrics} from "./gridState";
import {lightPosition} from "./lightingState";
function LightingOverlayView({map,warden}:{map:MapRecord|PublicMap;warden:boolean}){
 const uid=useId().replace(/:/g,""),g=gridMetrics(map),layer=map.layers.lighting;
 if(!layer.visible||!layer.opacity)return null;
 const lights=map.lighting.sources.filter(l=>l.enabled&&(warden||l.shared)).map((l,i)=>({l,i,p:lightPosition(map,l),rx:l.radius*g.stepX*1000,ry:l.radius*g.stepY*1000}));
 if(!lights.length&&map.lighting.ambient===1)return null;
 const transform=(d:typeof lights[number])=>`translate(${d.p.x*1000} ${d.p.y*1000}) scale(${d.rx} ${d.ry})`;
 const cone=(d:typeof lights[number])=>{
  const a=(d.l.direction-d.l.cone/2)*Math.PI/180,b=(d.l.direction+d.l.cone/2)*Math.PI/180;
  return <path d={`M0 0 L${Math.cos(a)} ${Math.sin(a)} A1 1 0 0 1 ${Math.cos(b)} ${Math.sin(b)} Z`}/>;
 };
 return <svg className="map-lighting" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true" style={{opacity:layer.opacity}}>
  <defs>{lights.map(d=><g key={d.i}><radialGradient id={`${uid}m${d.i}`}><stop stopColor="black" stopOpacity={d.l.intensity}/><stop offset="1" stopColor="black" stopOpacity="0"/></radialGradient><radialGradient id={`${uid}c${d.i}`}><stop stopColor={d.l.kind==="darkness"?"#020409":d.l.color} stopOpacity={d.l.intensity*(d.l.kind==="darkness"?1:.42)}/><stop offset="1" stopColor={d.l.color} stopOpacity="0"/></radialGradient>{d.l.kind==="flashlight"&&<clipPath id={`${uid}f${d.i}`}>{cone(d)}</clipPath>}</g>)}
   <mask id={`${uid}ambient`} maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000"><rect width="1000" height="1000" fill="white"/>{lights.filter(d=>d.l.kind!=="darkness").map(d=><circle key={d.i} transform={transform(d)} r="1" fill={`url(#${uid}m${d.i})`} clipPath={d.l.kind==="flashlight"?`url(#${uid}f${d.i})`:undefined}/>)}</mask>
  </defs>
  <rect width="1000" height="1000" fill="#050911" opacity={1-map.lighting.ambient} mask={`url(#${uid}ambient)`}/>
  {lights.filter(d=>d.l.kind!=="darkness").concat(lights.filter(d=>d.l.kind==="darkness")).map(d=><circle key={d.i} transform={transform(d)} r="1" fill={`url(#${uid}c${d.i})`} clipPath={d.l.kind==="flashlight"?`url(#${uid}f${d.i})`:undefined}/>)}
  {warden&&lights.map(d=><circle key={d.i} cx={d.p.x*1000} cy={d.p.y*1000} r="5" stroke={d.l.color} strokeWidth="2" fill={d.l.kind==="darkness"?"#060911":d.l.color}/>)}
 </svg>;
}

export const LightingOverlay=memo(LightingOverlayView);
