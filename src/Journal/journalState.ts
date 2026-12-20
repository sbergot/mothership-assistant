import {campaignRefs,redactLinks,refsIn,refKey,normalizeReferences,type Reference} from "./knowledge";
import {uuidv4} from "Services/storageServices";
import type { Campaign } from "Campaign/types";

export const journalKinds = ["note","event","clue","handout","task","character","contact","location","session"] as const;
export type JournalKind = typeof journalKinds[number];
export const kindLabels:Record<JournalKind,string>={note:"Note",event:"Event",clue:"Clue",handout:"Handout",task:"Objective / task",character:"Character log",contact:"Contact",location:"Location",session:"Session log"};
export const journalColors = ["slate","amber","red","teal","green","blue","violet"] as const;
export type JournalColor=typeof journalColors[number];
export const colorValues:Record<JournalColor,string>={slate:"#77818b",amber:"#bd8a2c",red:"#bb4f47",teal:"#408e92",green:"#60875b",blue:"#527aab",violet:"#8b71aa"};
export const journalIcons = ["note","log","clue","handout","task","person","location","medical","danger","terminal","star"] as const;
export type JournalIcon=typeof journalIcons[number];
export const iconLabels:Record<JournalIcon,string>={note:"Note",log:"Logbook",clue:"Clue",handout:"Document",task:"Checklist",person:"Person",location:"Location",medical:"Medical",danger:"Hazard",terminal:"Terminal",star:"Star"};
export interface JournalEntry {
 id:string;title:string;body:string;createdAt:string;updatedAt:string;kind:JournalKind;
 color:JournalColor;icon:JournalIcon;tags:string[];folder:string;pinned:boolean;archived:boolean;
 shared:boolean;audience:"all"|"selected";recipients:string[];missionId:string;sessionId:string;gmNotes:string;
 campaignCode:string;sourceTitle:string;deletedAt?:string;publicFolder?:string;
}
export interface PublicJournalEntry {
 id:string;title:string;body:string;createdAt:string;updatedAt:string;kind:JournalKind;color:JournalColor;icon:JournalIcon;tags:string[];folder:string;pinned:boolean;mission:string;session:string;references?:Reference[];
}
const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const str=(v:unknown)=>typeof v==="string"?v:"";
const pick=<T extends string>(x:unknown,a:readonly T[],fallback:T):T=>a.includes(x as T)?x as T:fallback;
const strings=(v:unknown,n=50)=>Array.isArray(v)?[...new Set(v.filter((x):x is string=>typeof x==="string"&&x.trim()!=="").map(x=>x.trim().slice(0,160)))].slice(0,n):[];
const defaults:Record<JournalKind,{icon:JournalIcon;color:JournalColor}>={note:{icon:"note",color:"slate"},event:{icon:"log",color:"blue"},clue:{icon:"clue",color:"amber"},handout:{icon:"handout",color:"teal"},task:{icon:"task",color:"green"},character:{icon:"person",color:"violet"},contact:{icon:"person",color:"blue"},location:{icon:"location",color:"teal"},session:{icon:"log",color:"slate"}};
export const journalTemplates: {kind:JournalKind;title:string;body:string}[]=[
 {kind:"note",title:"New note",body:""},
 {kind:"session",title:"Session log",body:"## Recap\n\n## Discoveries\n\n## Next steps\n- [ ] "},
 {kind:"clue",title:"Recovered clue",body:"## Discovery\n\n## Evidence\n\n## Questions\n- [ ] "},
 {kind:"character",title:"Character log",body:"## Reflections\n\n## Injuries / stress\n\n## Goals\n- [ ] "},
 {kind:"task",title:"Objective",body:"## Objective\n\n## Tasks\n- [ ] \n\n## Outcome\n"},
 {kind:"contact",title:"Contact record",body:"## Identity\n\n## Relationship / motives\n\n## Last encounter\n"},
 {kind:"location",title:"Location dossier",body:"## Location\n\n## Points of interest\n\n## Hazards\n"},
 {kind:"handout",title:"Recovered document",body:"## Transmission / document\n"},
 {kind:"event",title:"Event log",body:"## Event\n\n## Consequences\n"}
];
export function createJournal(title:string,kind:JournalKind="note",template=false,now=new Date().toISOString()):JournalEntry{
 return {id:uuidv4(),title:title.trim()||journalTemplates.find(t=>t.kind===kind)?.title||"Untitled",body:template?journalTemplates.find(t=>t.kind===kind)?.body??"":"",createdAt:now,updatedAt:now,kind,...defaults[kind],tags:[],folder:"",pinned:false,archived:false,shared:false,audience:"all",recipients:[],missionId:"",sessionId:"",gmNotes:"",campaignCode:"",sourceTitle:"",publicFolder:""};
}
export function normalizeJournalEntry(value:unknown):JournalEntry|null{
 const r=obj(value),id=str(r.id);if(!id)return null;
 const kind=pick(r.kind,journalKinds,"note"),createdAt=str(r.createdAt),archived=r.archived===true;
 // Legacy shared entries were always published to the whole crew. Unknown audience values fail closed.
 const audience=r.audience===undefined||r.audience==="all"?"all":"selected";
 return {id,title:str(r.title),body:str(r.body),createdAt,updatedAt:str(r.updatedAt)||createdAt,kind,color:pick(r.color,journalColors,defaults[kind].color),icon:pick(r.icon,journalIcons,defaults[kind].icon),tags:strings(r.tags,20),folder:str(r.folder).slice(0,80),pinned:r.pinned===true,archived,shared:r.shared===true&&!archived&&!str(r.deletedAt)&&(r.audience===undefined||r.audience==="all"||r.audience==="selected"),audience,recipients:strings(r.recipients,100),missionId:str(r.missionId),sessionId:str(r.sessionId),gmNotes:str(r.gmNotes),campaignCode:str(r.campaignCode),sourceTitle:str(r.sourceTitle),...(typeof r.publicFolder==="string"?{publicFolder:r.publicFolder.slice(0,80)}:{}),...(str(r.deletedAt)?{deletedAt:str(r.deletedAt)}:{})};
}
export function normalizeJournal(value:unknown):JournalEntry[]{
 if(!Array.isArray(value))return [];const seen=new Set<string>();
 return value.flatMap(v=>{const n=normalizeJournalEntry(v);if(!n||seen.has(n.id))return [];seen.add(n.id);return [n];});
}
export function isPublishedFor(note:JournalEntry,characterId?:string){
 return note.shared&&!note.archived&&!note.deletedAt&&(note.audience==="all"||!!characterId&&note.audience==="selected"&&note.recipients.includes(characterId));
}
// Explicit allowlist: no recipients, GM appendix, hidden links, draft source or local notebook metadata.
export function projectJournal(campaign:Campaign,characterId?:string):PublicJournalEntry[]{
 const notes=campaign.journal.filter(n=>isPublishedFor(n,characterId)),allowed=campaignRefs(campaign,notes,true);
 return notes.map(n=>{const used=new Set(refsIn(n.body).map(refKey));return ({
  id:n.id,title:n.title,body:redactLinks(n.body,allowed),references:allowed.filter(r=>used.has(refKey(r))).slice(0,200),createdAt:n.createdAt,updatedAt:n.updatedAt,kind:n.kind,color:n.color,icon:n.icon,tags:[...n.tags],folder:n.publicFolder??n.folder,pinned:n.pinned,
  mission:campaign.missions.find(m=>m.id===n.missionId&&m.shared)?.title??"",
  session:campaign.sessions.find(s=>s.id===n.sessionId&&s.shared&&s.phase==="ended")?.title??""
 });});
}
export function parsePublicJournal(value:unknown):PublicJournalEntry[]{
 if(!Array.isArray(value))return [];const seen=new Set<string>();
 return value.flatMap(v=>{const r=obj(v),n=normalizeJournalEntry(r);if(!n||seen.has(n.id))return [];seen.add(n.id);return [{id:n.id,title:n.title,body:n.body,createdAt:n.createdAt,updatedAt:n.updatedAt,kind:n.kind,color:n.color,icon:n.icon,tags:n.tags,folder:n.folder,pinned:n.pinned,mission:str(r.mission),session:str(r.session),references:normalizeReferences(r.references)}];});
}
export function privateCopy(note:PublicJournalEntry,campaignCode="",now=new Date().toISOString()):JournalEntry{
 return {...createJournal(note.title,note.kind,false,now),body:note.body,color:note.color,icon:note.icon,tags:[...note.tags],folder:note.folder,campaignCode,sourceTitle:note.title};
}
export function checklistProgress(body:string){const items=body.split("\n").filter(l=>/^\s*[-*] \[[ xX]\]\s/.test(l));return {total:items.length,done:items.filter(l=>/^\s*[-*] \[[xX]\]\s/.test(l)).length};}
export function toggleChecklist(body:string,index:number){
 const lines=body.split("\n");if(index<0||index>=lines.length||!/^\s*[-*] \[[ xX]\]\s/.test(lines[index]))return body;
 lines[index]=lines[index].replace(/\[([ xX])\]/,(_,mark)=>mark===" "?"[x]":"[ ]");return lines.join("\n");
}
export function searchNotes<T extends {title:string;body:string;tags:string[];folder:string;kind:JournalKind}>(notes:T[],query:string):T[]{
 const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 return notes.filter(n=>terms.every(t=>[n.title,n.body,n.folder,kindLabels[n.kind],...n.tags].join("\n").toLowerCase().includes(t)));
}
export function noteBackup(entries:JournalEntry[]){return {format:"mothership-journal",version:1,entries};}
export function parseNoteBackup(raw:string):JournalEntry[]{
 const o=obj(JSON.parse(raw));if(o.format!=="mothership-journal"||o.version!==1||!Array.isArray(o.entries))throw new Error("Choose a Mothership journal JSON backup.");
 const notes=normalizeJournal(o.entries);if(notes.length!==o.entries.length)throw new Error("The backup contains invalid or duplicate note IDs.");
 return notes.map(n=>({...n,shared:false,audience:"all",recipients:[],missionId:"",sessionId:"",gmNotes:""}));
}
export function mergeNoteBackup(existing:JournalEntry[],incoming:JournalEntry[]){
 const ids=new Set(existing.map(n=>n.id));return [...existing,...incoming.filter(n=>!ids.has(n.id))];
}
