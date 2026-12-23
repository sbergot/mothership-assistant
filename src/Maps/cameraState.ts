import type {Point} from "./mapState";
export type Camera={zoom:number;center:Point};
export const defaultCamera=():Camera=>({zoom:1,center:{x:.5,y:.5}});
export const MAX_MAP_ZOOM=16;
export const clampZoom=(n:number)=>Math.max(.25,Math.min(MAX_MAP_ZOOM,n));
export function normalizeCamera(v:unknown):Camera{
 const c=v as Partial<Camera>|null;
 return c&&typeof c.zoom==="number"&&Number.isFinite(c.zoom)&&c.center&&Number.isFinite(c.center.x)&&Number.isFinite(c.center.y)?{zoom:clampZoom(c.zoom),center:{x:Math.max(-2,Math.min(3,c.center.x)),y:Math.max(-2,Math.min(3,c.center.y))}}:defaultCamera();
}
export function cameraRect(camera:Camera,viewport:{width:number;height:number},map:{width:number;height:number},margin=32){
 const fit=Math.min(Math.max(1,viewport.width-margin)/map.width,Math.max(1,viewport.height-margin)/map.height);
 const width=map.width*fit*camera.zoom,height=map.height*fit*camera.zoom;
 return {width,height,left:viewport.width/2-camera.center.x*width,top:viewport.height/2-camera.center.y*height};
}
export function zoomAt(camera:Camera,next:number,offset:Point,dims:{width:number;height:number}):Camera{
 const zoom=clampZoom(next),ratio=zoom/camera.zoom;
 return normalizeCamera({zoom,center:{x:camera.center.x+offset.x/dims.width*(1-1/ratio),y:camera.center.y+offset.y/dims.height*(1-1/ratio)}});
}
export function panCamera(camera:Camera,dx:number,dy:number,dims:{width:number;height:number}):Camera{
 return normalizeCamera({...camera,center:{x:camera.center.x-dx/dims.width,y:camera.center.y-dy/dims.height}});
}
export function cameraKey(scope:string,mapId:string){return "mothership.map.camera.v1."+encodeURIComponent(scope)+"."+encodeURIComponent(mapId);}
export function readCamera(key:string):Camera{try{return normalizeCamera(JSON.parse(localStorage.getItem(key)||"null"));}catch{return defaultCamera();}}
export function saveCamera(key:string,camera:Camera){try{localStorage.setItem(key,JSON.stringify(camera));}catch{/* optional local preference */}}
