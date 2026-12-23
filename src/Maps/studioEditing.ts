import {uuidv4} from "Services/storageServices";
import {translateElement,type MapElement} from "./studioState";
import type {Point} from "./mapState";
export const bounds=(elements:MapElement[])=>{const p=elements.flatMap(e=>e.points);return {left:Math.min(...p.map(v=>v.x)),right:Math.max(...p.map(v=>v.x)),top:Math.min(...p.map(v=>v.y)),bottom:Math.max(...p.map(v=>v.y))};};
export function moveGroup(elements:MapElement[],dx:number,dy:number){const b=bounds(elements);dx=Math.max(-b.left,Math.min(1-b.right,dx));dy=Math.max(-b.top,Math.min(1-b.bottom,dy));return elements.map(e=>translateElement(e,dx,dy));}
export function copyObjects(elements:MapElement[],dx=.03,dy=.03){const groups=new Map<string,string>();return moveGroup(elements,dx,dy).map(e=>{if(e.group&&!groups.has(e.group))groups.set(e.group,uuidv4());return {...e,id:uuidv4(),locked:false,group:e.group?groups.get(e.group):undefined};});}
export function selectBox(elements:MapElement[],a:Point,b:Point){const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y),r=Math.max(a.x,b.x),d=Math.max(a.y,b.y);return elements.filter(e=>{const b=bounds([e]);return !e.hidden&&!e.locked&&b.left>=x&&b.right<=r&&b.top>=y&&b.bottom<=d;}).map(e=>e.id);}
export function transformObjects(elements:MapElement[],scale:number,angle:number,aspect=1){
 const b=bounds(elements),cx=(b.left+b.right)/2,cy=(b.top+b.bottom)/2,rad=angle*Math.PI/180;
 const transformed=elements.map(e=>{
  const room=e.kind==="room"&&angle%90!==0;
  const box=room?bounds([e]):null;
  const points=box?[{x:box.left,y:box.top},{x:box.right,y:box.top},{x:box.right,y:box.bottom},{x:box.left,y:box.bottom}]:e.points;
  return {...e,...(e.kind==="stamp"&&e.points.length===2?{facing:((e.facing??0)+angle)%360}:{}),kind:room?"polygon" as const:e.kind,points:points.map(p=>{const x=(p.x-cx)*scale*aspect,y=(p.y-cy)*scale;return {x:cx+(x*Math.cos(rad)-y*Math.sin(rad))/aspect,y:cy+x*Math.sin(rad)+y*Math.cos(rad)};})};
 });
 // Keep the entire selection inside the map; refuse a transform too large to fit instead of distorting its geometry.
 const t=bounds(transformed);if(t.right-t.left>1||t.bottom-t.top>1)return elements;
 return moveGroup(transformed,Math.max(-t.left,Math.min(1-t.right,0)),Math.max(-t.top,Math.min(1-t.bottom,0)));
}
export function alignObjects(elements:MapElement[],axis:"x"|"y",distribute=false){
 if(elements.length<2)return elements;const b=bounds(elements);
 const center=(e:MapElement)=>{const a=bounds([e]);return axis==="x"?(a.left+a.right)/2:(a.top+a.bottom)/2;};
 const list=[...elements].sort((a,b)=>center(a)-center(b));const first=center(list[0]),last=center(list[list.length-1]);
 return list.map((e,i)=>{const a=bounds([e]),current=axis==="x"?a.left:a.top,target=axis==="x"?b.left:b.top;const delta=distribute?first+(last-first)*i/(list.length-1)-center(e):target-current;return translateElement(e,axis==="x"?delta:0,axis==="y"?delta:0);});
}
export function snapStructure(elements:MapElement[],p:Point,door=false,tolerance=.025){let best=p,dist=tolerance;for(const e of elements.filter(e=>e.kind==="wall"&&!e.hidden)){for(let i=1;i<e.points.length;i++){const a=e.points[i-1],b=e.points[i],dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;const t=len?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/len)):0;for(const q of door?[{x:a.x+t*dx,y:a.y+t*dy}]:[a,b]){const n=Math.hypot(p.x-q.x,p.y-q.y);if(n<dist){dist=n;best=q;}}}}return best;}
