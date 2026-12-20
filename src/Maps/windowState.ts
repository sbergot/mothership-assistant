export type WindowRect={x:number;y:number;w:number;h:number;collapsed?:boolean;closed?:boolean;z?:number;dock?:"left"|"right"};
export type WindowLayout=Record<string,WindowRect>;
export const windowKey=(scope:string)=>"mothership.map.windows.v2."+scope;
const finite=(v:unknown,f:number)=>typeof v==="number"&&Number.isFinite(v)?v:f;
export function clampWindow(r:WindowRect,w:number,h:number,top=60):WindowRect{
 const width=Math.max(Math.min(100,w-16),Math.min(w-16,finite(r.w,300))),height=Math.max(34,Math.min(Math.max(34,h-top-8),finite(r.h,220)));
 return {...r,w:width,h:height,x:Math.max(8,Math.min(w-width-8,finite(r.x,8))),y:Math.max(top,Math.min(h-(r.collapsed?34:height)-8,finite(r.y,top))),z:Math.max(0,Math.min(10000,finite(r.z,0)))};
}
export function normalizeLayout(value:unknown):WindowLayout{
 if(!value||typeof value!=="object"||Array.isArray(value))return {};
 return Object.fromEntries(Object.entries(value).slice(0,30).filter(([k,v])=>/^[a-z-]+$/.test(k)&&v&&typeof v==="object").map(([k,v])=>{const r=v as WindowRect;return [k,{x:finite(r.x,8),y:finite(r.y,60),w:finite(r.w,300),h:finite(r.h,220),collapsed:r.collapsed===true,closed:r.closed===true,z:finite(r.z,0),dock:r.dock==="left"||r.dock==="right"?r.dock:undefined}]}));
}
export function snapWindow(r:WindowRect,others:WindowRect[],w:number,h:number,top:number):WindowRect{
 let {x,y}=r;
 const xs=[8,w-r.w-8,...others.flatMap(o=>[o.x,o.x+o.w+6,o.x-r.w-6])],ys=[top,h-r.h-8,...others.flatMap(o=>[o.y,o.y+o.h+6,o.y-r.h-6])];
 for(const a of xs)if(Math.abs(x-a)<12){x=a;break;}for(const a of ys)if(Math.abs(y-a)<12){y=a;break;}
 return clampWindow({...r,x,y},w,h,top);
}

/** Docked windows occupy non-overlapping vertical slots; collapsed ones reserve only their title. */
export function dockLayout(layout:WindowLayout,ids:string[],w:number,h:number,top:number):WindowLayout{
 const result:WindowLayout={};
 for(const side of ["left","right"] as const){
  const list=ids.filter(id=>layout[id]?.dock===side&&!layout[id].closed);
  const expanded=list.filter(id=>!layout[id].collapsed).length,available=Math.max(34,h-top-8-6*Math.max(0,list.length-1)-34*(list.length-expanded));
  let y=top;for(const id of list){const r=layout[id],width=Math.min(r.w,Math.max(100,Math.min(360,w*.38)));
   const height=r.collapsed?34:Math.max(34,Math.min(r.h,available/Math.max(1,expanded)));
   result[id]=clampWindow({...r,x:side==="left"?8:w-width-8,y,w:width,h:height},w,h,top);y+=height+6;
  }
 }
 return result;
}
