import {describe,expect,it} from "vitest";
import {createJournal,normalizeJournal,projectJournal,parsePublicJournal,privateCopy,checklistProgress,toggleChecklist,searchNotes,noteBackup,parseNoteBackup,mergeNoteBackup} from "./journalState";
import {emptyCampaign,newMission,newSession,publicCampaign} from "Campaign/campaignState";
import type {Game} from "Rules/types";

describe("advanced journal",()=>{
 it("migrates existing notes without changing publication status",()=>{
  const [n]=normalizeJournal([{id:"old",title:"Old handout",body:"Body",shared:true,createdAt:"2026-01-01",kind:"clue"}]);
  expect(n).toMatchObject({audience:"all",shared:true,body:"Body",color:"amber",icon:"clue",updatedAt:"2026-01-01"});
 });
 it("fails closed for malformed audiences and archived notes",()=>{
  const ns=normalizeJournal([{id:"unknown",shared:true,audience:"anyone",recipients:["a"]},{id:"archive",shared:true,archived:true}]);
  expect(projectJournal({...emptyCampaign(),journal:ns},"a")).toEqual([]);
 });
 it("projects only allowed recipients, strips GM appendix and secret links",()=>{
  const mission={...newMission("SECRET MISSION")},session={...newSession("SECRET SESSION")};
  const onlyA={...createJournal("Only A"),body:"A secret",gmNotes:"GM SECRET",shared:true,audience:"selected" as const,recipients:["a"],missionId:mission.id,sessionId:session.id,sourceTitle:"PRIVATE SOURCE",campaignCode:"PRIVATE CODE"};
  const all={...createJournal("All"),shared:true};
  const draft={...createJournal("PRIVATE DRAFT"),body:"DRAFT BODY"};
  const campaign={...emptyCampaign(),missions:[mission],sessions:[session],journal:[onlyA,all,draft]};
  const a=projectJournal(campaign,"a"),b=projectJournal(campaign,"b");
  expect(a.map(n=>n.title)).toEqual(["Only A","All"]);
  expect(b.map(n=>n.title)).toEqual(["All"]);
  expect(a[0].mission).toBe("");expect(a[0].session).toBe("");
  expect(JSON.stringify(a)).not.toMatch(/GM SECRET|SECRET MISSION|SECRET SESSION|PRIVATE SOURCE|PRIVATE CODE|recipients|DRAFT BODY/);
  const old=publicCampaign({title:"Campaign",campaign} as Game);
  expect(JSON.stringify(old)).not.toContain("A secret");
  expect(projectJournal({...campaign,missions:[{...mission,shared:true}],sessions:[{...session,phase:"ended",shared:true}]},"a")[0]).toMatchObject({mission:"SECRET MISSION",session:"SECRET SESSION"});
  expect(projectJournal({...campaign,journal:[{...onlyA,shared:false}]},"a")).toEqual([]);
 });
 it("strips unexpected public keys and makes independent private copies",()=>{
  const entry={...createJournal("Shared","clue"),shared:true,body:"Evidence",tags:["Signal"],gmNotes:"private"};
  const [p]=parsePublicJournal([entry]);
  expect(JSON.stringify(p)).not.toContain("private");
  const copy=privateCopy(p,"campaign-1");
  expect(copy.id).not.toEqual(entry.id);expect(copy).toMatchObject({shared:false,gmNotes:"",body:"Evidence",campaignCode:"campaign-1",sourceTitle:"Shared"});
  copy.tags.push("new");expect(p.tags).toEqual(["Signal"]);
 });
 it("handles checklists, templates and case-insensitive multiword search",()=>{
  const n={...createJournal("Recovery","task",true),body:"Scan\n- [ ] Decode\n- [x] Record",folder:"Operations",tags:["Signal"]};
  expect(checklistProgress(n.body)).toEqual({done:1,total:2});
  expect(checklistProgress(toggleChecklist(n.body,1))).toEqual({done:2,total:2});
  expect(toggleChecklist(n.body,0)).toEqual(n.body);
  expect(searchNotes([n],"SIGNAL decode operations")).toEqual([n]);
  expect(searchNotes([n],"unrelated")).toEqual([]);
 });
 it("imports private backups safely without overwriting existing IDs",()=>{
  const n={...createJournal("Old"),shared:true,gmNotes:"secret",recipients:["a"],audience:"selected" as const};
  const imported=parseNoteBackup(JSON.stringify(noteBackup([n])));
  expect(imported[0]).toMatchObject({shared:false,gmNotes:"",recipients:[],audience:"all"});
  expect(mergeNoteBackup([{...n,title:"Current"}],imported)[0].title).toEqual("Current");
  expect(()=>parseNoteBackup(JSON.stringify(noteBackup([n,n])))).toThrow(/duplicate/);
 });
});
