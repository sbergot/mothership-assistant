import {useId} from "react";
import type {MapElement} from "./studioState";

type Box={x:number;y:number;width:number;height:number};
/** Original procedural orthographic ship-deck materials; no external art dependency. */
export function DeckFloor({e,box,polygon,detail=1}:{e:MapElement;box:Box;polygon?:string;detail?:number}){
 const id=useId().replace(/:/g,""),m=e.material;
 const fill=m==="medical"?"#738d8c":m==="grate"?"#555e61":m==="hazard"?"#6c6858":m==="cargo"?"#626761":e.color;
 const pitch=m==="medical"?30:m==="grate"?18:44;
 const shape=(props:React.SVGProps<SVGRectElement>&React.SVGProps<SVGPolygonElement>)=>polygon?<polygon points={polygon} {...props}/>:<rect {...box} {...props}/>;
 return <>
  <defs><pattern id={id} width={pitch} height={pitch} patternUnits="userSpaceOnUse" patternTransform={`scale(${detail})`}>
   <rect width={pitch} height={pitch} fill={fill}/>
   {m==="grate"?<><path d={`M0 0H${pitch}V${pitch}H0Z M2 4H${pitch-2} M2 9H${pitch-2} M2 14H${pitch-2}`} stroke="#192329" strokeOpacity=".6" strokeWidth="1.7" fill="none"/><path d={`M4 0V${pitch} M14 0V${pitch}`} stroke="#9eb1ac" strokeOpacity=".25" strokeWidth="1"/></>:<>
    <path d={`M0 ${pitch}V0H${pitch}`} fill="none" stroke="#1b282d" strokeOpacity=".55" strokeWidth="2"/>
    <path d={`M3 ${pitch-3}V3H${pitch-3}`} fill="none" stroke="#c6d5cf" strokeOpacity=".18" strokeWidth="1.2"/>
    {m!=="medical"&&<><circle cx="5" cy="5" r="1.25" fill="#202c31"/><circle cx={pitch-5} cy={pitch-5} r="1.25" fill="#202c31"/></>}
   </>}
   {m==="hazard"&&<path d="M-12 44L44 -12 M0 55L55 0 M22 55L55 22" stroke="#bca365" strokeOpacity=".26" strokeWidth="6"/>}
   {m==="cargo"&&<path d={`M0 ${pitch/2}H${pitch}`} stroke="#b5ac83" strokeOpacity=".17" strokeDasharray="7 5" />}
  </pattern></defs>
  {shape({fill:`url(#${id})`,stroke:"#252e32",strokeWidth:2*detail})}
 </>;
}
/** A compact family of purpose-built top-down deck fixtures. Their bounding boxes are the true saved geometry. */
export function DeckFixture({e,box}:{e:MapElement;box:Box}){
 const c=e.color,kind=e.stamp,bed=["Bunk","Bed","Medical bed","Bio pod"].includes(kind),terminal=["Workstation","Terminal","Bulkhead console","Med station","Lab bench","Scanner"].includes(kind),machine=["Reactor","Generator","Life support","Fabricator","Air scrubber","Tank"].includes(kind),storage=["Storage rack","Crew locker","Locker","Tool rack","Crate","Cargo"].includes(kind);
 const facing=(e.facing??0)%360;
 return <svg x={box.x} y={box.y} width={box.width} height={box.height} viewBox="0 0 100 100" preserveAspectRatio="none" overflow="hidden" aria-hidden="true">
  <g transform={`rotate(${facing} 50 50)`}>
   <rect x="3" y="5" width="95" height="93" rx="8" fill="#101719" opacity=".65"/>
   <rect x="3" y="2" width="92" height="92" rx="6" fill="#263238" stroke="#10171c" strokeWidth="3"/>
   <rect x="8" y="7" width="82" height="82" rx="4" fill={c} stroke="#b2c3c4" strokeOpacity=".5" strokeWidth="2"/>
   {bed?<><rect x="17" y="12" width="66" height="72" rx="7" fill={kind==="Bio pod"?"#477d74":"#c3cdc5"} stroke="#303e43" strokeWidth="3"/><rect x="23" y="16" width="54" height="18" rx="5" fill="#e1e4d8"/><rect x="20" y="39" width="60" height="39" rx="4" fill={kind==="Medical bed"?"#769d9f":"#627d76"}/><path d="M16 40V78 M84 40V78" stroke="#26353a" strokeWidth="4"/>{kind==="Medical bed"&&<path d="M50 46V69M39 57H61" stroke="#e0e7e1" strokeWidth="5"/>}{kind==="Bio pod"&&<ellipse cx="50" cy="51" rx="29" ry="37" fill="#8fe0cc" fillOpacity=".24" stroke="#b8e4d5" strokeWidth="3"/>}</>:
    terminal?<><rect x="12" y="12" width="76" height="36" rx="3" fill="#14252e" stroke="#364b53" strokeWidth="4"/><rect x="18" y="18" width="64" height="23" rx="2" fill="#416d76"/><path d="M24 33l12-5 10 4 13-9 14 6" stroke="#a1e2d4" fill="none" strokeWidth="2"/><rect x="25" y="57" width="50" height="17" rx="2" fill="#344149"/>{[0,1,2,3,4].map(i=><path key={i} d={`M${30+i*8} 60v10`} stroke="#849397" strokeWidth="2"/>)}<circle cx="80" cy="82" r="4" fill="#d2b369"/><circle cx="68" cy="82" r="3" fill="#8cdbb5"/></>:
    machine?<><rect x="12" y="12" width="76" height="76" rx="9" fill="#37464b" stroke="#999f91" strokeWidth="4"/><circle cx="50" cy="48" r="31" fill="#202d32" stroke={c} strokeWidth="7"/><circle cx="50" cy="48" r="20" fill="#53646b" stroke="#151e23" strokeWidth="3"/><circle cx="50" cy="48" r="10" fill={kind==="Reactor"?"#e0ad6c":"#86cbc0"}/>{[0,60,120,180,240,300].map(r=><path key={r} d="M50 17v12" transform={`rotate(${r} 50 48)`} stroke="#acb6b4" strokeWidth="4"/>)}<rect x="30" y="82" width="40" height="6" rx="2" fill="#c6a567"/></>:
    storage?<><rect x="14" y="14" width="72" height="71" rx="3" fill="#424d4d" stroke="#192326" strokeWidth="3"/><path d="M17 17L83 83M83 17L17 83" stroke={c} strokeWidth="9"/><rect x="16" y="18" width="68" height="64" rx="2" fill="none" stroke="#b7b6a2" strokeWidth="2"/><rect x="35" y="42" width="30" height="13" rx="2" fill="#222c31"/><path d="M40 48H60" stroke="#c2bd9e" strokeWidth="3"/><path d="M14 30H86M14 70H86" stroke="#1d292e" strokeWidth="4"/></>:
    kind==="Control chair"?<><rect x="22" y="22" width="56" height="63" rx="16" fill="#283841" stroke="#9caeb1" strokeWidth="4"/><rect x="16" y="10" width="68" height="29" rx="10" fill="#526771" stroke="#223036" strokeWidth="3"/><path d="M13 44v28M87 44v28" stroke="#263036" strokeWidth="8"/></>:
    <><rect x="14" y="14" width="72" height="72" rx="3" fill="#687979" stroke="#344348" strokeWidth="3"/><path d="M21 21H79V79H21Z" stroke="#c2c9bc" strokeOpacity=".35" fill="none" strokeWidth="2"/><circle cx="76" cy="26" r="7" fill="#28383b"/><rect x="25" y="32" width="32" height="38" rx="2" fill="#a2aaa0" stroke="#344348" strokeWidth="2"/></>}
   {[ [9,9],[90,9],[9,89],[90,89] ].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="2.1" fill="#253238"/>)}
  </g>
 </svg>;
}
