import type {MapRecord,PublicMap,Marker,Point,MapMove} from "./mapState";
import {fogVisible,applyFog,tokenRegion,FOG_SIZE} from "./fogState";
import {gridDistance,gridMetrics} from "./gridState";
import {snapTokenPoint} from "./tokenFootprint";
import {editable} from "./studioState";
import {newLight} from "./lightingState";
export type TacticalSettings={blockWalls:boolean;autoExplore:boolean;radius:number};
export const tacticalDefaults:TacticalSettings={blockWalls:false,autoExplore:false,radius:2};
export function normalizeTactical(v:unknown):TacticalSettings{
 const o=(v&&typeof v==="object"?v:{}) as Partial<TacticalSettings>;
 return {blockWalls:o.blockWalls===true,autoExplore:o.autoExplore===true,radius:typeof o.radius==="number"&&Number.isFinite(o.radius)?Math.max(.5,Math.min(12,o.radius)):2};
}
export function validPoint(p:unknown):p is Point{
 const q=p as Point;return !!q&&typeof q==="object"&&Number.isFinite(q.x)&&Number.isFinite(q.y)&&q.x>=0&&q.x<=1&&q.y>=0&&q.y<=1;
}
export function normalizedPath(v:unknown):Point[]|undefined{
 return Array.isArray(v)&&v.length>0&&v.length<=33&&v.every(validPoint)?v.map(p=>({x:p.x,y:p.y})):undefined;
}
type BoardMap=MapRecord|PublicMap;
type BoardToken=BoardMap["markers"][number];
export function movementRoute(map:BoardMap,marker:BoardToken,move:Point&{path?:Point[]}):Point[]|null{
 if(!validPoint(move))return null;
 const raw=move.path===undefined?[move]:normalizedPath(move.path);
 if(!raw||raw.length>32)return null;
 const dest=raw[raw.length-1];if(Math.abs(dest.x-move.x)>1e-6||Math.abs(dest.y-move.y)>1e-6)return null;
 return [{x:marker.x,y:marker.y},...raw.map(p=>snapTokenPoint(map,p,marker.style))];
}
export function routeDistance(map:BoardMap,points:Point[]){return points.slice(1).reduce((sum,p,i)=>sum+gridDistance(map,points[i],p)*map.scale,0);}
function intersectsBox(a:Point,b:Point,l:number,t:number,r:number,d:number){
 let lo=0,hi=1;for(const [start,delta,min,max] of [[a.x,b.x-a.x,l,r],[a.y,b.y-a.y,t,d]]){
  if(Math.abs(delta)<1e-12){if(start<min||start>max)return false;continue;}
  const x=(min-start)/delta,y=(max-start)/delta;lo=Math.max(lo,Math.min(x,y));hi=Math.min(hi,Math.max(x,y));if(lo>hi)return false;
 }return true;
}
export function routeVisible(map:BoardMap,points:Point[],characterId=""){
 if(!map.fog)return true;
 const cols=map.fogState?FOG_SIZE:map.cols,rows=map.fogState?FOG_SIZE:map.rows;
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];
  for(let y=Math.max(0,Math.floor(Math.min(a.y,b.y)*rows));y<=Math.min(rows-1,Math.floor(Math.max(a.y,b.y)*rows));y++)
   for(let x=Math.max(0,Math.floor(Math.min(a.x,b.x)*cols));x<=Math.min(cols-1,Math.floor(Math.max(a.x,b.x)*cols));x++)
    if(intersectsBox(a,b,x/cols,y/rows,(x+1)/cols,(y+1)/rows)&&!fogVisible(map,{x:(x+.5)/cols,y:(y+.5)/rows},characterId))return false;
 }return points.every(p=>fogVisible(map,p,characterId));
}
function crosses(a:Point,b:Point,c:Point,d:Point){
 const cross=(p:Point,q:Point,r:Point)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
 return Math.max(Math.min(a.x,b.x),Math.min(c.x,d.x))<=Math.min(Math.max(a.x,b.x),Math.max(c.x,d.x))+1e-9&&Math.max(Math.min(a.y,b.y),Math.min(c.y,d.y))<=Math.min(Math.max(a.y,b.y),Math.max(c.y,d.y))+1e-9&&cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0;
}
export function routeBlocked(map:BoardMap,route:Point[]){
 if(!map.tactical?.blockWalls)return false;
 return map.elements.some(e=>(e.kind==="wall"||e.kind==="door"&&!e.open)&&!e.hidden&&map.layers[e.layer].visible&&e.points.slice(1).some((p,i)=>route.slice(1).some((q,j)=>crosses(route[j],q,e.points[i],p))));
}
export function revealAroundToken(map:MapRecord,id:string,radius=map.tactical?.radius??2){
 const m=map.markers.find(t=>t.id===id);
 if(!map.fog||!m||!m.shared||m.kind!=="crew"||!m.characterId||!editable(map.layers,"fog"))return map;
 return applyFog(map,m.characterId,tokenRegion(map,m,radius),true);
}
export function toggleTokenLight(map:MapRecord,id:string){
 const marker=map.markers.find(m=>m.id===id);if(!marker||!editable(map.layers,"lighting"))return map;
 const sources=map.lighting.sources,light=sources.find(l=>l.kind==="flashlight"&&l.markerId===id);
 if(!light&&sources.length>=80)return map;
 return {...map,lighting:{...map.lighting,sources:light?sources.map(l=>l===light?{...l,enabled:!l.enabled}:l):[...sources,{...newLight({x:marker.x,y:marker.y},"flashlight"),x:marker.x,y:marker.y,markerId:id,shared:marker.shared,name:marker.label+" flashlight"}]}};
}
export function applyRoute(map:MapRecord,marker:Marker,path:Point[]):MapRecord{
 const p=path[path.length-1],a=path[path.length-2],g=gridMetrics(map);
 const direction=Math.atan2((p.y-a.y)/g.stepY,(p.x-a.x)/g.stepX)*180/Math.PI;
 let next={...map,markers:map.markers.map(t=>t.id===marker.id?{...t,...p,lastPath:path}:t),lighting:{...map.lighting,sources:map.lighting.sources.map(l=>l.markerId===marker.id&&l.kind==="flashlight"&&editable(map.layers,"lighting")?{...l,direction}:l)}};
 if(map.tactical?.autoExplore)next=revealAroundToken(next,marker.id);
 return next;
}
export function moveWardenToken(map:MapRecord,id:string,p:Point,path?:Point[]){
 const marker=map.markers.find(m=>m.id===id);if(!marker||marker.style.locked||!editable(map.layers,"tokens"))return map;
 const route=movementRoute(map,marker,{...p,path});return route?applyRoute(map,marker,route):map;
}
export function mapTrail<T extends {id:string;name:string;parentId?:string}>(maps:T[],id:string):T[]{
 const result:T[]=[],seen=new Set<string>();let map=maps.find(m=>m.id===id);
 while(map&&!seen.has(map.id)){seen.add(map.id);result.unshift(map);map=maps.find(m=>m.id===map!.parentId);}return result;
}
export function hierarchyLabel<T extends {id:string;name:string;parentId?:string}>(maps:T[],id:string){return mapTrail(maps,id).map(m=>m.name||"Untitled").join(" / ");}
export function canParent(maps:BoardMap[],id:string,parent:string){return !parent||parent!==id&&maps.some(m=>m.id===parent)&&!mapTrail(maps,parent).some(m=>m.id===id);}
export type LinkedEntity={id:string;name:string;kind:"crew"|"npc"|"hostile";health?:number;maxHealth?:number;wounds?:number};
export function syncLinkedTokens(maps:MapRecord[],entities:LinkedEntity[]):MapRecord[]{
 let changed=false;const result=maps.map(map=>{let dirty=false;const markers=map.markers.map(m=>{
  if(m.liveLink!==true)return m;
  const e=entities.find(e=>e.kind===m.kind&&e.id===(m.kind==="crew"?m.characterId:m.style.sourceId));if(!e)return m;
  const linkedStatus=e.health===0?"Incapacitated":(e.wounds??0)>0?"Wounded":e.health!==undefined&&e.maxHealth!==undefined&&e.health<e.maxHealth?"Injured":"";
  const style={...m.style,...(e.maxHealth!==undefined&&e.health!==undefined?{health:e.health,maxHealth:e.maxHealth}:{})};
  if(m.label===e.name&&(m.linkedStatus??"")===linkedStatus&&style.health===m.style.health&&style.maxHealth===m.style.maxHealth)return m;
  dirty=true;return {...m,label:e.name,linkedStatus,style};
 });if(!dirty)return map;changed=true;return {...map,markers};});return changed?result:maps;
}
