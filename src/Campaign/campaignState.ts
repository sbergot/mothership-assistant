import { normalizeMaps } from "Maps/mapState";
import type { Campaign, CampaignSession, Encounter, EncounterParticipant, JournalEntry, Mission, Objective, WorldEntry, WorldKind } from "./types";
import type { Game, RevealedElement } from "Rules/types";
import { uuidv4 } from "Services/storageServices";

const obj = (v: unknown): Record<string, unknown> => v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};
const str = (v: unknown) => typeof v === "string" ? v : "";
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => allowed.includes(v as T) ? v as T : fallback;
const int = (v: unknown, fallback: number) => typeof v === "number" && Number.isFinite(v) ? Math.max(fallback, Math.floor(v)) : fallback;
function records<T extends {id: string}>(value: unknown, parse: (row: Record<string, unknown>, id: string) => T): T[] {
  if (!Array.isArray(value)) return [];
  const result = new Map<string,T>();
  for (const raw of value) {
    const row = obj(raw), id = str(row.id);
    if (id && !result.has(id)) result.set(id, parse(row,id));
  }
  return [...result.values()];
}
export function emptyCampaign(): Campaign {
  return {version:1, status:"active", briefing:"", notes:"", shared:false, currentLocationId:"", missions:[], world:[], journal:[], sessions:[], encounters:[], maps:[]};
}
function onlyOneActive<T extends {phase: CampaignSession["phase"]}>(items: T[]): T[] {
  let found = false;
  return items.map(item => {
    if (item.phase !== "active") return item;
    if (!found) { found = true; return item; }
    return {...item, phase: "planned"};
  });
}
/** Existing v0.2.x games need no migration outside their optional campaign field. */
export function normalizeCampaign(value: unknown): Campaign {
  const c = obj(value);
  return {
    maps:normalizeMaps(c.maps),
    version:1, status:oneOf(c.status,["active","paused","completed"],"active"),
    briefing:str(c.briefing), notes:str(c.notes), shared:c.shared === true, currentLocationId:str(c.currentLocationId),
    missions:records<Mission>(c.missions,(r,id)=>({id,title:str(r.title),status:oneOf(r.status,["planned","active","completed","failed"],"planned"),briefing:str(r.briefing),notes:str(r.notes),locationId:str(r.locationId),reward:str(r.reward),shared:r.shared===true,
      objectives:records<Objective>(r.objectives,(o,id)=>({id,title:str(o.title),status:oneOf(o.status,["open","completed","failed"],"open"),shared:o.shared===true}))})),
    world:records<WorldEntry>(c.world,(r,id)=>({id,name:str(r.name),kind:oneOf(r.kind,["location","faction"],"location"),details:str(r.details),notes:str(r.notes),status:str(r.status),shared:r.shared===true})),
    journal:records<JournalEntry>(c.journal,(r,id)=>({id,title:str(r.title),body:str(r.body),createdAt:str(r.createdAt),kind:oneOf(r.kind,["note","event","clue","handout"],"note"),missionId:str(r.missionId),shared:r.shared===true})),
    sessions:onlyOneActive(records<CampaignSession>(c.sessions,(r,id)=>({id,title:str(r.title),date:str(r.date),phase:oneOf(r.phase,["planned","active","ended"],"planned"),missionId:str(r.missionId),agenda:str(r.agenda),recap:str(r.recap),privateNotes:str(r.privateNotes),shared:r.shared===true,startedAt:str(r.startedAt),endedAt:str(r.endedAt),attendees:Array.isArray(r.attendees)?r.attendees.filter((x):x is string=>typeof x==="string"):[]}))),
    encounters:onlyOneActive(records<Encounter>(c.encounters,(r,id)=>{
      const participants=records<EncounterParticipant>(r.participants,(p,id)=>({id,sourceId:str(p.sourceId),name:str(p.name),kind:oneOf(p.kind,["player","monster","npc","custom"],"custom"),status:oneOf(p.status,["ready","out"],"ready"),notes:str(p.notes)}));
      const activeId=participants.some(p=>p.id===r.activeId && p.status==="ready")?str(r.activeId):participants.find(p=>p.status==="ready")?.id??"";
      return {id,title:str(r.title),phase:oneOf(r.phase,["planned","active","ended"],"planned"),round:int(r.round,1),activeId,notes:str(r.notes),missionId:str(r.missionId),participants,startedAt:str(r.startedAt),endedAt:str(r.endedAt)};
    }))
  };
}
export function updateCampaign(game: Game, update: (campaign: Campaign)=>Campaign): Game {
  return {...game,campaign:update(normalizeCampaign(game.campaign))};
}
export function replaceRecord<T extends {id:string}>(list:T[],id:string,update:(value:T)=>T):T[] {
  return list.map(row=>row.id===id?update(row):row);
}
export function newMission(title:string):Mission { return {id:uuidv4(),title,status:"planned",briefing:"",notes:"",locationId:"",reward:"",shared:false,objectives:[]}; }
export function newObjective(title:string):Objective { return {id:uuidv4(),title,status:"open",shared:false}; }
export function newWorldEntry(name:string,kind:WorldKind):WorldEntry { return {id:uuidv4(),name,kind,details:"",notes:"",status:"",shared:false}; }
export function newJournal(title:string):JournalEntry { return {id:uuidv4(),title,body:"",createdAt:new Date().toISOString(),kind:"note",shared:false,missionId:""}; }
export function newSession(title:string):CampaignSession { return {id:uuidv4(),title,date:"",missionId:"",phase:"planned",agenda:"",recap:"",privateNotes:"",shared:false,startedAt:"",endedAt:"",attendees:[]}; }
export function newEncounter(title:string):Encounter { return {id:uuidv4(),title,phase:"planned",round:1,activeId:"",participants:[],notes:"",missionId:"",startedAt:"",endedAt:""}; }
export function startSession(c:Campaign,id:string,attendees:string[],now=new Date().toISOString()):Campaign {
  if(c.sessions.some(s=>s.phase==="active")) return c;
  return {...c,sessions:replaceRecord(c.sessions,id,s=>s.phase==="planned"?{...s,phase:"active",startedAt:now,attendees:[...new Set(attendees)]}:s)};
}
export function endSession(c:Campaign,id:string,attendees:string[],now=new Date().toISOString()):Campaign {
  return {...c,sessions:replaceRecord(c.sessions,id,s=>s.phase==="active"?{...s,phase:"ended",endedAt:now,attendees:[...new Set([...s.attendees,...attendees])]}:s)};
}
export function startEncounter(c:Campaign,id:string,now=new Date().toISOString()):Campaign {
  if(c.encounters.some(e=>e.phase==="active")) return c;
  return {...c,encounters:replaceRecord(c.encounters,id,e=>e.phase==="planned"&&e.participants.some(p=>p.status==="ready")?{...e,phase:"active",startedAt:now,activeId:e.participants.find(p=>p.status==="ready")!.id,round:1}:e)};
}
export function endEncounter(c:Campaign,id:string,now=new Date().toISOString()):Campaign {
  return {...c,encounters:replaceRecord(c.encounters,id,e=>e.phase==="active"?{...e,phase:"ended",endedAt:now}:e)};
}
export function advanceEncounter(e:Encounter,direction:1|-1=1):Encounter {
  if(e.phase!=="active") return e;
  const ready=e.participants.filter(p=>p.status==="ready");
  if(!ready.length) return {...e,activeId:""};
  const current=ready.findIndex(p=>p.id===e.activeId);
  if(current<0) return {...e,activeId:ready[0].id};
  if(direction===-1 && current===0 && e.round===1) return e;
  const next=(current+direction+ready.length)%ready.length;
  const round=e.round+(direction===1&&next===0?1:direction===-1&&current===0?-1:0);
  return {...e,activeId:ready[next].id,round:Math.max(1,round)};
}
export function updateParticipants(e:Encounter,participants:EncounterParticipant[]):Encounter {
  if (participants.some(p=>p.id===e.activeId&&p.status==="ready")) return {...e,participants};
  const previousIndex=e.participants.findIndex(p=>p.id===e.activeId);
  const ready=participants.filter(p=>p.status==="ready");
  if (!ready.length) return {...e,participants,activeId:""};
  const following=e.participants.slice(previousIndex+1).find(p=>ready.some(next=>next.id===p.id));
  const wrapped=previousIndex>=0&&!following&&e.phase==="active";
  return {...e,participants,activeId:following?.id??ready[0].id,round:e.round+(wrapped?1:0)};
}
export function moveParticipant(e:Encounter,id:string,direction:1|-1):Encounter {
  const index=e.participants.findIndex(p=>p.id===id), next=index+direction;
  if(index<0||next<0||next>=e.participants.length) return e;
  const participants=[...e.participants]; [participants[index],participants[next]]=[participants[next],participants[index]];
  return updateParticipants(e,participants);
}
export function deleteWorld(c:Campaign,id:string):Campaign {
  return {...c,world:c.world.filter(r=>r.id!==id),currentLocationId:c.currentLocationId===id?"":c.currentLocationId,missions:c.missions.map(m=>m.locationId===id?{...m,locationId:""}:m)};
}
export function deleteMission(c:Campaign,id:string):Campaign {
  return {...c,missions:c.missions.filter(r=>r.id!==id),journal:c.journal.map(m=>m.missionId===id?{...m,missionId:""}:m),sessions:c.sessions.map(m=>m.missionId===id?{...m,missionId:""}:m),encounters:c.encounters.map(m=>m.missionId===id?{...m,missionId:""}:m)};
}
/** Deliberate allowlist: never send private notes, agendas, unrevealed objectives or hidden record names. */
export function publicCampaign(game:Game):RevealedElement[] {
  const c=normalizeCampaign(game.campaign);
  const items:RevealedElement[]=[];
  if(c.shared) items.push({name:game.title||"Campaign",description:c.briefing,scope:"campaign",group:"Briefing"});
  for(const m of c.missions.filter(m=>m.shared)) {
    const location=c.world.find(w=>w.id===m.locationId&&w.kind==="location"&&w.shared);
    const objectives=m.objectives.filter(o=>o.shared).map(o=>`• [${o.status}] ${o.title}`);
    items.push({name:m.title,description:[`Status: ${m.status}`, location?`Location: ${location.name}`:"",m.briefing,m.reward?`Reward: ${m.reward}`:"",...objectives].filter(Boolean).join("\n"),scope:"campaign",group:"Missions"});
  }
  for(const w of c.world.filter(w=>w.shared)) items.push({name:w.name,description:[w.kind==="location"?"Location":"Faction",w.status,w.details].filter(Boolean).join("\n"),scope:"campaign",group:"World"});
  for(const j of c.journal.filter(j=>j.shared)) items.push({name:j.title,description:j.body,scope:"campaign",group:"Journal"});
  for(const s of c.sessions.filter(s=>s.phase==="ended"&&s.shared)) items.push({name:s.title,description:s.recap,scope:"campaign",group:"Recaps"});
  return items;
}
export function campaignBackup(gameId:string,game:Game) {
  return {[gameId]:{id:gameId,value:{...game,campaign:normalizeCampaign(game.campaign)}}};
}


/** Validate the envelope of full and single-campaign backups before writing them. */
export function parseCampaignBackup(body: string): Record<string,{id:string;value:Game}> {
  const raw:unknown=JSON.parse(body);
  if(!raw||typeof raw!=="object"||Array.isArray(raw)) throw new Error("Invalid campaign backup.");
  const entries=Object.entries(raw);
  if(!entries.length) throw new Error("No campaigns found in this backup.");
  const result:Record<string,{id:string;value:Game}>=Object.create(null);
  for(const [key,input] of entries) {
    const entry=obj(input),value=obj(entry.value);
    if(!key||entry.id!==key||typeof value.title!=="string"||!["npcs","monsters","customEntries","timers","messages"].every(k=>Array.isArray(value[k]))||(value.ships!==undefined&&!Array.isArray(value.ships))) throw new Error("Invalid campaign entry in backup. Nothing was imported.");
    const game=value as unknown as Game;
    result[key]={id:key,value:{...game,campaign:normalizeCampaign(game.campaign)}};
  }
  return result;
}
