import {cmp,newEntry,parseEntry,parsePack,dependencyCheck,type Entry,type Kind,type Pack,type Registry} from "./pack";
export const DRAFT_KEY="mothership-content-studio-drafts-v2";
export const LEGACY_KEY="mothership-content-studio-draft-v1";
export type StudioDraft={key:string;pack:Pack};
export const singular:Record<Kind,string>={weapon:"Weapon",equipment:"Equipment",armor:"Armor",npc:"NPC",creature:"Creature",table:"Roll table",action:"Dice action",map:"Map",adventure:"Adventure",asset:"Visual asset"};
export const labels:Record<Kind,string>={weapon:"Weapons",equipment:"Equipment",armor:"Armor",npc:"NPCs",creature:"Creatures",table:"Roll tables",action:"Actions",map:"Maps",adventure:"Adventures",asset:"Visual assets"};
export const kindGlyph:Record<Kind,string>={weapon:"⌖",equipment:"▣",armor:"⬡",npc:"♙",creature:"◈",table:"▤",action:"⚄",map:"▧",adventure:"▱",asset:"◇"};
export function blankPack(key:string):Pack{return {manifest:{schemaVersion:1,id:"creator.pack-"+key.replace(/[^a-z0-9]/g,"").slice(-16),name:"Untitled pack",version:"1.0.0",author:"",license:"",description:"",minAppVersion:"0.6.0",dependencies:[]},entries:[]};}
export function legacyDraft(value:unknown):StudioDraft[]{
 if(!value||typeof value!=="object")return [];
 const p=value as Pack;
 return p.manifest&&Array.isArray(p.entries)&&(p.manifest.name||p.entries.length)?[{key:"legacy",pack:p}]:[];
}
export function uniqueEntryId(entries:Entry[],desired:string){const base=desired.toLowerCase().replace(/[^a-z0-9.-]+/g,"-").replace(/^[^a-z0-9]+/,"").slice(0,68)||"entry";let id=base,n=2;const used=new Set(entries.map(e=>e.id));while(used.has(id))id=base+"-"+n++;return id;}
export function createEntry(entries:Entry[],kind:Kind):Entry{return {...newEntry(kind),id:uniqueEntryId(entries,kind),name:"New "+singular[kind].toLowerCase()};}
export function duplicateEntry(entries:Entry[],entry:Entry):Entry{return {...JSON.parse(JSON.stringify(entry)),id:uniqueEntryId(entries,entry.id+"-copy"),name:(entry.name+" (copy)").slice(0,120),public:false};}
export function nextVersion(version:string){const parts=version.split(".").map(Number);return parts.length===3&&parts.every(Number.isSafeInteger)?parts[0]+"."+parts[1]+"."+(parts[2]+1):"1.0.0";}
export function entryIssue(e:Entry,entries:Entry[]):string{try{parseEntry(e);if(e.kind==="asset"&&!Object.keys(e.images??{}).length)return "Add at least one image";if(e.kind==="table"&&!e.options.length)return "Add at least one result";if(entries.filter(x=>x.id===e.id).length>1)return "Duplicate entry ID";return "";}catch(err){return err instanceof Error?err.message:"Invalid entry";}}
export function packIssue(pack:Pack):string{try{parsePack(pack);return "";}catch(e){return e instanceof Error?e.message:"Invalid package";}}
export function activationPlan(registry:Registry,active:string[],key:string):{ids:string[];changed:string[];activating:boolean}{
 const byId=new Map(registry.map(p=>[p.manifest.id,p]));const selected=new Set(active);
 if(selected.has(key)){
  const removed=new Set([key]);let changed=true;
  while(changed){changed=false;for(const id of selected){if(!removed.has(id)&&byId.get(id)?.manifest.dependencies.some(d=>removed.has(d.id))){removed.add(id);changed=true;}}}
  const ids=active.filter(id=>!removed.has(id));dependencyCheck(registry,ids);return {ids,changed:[...removed],activating:false};
 }
 const visiting=new Set<string>();
 function add(id:string,version?:string){const p=byId.get(id);if(!p||version&&p.manifest.version!==version)throw Error("Requires "+id+(version?" @ "+version:""));if(visiting.has(id))throw Error("Dependency cycle: "+id);visiting.add(id);p.manifest.dependencies.forEach(d=>add(d.id,d.version));visiting.delete(id);selected.add(id);}
 add(key);const ids=[...selected];dependencyCheck(registry,ids);return {ids,changed:ids.filter(id=>!active.includes(id)),activating:true};
}
export function packageChanges(old:Pack|undefined,next:Pack){const prior=new Map(old?.entries.map(e=>[e.id,e])??[]),after=new Map(next.entries.map(e=>[e.id,e]));return {added:next.entries.filter(e=>!prior.has(e.id)).length,changed:next.entries.filter(e=>prior.has(e.id)&&JSON.stringify(prior.get(e.id))!==JSON.stringify(e)).length,removed:[...prior.keys()].filter(id=>!after.has(id)).length};}
export function canUpdate(old:Pack|undefined,p:Pack){return !old||cmp(p.manifest.version,old.manifest.version)>0;}

export function withIllustratedSchema(p:Pack):Pack{return p.entries.some(e=>e.images!==undefined||e.kind==="asset")&&p.manifest.schemaVersion===1?{...p,manifest:{...p.manifest,schemaVersion:2,minAppVersion:"0.6.2"}}:p;}
