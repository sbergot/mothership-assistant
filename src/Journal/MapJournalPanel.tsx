import {useState,useEffect} from "react";
import {RichDocument,DocumentReader} from "./RichDocument";
import {usePersonalJournal} from "./JournalStorage";
import {createJournal,type JournalEntry,type PublicJournalEntry} from "./journalState";
import {activeNotes,noteRefs,type Reference,type Note} from "./knowledge";
import "./journal.css";
type Change=(update:(notes:JournalEntry[])=>JournalEntry[])=>void;
export function MapJournalPanel({notes,change,selectedId,onSelect,onClose,onMap,context,contextMapId,refs=[],warden=false}:{notes:Note[];change?:Change;selectedId:string;onSelect(id:string):void;onClose():void;onMap?(id:string):void;context?:string;contextMapId?:string;refs?:Reference[];warden?:boolean}){
 const [editingId,setEditingId]=useState(""),[search,setSearch]=useState("");
 const items=activeNotes(notes),selected=items.find(n=>n.id===selectedId)??items[0],editable=selected&&"gmNotes" in selected&&!!change;
 const references=[...noteRefs(items),...refs,...items.flatMap(n=>"references" in n?n.references??[]:[])];
 const edit=editingId===selected?.id;
 function patch(p:Partial<JournalEntry>){if(editable)change?.(list=>list.map(n=>n.id===selected.id?{...n,...p,updatedAt:new Date().toISOString()}:n));}
 function create(){const n={...createJournal(context?"Discovery — "+context:"Map note","clue"),folder:"Map discoveries",body:contextMapId?"[[map:"+contextMapId+"]]\n\n":""};change?.(list=>[...list,n]);onSelect(n.id);setEditingId(n.id);}
 return <section className="jn-map-panel" aria-label="Map journal"><div className="jn-map-header"><strong>Journal</strong>{change&&<button type="button" onClick={create}>＋ Note</button>}<button type="button" aria-label="Close journal" onClick={onClose}>×</button></div><input className="input" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Find note…" aria-label="Find map journal"/><select className="input" aria-label="Map journal entry" value={selected?.id??""} onChange={e=>onSelect(e.target.value)}>{items.filter(n=>n.id===selected?.id||n.title.toLowerCase().includes(search.toLowerCase())).map(n=><option key={n.id} value={n.id}>{n.title}</option>)}</select>{selected?<><div className="jn-map-header">{edit&&editable?<input className="input" aria-label="Entry title" value={selected.title} onChange={e=>patch({title:e.target.value})}/>:<h2>{selected.title}</h2>}{editable&&<button type="button" onClick={()=>setEditingId(edit?"":selected.id)}>{edit?"Done":"Edit"}</button>}</div>{edit&&editable?<RichDocument key={selected.id} body={selected.body} refs={references} onChange={body=>patch({body})}/>:<DocumentReader body={selected.body} refs={references} onChange={editable?body=>patch({body}):undefined} onReference={r=>{if(r.kind==="note"&&items.some(n=>n.id===r.id))onSelect(r.id);if(r.kind==="map")onMap?.(r.id);}}/>}{warden&&"gmNotes" in selected&&selected.gmNotes&&<details className="jn-secret"><summary>Warden only</summary><DocumentReader body={selected.gmNotes}/></details>}</>:<p>No available notes.</p>}</section>;
}
export function PlayerMapJournal({characterId,shared,connected,...props}:{characterId:string;shared:PublicJournalEntry[];connected:boolean}&Omit<Parameters<typeof MapJournalPanel>[0],"notes"|"change">){
 const {notes,change,error}=usePersonalJournal(characterId);return <><MapJournalPanel {...props} notes={[...notes,...(connected?shared.filter(n=>!notes.some(p=>p.id===n.id)):[])]} change={change}/>{error&&<p role="alert">{error}</p>}</>;
}
export function takeMapJump(maps:{id:string}[]){try{const raw=sessionStorage.getItem("mothership.journal.jump");if(!raw)return "";const r=JSON.parse(raw);if(r.kind==="map"&&r.path===location.pathname&&maps.some(m=>m.id===r.id)){sessionStorage.removeItem("mothership.journal.jump");return r.id;}}catch{}return "";}
