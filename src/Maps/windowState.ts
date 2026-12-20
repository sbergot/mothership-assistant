export type WindowRect={x:number;y:number;w:number;h:number;collapsed?:boolean;closed?:boolean;z?:number;dock?:"left"|"right"};
export type WindowLayout=Record<string,WindowRect>;
export const windowKey=(scope:string)=>"mothership.map.windows.v3."+scope;
export const legacyWindowKey=(scope:string)=>"mothership.map.windows.v2."+scope;
export const WINDOW_TITLE_HEIGHT=40;
export type ResizeEdge="n"|"s"|"e"|"w"|"ne"|"nw"|"se"|"sw";
export const resizeEdges:ResizeEdge[]=["n","s","e","w","ne","nw","se","sw"];
export type WindowMinimum={w:number;h:number};
const genericMinimum={w:140,h:64};
/** Keep useful minimum dimensions, adapted to the available viewport. */
export function windowMinimum(id:string):WindowMinimum {
 const table:Record<string,WindowMinimum>={library:{w:230,h:88},publication:{w:180,h:72},tools:{w:124,h:100},options:{w:210,h:76},inspector:{w:230,h:150},objects:{w:180,h:100},doors:{w:168,h:90},minimap:{w:135,h:120},hud:{w:190,h:76},chat:{w:230,h:170},journal:{w:240,h:170}};
 return table[id]||genericMinimum;
}
const finite=(v:unknown,f:number)=>typeof v==="number"&&Number.isFinite(v)?v:f;
export function clampWindow(r:WindowRect,w:number,h:number,top=60,minimum:WindowMinimum=genericMinimum):WindowRect{
 top=Math.min(top,Math.max(8,h-WINDOW_TITLE_HEIGHT-8));
 const maxW=Math.max(1,w-16),maxH=Math.max(WINDOW_TITLE_HEIGHT,h-top-8);
 const width=Math.max(Math.min(minimum.w,maxW),Math.min(maxW,finite(r.w,300))),height=Math.max(Math.min(minimum.h,maxH),Math.min(maxH,finite(r.h,220)));
 return {...r,w:width,h:height,x:Math.max(8,Math.min(w-width-8,finite(r.x,8))),y:Math.max(top,Math.min(h-(r.collapsed?WINDOW_TITLE_HEIGHT:height)-8,finite(r.y,top))),z:Math.max(0,Math.min(10000,finite(r.z,0)))};
}
/** Resize the selected edge(s) without moving the opposite edge. */
export function resizeWindow(start:WindowRect,edge:ResizeEdge,dx:number,dy:number,w:number,h:number,top:number,minimum:WindowMinimum=genericMinimum):WindowRect{
 top=Math.min(top,Math.max(8,h-WINDOW_TITLE_HEIGHT-8));
 const effectiveMinimum={w:Math.min(minimum.w,start.w),h:Math.min(minimum.h,start.h)};
 const r=clampWindow(start,w,h,top,effectiveMinimum);
 if(r.collapsed)return r;
 const minW=Math.min(effectiveMinimum.w,w-16),minH=Math.min(effectiveMinimum.h,Math.max(WINDOW_TITLE_HEIGHT,h-top-8));
 let left=r.x,right=r.x+r.w,upper=r.y,bottom=r.y+r.h;
 if(edge.includes("w"))left=Math.max(8,Math.min(right-minW,left+dx));
 if(edge.includes("e"))right=Math.min(w-8,Math.max(left+minW,right+dx));
 if(edge.includes("n"))upper=Math.max(top,Math.min(bottom-minH,upper+dy));
 if(edge.includes("s"))bottom=Math.min(h-8,Math.max(upper+minH,bottom+dy));
 return {...r,x:left,y:upper,w:right-left,h:bottom-upper,dock:undefined};
}
/** Replace obsolete library/status sizes, preserving the user's other windows. */
export function migrateWindowLayout(value:unknown):WindowLayout{
 const layout=normalizeLayout(value);delete layout.library;delete layout.publication;return layout;
}
export function normalizeLayout(value:unknown):WindowLayout{
 if(!value||typeof value!=="object"||Array.isArray(value))return {};
 return Object.fromEntries(Object.entries(value).slice(0,30).filter(([k,v])=>/^[a-z-]+$/.test(k)&&v&&typeof v==="object").map(([k,v])=>{const r=v as WindowRect;return [k,{x:finite(r.x,8),y:finite(r.y,60),w:finite(r.w,300),h:finite(r.h,220),collapsed:r.collapsed===true,closed:r.closed===true,z:finite(r.z,0),dock:r.dock==="left"||r.dock==="right"?r.dock:undefined}]}));
}
export function snapWindow(r:WindowRect,others:WindowRect[],w:number,h:number,top:number,minimum:WindowMinimum=genericMinimum):WindowRect{
 let {x,y}=r;
 const xs=[8,w-r.w-8,...others.flatMap(o=>[o.x,o.x+o.w+6,o.x-r.w-6])],ys=[top,h-r.h-8,...others.flatMap(o=>[o.y,o.y+o.h+6,o.y-r.h-6])];
 for(const a of xs)if(Math.abs(x-a)<12){x=a;break;}for(const a of ys)if(Math.abs(y-a)<12){y=a;break;}
 return clampWindow({...r,x,y},w,h,top,minimum);
}

/** Docked windows occupy non-overlapping vertical slots; collapsed ones reserve only their title. */
export function dockLayout(layout:WindowLayout,ids:string[],w:number,h:number,top:number):WindowLayout{
 const result:WindowLayout={};
 for(const side of ["left","right"] as const){
  const list=ids.filter(id=>layout[id]?.dock===side&&!layout[id].closed);
  const expanded=list.filter(id=>!layout[id].collapsed).length,available=Math.max(WINDOW_TITLE_HEIGHT,h-top-8-6*Math.max(0,list.length-1)-WINDOW_TITLE_HEIGHT*(list.length-expanded));
  let y=top;for(const id of list){const r=layout[id],width=Math.min(r.w,Math.max(100,Math.min(360,w*.38)));
   const height=r.collapsed?WINDOW_TITLE_HEIGHT:Math.max(WINDOW_TITLE_HEIGHT,Math.min(r.h,available/Math.max(1,expanded)));
   result[id]=clampWindow({...r,x:side==="left"?8:w-width-8,y,w:width,h:r.collapsed?r.h:height},w,h,top,{w:100,h:WINDOW_TITLE_HEIGHT});y+=height+6;
  }
 }
 return result;
}
