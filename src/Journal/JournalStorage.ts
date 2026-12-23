import {useEffect,useRef,useState} from "react";
import {normalizeJournal,type JournalEntry} from "./journalState";
export function journalStorageKey(characterId:string){return "mothership.journal.v1."+encodeURIComponent(characterId);}
function read(key:string){try{return {notes:normalizeJournal(JSON.parse(localStorage.getItem(key)||"[]")),error:""};}catch{return {notes:[],error:"Local journal storage could not be read. Export notes before closing this page."};}}
/** Separate from the character network payload and saved across campaign routes. */
export function usePersonalJournal(characterId:string){
 const key=journalStorageKey(characterId);
 const [initial]=useState(()=>read(key)),[notes,setNotes]=useState(initial.notes),[error,setError]=useState(initial.error);
 const current=useRef(notes);
 function change(update:(notes:JournalEntry[])=>JournalEntry[]){
  const next=update(current.current);current.current=next;setNotes(next);
  try{localStorage.setItem(key,JSON.stringify(next));setError("");window.dispatchEvent(new CustomEvent("mothership-journal-change",{detail:{key,notes:next}}));}
  catch{setError("Storage is full or unavailable. Your changes are in memory only. Export a backup before leaving.");}
 }
 useEffect(()=>{
  const sync=(e:StorageEvent)=>{if(e.key!==key)return;const next=read(key);current.current=next.notes;setNotes(next.notes);setError(next.error);};
  const local=(e:Event)=>{const d=(e as CustomEvent).detail;if(d?.key===key){current.current=d.notes;setNotes(d.notes);}};
  window.addEventListener("storage",sync);window.addEventListener("mothership-journal-change",local);return()=>{window.removeEventListener("storage",sync);window.removeEventListener("mothership-journal-change",local);};
 },[key]);
 return {notes,change,error};
}
