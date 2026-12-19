import {defaultLayers,normalizeLayers,normalizeElements,normalizeTokenStyle,elementRevealed,snapHex,color,num,txt,type Layers,type GridMode,type MapElement,type TokenStyle} from "./studioState";
import { uuidv4 } from "Services/storageServices";

export type MarkerKind = "pin" | "crew" | "npc" | "hostile" | "object";
export type MapKind = "deck" | "tactical" | "location" | "system";
export type Point = { x:number; y:number };
export type Marker = Point & {id:string; kind:MarkerKind; label:string; details:string; notes:string; shared:boolean; characterId:string; movable:boolean; style:TokenStyle};
export interface MapRecord {
  id:string; name:string; kind:MapKind; description:string; notes:string; shared:boolean;
  image:string; width:number; height:number; cols:number; rows:number; grid:boolean; snap:boolean;
  fog:boolean; revealed:string[]; markers:Marker[];
  layers:Layers; elements:MapElement[]; gridMode:GridMode; gridColor:string; gridOpacity:number; scale:number; unit:string;
}
export type PublicMarker = Omit<Marker,"notes"|"shared">;
export type PublicMap = Omit<MapRecord,"notes"|"shared"|"markers"> & {markers:PublicMarker[]};
export type MapMove = Point & {mapId:string; markerId:string};
export const MAP_IMAGE_LIMIT = 400000;
export const CAMPAIGN_IMAGE_LIMIT = 1600000;
const record = (v:unknown):Record<string,unknown> => v && typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const str = (v:unknown) => typeof v==="string"?v:"";
const clamp = (v:unknown,min:number,max:number,fallback:number) => typeof v==="number"&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback;
const kinds:MarkerKind[]=["pin","crew","npc","hostile","object"];
const mapKinds:MapKind[]=["deck","tactical","location","system"];
export function newMap(name:string):MapRecord {
  return {id:uuidv4(),name,kind:"deck",description:"",notes:"",shared:false,image:"",width:1200,height:800,cols:12,rows:8,grid:true,snap:true,fog:false,revealed:[],markers:[],layers:defaultLayers(),elements:[],gridMode:"square",gridColor:"#c0d0d0",gridOpacity:.47,scale:1,unit:"cells"};
}
export function newMarker(p:Point,kind:MarkerKind):Marker {
  return {...p,id:uuidv4(),kind,label:kind==="pin"?"New point":kind==="crew"?"Crew token":kind==="hostile"?"Contact":kind==="npc"?"NPC":"Object",details:"",notes:"",shared:false,characterId:"",movable:false,style:normalizeTokenStyle(null)};
}
export function normalizeMaps(value:unknown):MapRecord[] {
  if(!Array.isArray(value))return [];
  const seen=new Set<string>();
  return value.flatMap(raw=>{
    const r=record(raw),id=str(r.id);
    if(!id||seen.has(id))return [];
    seen.add(id);
    const cols=Math.floor(clamp(r.cols,2,40,12)),rows=Math.floor(clamp(r.rows,2,40,8)), markerIds=new Set<string>();
    const revealed=Array.isArray(r.revealed)?[...new Set(r.revealed.filter((v):v is string=>typeof v==="string"&&/^\d+:\d+$/.test(v)&&v.split(":").every((n,i)=>Number(n)<(i?rows:cols))))]:[];
    const markers:Marker[]=Array.isArray(r.markers)?r.markers.flatMap(rawMarker=>{
      const m=record(rawMarker),id=str(m.id);
      if(!id||markerIds.has(id))return [];
      markerIds.add(id);
      return [{id,kind:kinds.includes(m.kind as MarkerKind)?m.kind as MarkerKind:"pin",label:str(m.label),details:str(m.details),notes:str(m.notes),shared:m.shared===true,characterId:str(m.characterId),movable:m.movable===true,x:clamp(m.x,0,1,.5),y:clamp(m.y,0,1,.5),style:normalizeTokenStyle(m.style)}];
    }):[];
    const image=str(r.image);
    return [{id,name:str(r.name),kind:mapKinds.includes(r.kind as MapKind)?r.kind as MapKind:"deck",description:str(r.description),notes:str(r.notes),shared:r.shared===true,image:image.length<=MAP_IMAGE_LIMIT&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(image)?image:"",width:Math.floor(clamp(r.width,1,1600,1200)),height:Math.floor(clamp(r.height,1,1600,800)),cols,rows,grid:r.grid!==false,snap:r.snap!==false,fog:r.fog===true,revealed,markers,layers:normalizeLayers(r.layers),elements:normalizeElements(r.elements),gridMode:["square","hex","none"].includes(String(r.gridMode))?r.gridMode as GridMode:r.grid===false?"none":"square",gridColor:color(r.gridColor,"#c0d0d0"),gridOpacity:num(r.gridOpacity,0,1,.47),scale:num(r.scale,.01,100000,1),unit:txt(r.unit,20)||"cells"}];
  });
}
export function cellAt(m:Pick<MapRecord,"cols"|"rows">,p:Point):string {
  return `${Math.min(m.cols-1,Math.max(0,Math.floor(p.x*m.cols)))}:${Math.min(m.rows-1,Math.max(0,Math.floor(p.y*m.rows)))}`;
}
export function snapPoint(m:Pick<MapRecord,"cols"|"rows"|"snap">&Partial<Pick<MapRecord,"gridMode">>,p:Point):Point {
  const x=clamp(p.x,0,1,.5),y=clamp(p.y,0,1,.5);
  if(!m.snap||m.gridMode==="none")return {x,y};
  if(m.gridMode==="hex")return snapHex(m.cols,m.rows,{x,y});
  return m.snap?{x:(Math.min(m.cols-1,Math.floor(x*m.cols))+.5)/m.cols,y:(Math.min(m.rows-1,Math.floor(y*m.rows))+.5)/m.rows}:{x,y};
}
export function isVisible(m:Pick<MapRecord,"fog"|"revealed"|"cols"|"rows">,p:Point) {
  return !m.fog||m.revealed.includes(cellAt(m,p));
}
export function allCells(m:Pick<MapRecord,"cols"|"rows">):string[] {
  return Array.from({length:m.cols*m.rows},(_,i)=>`${i%m.cols}:${Math.floor(i/m.cols)}`);
}
export function movePlayerToken(maps:MapRecord[],characterId:string,move:MapMove):MapRecord[] {
  if(!move||!characterId||!Number.isFinite(move.x)||!Number.isFinite(move.y)||move.x<0||move.x>1||move.y<0||move.y>1)return maps;
  const map=maps.find(m=>m.id===move.mapId&&m.shared);
  const marker=map?.markers.find(m=>m.id===move.markerId&&m.shared&&m.kind==="crew"&&m.characterId===characterId&&m.movable&&!m.style.locked);
  if(!map||!marker||!map.layers.tokens.visible||map.layers.tokens.locked||map.layers.tokens.opacity===0||!isVisible(map,marker))return maps;
  const p=snapPoint(map,move);
  if(!isVisible(map,p))return maps;
  return maps.map(m=>m===map?{...m,markers:m.markers.map(t=>t===marker?{...t,...p}:t)}:m);
}
function metadata(m:MapRecord,image:string):PublicMap {
  const layers=normalizeLayers(m.layers);
  // GM notes are never sent. A hidden layer has no player geometry or original pixels.
  layers.notes={visible:false,opacity:0,locked:true};
  layers.fog={visible:true,opacity:1,locked:true};
  return {id:m.id,name:m.name,kind:m.kind,description:m.description,image:layers.background.visible&&layers.background.opacity>0?image:"",width:m.width,height:m.height,cols:m.cols,rows:m.rows,grid:m.grid,snap:m.snap,fog:m.fog,revealed:m.fog?m.revealed:[],layers,gridMode:m.gridMode,gridColor:m.gridColor,gridOpacity:m.gridOpacity,scale:m.scale,unit:m.unit,
    elements:m.elements.filter(e=>e.shared&&e.layer!=="notes"&&layers[e.layer].visible&&layers[e.layer].opacity>0&&elementRevealed(e,m)).map(e=>({...e})),
    markers:m.markers.filter(t=>layers.tokens.visible&&layers.tokens.opacity>0&&t.shared&&isVisible(m,t)).map(t=>({id:t.id,x:t.x,y:t.y,kind:t.kind,label:t.label,details:t.details,characterId:t.kind==="crew"?t.characterId:"",movable:t.kind==="crew"&&t.movable&&!t.style.locked&&!layers.tokens.locked,style:{...t.style,assetId:"",sourceId:"",health:t.style.showHealth?t.style.health:0,maxHealth:t.style.showHealth?t.style.maxHealth:1}}))};
}
export function publicMapMetadata(maps:MapRecord[]):PublicMap[] {
  return maps.filter(m=>m.shared).map(m=>metadata(m,m.fog?"":m.image));
}
export async function projectMaps(maps:MapRecord[],redact:(map:MapRecord)=>Promise<string>=redactImage):Promise<PublicMap[]> {
  return Promise.all(maps.filter(m=>m.shared).map(async m=>{
    let image=m.fog?"":m.image;
    if(m.fog&&m.layers.background.visible&&m.image&&m.revealed.length) {try{image=await redact(m);}catch{image="";}}
    return metadata(m,image);
  }));
}
const imageCache=new Map<string,{key:string;image:string}>();
function loadImage(src:string):Promise<HTMLImageElement> {
  return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error("Cannot decode image"));image.src=src;});
}
function encode(canvas:HTMLCanvasElement):string {
  for(const quality of [.84,.65,.45,.25]) {
    const data=canvas.toDataURL("image/webp",quality);
    if(data.length<=MAP_IMAGE_LIMIT)return data;
  }
  return "";
}
async function redactImage(m:MapRecord):Promise<string> {
  const key=JSON.stringify([m.image,m.cols,m.rows,m.revealed]);
  const cached=imageCache.get(m.id);if(cached?.key===key)return cached.image;
  const image=await loadImage(m.image),canvas=document.createElement("canvas");
  canvas.width=m.width;canvas.height=m.height;
  const ctx=canvas.getContext("2d");if(!ctx)return "";
  ctx.drawImage(image,0,0,m.width,m.height);
  ctx.fillStyle="#101319";
  const visible=new Set(m.revealed);
  for(let y=0;y<m.rows;y++)for(let x=0;x<m.cols;x++)if(!visible.has(`${x}:${y}`)){
    const left=Math.floor(x*m.width/m.cols),top=Math.floor(y*m.height/m.rows);
    ctx.fillRect(left,top,Math.ceil((x+1)*m.width/m.cols)-left,Math.ceil((y+1)*m.height/m.rows)-top);
  }
  const result=encode(canvas);
  if(imageCache.size>=10)imageCache.clear();
  imageCache.set(m.id,{key,image:result});return result;
}
export async function readMapImage(file:File):Promise<{image:string;width:number;height:number}> {
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>25*1024*1024)throw new Error("Choose a PNG, JPEG or WebP under 25 MB.");
  const url=URL.createObjectURL(file);
  try{
    const img=await loadImage(url),canvas=document.createElement("canvas");
    for(const max of [1600,1200,900,600,400]){
      const scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      const ctx=canvas.getContext("2d");if(!ctx)break;
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      const image=encode(canvas);if(image)return {image,width:canvas.width,height:canvas.height};
    }
    throw new Error("Image could not be compressed. Try a smaller image.");
  }finally{URL.revokeObjectURL(url);}
}

/** Accept only expected public fields from the authenticated Warden's map snapshot. */
export function parsePublicMaps(value:unknown):PublicMap[] {
  if(!Array.isArray(value))return [];
  const maps=normalizeMaps(value.map(raw=>{const r=record(raw);return {...r,shared:true,markers:Array.isArray(r.markers)?r.markers.map(m=>({...record(m),shared:true})):[]};}));
  return maps.map(m=>metadata(m,m.image));
}
