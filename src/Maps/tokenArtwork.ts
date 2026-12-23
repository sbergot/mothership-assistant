import {inspectImage} from "Content/artwork";
import {editable} from "./studioState";
import type {Marker,MapRecord} from "./mapState";

export const TOKEN_ART_BUDGET=900000;
export type TokenArtwork={image:string;assetId:string};
export const emptyTokenArtwork:TokenArtwork={image:"",assetId:""};
export function artworkError(maps:MapRecord[],mapId:string,markerId:string,art:TokenArtwork):string{
 const map=maps.find(m=>m.id===mapId),marker=map?.markers.find(t=>t.id===markerId);
 if(!map||!marker)return "This marker is no longer available.";
 if(!editable(map.layers,"tokens"))return "Show and unlock the token layer before changing artwork.";
 if(art.image){try{inspectImage(art.image,"token");}catch{return "This image is invalid or exceeds the token image limit. Import a new copy.";}}
 const used=maps.reduce((n,m)=>n+m.markers.reduce((s,t)=>s+t.style.image.length,0),0);
 const next=used-marker.style.image.length+art.image.length;
 if(next>used&&next>TOKEN_ART_BUDGET)return "Campaign token image budget reached. Remove unused token artwork first.";
 return "";
}
/** Only artwork fields change. Position, sharing, linkage, health, footprint, rotation and lock remain intact. */
export function setTokenArtwork(map:MapRecord,markerId:string,art:TokenArtwork):MapRecord{
 if(!editable(map.layers,"tokens"))return map;
 const marker=map.markers.find(t=>t.id===markerId);
 if(!marker||marker.style.image===art.image&&marker.style.assetId===(art.image?art.assetId:""))return map;
 return {...map,markers:map.markers.map(t=>t.id===markerId?{...t,style:{...t.style,image:art.image,assetId:art.image?art.assetId:""}}:t)};
}
export function artworkCategory(kind:Marker["kind"]):"Characters"|"NPCs"|"Monsters"|"Objects"{
 return kind==="crew"?"Characters":kind==="npc"?"NPCs":kind==="hostile"?"Monsters":"Objects";
}
