import {createContext,useContext,useMemo,useSyncExternalStore} from "react";
import {activeEntries,parsePack,dependencyCheck,type Registry,type PublicEntry} from "./pack";
const KEY="mothership-content-registry-v1";
const EMPTY:Registry=[];
let cache:Registry=EMPTY,raw:string|null=null,readError=false;
const listeners=new Set<()=>void>();
function read():Registry{
 try{const next=localStorage.getItem(KEY);if(next!==raw){const parsed=next?JSON.parse(next):[];if(!Array.isArray(parsed))throw Error("Invalid registry");const result=parsed.map(parsePack);dependencyCheck(result);if(new Set(result.map((p:Registry[number])=>p.manifest.id)).size!==result.length)throw Error("Duplicate package IDs");cache=result;raw=next;}readError=false;}catch{readError=true;/* retain last known good state */}return cache;
}
function subscribe(fn:()=>void){listeners.add(fn);const handler=(e:StorageEvent)=>{if(e.key===KEY||e.key===null)fn();};window.addEventListener("storage",handler);return()=>{listeners.delete(fn);window.removeEventListener("storage",handler);};}
export function useRegistry(){return useSyncExternalStore(subscribe,read,()=>EMPTY);}
export function commitRegistry(update:(r:Registry)=>Registry){const current=read();if(readError)throw Error("Registry storage could not be read; refusing to overwrite it.");const next=update(current);const json=JSON.stringify(next);if(new TextEncoder().encode(json).length>3_000_000)throw Error("Registry storage limit reached; export and remove unused packs.");localStorage.setItem(KEY,json);raw=json;cache=next;listeners.forEach(f=>f());}
export const CatalogContext=createContext<PublicEntry[]|null>(null);
export function useCatalog(){const context=useContext(CatalogContext),registry=useRegistry();return useMemo(()=>context??activeEntries(registry),[context,registry]);}
