import {DocumentReader} from "Journal/RichDocument";
import {CButton,CSelect} from "Campaign/CampaignUI";
import type {JournalEntry,PublicJournalEntry} from "Journal/journalState";
import type {MapRecord,PublicMap,Marker} from "./mapState";
import {canParent,hierarchyLabel,tacticalDefaults} from "./tacticalState";
export function MapLinks({map,maps,journal,update}:{map:MapRecord;maps:MapRecord[];journal:JournalEntry[];update(v:Partial<MapRecord>):void}){
 return <details className="tactical-links"><summary>Map hierarchy & journal</summary><CSelect label="Parent location" value={map.parentId??""} options={[{value:"",label:"Root level"},...maps.filter(m=>canParent(maps,map.id,m.id)).map(m=>({value:m.id,label:hierarchyLabel(maps,m.id)}))]} onChange={parentId=>update({parentId})}/><CSelect label="Linked journal entry" value={map.journalId??""} options={journalOptions(journal)} onChange={journalId=>update({journalId})}/></details>;
}
function journalOptions(journal:JournalEntry[]){return [{value:"",label:"None"},...journal.filter(n=>!n.archived).map(n=>({value:n.id,label:n.title+(n.shared?"":" · Private")}))];}
export function MarkerLinks({map,maps,marker,journal,update,disabled=false}:{map:MapRecord;maps:MapRecord[];marker:Marker;journal:JournalEntry[];update(v:Partial<Marker>):void;disabled?:boolean}){
 return <fieldset className="tactical-links" disabled={disabled}><legend>Location links</legend><CSelect label="Map destination" value={marker.targetMapId??""} options={[{value:"",label:"None"},...maps.filter(m=>m.id!==map.id).map(m=>({value:m.id,label:hierarchyLabel(maps,m.id)}))]} onChange={targetMapId=>update({targetMapId})}/><CSelect label="Linked journal entry" value={marker.journalId??""} options={journalOptions(journal)} onChange={journalId=>update({journalId})}/></fieldset>;
}
export function MapNavigation({map,maps,navigate}:{map:MapRecord|PublicMap;maps:(MapRecord|PublicMap)[];navigate(id:string):void}){
 const parent=maps.find(m=>m.id===map.parentId),children=maps.filter(m=>m.parentId===map.id);
 return parent||children.length?<div className="map-action-row">{parent&&<CButton onClick={()=>navigate(parent.id)}>↑ {parent.name}</CButton>}{children.map(m=><CButton key={m.id} onClick={()=>navigate(m.id)}>↳ {m.name}</CButton>)}</div>:null;
}
export function JournalRead({entry}:{entry?:JournalEntry|PublicJournalEntry}){return entry?<details className="tactical-links"><summary>{entry.title}</summary><div className="tactical-journal"><DocumentReader body={entry.body} refs={"references" in entry?entry.references:[]}/></div></details>:null;}
export function TacticalSettingsPanel({map,change}:{map:MapRecord;change(fn:(m:MapRecord)=>MapRecord):unknown}){
 const t=map.tactical??tacticalDefaults;const patch=(v:Partial<typeof t>)=>change(m=>({...m,tactical:{...t,...v}}));
 return <details className="tactical-links"><summary>Tactical exploration</summary><label className="map-toggle"><input type="checkbox" checked={t.blockWalls} onChange={e=>patch({blockWalls:e.target.checked})}/>Block player routes through walls / closed doors</label><label className="map-toggle"><input type="checkbox" checked={t.autoExplore} onChange={e=>patch({autoExplore:e.target.checked})}/>Explore around assigned crew after movement</label><label>Reveal radius (cells)<input className="input" type="number" min=".5" max="12" step=".5" value={t.radius} onChange={e=>patch({radius:Math.max(.5,Math.min(12,Number(e.target.value)||.5))})}/></label><p className="map-hint">Exploration applies only to the assigned player. Radius does not calculate line of sight.</p></details>;
}
