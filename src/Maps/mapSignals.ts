import {isVisible,type MapRecord,type PublicMap,type Point} from "./mapState";
export type MapSignalRequest=Point&{mapId:string;focus:boolean};
export type MapSignal=MapSignalRequest&{id:string;receivedAt:number};
export function validSignal(v:unknown):v is MapSignalRequest{
 const p=v as Partial<MapSignalRequest>|null;
 return !!p&&typeof p.mapId==="string"&&p.mapId.length>0&&typeof p.focus==="boolean"&&typeof p.x==="number"&&typeof p.y==="number"&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;
}
export function canSignal(map:MapRecord|PublicMap|undefined,p:MapSignalRequest,recipient=""){
 return !!map&&validSignal(p)&&map.id===p.mapId&&(!("shared" in map)||map.shared)&&isVisible(map,p,recipient);
}
export function receivedSignal(p:MapSignalRequest,id:string):MapSignal{return {id,mapId:p.mapId,x:p.x,y:p.y,focus:p.focus,receivedAt:Date.now()};}
