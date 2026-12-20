import {MAX_RASTER_SIZE} from "./mapDimensions";
import {unzipSync} from "fflate";
import {uuidv4} from "Services/storageServices";
import {raster,txt} from "./studioState";
export const assetCategories=["Characters","Monsters","NPCs","Objects","Environments","Maps","Unsorted"] as const;
export type AssetCategory=typeof assetCategories[number];
export type Asset={id:string;name:string;category:AssetCategory;tags:string;source:string;digest:string;image:string;thumbnail:string;token:string;width:number;height:number;entityId:string;entityKind:""|"crew"|"npc"|"hostile"};
const dbName="mothership-map-assets-v1",storeName="assets";
let dbPromise:Promise<IDBDatabase>|null=null;
function db(){
 if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const request=indexedDB.open(dbName,1);request.onupgradeneeded=()=>request.result.createObjectStore(storeName,{keyPath:"id"});request.onsuccess=()=>resolve(request.result);request.onerror=()=>{dbPromise=null;reject(request.error);};});
 return dbPromise;
}
async function transaction<T>(mode:IDBTransactionMode,run:(s:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
 const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction(storeName,mode);const r=run(tx.objectStore(storeName));tx.oncomplete=()=>resolve(r.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error("Asset transaction aborted"));});
}
export const listAssets=()=>transaction<Asset[]>("readonly",s=>s.getAll());
export const saveAsset=(a:Asset)=>transaction<IDBValidKey>("readwrite",s=>s.put(a));
export const removeAsset=(id:string)=>transaction<undefined>("readwrite",s=>s.delete(id));
export function categorize(path:string):AssetCategory{
 const stem=path.toLowerCase();
 if(/(^|[\/ _-])(characters?|crew|players?)([\/ _.-]|$)/.test(stem))return "Characters";
 if(/(^|[\/ _-])(monsters?|hostiles?|creatures?)([\/ _.-]|$)/.test(stem))return "Monsters";
 if(/(^|[\/ _-])npcs?([\/ _.-]|$)/.test(stem))return "NPCs";
 if(/(^|[\/ _-])(objects?|props?|furniture)([\/ _.-]|$)/.test(stem))return "Objects";
 if(/(^|[\/ _-])maps?([\/ _.-]|$)/.test(stem))return "Maps";
 if(/(^|[\/ _-])(environments?|terrain|rooms?)([\/ _.-]|$)/.test(stem))return "Environments";
 return "Unsorted";
}
function extension(name:string){return name.split(".").pop()?.toLowerCase()||"";}
const MIME:Record<string,string>={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",svg:"image/svg+xml",pdf:"application/pdf"};
const svgTags=new Set("svg g path rect circle ellipse line polyline polygon text tspan defs linearGradient radialGradient stop clipPath mask title desc".split(" "));
const svgAttrs=new Set("xmlns viewBox width height x y x1 y1 x2 y2 cx cy r rx ry d points fill fill-opacity fill-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-opacity stroke-dasharray opacity transform id offset stop-color stop-opacity gradientUnits gradientTransform clip-path mask font-size font-weight font-family text-anchor dominant-baseline preserveAspectRatio".split(" "));
/** SVG is never inserted as markup; allowlisted self-contained graphics are rasterized. */
export function sanitizeSvg(source:string):string{
 if(source.length>2_000_000||/<!DOCTYPE|<!ENTITY/i.test(source))throw new Error("SVG contains unsupported document declarations.");
 const doc=new DOMParser().parseFromString(source,"image/svg+xml"),root=doc.documentElement;
 if(root.localName!=="svg"||root.namespaceURI!=="http://www.w3.org/2000/svg"||doc.querySelector("parsererror"))throw new Error("Invalid SVG.");
 for(const node of [...root.querySelectorAll("*")])if(!svgTags.has(node.localName)||node.namespaceURI!=="http://www.w3.org/2000/svg")node.remove();
 for(const node of [root,...root.querySelectorAll("*")])for(const attr of [...node.attributes]){
   const value=attr.value.trim();
   if(!svgAttrs.has(attr.name)||/javascript:|data:|https?:|@import|expression\s*\(/i.test(value)&&attr.name!=="xmlns"||/url\s*\(/i.test(value)&&!/^url\(#[\w:.-]+\)$/.test(value))node.removeAttribute(attr.name);
 }
 return new XMLSerializer().serializeToString(root);
}
async function digest(blob:Blob){
 const data=await blob.arrayBuffer();
 if(globalThis.crypto?.subtle){const b=await crypto.subtle.digest("SHA-256",data);return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");}
 // Browser crypto is unavailable on some insecure origins: use a deterministic byte fingerprint.
 let h=2166136261;for(const b of new Uint8Array(data)){h^=b;h=Math.imul(h,16777619);}return `fallback-${data.byteLength}-${h>>>0}`;
}
function canvasImage(src:CanvasImageSource,w:number,h:number,max:number,limit:number):{image:string;width:number;height:number}{
 const c=document.createElement("canvas");
 for(const step of [1,.75,.5,.3,.2]){
  const scale=Math.min(1,max/Math.max(w,h))*step;c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));const ctx=c.getContext("2d");if(!ctx)break;
  ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(src,0,0,c.width,c.height);
  for(const q of [.9,.68,.45,.25]){const image=c.toDataURL("image/webp",q);if(raster(image,limit))return {image,width:c.width,height:c.height};}
 }
 throw new Error("Image could not be reduced to the storage limit.");
}
async function assetFromSource(src:CanvasImageSource,w:number,h:number,name:string,path:string,hash:string):Promise<Asset>{
 const map=canvasImage(src,w,h,MAX_RASTER_SIZE,400000),thumb=canvasImage(src,w,h,160,12000),token=canvasImage(src,w,h,256,32000);
 return {id:uuidv4(),name:name.replace(/\.[^.]+$/,""),category:categorize(path),tags:"",source:path,digest:hash,image:map.image,thumbnail:thumb.image,token:token.image,width:map.width,height:map.height,entityId:"",entityKind:""};
}
async function decodeRaster(file:File,path:string):Promise<Asset>{
 const ext=extension(file.name);if(!MIME[ext]||ext==="pdf")throw new Error("Unsupported image format.");
 if(file.size>25*1024*1024)throw new Error("File exceeds 25 MB.");
 const blob=ext==="svg"?new Blob([sanitizeSvg(await file.text())],{type:MIME.svg}):new Blob([file],{type:MIME[ext]});
 const url=URL.createObjectURL(blob);
 try{const img=await new Promise<HTMLImageElement>((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error("Cannot decode image"));i.src=url;});
 if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>100_000_000)throw new Error("Image dimensions exceed the safety limit.");
 return await assetFromSource(img,img.naturalWidth,img.naturalHeight,file.name,path,await digest(file));
 }finally{URL.revokeObjectURL(url);}
}
async function openPdf(file:File){
 if(file.size>25*1024*1024)throw new Error("PDF exceeds 25 MB.");
 const pdfjs=await import("pdfjs-dist");
 const worker=await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
 pdfjs.GlobalWorkerOptions.workerSrc=worker.default;
 return pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:true,enableXfa:false,maxImageSize:40_000_000}).promise;
}
export async function inspectPdf(file:File){const p=await openPdf(file);try{return p.numPages;}finally{await p.destroy();}}
export function parsePages(value:string,total:number):number[]{
 const set=new Set<number>();for(const part of value.split(",")){const m=/^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/.exec(part);if(!m)throw new Error("Enter pages such as 1,3-5.");const start=Number(m[1]),end=Number(m[2]||m[1]);if(start<1||end<start||end>total||end-start>30)throw new Error("Page selection is out of range (maximum 30 pages).");for(let p=start;p<=end;p++)set.add(p);}
 if(set.size>30)throw new Error("Choose no more than 30 pages at a time.");return [...set];
}
export async function pdfAssets(file:File,pages:string,path=file.name):Promise<Asset[]>{
 const pdf=await openPdf(file);
 try{const result:Asset[]=[],hash=await digest(file);for(const n of parsePages(pages,pdf.numPages)){
  const page=await pdf.getPage(n);const base=page.getViewport({scale:1}),v=page.getViewport({scale:Math.min(3,MAX_RASTER_SIZE/Math.max(base.width,base.height))});
  const c=document.createElement("canvas");c.width=Math.ceil(v.width);c.height=Math.ceil(v.height);
  const ctx=c.getContext("2d");if(!ctx)throw new Error("Canvas unavailable.");
  await page.render({canvasContext:ctx,viewport:v}).promise;const a=await assetFromSource(c,c.width,c.height,`${file.name.replace(/\.pdf$/i,"")} - Page ${n}.png`,path,`${hash}-p${n}`);a.category="Maps";result.push(a);page.cleanup();
 }return result;}finally{await pdf.destroy();}
}
export type ImportFile={file:File;path:string};
export async function expandFiles(files:File[]):Promise<ImportFile[]>{
 const result:ImportFile[]=[];
 for(const file of files){
  if(extension(file.name)==="zip"){
   if(file.size>50*1024*1024)throw new Error("ZIP exceeds 50 MB.");
   let total=0,count=0;
   const expanded=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:entry=>{
    if(count>=500||!MIME[extension(entry.name)]||entry.name.includes("..")||entry.name.startsWith("/")||entry.name.includes("\\")||entry.name.includes("__MACOSX/"))return false;
    if(entry.originalSize>25*1024*1024||total+entry.originalSize>100*1024*1024)throw new Error("ZIP expanded size exceeds the safety limit.");
    count++;total+=entry.originalSize;return true;
   }});
   for(const [path,data] of Object.entries(expanded))result.push({file:new File([data],path.split("/").pop()!,{type:MIME[extension(path)]}),path});
  }else if(MIME[extension(file.name)])result.push({file,path:(file as File&{webkitRelativePath?:string}).webkitRelativePath||file.name});
 }
 return result.slice(0,500);
}
export async function importAsset(file:File,path:string,pages="1"):Promise<Asset[]>{
 return extension(file.name)==="pdf"?pdfAssets(file,pages,path):[await decodeRaster(file,path)];
}
export async function readAssetBackup(file:File):Promise<Asset[]>{
 if(file.size>100*1024*1024)throw new Error("Asset backup exceeds 100 MB.");
 const data=JSON.parse(await file.text());
 if(data?.format!=="mothership-map-assets"||data.version!==1||!Array.isArray(data.assets))throw new Error("Not a Map Studio asset backup.");
 return data.assets.slice(0,1000).flatMap((raw:unknown)=>{
  if(!raw||typeof raw!=="object")return [];
  const a=raw as Record<string,unknown>,image=raster(a.image),thumbnail=raster(a.thumbnail,12000),token=raster(a.token,32000);
  if(!image||!thumbnail||!token)return [];
  const category=assetCategories.includes(a.category as AssetCategory)?a.category as AssetCategory:"Unsorted";
  return [{id:txt(a.id,100)||uuidv4(),name:txt(a.name,180)||"Imported asset",category,tags:txt(a.tags,500),source:txt(a.source,500),digest:txt(a.digest,200)||uuidv4(),image,thumbnail,token,width:Math.max(1,Math.min(MAX_RASTER_SIZE,Number(a.width)||1)),height:Math.max(1,Math.min(MAX_RASTER_SIZE,Number(a.height)||1)),entityKind:["crew","npc","hostile"].includes(String(a.entityKind))?a.entityKind as Asset["entityKind"]:"",entityId:txt(a.entityId,100)}];
 });
}
