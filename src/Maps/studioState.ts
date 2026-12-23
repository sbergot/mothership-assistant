import type { Point } from "./mapState";
import {uuidv4} from "Services/storageServices";

export const layerKeys = ["background","terrain","walls","doors","objects","tokens","lighting","fog","notes"] as const;
export type LayerKey = typeof layerKeys[number];
export const layerNames:Record<LayerKey,string>={background:"Background image",terrain:"Floor & terrain",walls:"Walls & structure",doors:"Doors & interactive",objects:"Furniture & objects",tokens:"Characters & tokens",lighting:"Lighting & effects",fog:"Fog of war",notes:"GM annotations"};
export type Layer = {visible:boolean;locked:boolean;opacity:number};
export type Layers = Record<LayerKey,Layer>;
export type GridMode = "square"|"hex"|"none";
export const elementKinds=["draw","wall","room","polygon","door","paint","text","stamp","light"] as const;
export type ElementKind=typeof elementKinds[number];
export type MapElement={id:string;kind:ElementKind;layer:LayerKey;points:Point[];color:string;size:number;text:string;open:boolean;shared:boolean;stamp:string;name?:string;locked?:boolean;hidden?:boolean;opacity?:number;group?:string;doorType?:string;wallStyle?:string;material?:"deck"|"medical"|"grate"|"hazard"|"cargo";facing?:number;image?:string};
export type TokenStyle={image:string;assetId:string;size:number;widthCells:number;heightCells:number;rotation:number;showLabel:boolean;border:string;color:string;showHealth:boolean;health:number;maxHealth:number;status:string;locked:boolean;sourceId:string};
export const toolLayer:Record<ElementKind,LayerKey>={draw:"notes",wall:"walls",room:"terrain",polygon:"terrain",door:"doors",paint:"terrain",text:"notes",stamp:"objects",light:"lighting"};
export const stamps=["Crate","Terminal","Bed","Table","Tank","Airlock","Hazard","Locker","Reactor","Scanner","Console","Bio pod","Generator","Tool rack","Cargo","Med station","Bunk","Workstation","Control chair","Life support","Medical bed","Fabricator","Lab bench","Bulkhead console","Storage rack","Table bench","Crew locker","Air scrubber","Shower"];
export const colors=["#9ca8aa","#d7dedb","#56676c","#b2b99b","#a07049","#743c37","#d7b24e","#6094a7","#97bc97","#e5e3d9"];
export const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
export const num=(v:unknown,min:number,max:number,fallback:number)=>typeof v==="number"&&Number.isFinite(v)?Math.min(max,Math.max(min,v)):fallback;
export const txt=(v:unknown,max=500)=>typeof v==="string"?v.slice(0,max):"";
export const color=(v:unknown,fallback="#9ca8aa")=>typeof v==="string"&&/^#[a-fA-F0-9]{6}$/.test(v)?v:fallback;
export const raster=(v:unknown,limit=400000)=>typeof v==="string"&&v.length<=limit&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v)?v:"";
export function defaultLayers():Layers{return Object.fromEntries(layerKeys.map(key=>[key,{visible:true,locked:false,opacity:1}])) as Layers;}
export function normalizeLayers(v:unknown):Layers{
 const r=obj(v);return Object.fromEntries(layerKeys.map(key=>{const l=obj(r[key]);return [key,{visible:l.visible!==false,locked:l.locked===true,opacity:num(l.opacity,0,1,1)}]})) as Layers;
}
export function normalizeTokenStyle(v:unknown):TokenStyle{
 const r=obj(v);return {image:raster(r.image,32000),assetId:txt(r.assetId,100),size:num(r.size,.4,3,1),widthCells:num(r.widthCells,.5,8,num(r.size,.5,3,1)),heightCells:num(r.heightCells,.5,8,num(r.size,.5,3,1)),rotation:num(r.rotation,-360,360,0),showLabel:r.showLabel!==false,border:color(r.border,"#f6f4ea"),color:color(r.color,"#26333b"),showHealth:r.showHealth===true,health:num(r.health,0,999,10),maxHealth:num(r.maxHealth,1,999,10),status:txt(r.status,80),locked:r.locked===true,sourceId:txt(r.sourceId,100)};
}
export function newElement(kind:ElementKind,points:Point[],layer=toolLayer[kind],fill="#9ca8aa",size=5,text="",stamp="Crate"):MapElement{
 return {id:uuidv4(),kind,layer,points,color:fill,size,text:kind==="text"?text:"",stamp:kind==="stamp"?stamp:"",open:false,shared:layer!=="notes"};
}
export function normalizeElements(v:unknown):MapElement[]{
 if(!Array.isArray(v))return [];
 const seen=new Set<string>();
 return v.slice(0,2000).flatMap(raw=>{
  const r=obj(raw),id=txt(r.id,100),kind=r.kind as ElementKind,layer=r.layer as LayerKey;
  if(!id||seen.has(id)||!elementKinds.includes(kind)||!layerKeys.includes(layer)||["background","tokens","fog"].includes(layer))return [];
  const points=Array.isArray(r.points)?r.points.slice(0,500).map(p=>{const o=obj(p);return {x:num(o.x,0,1,.5),y:num(o.y,0,1,.5)};}):[];
  if(!points.length||(["room","wall","door"].includes(kind)&&points.length<2)||kind==="polygon"&&points.length<3)return [];
  seen.add(id);return [{id,kind,layer,points,color:color(r.color),size:num(r.size,1,40,5),text:kind==="text"?txt(r.text,200):"",open:kind==="door"&&r.open===true,shared:r.shared===true&&layer!=="notes",stamp:kind==="stamp"?(stamps.includes(String(r.stamp))?String(r.stamp):"Crate"):"",...(kind==="stamp"&&layer==="objects"&&points.length===2&&raster(r.image,32000)?{image:raster(r.image,32000)}:{}),...(r.name?{name:txt(r.name,100)}:{}),...(r.locked===true?{locked:true}:{}),...(r.hidden===true?{hidden:true}:{}),...(typeof r.opacity==="number"?{opacity:num(r.opacity,0,1,1)}:{}),...(r.group?{group:txt(r.group,100)}:{}),...(r.doorType?{doorType:txt(r.doorType,30)}:{}),...(r.wallStyle?{wallStyle:txt(r.wallStyle,30)}:{}),...(["deck","medical","grate","hazard","cargo"].includes(String(r.material))?{material:r.material as MapElement["material"]}:{}),...(typeof r.facing==="number"?{facing:num(r.facing,-360,360,0)}:{})}];
 });
}
export function editable(layers:Layers,key:LayerKey){return layers[key].visible&&!layers[key].locked;}
export function translateElement(e:MapElement,dx:number,dy:number):MapElement{
 const xs=e.points.map(p=>p.x),ys=e.points.map(p=>p.y);
 dx=num(dx,-Math.min(...xs),1-Math.max(...xs),0);dy=num(dy,-Math.min(...ys),1-Math.max(...ys),0);
 return {...e,points:e.points.map(p=>({x:p.x+dx,y:p.y+dy}))};
}
/** Staggered rows in the configured board; center nearest the pointer. */
export function hexCenters(cols:number,rows:number){
 return Array.from({length:rows},(_,y)=>Array.from({length:cols},(_,x)=>({x:(x+.5+(y%2?.5:0))/(cols+.5),y:(y+.5)/rows}))).flat();
}
export function snapHex(cols:number,rows:number,p:Point):Point{
 return hexCenters(cols,rows).reduce((a,b)=>Math.hypot((a.x-p.x)*cols,(a.y-p.y)*rows)<=Math.hypot((b.x-p.x)*cols,(b.y-p.y)*rows)?a:b);
}
export function elementRevealed(e:MapElement,m:{fog:boolean;revealed:string[];cols:number;rows:number}){
 if(!m.fog)return true;
 const padding=e.kind==="stamp"||e.kind==="light"?e.size/100:e.kind==="text"?.08:e.kind==="paint"?e.size*2/1000:e.kind==="door"?Math.max(.018,(e.size+14)/1000):e.kind==="wall"&&e.wallStyle==="bulkhead"?(e.size+7)/1000:e.size/1000;
 const xs=e.points.map(p=>p.x),ys=e.points.map(p=>p.y);
 const minX=Math.max(0,Math.floor((Math.min(...xs)-padding)*m.cols)),maxX=Math.min(m.cols-1,Math.floor((Math.max(...xs)+padding)*m.cols));
 const minY=Math.max(0,Math.floor((Math.min(...ys)-padding)*m.rows)),maxY=Math.min(m.rows-1,Math.floor((Math.max(...ys)+padding)*m.rows));
 const visible=new Set(m.revealed);
 for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++)if(!visible.has(`${x}:${y}`))return false;
 return true;
}
