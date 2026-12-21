import {useCallback,useEffect,useRef,useState} from "react";

/** Local JSON storage without a bundler-dependent CommonJS export.
 * Never writes a fallback during initialization; existing keys are unchanged.
 */
export function readStored<T>(key:string,fallback:T):T{
 try{const raw=window.localStorage.getItem(key);if(raw===null)return fallback;return JSON.parse(raw)??fallback;}catch{return fallback;}
}
export default function useLocalStorage<T>(key:string,initial:T){
 const fallback=useRef(initial);
 const [value,setValue]=useState<T>(()=>readStored(key,initial));
 const current=useRef(value);
 const unsaved=useRef(false);
 const set=useCallback((action:T|((previous:T)=>T))=>{
  // Another tab may have committed a repository change before its storage event arrives.
  let previous=current.current;
  if(!unsaved.current&&typeof action==="function"){try{const raw=window.localStorage.getItem(key);if(raw!==null)previous=JSON.parse(raw)??previous;}catch{}}
  const next=typeof action==="function"?(action as (previous:T)=>T)(previous):action;
  if(Object.is(next,current.current))return;
  current.current=next;setValue(next);
  try{window.localStorage.setItem(key,JSON.stringify(next));unsaved.current=false;}catch(e){unsaved.current=true;window.dispatchEvent(new CustomEvent("mothership-storage-error",{detail:{key}}));}
  window.dispatchEvent(new CustomEvent("mothership-storage-change",{detail:{key,value:next}}));
 },[key]);
 useEffect(()=>{
  const sync=(next:T)=>{if(unsaved.current)return;current.current=next;setValue(next);};
  const storage=(e:StorageEvent)=>{if(e.key===key||e.key===null)sync(readStored(key,fallback.current));};
  const local=(e:Event)=>{const d=(e as CustomEvent).detail;if(d?.key===key)sync(d.value);};
  window.addEventListener("storage",storage);window.addEventListener("mothership-storage-change",local);
  return()=>{window.removeEventListener("storage",storage);window.removeEventListener("mothership-storage-change",local);};
 },[key]);
 return [value,set] as const;
}
