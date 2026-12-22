import {inspectImage,imageLimits,type ImageRole} from "./artwork";
import {importAsset,listAssets,saveAsset} from "Maps/assetStore";
import {importPortraitFiles} from "Services/portraitLibrary";
import type {PublicEntry} from "./pack";
export async function prepareImage(file:File,role:ImageRole){
 if(file.size>12*1024*1024||!/\.(png|jpe?g|webp)$/i.test(file.name))throw Error("Choose a PNG, JPEG or WebP under 12 MB.");
 const bitmap=await createImageBitmap(file);
 try{
  if(bitmap.width*bitmap.height>40_000_000)throw Error("Image has too many pixels.");
  const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
  if(!ctx)throw Error("Canvas unavailable.");
  const limit=imageLimits[role];
  for(const scale of [1,.8,.6,.4,.25]){
   const ratio=Math.min(1,limit.dimension/Math.max(bitmap.width,bitmap.height))*scale;
   canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
   ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
   for(const quality of [.9,.72,.5,.3]){
    const data=canvas.toDataURL("image/webp",quality);
    if(data.length<=limit.length)return inspectImage(data,role).url;
   }
  }
  throw Error("Cannot fit image into the "+Math.round(limit.length/1000)+" KB slot.");
 }finally{bitmap.close();}
}
function asFile(url:string,name:string,role:ImageRole){
 inspectImage(url,role);const [header,data]=url.split(","),mime=header.slice(5,-7),ext=mime.split("/")[1];
 return new File([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],name.replace(/[^a-zA-Z0-9._ -]/g,"_")+"."+ext,{type:mime,lastModified:0});
}
export async function savePackImage(x:PublicEntry,role:ImageRole){
 const image=x.entry.images?.[role];if(!image)throw Error("No image in this slot.");
 // Include a content fingerprint in the filename so replacement images don't collide in the portrait library.
 let hash=2166136261;for(let i=0;i<image.length;i++){hash^=image.charCodeAt(i);hash=Math.imul(hash,16777619);}
 const file=asFile(image,x.entry.name+"-"+x.packId+"-"+(hash>>>0).toString(16),role);
 if(role==="portrait"){
  const r=await importPortraitFiles([file]);if(r.failed||r.unsupported)throw Error("Portrait could not be saved.");
  return r.added?"Saved to portrait library.":"Portrait already in library.";
 }
 const category=role==="background"?"Maps":x.entry.kind==="npc"?"NPCs":x.entry.kind==="creature"?"Monsters":x.entry.kind==="asset"?"Characters":"Objects";
 const [asset]=await importAsset(file,category+"/"+file.name);
 const existing=await listAssets();if(existing.some(a=>a.digest===asset.digest))return "Image already in map asset library.";
 await saveAsset({...asset,name:x.entry.name+" · "+role,category,tags:x.entry.tags.join(", "),source:x.packId+"/"+x.entry.id+"/"+role});
 return "Saved to map asset library.";
}
