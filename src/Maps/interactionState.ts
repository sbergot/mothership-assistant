import type {Point} from "./mapState";
import type {MapElement} from "./studioState";
import {bounds,moveGroup} from "./studioEditing";
export type Extent={left:number;top:number;right:number;bottom:number};
export function mapPoint(client:Point,rect:{left:number;top:number;width:number;height:number},clamp=true):Point{
 const axis=(v:number)=>clamp?Math.max(0,Math.min(1,v)):v;
 return {x:axis((client.x-rect.left)/Math.max(1,rect.width)),y:axis((client.y-rect.top)/Math.max(1,rect.height))};
}
export function editingTarget(target:EventTarget|null){return target instanceof Element&&!!target.closest("input,textarea,select,button,[contenteditable=true],[role=dialog]");}
export const toolKeys={v:"select",h:"pan",m:"measure",b:"draw",w:"wall",r:"room",d:"door",t:"text",e:"erase",p:"stamp"} as const;
export type Corner="nw"|"ne"|"sw"|"se";
export function resizeSelection(elements:MapElement[],corner:Corner,p:Point,proportional:boolean){
 if(!elements.length)return elements;
 const b=bounds(elements),left=corner.endsWith("w"),top=corner.startsWith("n");
 const ax=left?b.right:b.left,ay=top?b.bottom:b.top;
 const sx0=left?-1:1,sy0=top?-1:1;
 const w=b.right-b.left,h=b.bottom-b.top;
 const maxW=left?ax:1-ax,maxH=top?ay:1-ay;
 let nw=Math.min(maxW,Math.max(Math.min(w,.002),sx0*(p.x-ax))),nh=Math.min(maxH,Math.max(Math.min(h,.002),sy0*(p.y-ay)));
 if(proportional&&w>0&&h>0){const s=Math.min(maxW/w,maxH/h,Math.max(nw/w,nh/h));nw=w*s;nh=h*s;}
 return elements.map(e=>({...e,points:e.points.map(q=>({x:w?Math.max(0,Math.min(1,ax+(q.x-ax)*nw/w)):q.x,y:h?Math.max(0,Math.min(1,ay+(q.y-ay)*nh/h)):q.y}))}));
}
/** Snap edges and centers to visible object geometry using screen-pixel tolerance, never hidden/locked selection data. */
export function smartMove(selection:MapElement[],others:MapElement[],dx:number,dy:number,width:number,height:number,tolerance=7){
 if(!selection.length)return {elements:selection,guides:{} as {x?:number;y?:number}};
 const moved=moveGroup(selection,dx,dy),b=bounds(moved),guides:{x?:number;y?:number}={};
 let tx=0,ty=0,bx=tolerance,by=tolerance;
 for(const other of others){if(other.hidden||!other.points.length||selection.some(e=>e.id===other.id))continue;const o=bounds([other]);
  for(const a of [b.left,(b.left+b.right)/2,b.right])for(const v of [o.left,(o.left+o.right)/2,o.right]){const n=Math.abs(v-a)*width;if(n<bx){bx=n;tx=v-a;guides.x=v;}}
  for(const a of [b.top,(b.top+b.bottom)/2,b.bottom])for(const v of [o.top,(o.top+o.bottom)/2,o.bottom]){const n=Math.abs(v-a)*height;if(n<by){by=n;ty=v-a;guides.y=v;}}
 }
 return {elements:moveGroup(moved,tx,ty),guides};
}
