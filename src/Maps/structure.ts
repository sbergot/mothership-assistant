import {uuidv4} from "Services/storageServices";
import type {MapRecord,Point} from "./mapState";
import {bounds} from "./studioEditing";
import {editable,newElement,type LayerKey,type Layers,type MapElement} from "./studioState";

const EPS=1e-6;
export const samePoint=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)<EPS;
export function closestPoint(p:Point,a:Point,b:Point,w=1,h=1){
 const dx=(b.x-a.x)*w,dy=(b.y-a.y)*h,den=dx*dx+dy*dy;
 const t=den?Math.max(0,Math.min(1,((p.x-a.x)*w*dx+(p.y-a.y)*h*dy)/den)):0;
 const point={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
 return {point,t,distance:Math.hypot((point.x-p.x)*w,(point.y-p.y)*h)};
}
function pointInPolygon(p:Point,points:Point[]){
 let inside=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}
 return inside;
}
export function geometryHit(e:MapElement,p:Point,w:number,h:number,tolerance=9,detail=1){
 const pts=e.points;if(!pts.length)return false;
 const line=["wall","door","draw","paint"].includes(e.kind);
 if(line){const stroke=(e.kind==="paint"?e.size*3:e.kind==="door"?e.size+9:e.kind==="wall"&&e.wallStyle==="bulkhead"?e.size+7:e.size)/2000*Math.max(w,h)*detail;return pts.slice(1).some((b,i)=>closestPoint(p,pts[i],b,w,h).distance<=Math.max(tolerance,stroke));}
 if(e.kind==="polygon")return pointInPolygon(p,pts)||pts.some((a,i)=>closestPoint(p,a,pts[(i+1)%pts.length],w,h).distance<=tolerance);
 if(e.kind==="room"||e.kind==="stamp"&&pts.length>=2){const b=bounds([e]);return p.x>=b.left-tolerance/w&&p.x<=b.right+tolerance/w&&p.y>=b.top-tolerance/h&&p.y<=b.bottom+tolerance/h;}
 const a=pts[0],rx=e.kind==="stamp"?e.size*5*w/1000:e.kind==="light"?e.size*10*w/1000:e.size*2*w/1000;
 const ry=e.kind==="stamp"?e.size*4*h/1000:e.kind==="light"?e.size*10*h/1000:e.size*2*h/1000;
 if(e.kind==="text")return p.x>=a.x-tolerance/w&&p.x<=a.x+(e.text.length*(e.size*3+12)*detail)/1000+tolerance/w&&Math.abs((p.y-a.y)*h)<(e.size*3+12)*detail*h/1000+tolerance;
 return Math.abs((p.x-a.x)*w)<=Math.max(tolerance,rx*detail)&&Math.abs((p.y-a.y)*h)<=Math.max(tolerance,ry*detail);
}
export function pickGeometry(elements:MapElement[],layers:Layers,p:Point,w:number,h:number,active?:LayerKey,detail=1){
 // Prefer a narrow structure over its broad floor, then the uppermost visible shape.
 const priority=(e:MapElement)=>e.kind==="door"?5:e.kind==="wall"?4:e.layer==="notes"?3:e.kind==="stamp"?3:e.kind==="room"||e.kind==="polygon"?0:2;
 return elements.filter(e=>!e.hidden&&!e.locked&&(e.opacity??1)>0&&layers[e.layer].opacity>0&&editable(layers,e.layer)&&(!active||e.layer===active)&&geometryHit(e,p,w,h,9,detail)).reverse().sort((a,b)=>priority(b)-priority(a))[0];
}
export function nearestWall(elements:MapElement[],layers:Layers,p:Point,w:number,h:number,tolerance=12,exclude?:string){
 let best:{wall:MapElement;index:number;point:Point;t:number;distance:number}|undefined;
 for(const wall of elements){
  if(wall.id===exclude||wall.kind!=="wall"||wall.hidden||wall.locked||!editable(layers,wall.layer)||layers[wall.layer].opacity<=0)continue;
  for(let i=1;i<wall.points.length;i++){const hit=closestPoint(p,wall.points[i-1],wall.points[i],w,h);
   if(hit.distance<=tolerance&&(!best||hit.distance<best.distance))best={wall,index:i-1,...hit};
  }
 }
 return best;
}
export function snapWallPoint(elements:MapElement[],layers:Layers,p:Point,w:number,h:number,exclude?:string){
 // Prefer actual vertices in a larger hit radius to avoid near-miss joints.
 let vertex:Point|undefined,best=13;
 for(const e of elements.filter(e=>e.id!==exclude&&(e.kind==="wall"||e.kind==="door")&&!e.hidden&&!e.locked&&editable(layers,e.layer))){
  for(const a of e.points){const d=Math.hypot((a.x-p.x)*w,(a.y-p.y)*h);if(d<best){best=d;vertex=a;}}
 }
 return vertex??nearestWall(elements,layers,p,w,h,10,exclude)?.point??p;
}
/** Insert points into existing wall paths at exact T-junctions; preserve IDs and style. */
export function weldWall(elements:MapElement[],wall:MapElement,layers:Layers):MapElement[]{
 if(wall.kind!=="wall")return [...elements,wall];
 const split=elements.map(e=>{
  if(e.kind!=="wall"||e.hidden||e.locked||!editable(layers,e.layer))return e;
  const points:Point[]=[e.points[0]];
  for(let i=1;i<e.points.length;i++){
   const a=e.points[i-1],b=e.points[i],cuts=wall.points.map(p=>closestPoint(p,a,b)).filter(v=>v.distance<EPS&&v.t>EPS&&v.t<1-EPS).sort((a,b)=>a.t-b.t);
   for(const c of cuts)if(!samePoint(points[points.length-1],c.point))points.push(c.point);
   points.push(b);
  }return {...e,points};
 });
 return [...split,wall];
}
/** Shared vertices are implicit in the save format: coincident wall/door points are welded.
 * A locked or hidden connected member blocks the edit, never silently mutates.
 */
