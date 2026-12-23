import { useState } from "react";
import type { ReadWriteGame, SetDmMode, Modes } from "DmSession/types";
import type { ConnectionInfo } from "DmSession/DmSession";
import type { SessionStatus } from "Services/sessionTransport";
import { campaignBackup, newJournal, normalizeCampaign, startSession, updateCampaign } from "./campaignState";
import { downloadJson } from "Services/libraryServices";
import { CampaignPanel, CButton, CStatus, Empty, displayDate } from "./CampaignUI";

export function CommandCenter({game,gameId,setGame,setMode,connections,connectionStatus}:ReadWriteGame&SetDmMode&{gameId:string;connections:ConnectionInfo[];connectionStatus:SessionStatus}) {
  const c=normalizeCampaign(game.campaign);
  const online=connections.filter(p=>p.state==="opened"), activeMission=c.missions.filter(m=>m.status==="active"), activeSession=c.sessions.find(s=>s.phase==="active"), nextSession=c.sessions.filter(s=>s.phase==="planned").sort((a,b)=>(a.date||"9999").localeCompare(b.date||"9999"))[0];
  const activeEncounter=c.encounters.find(e=>e.phase==="active");
  const location=c.world.find(w=>w.id===c.currentLocationId);
  const crew=connections.filter(p=>p.character||p.summary);
  const completed=c.missions.reduce((n,m)=>n+m.objectives.filter(o=>o.status==="completed").length,0), objectives=c.missions.reduce((n,m)=>n+m.objectives.length,0);
  const [note,setNote]=useState(""),[notice,setNotice]=useState("");
  const go=(mode:Modes["mode"])=>setMode({mode} as Modes);
  return <div className="campaign-workspace command-center">
    <div className="command-hero">
      <div className="command-hero-copy"><div className="command-hero-label"><span>CAMPAIGN STATUS</span><CStatus value={c.status}/></div><h2>{game.title||"Untitled campaign"}</h2><p>{c.briefing||"Set your campaign briefing and prepare the next operation."}</p><div className="command-location"><span>Current location</span><strong>{location?.name||"Not assigned"}</strong></div></div>
      <div className="command-hero-actions"><CButton variant="primary" onClick={()=>go("DmMissions")}>Manage campaign</CButton><CButton onClick={()=>go("DmCampaignSettings")}>Campaign settings</CButton><CButton onClick={()=>downloadJson(`${(game.title||"campaign").replace(/[^a-zA-Z0-9_-]+/g,"-")}-campaign.json`,campaignBackup(gameId,game))}>Export backup</CButton></div>
    </div>
    <div className="command-metrics">
      <button onClick={()=>go("DmConnections")}><span>CREW ONLINE</span><strong>{online.length}<small> / {crew.length}</small></strong><span>{connectionStatus==="connected"?"Host ready":"Host not ready"}</span></button>
      <button onClick={()=>go("DmMissions")}><span>ACTIVE MISSIONS</span><strong>{activeMission.length}</strong><span>{c.missions.length} total</span></button>
      <button onClick={()=>go("DmMissions")}><span>OBJECTIVES</span><strong>{completed}<small> / {objectives}</small></strong><span>Completed</span></button>
      <button onClick={()=>go("DmCampaignSessions")}><span>SESSIONS</span><strong>{c.sessions.filter(s=>s.phase==="ended").length}</strong><span>{activeSession?"Session in progress":"Completed sessions"}</span></button>
    </div>
    <div className="campaign-two-column">
      <CampaignPanel title="Current operation" action={<CButton onClick={()=>go("DmMissions")}>Missions</CButton>}>
        {activeMission.length?activeMission.slice(0,3).map(m=>{
          const done=m.objectives.filter(o=>o.status==="completed").length,total=m.objectives.length;
          return <div className="command-operation" key={m.id}><div className="campaign-row"><strong>{m.title}</strong><CStatus value={m.status}/></div><div className="command-progress"><div style={{width:total?100*done/total+"%":"0%"}}/></div><div className="campaign-help">{done} of {total} objectives complete</div>{m.objectives.filter(o=>o.status==="open").slice(0,3).map(o=><div key={o.id} className="command-objective"><span>○</span><span>{o.title}</span></div>)}</div>;
        }):<Empty>No active mission. Create a mission and mark it Active.</Empty>}
      </CampaignPanel>
      <CampaignPanel title="Session desk" action={<CButton onClick={()=>go("DmCampaignSessions")}>Session history</CButton>}>
        {activeSession?<div className="command-session"><CStatus value="active"/><h3>{activeSession.title}</h3><p className="campaign-help">Started {displayDate(activeSession.startedAt)} · {activeSession.attendees.length} recorded attendees</p>{activeSession.agenda&&<p className="command-clamped">{activeSession.agenda}</p>}<CButton variant="primary" onClick={()=>go("DmCampaignSessions")}>Open session</CButton></div>:nextSession?<div className="command-session"><CStatus value="planned"/><h3>{nextSession.title}</h3><p className="campaign-help">{displayDate(nextSession.date)}</p><CButton variant="primary" onClick={()=>setGame(g=>updateCampaign(g,c=>startSession(c,nextSession.id,online.map(p=>p.character?.name??p.summary?.name??"Unnamed character"))))}>Start planned session</CButton></div>:<Empty>No session planned. Use Session history to prepare the next game.</Empty>}
        <div className="command-divider"/>
        <div className="campaign-row"><strong>Encounter</strong><CStatus value={activeEncounter?"active":"standby"}/></div>
        {activeEncounter?<div><strong>{activeEncounter.title}</strong><p className="campaign-help">Round {activeEncounter.round} · {activeEncounter.participants.find(p=>p.id===activeEncounter.activeId)?.name||"No active participant"}</p></div>:<p className="campaign-help">No active encounter.</p>}
        <CButton onClick={()=>go("DmMapStudio")}>Map Studio</CButton><CButton onClick={()=>go("DmMaps")}>Interactive maps ({c.maps.length})</CButton>
        <CButton onClick={()=>go("DmEncounters")}>{activeEncounter?"Resume encounter":"Encounter tracker"}</CButton>
      </CampaignPanel>
      <CampaignPanel title="Crew status" action={<CButton onClick={()=>go("DmSheet")}>Crew workspace</CButton>}>
        {crew.length?crew.slice(0,8).map(p=>{const character=p.character??p.summary!;return <div className="command-crew-row" key={p.id}><div><strong>{character.name||"Unnamed character"}</strong><small>{character.characterClass}</small></div><span className={`command-health ${character.health<=character.maxHealth/3?"is-critical":""}`}>HP {character.health}/{character.maxHealth}</span>{"stress" in character&&<span className={`command-health ${character.stress>=10?"is-critical":""}`}>Stress {character.stress}</span>}<CStatus value={p.state==="opened"?"online":p.state==="blocked"?"removed":"offline"}/></div>;}):<Empty>Connect players to see live health and stress. Last-known registered crew will remain here after disconnect.</Empty>}
        {crew.length>8&&<p className="campaign-help">And {crew.length-8} more · Open Connections for the full roster.</p>}
        <CButton onClick={()=>go("DmConnections")}>Manage connections</CButton>
      </CampaignPanel>
      <CampaignPanel title="Warden tools">
        <div className="command-tool-grid">{([{mode:"DmRoll",label:"Dice roller"},{mode:"DmTimers",label:"Timers",count:game.timers.filter(t=>!t.isPaused).length},{mode:"DmTables",label:"Rule tables"},{mode:"DmShips",label:"Ships",count:game.ships?.length??0},{mode:"DmSheet",label:"NPCs & threats",count:game.npcs.length+game.monsters.length},{mode:"DmLibrary",label:"Library"},{mode:"DmWorld",label:"World directory",count:c.world.length},{mode:"DmJournal",label:"Journal",count:c.journal.length}] as {mode:Modes["mode"];label:string;count?:number}[]).map(t=><button key={t.mode} onClick={()=>go(t.mode)}><span>{t.label}</span>{t.count!==undefined&&<strong>{t.count}</strong>}<span aria-hidden="true">›</span></button>)}</div>
      </CampaignPanel>
      <CampaignPanel title="Quick capture" action={<CStatus value="private"/>}>
        <form className="campaign-stack" onSubmit={e=>{e.preventDefault();if(!note.trim())return;const text=note.trim(),entry={...newJournal(text.split("\n")[0].slice(0,75)),body:text,kind:"event" as const,missionId:activeMission[0]?.id??""};setGame(g=>updateCampaign(g,c=>({...c,journal:[...c.journal,entry]})));setNote("");setNotice("Private journal entry saved.");}}><textarea aria-label="Quick journal note" className="input" rows={3} value={note} onChange={e=>{setNote(e.target.value);setNotice("");}} placeholder="Capture a discovery, ruling or event..."/><CButton variant="primary" type="submit" disabled={!note.trim()}>Save private note</CButton>{notice&&<p role="status" className="campaign-help">{notice}</p>}</form>
      </CampaignPanel>
      <CampaignPanel title="Recent journal" action={<CButton onClick={()=>go("DmJournal")}>Open journal</CButton>}>
        {c.journal.length?[...c.journal].reverse().slice(0,4).map(j=><div className="command-journal-row" key={j.id}><div className="campaign-row"><strong>{j.title}</strong><CStatus value={j.shared?"shared":"private"}/></div><small>{displayDate(j.createdAt)}</small><p className="command-clamped">{j.body}</p></div>):<Empty>No journal entries yet.</Empty>}
      </CampaignPanel>
    </div>
  </div>;
}
