import type {JournalEntry,PublicJournalEntry} from "./journalState";
import type {Campaign} from "Campaign/types";
export type ReferenceKind="note"|"map"|"mission"|"world"|"session"|"character"|"npc"|"monster";
export type Reference={kind:ReferenceKind;id:string;label:string};
export type Note=JournalEntry|PublicJournalEntry;
const refPattern=/\[\[[ \t]*(note|map|mission|world|session|character|npc|monster):([^\]\n]{1,160}?)[ \t]*\]\]/g;
export function refKey(r:Pick<Reference,"kind"|"id">){return r.kind+":"+r.id;}
export function refsIn(body:string){return [...body.matchAll(refPattern)].map(m=>({kind:m[1] as ReferenceKind,id:m[2]}));}
export function refText(r:Reference){return "[["+refKey(r)+"]]";}
export function redactLinks(body:string,allowed:Reference[]){const keys=new Set(allowed.map(refKey));return body.replace(refPattern,(whole,k,id)=>keys.has(k+":"+id)?whole:"[Unavailable reference]");}
export function resolveSearch(body:string,refs:Reference[]){const labels=new Map(refs.map(r=>[refKey(r),r.label]));return body.replace(refPattern,(_,k,id)=>labels.get(k+":"+id)??"Unavailable reference");}
export function backlinks<T extends Note>(notes:T[],id:string){return notes.filter(n=>n.id!==id&&refsIn(n.body).some(r=>r.kind==="note"&&r.id===id));}
export function noteRefs(notes:Note[]):Reference[]{return notes.map(n=>({kind:"note",id:n.id,label:n.title||"Untitled"}));}
export function campaignRefs(c:Campaign,notes:Note[],publicOnly=false):Reference[]{
 return [...noteRefs(notes),...c.maps.filter(m=>!publicOnly||m.shared).map(m=>({kind:"map" as const,id:m.id,label:m.name})),...c.missions.filter(m=>!publicOnly||m.shared).map(m=>({kind:"mission" as const,id:m.id,label:m.title})),...c.world.filter(m=>!publicOnly||m.shared).map(m=>({kind:"world" as const,id:m.id,label:m.name})),...c.sessions.filter(m=>!publicOnly||m.shared&&m.phase==="ended").map(m=>({kind:"session" as const,id:m.id,label:m.title}))];
}
export function normalizeReferences(value:unknown):Reference[]{if(!Array.isArray(value))return [];const seen=new Set<string>();return value.slice(0,200).flatMap(v=>{if(!v||typeof v.id!=="string"||!v.id||v.id.length>160||typeof v.label!=="string"||!["note","map","mission","world","session"].includes(v.kind))return [];const r:Reference={kind:v.kind,id:v.id,label:v.label.slice(0,160)};if(seen.has(refKey(r)))return [];seen.add(refKey(r));return [r];});}
export function folderPath(v:string){return v.split("/").map(s=>s.trim()).filter(Boolean).join(" / ").slice(0,80);}
export function folderParts(v:string){return v.split("/").map(s=>s.trim()).filter(Boolean);}
export function folderAncestors(v:string){const parts=folderParts(v);return parts.map((_,i)=>parts.slice(0,i+1).join(" / "));}
export function renameFolder<T extends {folder:string;publicFolder?:string}>(notes:T[],from:string,to:string):T[]{const f=folderPath(from),t=folderPath(to);return notes.map(n=>{const p=folderPath(n.folder);return p===f||p.startsWith(f+" / ")?{...n,folder:folderPath(t+p.slice(f.length)),publicFolder:n.publicFolder??n.folder}:n;});}
export function inFolder(folder:string,parent:string){const f=folderPath(folder),p=folderPath(parent);return f===p||!!p&&f.startsWith(p+" / ");}
export function activeNotes<T extends Note>(notes:T[]){return notes.filter(n=>!("archived" in n&&n.archived)&&!("deletedAt" in n&&n.deletedAt));}
export const fieldTemplates=[
 {title:"Session preparation",kind:"session",body:"## Opening scene\n\n## Encounters\n\n## Contingencies\n",warden:true},
 {title:"Creature dossier",kind:"contact",body:"## Behavior\n\n## Abilities\n\n## Weaknesses\n",warden:true},
 {title:"Corporate dossier",kind:"contact",body:"## Leadership\n\n## Agenda\n\n## Assets and relationships\n",warden:true},
 {title:"Spacecraft dossier",kind:"location",body:"## Decks\n\n## Systems\n\n## Crew\n",warden:true},
 {title:"Mystery",kind:"clue",body:"## Timeline\n\n## Clues\n\n## Possible outcomes\n",warden:true},
 {title:"Investigation",kind:"clue",body:"## Evidence\n\n## Theories\n\n## Questions\n- [ ] ",warden:false},
 {title:"Equipment log",kind:"note",body:"## Recovered equipment\n\n## Ownership\n\n## Condition\n",warden:false},
 {title:"Personal objectives",kind:"task",body:"## Short-term goals\n- [ ] \n\n## Long-term goals\n- [ ] ",warden:false}
] as const;

export function takeRecordJump(kind:ReferenceKind,records:{id:string}[]){try{const raw=sessionStorage.getItem("mothership.journal.jump");if(!raw)return "";const r=JSON.parse(raw);if(r.kind===kind&&r.path===location.pathname&&records.some(m=>m.id===r.id)){sessionStorage.removeItem("mothership.journal.jump");return r.id;}}catch{}return "";}
export function searchBody(body:string,refs:Reference[]){return resolveSearch(body,refs).replace(/data:image\/[^)\n]+/g,"[image]");}
