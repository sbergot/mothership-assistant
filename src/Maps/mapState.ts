import {normalizeTactical,normalizedPath,movementRoute,routeVisible,routeBlocked,applyRoute,type TacticalSettings} from "./tacticalState";
import {MAX_GRID_CELLS,MAX_CANVAS_SIZE,MAX_RASTER_SIZE,presetDimensions} from "./mapDimensions";
import {snapTokenPoint} from "./tokenFootprint";
import {normalizeCalibration,snapGrid,type GridCalibration} from "./gridState";
import {normalizeFog,fogVisible,elementMaskVisible,fogProfile,maskRuns,EMPTY_MASK,FOG_SIZE,type FogState} from "./fogState";
import {normalizeLighting,defaultLighting,publicLighting,type Lighting} from "./lightingState";
import {defaultLayers,normalizeLayers,normalizeElements,normalizeTokenStyle,elementRevealed,color,num,txt,type Layers,type GridMode,type MapElement,type TokenStyle} from "./studioState";
import { uuidv4 } from "Services/storageServices";

export type MarkerKind = "pin" | "crew" | "npc" | "hostile" | "object";
export type MapKind = "deck" | "tactical" | "location" | "system";
export type Point = { x:number; y:number };
export type Marker = Point & {id:string; kind:MarkerKind; label:string; details:string; notes:string; shared:boolean; characterId:string; movable:boolean; style:TokenStyle; liveLink?:boolean; linkedStatus?:string; lastPath?:Point[]; journalId?:string; targetMapId?:string};
export interface MapRecord {
  parentId?:string; journalId?:string; tactical?:TacticalSettings;
  id:string; name:string; kind:MapKind; description:string; notes:string; shared:boolean;
  image:string; width:number; height:number; cols:number; rows:number; grid:boolean; snap:boolean;
  fog:boolean; revealed:string[]; markers:Marker[];
  layers:Layers; elements:MapElement[]; gridMode:GridMode; gridColor:string; gridOpacity:number; scale:number; unit:string; calibration:GridCalibration|null; fogState:FogState|null; lighting:Lighting;
}
export type PublicMarker = Omit<Marker,"notes"|"shared">;
export type PublicMap = Omit<MapRecord,"notes"|"shared"|"markers"> & {markers:PublicMarker[]};
export type MapMove = Point & {mapId:string; markerId:string; path?:Point[]};
export const MAP_IMAGE_LIMIT = 400000;
export const CAMPAIGN_IMAGE_LIMIT = 1600000;
const record = (v:unknown):Record<string,unknown> => v && typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const str = (v:unknown) => typeof v==="string"?v:"";
const clamp = (v:unknown,min:number,max:number,fallback:number) => typeof v==="number"&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback;
const kinds:MarkerKind[]=["pin","crew","npc","hostile","object"];
const mapKinds:MapKind[]=["deck","tactical","location","system"];
export function newMap(name:string,size="12x8"):MapRecord {
  return {id:uuidv4(),name,kind:"deck",description:"",notes:"",shared:false,image:"",...presetDimensions(size),grid:true,snap:true,fog:false,revealed:[],markers:[],layers:defaultLayers(),elements:[],gridMode:"square",gridColor:"#c0d0d0",gridOpacity:.47,scale:1,unit:"cells",calibration:null,fogState:null,lighting:defaultLighting()};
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
    const cols=Math.floor(clamp(r.cols,2,MAX_GRID_CELLS,12)),rows=Math.floor(clamp(r.rows,2,MAX_GRID_CELLS,8)), markerIds=new Set<string>();
    const revealed=Array.isArray(r.revealed)?[...new Set(r.revealed.filter((v):v is string=>typeof v==="string"&&/^\d+:\d+$/.test(v)&&v.split(":").every((n,i)=>Number(n)<(i?rows:cols))))]:[];
    const markers:Marker[]=Array.isArray(r.markers)?r.markers.flatMap(rawMarker=>{
      const m=record(rawMarker),id=str(m.id);
      if(!id||markerIds.has(id))return [];
      markerIds.add(id);
      return [{id,kind:kinds.includes(m.kind as MarkerKind)?m.kind as MarkerKind:"pin",label:str(m.label),details:str(m.details),notes:str(m.notes),shared:m.shared===true,characterId:str(m.characterId),movable:m.movable===true,x:clamp(m.x,0,1,.5),y:clamp(m.y,0,1,.5),style:normalizeTokenStyle(m.style),...(typeof m.liveLink==="boolean"?{liveLink:m.liveLink}:{}),...(str(m.linkedStatus)?{linkedStatus:txt(m.linkedStatus,80)}:{}),...(normalizedPath(m.lastPath)?{lastPath:normalizedPath(m.lastPath)}:{}),...(str(m.journalId)?{journalId:txt(m.journalId,100)}:{}),...(str(m.targetMapId)?{targetMapId:txt(m.targetMapId,100)}:{})}];
    }):[];
    const image=str(r.image);
    return [{id,...(str(r.parentId)&&r.parentId!==id?{parentId:txt(r.parentId,100)}:{}),...(str(r.journalId)?{journalId:txt(r.journalId,100)}:{}),...(r.tactical?{tactical:normalizeTactical(r.tactical)}:{}),name:str(r.name),kind:mapKinds.includes(r.kind as MapKind)?r.kind as MapKind:"deck",description:str(r.description),notes:str(r.notes),shared:r.shared===true,image:image.length<=MAP_IMAGE_LIMIT&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(image)?image:"",width:Math.floor(clamp(r.width,1,image?MAX_RASTER_SIZE:MAX_CANVAS_SIZE,1200)),height:Math.floor(clamp(r.height,1,image?MAX_RASTER_SIZE:MAX_CANVAS_SIZE,800)),cols,rows,grid:r.grid!==false,snap:r.snap!==false,fog:r.fog===true,revealed,markers,layers:normalizeLayers(r.layers),elements:normalizeElements(r.elements),gridMode:["square","hex","none"].includes(String(r.gridMode))?r.gridMode as GridMode:r.grid===false?"none":"square",gridColor:color(r.gridColor,"#c0d0d0"),gridOpacity:num(r.gridOpacity,0,1,.47),scale:num(r.scale,.01,100000,1),unit:txt(r.unit,20)||"cells",calibration:normalizeCalibration(r.calibration),fogState:normalizeFog(r.fogState),lighting:normalizeLighting(r.lighting)}];
  });
}
export function cellAt(m:Pick<MapRecord,"cols"|"rows">,p:Point):string {
  return `${Math.min(m.cols-1,Math.max(0,Math.floor(p.x*m.cols)))}:${Math.min(m.rows-1,Math.max(0,Math.floor(p.y*m.rows)))}`;
}
export function snapPoint(m:Pick<MapRecord,"cols"|"rows"|"snap">&Partial<Pick<MapRecord,"gridMode"|"calibration">>,p:Point):Point {
  return snapGrid(m,{x:clamp(p.x,0,1,.5),y:clamp(p.y,0,1,.5)});
}
export function isVisible(m:Pick<MapRecord,"fog"|"revealed"|"cols"|"rows">&Partial<Pick<MapRecord,"fogState">>,p:Point,characterId="") {
  return fogVisible(m,p,characterId);
}
export function allCells(m:Pick<MapRecord,"cols"|"rows">):string[] {
  return Array.from({length:m.cols*m.rows},(_,i)=>`${i%m.cols}:${Math.floor(i/m.cols)}`);
}
export function movePlayerToken(maps:MapRecord[],characterId:string,move:MapMove):MapRecord[] {
  if(!move||!characterId||!Number.isFinite(move.x)||!Number.isFinite(move.y)||move.x<0||move.x>1||move.y<0||move.y>1)return maps;
  const map=maps.find(m=>m.id===move.mapId&&m.shared);
  const marker=map?.markers.find(m=>m.id===move.markerId&&m.shared&&m.kind==="crew"&&m.characterId===characterId&&m.movable&&!m.style.locked);
  if(!map||!marker||map.fogState&&fogProfile(map,characterId).hiddenLayers.includes("tokens")||!map.layers.tokens.visible||map.layers.tokens.locked||map.layers.tokens.opacity===0||!isVisible(map,marker,characterId))return maps;
  const route=movementRoute(map,marker,move);
  if(!route||!routeVisible(map,route,characterId)||routeBlocked(map,route))return maps;
  return maps.map(m=>m===map?applyRoute(map,marker,route):m);
}
function metadata(m:MapRecord,image:string,mapIds:Set<string>,journalIds:Set<string>):PublicMap {
  const layers=normalizeLayers(m.layers);
  // GM notes are never sent. A hidden layer has no player geometry or original pixels.
  layers.notes={visible:false,opacity:0,locked:true};
  layers.fog={visible:true,opacity:1,locked:true};
  return {id:m.id,...(m.parentId&&mapIds.has(m.parentId)?{parentId:m.parentId}:{}),...(m.journalId&&journalIds.has(m.journalId)?{journalId:m.journalId}:{}),...(m.tactical?{tactical:{...m.tactical,autoExplore:false}}:{}),name:m.name,kind:m.kind,description:m.description,image:layers.background.visible&&layers.background.opacity>0?image:"",width:m.width,height:m.height,cols:m.cols,rows:m.rows,grid:m.grid,snap:m.snap,fog:m.fog,revealed:m.fog&&!m.fogState?m.revealed:[],layers,gridMode:m.gridMode,gridColor:m.gridColor,gridOpacity:m.gridOpacity,scale:m.scale,unit:m.unit,calibration:m.calibration,fogState:m.fogState?{base:{...m.fogState.base,hiddenLayers:[]},players:[]}:null,lighting:publicLighting(m),
    elements:m.elements.filter(e=>e.shared&&!e.hidden&&(e.opacity??1)>0&&e.layer!=="notes"&&layers[e.layer].visible&&layers[e.layer].opacity>0&&(m.fogState?elementMaskVisible(e,m):elementRevealed(e,m))).map(({group,name,locked,hidden,...e})=>e),
    markers:m.markers.filter(t=>layers.tokens.visible&&layers.tokens.opacity>0&&t.shared&&isVisible(m,t)).map(t=>({id:t.id,...(t.targetMapId&&mapIds.has(t.targetMapId)?{targetMapId:t.targetMapId}:{}),...(t.journalId&&journalIds.has(t.journalId)?{journalId:t.journalId}:{}),...(t.linkedStatus&&t.style.showHealth?{linkedStatus:t.linkedStatus}:{}),...(t.lastPath?.length&&Math.abs(t.lastPath[t.lastPath.length-1].x-t.x)<1e-6&&Math.abs(t.lastPath[t.lastPath.length-1].y-t.y)<1e-6&&routeVisible(m,t.lastPath)?{lastPath:t.lastPath}:{}),x:t.x,y:t.y,kind:t.kind,label:t.label,details:t.details,characterId:t.kind==="crew"?t.characterId:"",movable:t.kind==="crew"&&t.movable&&!t.style.locked&&!layers.tokens.locked,style:{...t.style,assetId:"",sourceId:"",health:t.style.showHealth?t.style.health:0,maxHealth:t.style.showHealth?t.style.maxHealth:1}}))};
}
/** Construct a recipient-specific view before encoding any background or serializing objects. */
export function recipientMap(m:MapRecord,characterId=""):MapRecord {
  if(!m.fogState)return m;
  const p=fogProfile(m,characterId),layers=normalizeLayers(m.layers);
  for(const key of p.hiddenLayers)layers[key]={visible:false,opacity:0,locked:true};
  return {...m,layers,revealed:[],fogState:{base:p,players:[]}};
}
export function publicMapMetadata(maps:MapRecord[],characterId="",journalIds:Set<string>=new Set()):PublicMap[] {
  const ids=new Set(maps.filter(m=>m.shared).map(m=>m.id));return maps.filter(m=>m.shared).map(m=>recipientMap(m,characterId)).map(m=>metadata(m,m.fog?"":m.image,ids,journalIds));
}
export async function projectMaps(maps:MapRecord[],redact:(map:MapRecord)=>Promise<string>=redactImage,characterId="",journalIds:Set<string>=new Set()):Promise<PublicMap[]> {
  const ids=new Set(maps.filter(m=>m.shared).map(m=>m.id));
  return Promise.all(maps.filter(m=>m.shared).map(m=>recipientMap(m,characterId)).map(async m=>{
    let image=m.fog?"":m.image;
    if(m.fog&&m.layers.background.visible&&m.layers.background.opacity>0&&m.image&&(m.fogState?m.fogState.base.visible!==EMPTY_MASK:m.revealed.length>0)) {try{image=await redact(m);}catch{image="";}}
    return metadata(m,image,ids,journalIds);
  }));
}
const imageCache=new Map<string,string>();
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
  const key=JSON.stringify([m.image,m.width,m.height,m.cols,m.rows,m.fogState?.base.visible??m.revealed]);
  const cached=imageCache.get(key);if(cached!==undefined)return cached;
  const image=await loadImage(m.image),canvas=document.createElement("canvas");
  canvas.width=m.width;canvas.height=m.height;
  const ctx=canvas.getContext("2d");if(!ctx)return "";
  // Redact the source raster before encoding. Cover every pixel intersecting a
  // concealed tile, including fractional boundaries. No hidden RGB/alpha survives.
  ctx.drawImage(image,0,0,m.width,m.height);
  ctx.fillStyle="#101319";
  const visible=new Set(m.revealed);
  const runs=m.fogState?maskRuns(m.fogState.base.visible,false):allCells(m).filter(c=>!visible.has(c)).map(cell=>{const [x,y]=cell.split(":").map(Number);return {x,y,length:1};});
  const cols=m.fogState?FOG_SIZE:m.cols,rows=m.fogState?FOG_SIZE:m.rows;
  for(const r of runs){
    const l=Math.floor(r.x*m.width/cols),t=Math.floor(r.y*m.height/rows),right=Math.ceil((r.x+r.length)*m.width/cols),bottom=Math.ceil((r.y+1)*m.height/rows);
    ctx.fillRect(l,t,right-l,bottom-t);
  }
  const result=encode(canvas);
  if(imageCache.size>=10)imageCache.clear();
  imageCache.set(key,result);return result;
}
export async function readMapImage(file:File):Promise<{image:string;width:number;height:number}> {
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>25*1024*1024)throw new Error("Choose a PNG, JPEG or WebP under 25 MB.");
  const url=URL.createObjectURL(file);
  try{
    const img=await loadImage(url),canvas=document.createElement("canvas");
    for(const max of [MAX_RASTER_SIZE,2400,1600,1200,900,600,400]){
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
  const ids=new Set(maps.map(m=>m.id)),journals=new Set(maps.flatMap(m=>[m.journalId,...m.markers.map(t=>t.journalId)].filter((id):id is string=>!!id)));
  return maps.map(m=>recipientMap(m)).map(m=>metadata(m,m.image,ids,journals));
}
