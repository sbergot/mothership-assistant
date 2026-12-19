import {uuidv4} from "Services/storageServices";
import type {Point,MapRecord,PublicMap} from "./mapState";
import {color,num,obj,txt} from "./studioState";
import {fogVisible} from "./fogState";
export type LightKind="point"|"flashlight"|"emergency"|"darkness";
export type Light=Point&{id:string;name:string;kind:LightKind;radius:number;intensity:number;color:string;direction:number;cone:number;enabled:boolean;shared:boolean;markerId:string};
export type Lighting={ambient:number;sources:Light[]};
export const defaultLighting=():Lighting=>({ambient:1,sources:[]});
export function newLight(p:Point,kind:LightKind="point"):Light{return {...p,id:uuidv4(),name:kind==="darkness"?"Darkness zone":kind==="flashlight"?"Flashlight":kind==="emergency"?"Emergency light":"Light source",kind,radius:3,intensity:.8,color:kind==="emergency"?"#ff3e36":"#ffe6b0",direction:0,cone:60,enabled:true,shared:true,markerId:""};}
export function normalizeLighting(v:unknown):Lighting{
 const r=obj(v),seen=new Set<string>();
 return {ambient:num(r.ambient,0,1,1),sources:Array.isArray(r.sources)?r.sources.slice(0,80).flatMap(s=>{const o=obj(s),id=txt(o.id,100);if(!id||seen.has(id))return [];seen.add(id);return [{id,name:txt(o.name,100),kind:["point","flashlight","emergency","darkness"].includes(String(o.kind))?o.kind as LightKind:"point",x:num(o.x,0,1,.5),y:num(o.y,0,1,.5),radius:num(o.radius,.25,40,3),intensity:num(o.intensity,0,1,.8),color:color(o.color,"#ffe6b0"),direction:num(o.direction,-360,360,0),cone:num(o.cone,10,180,60),enabled:o.enabled!==false,shared:o.shared===true,markerId:txt(o.markerId,100)}];}):[]};
}
export function lightPosition(m:MapRecord|PublicMap,l:Light):Point{return m.markers.find(t=>t.id===l.markerId)??l;}
export function publicLighting(m:MapRecord):Lighting{
 if(!m.layers.lighting.visible||m.layers.lighting.opacity===0)return defaultLighting();
 return {ambient:m.lighting.ambient,sources:m.lighting.sources.flatMap(l=>{
  const marker=l.markerId?m.markers.find(t=>t.id===l.markerId):undefined;
  if(!l.enabled||!l.shared||(l.markerId&&(!marker||!marker.shared||!m.layers.tokens.visible||m.layers.tokens.opacity===0)))return [];
  const p=marker??l;if(!fogVisible(m,p))return [];
  return [{...l,x:p.x,y:p.y,markerId:""}];
 })};
}
