import { describe, expect, it } from "vitest";
import type { Game } from "Rules/types";
import type { EncounterParticipant } from "./types";
import { advanceEncounter, campaignBackup, deleteMission, deleteWorld, emptyCampaign, endEncounter, endSession, moveParticipant, newEncounter, newJournal, newMission, newObjective, newSession, newWorldEntry, normalizeCampaign, parseCampaignBackup, publicCampaign, startEncounter, startSession, updateCampaign, updateParticipants } from "./campaignState";

const game:Game={title:"Derelict",monsters:[],npcs:[],customEntries:[],timers:[],messages:[],ships:[]};
const participant=(id:string):EncounterParticipant=>({id,sourceId:id,name:id,kind:"custom",status:"ready",notes:""});
const time="2026-01-01T10:00:00.000Z";
describe("campaign persistence",()=>{
  it("adds a campaign to an older game without altering its other data",()=>{
    expect(normalizeCampaign(undefined)).toEqual(emptyCampaign());
    const next=updateCampaign(game,c=>({...c,notes:"private prep"}));
    expect(next.title).toBe(game.title);
    expect(next.monsters).toBe(game.monsters);
    expect(next.timers).toBe(game.timers);
    expect(next.campaign?.notes).toBe("private prep");
    expect(game.campaign).toBeUndefined();
  });
  it("recovers malformed records and prevents two simultaneous active sessions",()=>{
    const c=normalizeCampaign({status:42,missions:[null,{id:"a",title:"A",objectives:[null,{id:"b",title:"B",shared:"yes"}]},{id:"a",title:"Duplicate"}],sessions:[{id:"s1",phase:"active"},{id:"s2",phase:"active"}],world:false});
    expect(c.status).toBe("active");
    expect(c.missions).toHaveLength(1);
    expect(c.missions[0].objectives[0].shared).toBe(false);
    expect(c.sessions.map(s=>s.phase)).toEqual(["active","planned"]);
    expect(c.world).toEqual([]);
  });
  it("preserves existing game ID and all records in a per-campaign export round trip",()=>{
    const c={...emptyCampaign(),missions:[newMission("Salvage")],journal:[newJournal("Log")]};
    const exported=JSON.parse(JSON.stringify(campaignBackup("original-id",{...game,campaign:c})));
    expect(exported["original-id"].id).toBe("original-id");
    expect(normalizeCampaign(exported["original-id"].value.campaign)).toEqual(c);
    expect(parseCampaignBackup(JSON.stringify(exported))["original-id"].value.campaign).toEqual(c);
    expect(()=>parseCampaignBackup(JSON.stringify({x:{id:"y",value:game}}))).toThrow();
    expect(()=>parseCampaignBackup(JSON.stringify({x:{id:"x",value:{title:"Bad"}}}))).toThrow();
  });
  it("removes dangling location and mission references on delete",()=>{
    const l=newWorldEntry("Outpost","location"),m={...newMission("Salvage"),locationId:l.id};
    let c={...emptyCampaign(),world:[l],currentLocationId:l.id,missions:[m],sessions:[{...newSession("Night"),missionId:m.id}],journal:[{...newJournal("Log"),missionId:m.id}],encounters:[{...newEncounter("Contact"),missionId:m.id}]};
    c=deleteWorld(c,l.id);
    expect(c.currentLocationId).toBe("");
    expect(c.missions[0].locationId).toBe("");
    c=deleteMission(c,m.id);
    expect(c.sessions[0].missionId).toBe("");
    expect(c.journal[0].missionId).toBe("");
    expect(c.encounters[0].missionId).toBe("");
  });
});
describe("campaign sessions",()=>{
  it("starts only one session, records attendees and archives dates",()=>{
    const a=newSession("First"),b=newSession("Second");
    let c={...emptyCampaign(),sessions:[a,b]};
    c=startSession(c,a.id,["Ripley","Ripley"],time);
    expect(c.sessions[0].phase).toBe("active");
    expect(c.sessions[0].attendees).toEqual(["Ripley"]);
    expect(startSession(c,b.id,[],time)).toBe(c);
    c=endSession(c,a.id,["Dallas","Ripley"],time);
    expect(c.sessions[0].phase).toBe("ended");
    expect(c.sessions[0].attendees).toEqual(["Ripley","Dallas"]);
    expect(c.sessions[0].endedAt).toBe(time);
    c=startSession(c,b.id,[],time);
    expect(c.sessions[1].phase).toBe("active");
  });
});
describe("manual encounter tracker",()=>{
  const base={...newEncounter("Contact"),participants:[participant("a"),participant("b"),participant("c")]};
  it("requires a ready participant, one active encounter and archives the final round",()=>{
    let c={...emptyCampaign(),encounters:[base,newEncounter("Empty")]};
    c=startEncounter(c,base.id,time);
    expect(c.encounters[0].activeId).toBe("a");
    expect(startEncounter(c,c.encounters[1].id,time)).toBe(c);
    c=endEncounter(c,base.id,time);
    expect(c.encounters[0].phase).toBe("ended");
    expect(startEncounter(c,c.encounters[1].id,time).encounters[1].phase).toBe("planned");
  });
  it("advances rounds, skips out participants and reverses the order",()=>{
    let e={...base,phase:"active" as const,activeId:"a",participants:[participant("a"),{...participant("b"),status:"out" as const},participant("c")]};
    expect(advanceEncounter(e,-1)).toBe(e);
    const next=advanceEncounter(e);
    expect(next.activeId).toBe("c");
    const wrapped=advanceEncounter(next);
    expect(wrapped.round).toBe(2);
    expect(wrapped.activeId).toBe("a");
    expect(advanceEncounter(wrapped,-1).activeId).toBe("c");
    expect(advanceEncounter(wrapped,-1).round).toBe(1);
  });
  it("keeps the active participant when reordered, advances when removed",()=>{
    let e={...base,phase:"active" as const,activeId:"b"};
    const reordered=moveParticipant(e,"b",-1);
    expect(reordered.participants.map(p=>p.id)).toEqual(["b","a","c"]);
    expect(reordered.activeId).toBe("b");
    const removed=updateParticipants(e,e.participants.filter(p=>p.id!=="b"));
    expect(removed.activeId).toBe("c");
    const wrap=updateParticipants({...e,activeId:"c"},e.participants.filter(p=>p.id!=="c"));
    expect(wrap.round).toBe(2);
    expect(wrap.activeId).toBe("a");
  });
});
describe("public campaign projection",()=>{
  it("shares only explicitly published fields, not private names or notes",()=>{
    const hidden=newWorldEntry("SECRET LOCATION","location");
    const mission={...newMission("Public mission"),shared:true,locationId:hidden.id,briefing:"Public briefing",notes:"SECRET MISSION NOTE",objectives:[{...newObjective("Public objective"),shared:true},newObjective("SECRET OBJECTIVE")]};
    const c={...emptyCampaign(),shared:true,briefing:"Crew briefing",notes:"SECRET CAMPAIGN NOTE",missions:[mission,newMission("SECRET MISSION")],world:[hidden,{...newWorldEntry("Public faction","faction"),shared:true,details:"Known faction",notes:"SECRET FACTION NOTE"}],journal:[{...newJournal("Public clue"),body:"Clue",shared:true},newJournal("SECRET JOURNAL")],sessions:[{...newSession("Public recap"),phase:"ended" as const,shared:true,recap:"Recap",privateNotes:"SECRET SESSION NOTE",agenda:"SECRET AGENDA"},{...newSession("SECRET PLANNED"),shared:true}],encounters:[newEncounter("SECRET ENCOUNTER")]};
    const projection=publicCampaign({...game,campaign:c}),json=JSON.stringify(projection);
    expect(json).not.toContain("SECRET");
    expect(json).toContain("Public objective");
    expect(json).toContain("Public recap");
    expect(projection.every(e=>e.scope==="campaign")).toBe(true);
    expect(publicCampaign({...game,campaign:{...c,missions:[],world:[],journal:[],sessions:[],shared:false}})).toEqual([]);
  });
});
