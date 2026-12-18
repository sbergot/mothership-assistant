import { useState } from "react";
import type { ReadWriteGame, SetDmMode } from "DmSession/types";
import type { ConnectionInfo } from "DmSession/DmSession";
import { downloadJson } from "Services/libraryServices";
import { Campaign, CampaignSession, JournalEntry, Mission, MissionStatus, ObjectiveStatus, WorldEntry, WorldKind } from "./types";
import { campaignBackup, deleteMission, deleteWorld, endSession, newJournal, newMission, newObjective, newSession, newWorldEntry, normalizeCampaign, replaceRecord, startSession, updateCampaign } from "./campaignState";
import { CampaignPanel, CButton, CField, CSelect, CStatus, Empty, RecordBrowser, ShareToggle, confirmedDelete, displayDate, statuses } from "./CampaignUI";
import type { Modes } from "DmSession/types";

type WorkspaceView="DmMissions"|"DmWorld"|"DmJournal"|"DmCampaignSessions"|"DmCampaignSettings";
interface Base { campaign:Campaign; change(update:(c:Campaign)=>Campaign):void; }
const optionsForMission=(c:Campaign)=>[{value:"",label:"No linked mission"},...c.missions.map(m=>({value:m.id,label:m.title}))];
const optionsForLocation=(c:Campaign)=>[{value:"",label:"No location"},...c.world.filter(w=>w.kind==="location").map(w=>({value:w.id,label:w.name}))];
function missionName(c:Campaign,id:string){return c.missions.find(m=>m.id===id)?.title||"No linked mission";}
const visible=(value:boolean)=>value?"Shared":"Private";
function Missions({campaign:c,change}:Base) {
  const [selectedId,setSelectedId]=useState(""),[objective,setObjective]=useState("");
  const selected=c.missions.find(m=>m.id===selectedId)??c.missions.find(m=>m.status==="active")??c.missions[0];
  const edit=(update:(m:Mission)=>Mission)=>selected&&change(c=>({...c,missions:replaceRecord(c.missions,selected.id,update)}));
  const patch=(p:Partial<Mission>)=>edit(m=>({...m,...p}));
  return <RecordBrowser title="Missions" items={c.missions} selectedId={selected?.id||""} onSelect={id=>{setSelectedId(id);setObjective("");}} onCreate={title=>{const m=newMission(title);change(c=>({...c,missions:[...c.missions,m]}));setSelectedId(m.id);setObjective("");}} placeholder="New mission title" createLabel="Add mission" name={m=>m.title} summary={m=>`${m.objectives.filter(o=>o.status==="completed").length}/${m.objectives.length} objectives · ${visible(m.shared)}`} status={m=>m.status}>
    {selected?<><CampaignPanel title="Mission details" action={<CStatus value={selected.status}/>}>
      <CField label="Mission title" value={selected.title} onChange={title=>patch({title})}/>
      <div className="campaign-field-grid"><CSelect label="Mission status" value={selected.status} options={statuses("planned","active","completed","failed")} onChange={status=>patch({status:status as MissionStatus})}/><CSelect label="Location" value={selected.locationId} options={optionsForLocation(c)} onChange={locationId=>patch({locationId})}/></div>
      <CField label="Player briefing" value={selected.briefing} multiline onChange={briefing=>patch({briefing})} placeholder="What the crew has been told..."/>
      <CField label="Reward / contract terms" value={selected.reward} onChange={reward=>patch({reward})} placeholder="Credits, salvage rights, or another reward"/>
      <ShareToggle checked={selected.shared} onChange={shared=>patch({shared})} label="Publish mission briefing"/>
      <CField label="Warden-only notes" value={selected.notes} multiline onChange={notes=>patch({notes})} placeholder="Secrets, complications, outcomes..."/>
    </CampaignPanel>
    <CampaignPanel title="Objectives" action={<span className="campaign-count">{selected.objectives.filter(o=>o.status==="completed").length}/{selected.objectives.length} complete</span>}>
      <form className="campaign-inline-form" onSubmit={event=>{event.preventDefault();if(!objective.trim())return;const o=newObjective(objective.trim());edit(m=>({...m,objectives:[...m.objectives,o]}));setObjective("");}}><input className="input" aria-label="New objective" placeholder="New objective" value={objective} onChange={e=>setObjective(e.target.value)}/><CButton variant="primary" type="submit" disabled={!objective.trim()}>Add objective</CButton></form>
      {selected.objectives.length===0&&<Empty>No objectives. Add a task or milestone.</Empty>}
      {selected.objectives.map(o=><div className="campaign-objective" key={o.id}><div className="campaign-objective-main"><input aria-label="Objective title" className="input" value={o.title} onChange={e=>{const title=e.target.value;edit(m=>({...m,objectives:replaceRecord(m.objectives,o.id,x=>({...x,title}))}));}}/><CSelect label="Status" value={o.status} options={statuses("open","completed","failed")} onChange={status=>edit(m=>({...m,objectives:replaceRecord(m.objectives,o.id,x=>({...x,status:status as ObjectiveStatus}))}))}/></div><div className="campaign-row"><label className="campaign-check"><input type="checkbox" checked={o.shared} onChange={e=>{const shared=e.target.checked;edit(m=>({...m,objectives:replaceRecord(m.objectives,o.id,x=>({...x,shared}))}));}}/> Reveal objective{!selected.shared&&o.shared?" (mission is private)":""}</label><CButton variant="danger" label={`Delete objective ${o.title}`} onClick={()=>confirmedDelete(o.title,()=>edit(m=>({...m,objectives:m.objectives.filter(x=>x.id!==o.id)})))}>Delete</CButton></div></div>)}
    </CampaignPanel><div className="campaign-footer-actions"><CButton variant="danger" onClick={()=>confirmedDelete(selected.title,()=>change(c=>deleteMission(c,selected.id)))}>Delete mission</CButton></div></>:<CampaignPanel title="Mission details"><Empty>Create a mission to define objectives, briefings, rewards and private notes.</Empty></CampaignPanel>}
  </RecordBrowser>;
}
function World({campaign:c,change}:Base) {
  const [selectedId,setSelectedId]=useState(""),[kind,setKind]=useState<WorldKind>("location");
  const selected=c.world.find(w=>w.id===selectedId)??c.world[0];
  const patch=(p:Partial<WorldEntry>)=>selected&&change(c=>({...c,world:replaceRecord(c.world,selected.id,w=>({...w,...p}))}));
  return <RecordBrowser title="World directory" items={c.world} selectedId={selected?.id||""} name={w=>w.name} summary={w=>`${w.kind} · ${visible(w.shared)}`} status={w=>c.currentLocationId===w.id?"current":w.kind} onSelect={setSelectedId} onCreate={name=>{const w=newWorldEntry(name,kind);change(c=>({...c,world:[...c.world,w]}));setSelectedId(w.id);}} placeholder="Location or faction name" createLabel="Add entry" extra={<select className="input" aria-label="Entry type" value={kind} onChange={e=>setKind(e.target.value as WorldKind)}><option value="location">Location</option><option value="faction">Faction</option></select>}>
    {selected?<CampaignPanel title={selected.kind==="location"?"Location dossier":"Faction dossier"} action={<CStatus value={selected.shared?"shared":"private"}/>}>
      <CField label="Name" value={selected.name} onChange={name=>patch({name})}/>
      <CField label={selected.kind==="location"?"Situation / region":"Standing / allegiance"} value={selected.status} onChange={status=>patch({status})} placeholder={selected.kind==="location"?"Derelict, orbiting Luna...":"Neutral, hostile, indebted..."}/>
      <CField label="Player-facing description" value={selected.details} onChange={details=>patch({details})} multiline/>
      <ShareToggle checked={selected.shared} onChange={shared=>patch({shared})}/>
      <CField label="Warden-only notes" value={selected.notes} onChange={notes=>patch({notes})} multiline/>
      <div className="campaign-row">{selected.kind==="location"&&<CButton variant="primary" disabled={c.currentLocationId===selected.id} onClick={()=>change(c=>({...c,currentLocationId:selected.id}))}>{c.currentLocationId===selected.id?"Current location":"Set current location"}</CButton>}<CButton variant="danger" onClick={()=>confirmedDelete(selected.name,()=>change(c=>deleteWorld(c,selected.id)))}>Delete entry</CButton></div>
    </CampaignPanel>:<CampaignPanel title="World directory"><Empty>Build a reference of locations and factions in your campaign.</Empty></CampaignPanel>}
  </RecordBrowser>;
}
function Journal({campaign:c,change}:Base) {
  const [selectedId,setSelectedId]=useState("");
  const sorted=[...c.journal].reverse(),selected=sorted.find(j=>j.id===selectedId)??sorted[0];
  const patch=(p:Partial<JournalEntry>)=>selected&&change(c=>({...c,journal:replaceRecord(c.journal,selected.id,j=>({...j,...p}))}));
  return <RecordBrowser title="Journal & handouts" items={sorted} selectedId={selected?.id||""} onSelect={setSelectedId} onCreate={title=>{const j=newJournal(title);change(c=>({...c,journal:[...c.journal,j]}));setSelectedId(j.id);}} placeholder="New journal title" createLabel="Add entry" name={j=>j.title} summary={j=>`${j.kind} · ${displayDate(j.createdAt)}`} status={j=>visible(j.shared)}>
    {selected?<CampaignPanel title="Journal entry" action={<CStatus value={visible(selected.shared)}/>}>
      <CField label="Entry title" value={selected.title} onChange={title=>patch({title})}/>
      <div className="campaign-field-grid"><CSelect label="Category" value={selected.kind} options={statuses("note","event","clue","handout")} onChange={kind=>patch({kind:kind as JournalEntry["kind"]})}/><CSelect label="Linked mission" value={selected.missionId} options={optionsForMission(c)} onChange={missionId=>patch({missionId})}/></div>
      <CField label="Entry content" value={selected.body} onChange={body=>patch({body})} multiline/>
      <ShareToggle checked={selected.shared} onChange={shared=>patch({shared})} label="Publish entire entry"/>
      <p className="campaign-help">Published entries show the title and full content to players. Keep secrets in a separate private entry.</p>
      <div className="campaign-footer-actions"><CButton variant="danger" onClick={()=>confirmedDelete(selected.title,()=>change(c=>({...c,journal:c.journal.filter(j=>j.id!==selected.id)})))}>Delete entry</CButton></div>
    </CampaignPanel>:<CampaignPanel title="Journal entry"><Empty>Record discoveries, events, private notes and text handouts.</Empty></CampaignPanel>}
  </RecordBrowser>;
}
function Sessions({campaign:c,change,connections}:Base&{connections:ConnectionInfo[]}) {
  const [selectedId,setSelectedId]=useState("");
  const sorted=[...c.sessions].reverse(),selected=sorted.find(s=>s.id===selectedId)??sorted.find(s=>s.phase==="active")??sorted[0];
  const active=c.sessions.find(s=>s.phase==="active");
  const attendees=connections.filter(p=>p.state==="opened"&&p.character).map(p=>p.character!.name||"Unnamed character");
  const patch=(p:Partial<CampaignSession>)=>selected&&change(c=>({...c,sessions:replaceRecord(c.sessions,selected.id,s=>({...s,...p}))}));
  return <RecordBrowser title="Session history" items={sorted} selectedId={selected?.id||""} onSelect={setSelectedId} onCreate={title=>{const s=newSession(title);change(c=>({...c,sessions:[...c.sessions,s]}));setSelectedId(s.id);}} placeholder="New session title" createLabel="Plan session" name={s=>s.title} summary={s=>`${displayDate(s.date)} · ${missionName(c,s.missionId)}`} status={s=>s.phase}>
    {selected?<><CampaignPanel title="Session record" action={<CStatus value={selected.phase}/>}>
      <CField label="Session title" value={selected.title} onChange={title=>patch({title})}/>
      <div className="campaign-field-grid"><CField label="Planned date" type="date" value={selected.date} onChange={date=>patch({date})}/><CSelect label="Linked mission" value={selected.missionId} options={optionsForMission(c)} onChange={missionId=>patch({missionId})}/></div>
      <div className="campaign-row">{selected.phase==="planned"&&<CButton variant="primary" disabled={!!active} onClick={()=>change(c=>startSession(c,selected.id,attendees))}>Start session</CButton>}{selected.phase==="planned"&&active&&<span className="campaign-help">End "{active.title}" first.</span>}{selected.phase==="active"&&<CButton variant="primary" onClick={()=>{if(window.confirm("End this campaign session? The multiplayer connection stays open."))change(c=>endSession(c,selected.id,attendees));}}>End session</CButton>}</div>
      {selected.phase!=="planned"&&<div className="campaign-field-grid campaign-record-meta"><div><small>Started</small><strong>{displayDate(selected.startedAt)}</strong></div><div><small>Ended</small><strong>{selected.endedAt?displayDate(selected.endedAt):"In progress"}</strong></div><div><small>Attendees</small><strong>{selected.attendees.join(", ")||"No players recorded"}</strong></div></div>}
      <CField label="Agenda / preparation" value={selected.agenda} onChange={agenda=>patch({agenda})} multiline/>
      <CField label="Private session notes" value={selected.privateNotes} onChange={privateNotes=>patch({privateNotes})} multiline/>
    </CampaignPanel><CampaignPanel title="Session recap">
      <CField label="Player recap" value={selected.recap} onChange={recap=>patch({recap})} multiline placeholder="Summarize what happened and the crew's next steps."/>
      {selected.phase==="ended"?<ShareToggle checked={selected.shared} onChange={shared=>patch({shared})} label="Publish recap to players"/>:<p className="campaign-help">End the session to publish the recap. Preparation and private notes are never shared.</p>}
    </CampaignPanel><div className="campaign-footer-actions"><CButton variant="danger" disabled={selected.phase==="active"} onClick={()=>confirmedDelete(selected.title,()=>change(c=>({...c,sessions:c.sessions.filter(s=>s.id!==selected.id)})))}>Delete session</CButton></div></>:<CampaignPanel title="Session record"><Empty>Plan your first campaign session. Start and end it to keep a persistent journal of play.</Empty></CampaignPanel>}
  </RecordBrowser>;
}
export function CampaignWorkspace({game,gameId,setGame,mode,setMode,connections}:ReadWriteGame&SetDmMode&{gameId:string;mode:WorkspaceView;connections:ConnectionInfo[]}) {
  const campaign=normalizeCampaign(game.campaign);
  const change:Base["change"]=update=>setGame(g=>updateCampaign(g,update));
  const tabs:{mode:WorkspaceView;label:string;count?:number}[]=[{mode:"DmMissions",label:"Missions",count:campaign.missions.length},{mode:"DmWorld",label:"World",count:campaign.world.length},{mode:"DmJournal",label:"Journal",count:campaign.journal.length},{mode:"DmCampaignSessions",label:"Sessions",count:campaign.sessions.length},{mode:"DmCampaignSettings",label:"Settings"}];
  return <div className="campaign-workspace">
    <nav className="campaign-tabs" aria-label="Campaign sections">{tabs.map(t=><button key={t.mode} className={t.mode===mode?"is-active":""} aria-current={t.mode===mode?"page":undefined} onClick={()=>setMode({mode:t.mode} as Modes)}>{t.label}{t.count!==undefined&&<span>{t.count}</span>}</button>)}</nav>
    {mode==="DmMissions"&&<Missions campaign={campaign} change={change}/>}
    {mode==="DmWorld"&&<World campaign={campaign} change={change}/>}
    {mode==="DmJournal"&&<Journal campaign={campaign} change={change}/>}
    {mode==="DmCampaignSessions"&&<Sessions campaign={campaign} change={change} connections={connections}/>}
    {mode==="DmCampaignSettings"&&<div className="campaign-two-column"><CampaignPanel title="Campaign settings">
      <CField label="Campaign name" value={game.title} onChange={title=>setGame(g=>({...g,title}))}/>
      <div className="campaign-field-grid"><CSelect label="Campaign status" value={campaign.status} options={statuses("active","paused","completed")} onChange={status=>change(c=>({...c,status:status as Campaign["status"]}))}/><CSelect label="Current location" value={campaign.currentLocationId} options={optionsForLocation(campaign)} onChange={currentLocationId=>change(c=>({...c,currentLocationId}))}/></div>
      <CField label="Campaign briefing" value={campaign.briefing} onChange={briefing=>change(c=>({...c,briefing}))} multiline/>
      <ShareToggle checked={campaign.shared} onChange={shared=>change(c=>({...c,shared}))} label="Publish campaign briefing"/>
      <CField label="Warden-only campaign notes" value={campaign.notes} onChange={notes=>change(c=>({...c,notes}))} multiline/>
    </CampaignPanel><CampaignPanel title="Campaign backup"><p>Download a complete campaign record, including its world, journal, mission objectives, encounters, session records and existing Warden game data. The file contains private Warden notes.</p><CButton variant="primary" onClick={()=>downloadJson(`${(game.title||"campaign").replace(/[^a-zA-Z0-9_-]+/g,"-")}-campaign.json`,campaignBackup(gameId,game))}>Export campaign JSON</CButton><p className="campaign-help">Restore using Import games on the main menu. Backups preserve the campaign ID and session code; importing the same ID replaces that saved campaign.</p></CampaignPanel></div>}
  </div>;
}