export function propagateJoints(elements:MapElement[],updates:MapElement[],layers:Layers):MapElement[]|null{
 const byId=new Map(updates.map(e=>[e.id,e])),moves:{from:Point;to:Point}[]=[];
 for(const original of elements){const next=byId.get(original.id);if(!next)continue;
  if(original.locked||original.hidden||!editable(layers,original.layer))return null;
  if((original.kind==="wall"||original.kind==="door")&&original.points.length===next.points.length)original.points.forEach((p,i)=>{
   if(!samePoint(p,next.points[i]))moves.push({from:p,to:next.points[i]});
  });
 }
 // Reject contradictory moves of one joint.
 if(moves.some((m,i)=>moves.slice(i+1).some(n=>samePoint(m.from,n.from)&&!samePoint(m.to,n.to))))return null;
 const result:MapElement[]=[];
 for(const e of elements){
  if(byId.has(e.id)){result.push(byId.get(e.id)!);continue;}
  if(e.kind!=="wall"&&e.kind!=="door"){result.push(e);continue;}
  let changed=false;
  const points=e.points.map(p=>{const move=moves.find(m=>samePoint(m.from,p));if(!move)return p;changed=true;return move.to;});
  if(changed&&(e.locked||e.hidden||!editable(layers,e.layer)))return null;
  result.push(changed?{...e,points}:e);
 }
 return result;
}
export function insertDoor(map:MapRecord,door:MapElement):MapElement[]|null{
 if(!editable(map.layers,"walls")||!editable(map.layers,"doors"))return null;
 const a=door.points[0],b=door.points[1];if(!a||!b||samePoint(a,b))return null;
 const hit=nearestWall(map.elements,map.layers,a,map.width,map.height,3);
 if(!hit)return null;
 const host=hit.wall,start=host.points[hit.index],end=host.points[hit.index+1],q=closestPoint(b,start,end,map.width,map.height);
 if(q.distance>3||Math.abs(q.t-hit.t)<EPS)return null;
 const low=hit.t<q.t?hit.point:q.point,high=hit.t<q.t?q.point:hit.point;
 const before=[...host.points.slice(0,hit.index+1)],after=[...host.points.slice(hit.index+1)];
 if(!samePoint(before[before.length-1],low))before.push(low);
 if(!samePoint(after[0],high))after.unshift(high);
 const pieces:MapElement[]=[];
 if(before.length>1)pieces.push({...host,points:before});
 if(after.length>1)pieces.push({...host,id:pieces.length?uuidv4():host.id,points:after});
 const portal={...door,points:[low,high],group:host.group,shared:host.shared&&door.shared};
 return [...map.elements.flatMap(e=>e.id===host.id?pieces:[e]),portal];
}
export function splitWallSegment(e:MapElement,index:number):MapElement{
 if(e.kind!=="wall"||index<0||index>=e.points.length-1)return e;
 const a=e.points[index],b=e.points[index+1];return {...e,points:[...e.points.slice(0,index+1),{x:(a.x+b.x)/2,y:(a.y+b.y)/2},...e.points.slice(index+1)]};
}
export function doorAlongWall(hit:NonNullable<ReturnType<typeof nearestWall>>,p:Point,w:number,h:number,minimumPixels=12){
 const a=hit.wall.points[hit.index],b=hit.wall.points[hit.index+1],q=closestPoint(p,a,b,w,h);
 const length=Math.hypot((b.x-a.x)*w,(b.y-a.y)*h);
 let t=q.t;if(Math.abs(t-hit.t)*length<minimumPixels)t=Math.max(0,Math.min(1,hit.t+(hit.t<.5?1:-1)*minimumPixels/Math.max(1,length)));
 return [hit.point,{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}];
}
