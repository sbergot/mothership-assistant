import type {MapRecord,Point} from "./mapState";
import {layerKeys,obj,type LayerKey,type MapElement} from "./studioState";
import {gridMetrics,brushCell} from "./gridState";
export const FOG_SIZE=96;
const LENGTH=FOG_SIZE*FOG_SIZE/4;
export const EMPTY_MASK="0".repeat(LENGTH),FULL_MASK="f".repeat(LENGTH);
export type FogProfile={visible:string;explored:string;hiddenLayers:LayerKey[]};
export type FogState={base:FogProfile;players:{characterId:string;profile:FogProfile}[]};
type FogMap=Pick<MapRecord,"fog"|"revealed"|"cols"|"rows">&Partial<Pick<MapRecord,"fogState"|"calibration"|"gridMode">>;
export type FogRegion={kind:"rect"|"polygon";points:Point[];padding?:number}|{kind:"circle";center:Point;radiusX:number;radiusY:number}|{kind:"cells";cells:string[]}|{kind:"all"};
const valid=(s:unknown)=>typeof s==="string"&&s.length===LENGTH&&/^[0-9a-f]+$/.test(s)?s:EMPTY_MASK;
export function maskBit(mask:string,x:number,y:number){const i=y*FOG_SIZE+x;return !!(parseInt(mask[Math.floor(i/4)]||"0",16)&(1<<(i%4)));}
function profile(v:unknown):FogProfile{
 const r=obj(v),visible=valid(r.visible),prev=valid(r.explored);
 return {visible,explored:[...visible].map((c,i)=>(parseInt(c,16)|parseInt(prev[i],16)).toString(16)).join(""),hiddenLayers:Array.isArray(r.hiddenLayers)?layerKeys.filter(k=>k!=="fog"&&k!=="notes"&&(r.hiddenLayers as unknown[]).includes(k)):[]};
}
export function normalizeFog(v:unknown):FogState|null{
 if(!v||typeof v!=="object")return null;const r=obj(v),seen=new Set<string>();
 return {base:profile(r.base),players:Array.isArray(r.players)?r.players.slice(0,40).flatMap(p=>{const a=obj(p),id=typeof a.characterId==="string"?a.characterId.slice(0,100):"";if(!id||seen.has(id))return [];seen.add(id);return [{characterId:id,profile:profile(a.profile)}];}):[]};
}
function generate(test:(x:number,y:number)=>boolean){const bits=new Uint8Array(LENGTH);for(let y=0;y<FOG_SIZE;y++)for(let x=0;x<FOG_SIZE;x++)if(test(x,y)){const i=y*FOG_SIZE+x;bits[i>>2]|=1<<(i%4);}return Array.from(bits,n=>n.toString(16)).join("");}
export function ensureFog(m:FogMap):FogState{
 if(m.fogState)return m.fogState;
 const cells=new Set(m.revealed);
 // Only migrate tiles wholly within known legacy cells. Boundary slivers stay private.
 const mask=generate((x,y)=>{
  const x0=Math.floor(x*m.cols/FOG_SIZE),x1=Math.ceil((x+1)*m.cols/FOG_SIZE-1e-9)-1,y0=Math.floor(y*m.rows/FOG_SIZE),y1=Math.ceil((y+1)*m.rows/FOG_SIZE-1e-9)-1;
  for(let yy=y0;yy<=y1;yy++)for(let xx=x0;xx<=x1;xx++)if(!cells.has(`${xx}:${yy}`))return false;
  return true;
 });
 return {base:{visible:mask,explored:mask,hiddenLayers:[]},players:[]};
}
export function fogProfile(m:FogMap,id=""):FogProfile{const s=ensureFog(m);return s.players.find(p=>p.characterId===id)?.profile??s.base;}
export function fogVisible(m:FogMap,p:Point,id=""){
 if(!m.fog)return true;
 if(!m.fogState)return m.revealed.includes(`${Math.min(m.cols-1,Math.floor(p.x*m.cols))}:${Math.min(m.rows-1,Math.floor(p.y*m.rows))}`);
 return maskBit(fogProfile(m,id).visible,Math.max(0,Math.min(FOG_SIZE-1,Math.floor(p.x*FOG_SIZE))),Math.max(0,Math.min(FOG_SIZE-1,Math.floor(p.y*FOG_SIZE))));
}
function contains(p:Point,points:Point[]){
 let inside=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}
 return inside;
}
function nearPolygon(p:Point,points:Point[],padding:number){
 if(contains(p,points))return true;
 if(padding<=0)return false;
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
  const t=len?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/len)):0;
  if(Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)<=padding)return true;
 }
 return false;
}
export function roomRegion(e:MapElement):FogRegion{
 // A room reveal includes its stroke and the fog tiles touched by the border.
 return {kind:e.kind==="polygon"?"polygon":"rect",points:e.points,padding:e.size/1000+Math.SQRT2/FOG_SIZE};
}
function regionMask(m:FogMap,r:FogRegion){
 if(r.kind==="all")return FULL_MASK;
 const cells=r.kind==="cells"?new Set(r.cells):null;
 return generate((x,y)=>{
  const p={x:(x+.5)/FOG_SIZE,y:(y+.5)/FOG_SIZE};
  if(r.kind==="cells")return cells!.has(brushCell(m,p));
  if(r.kind==="circle")return Math.hypot((p.x-r.center.x)/r.radiusX,(p.y-r.center.y)/r.radiusY)<=1;
  if(r.kind==="polygon")return nearPolygon(p,r.points,r.padding??0);
  const a=r.points[0],b=r.points[1],pad=r.padding??0;return !!a&&!!b&&p.x>=Math.min(a.x,b.x)-pad&&p.x<=Math.max(a.x,b.x)+pad&&p.y>=Math.min(a.y,b.y)-pad&&p.y<=Math.max(a.y,b.y)+pad;
 });
}
function applyProfile(m:MapRecord,id:string,fn:(p:FogProfile)=>FogProfile):MapRecord{
 const s=ensureFog(m);
 if(!id)return {...m,fogState:{base:fn(s.base),players:s.players.map(p=>({...p,profile:fn(p.profile)}))}};
 if(s.players.length>=40&&!s.players.some(p=>p.characterId===id))return m;
 return {...m,fogState:{...s,players:[...s.players.filter(p=>p.characterId!==id),{characterId:id,profile:fn(fogProfile(m,id))}]}};
}
export function applyFog(m:MapRecord,id:string,r:FogRegion,reveal:boolean):MapRecord{
 if(m.layers.fog.locked)return m;
 const mask=regionMask(m,r);
 return applyProfile(m,id,p=>{
  const visible=[...p.visible].map((c,i)=>((reveal?parseInt(c,16)|parseInt(mask[i],16):parseInt(c,16)&~parseInt(mask[i],16))&15).toString(16)).join("");
  return {...p,visible,explored:[...p.explored].map((c,i)=>(parseInt(c,16)|parseInt(visible[i],16)).toString(16)).join("")};
 });
}
export function hideLayerFor(m:MapRecord,id:string,layer:LayerKey,hidden:boolean){
 if(layer==="notes"||layer==="fog"||m.layers.fog.locked)return m;
 return applyProfile(m,id,p=>({...p,hiddenLayers: hidden?[...new Set([...p.hiddenLayers,layer])]:p.hiddenLayers.filter(k=>k!==layer)}));
}
export function resetAudience(m:MapRecord,id:string):MapRecord{
 if(!id||!m.fogState||m.layers.fog.locked)return m;return {...m,fogState:{...m.fogState,players:m.fogState.players.filter(p=>p.characterId!==id)}};
}
export function tokenRegion(m:MapRecord,p:Point,radius:number):FogRegion{const g=gridMetrics(m);return {kind:"circle",center:p,radiusX:radius*g.stepX,radiusY:radius*g.stepY};}
export function maskRuns(mask:string,visible:boolean){const runs:{x:number;y:number;length:number}[]=[];for(let y=0;y<FOG_SIZE;y++){for(let x=0;x<FOG_SIZE;){if(maskBit(mask,x,y)!==visible){x++;continue;}const start=x;while(x<FOG_SIZE&&maskBit(mask,x,y)===visible)x++;runs.push({x:start,y,length:x-start});}}return runs;}
export function maskPath(mask:string,visible:boolean){return maskRuns(mask,visible).map(r=>`M${r.x} ${r.y}h${r.length}v1h-${r.length}z`).join("");}
export function elementMaskVisible(e:MapElement,m:FogMap){
 if(!m.fog||!m.fogState)return true;
 const padding=e.kind==="stamp"||e.kind==="light"?e.size/100:e.kind==="text"?Math.max(.08,e.text.length*(e.size*3+12)/1000):e.kind==="paint"?e.size*2/1000:e.kind==="door"?Math.max(.018,(e.size+14)/1000):e.kind==="wall"&&e.wallStyle==="bulkhead"?(e.size+7)/1000:e.size/1000;
 const xs=e.points.map(p=>p.x),ys=e.points.map(p=>p.y),lim=(n:number)=>Math.max(0,Math.min(FOG_SIZE-1,Math.floor(n*FOG_SIZE)));
 const mask=m.fogState.base.visible;
 for(let y=lim(Math.min(...ys)-padding);y<=lim(Math.max(...ys)+padding);y++)for(let x=lim(Math.min(...xs)-padding);x<=lim(Math.max(...xs)+padding);x++){
  if(e.kind==="polygon"&&!nearPolygon({x:(x+.5)/FOG_SIZE,y:(y+.5)/FOG_SIZE},e.points,padding+Math.SQRT2/(2*FOG_SIZE)))continue;
  if(!maskBit(mask,x,y))return false;
 }
 return true;
}
