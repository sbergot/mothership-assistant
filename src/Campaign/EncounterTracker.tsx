import { useState } from "react";
import type { ReadWriteGame, SetDmMode } from "DmSession/types";
import type { ConnectionInfo } from "DmSession/DmSession";
import type { Log } from "Messages/types";
import { rollStat } from "Services/diceServices";
import { uuidv4 } from "Services/storageServices";
import { advanceEncounter, endEncounter, moveParticipant, newEncounter, normalizeCampaign, replaceRecord, startEncounter, updateCampaign, updateParticipants } from "./campaignState";
import { CampaignPanel, CButton, CField, CSelect, CStatus, Empty, RecordBrowser, confirmedDelete, displayDate } from "./CampaignUI";
import type { Encounter, EncounterParticipant, ParticipantKind, ParticipantStatus } from "./types";
interface Candidate { kind:ParticipantKind; sourceId:string;name:string; detail:string; combat?:number; instinct?:number }
export function EncounterTracker({game,setGame,setMode,connections,log}:ReadWriteGame&SetDmMode&Log&{connections:ConnectionInfo[]}) {
  const c=normalizeCampaign(game.campaign), active=c.encounters.find(e=>e.phase==="active");
  const [selectedId,setSelectedId]=useState(""),[candidateKey,setCandidateKey]=useState(""),[custom,setCustom]=useState("");
  const sorted=[...c.encounters].reverse(),e=sorted.find(e=>e.id===selectedId)??active??sorted[0];
  const change=(update:(e:Encounter)=>Encounter)=>e&&setGame(g=>updateCampaign(g,c=>({...c,encounters:replaceRecord(c.encounters,e.id,update)})));
  const patch=(p:Partial<Encounter>)=>change(e=>({...e,...p}));
  const candidates:Candidate[]=[
    ...connections.filter(p=>p.character||p.summary).map(p=>{const ch=p.character??p.summary!;return {kind:"player" as const,sourceId:("id" in ch&&p.character)?p.character.id:p.summary!.characterId,name:ch.name,detail:`HP ${ch.health}/${ch.maxHealth} · ${p.state==="opened"?"online":"last known"}`};}),
    ...game.monsters.map(m=>({kind:"monster" as const,sourceId:m.id,name:m.name,detail:`HP ${m.health}/${m.maxHealth} · Wounds ${m.wounds}/${m.maxWounds}`,combat:m.combat,instinct:m.instinct})),
    ...game.npcs.map(n=>({kind:"npc" as const,sourceId:n.id,name:n.name,detail:`Wounds ${n.wounds}/${n.maxWounds}`,combat:n.combat,instinct:n.instinct})),
  ];
  const key=(x:{kind:ParticipantKind;sourceId:string})=>JSON.stringify([x.kind,x.sourceId]);
  const available=[...new Map(candidates.map(x=>[key(x),x])).values()].filter(x=>!e?.participants.some(p=>key(p)===key(x)));
  const chosen=available.find(x=>key(x)===candidateKey), current=e?.participants.find(p=>p.id===e.activeId);
  function add(candidate:Candidate){const p:EncounterParticipant={id:uuidv4(),kind:candidate.kind,sourceId:candidate.sourceId,name:candidate.name,status:"ready",notes:""};change(e=>updateParticipants(e,[...e.participants,p]));setCandidateKey("");}
  function toggle(p:EncounterParticipant){change(e=>updateParticipants(e,replaceRecord(e.participants,p.id,x=>({...x,status:(x.status==="ready"?"out":"ready") as ParticipantStatus}))));}
  return <div className="campaign-workspace">
  <RecordBrowser title="Encounters" items={sorted} selectedId={e?.id||""} name={e=>e.title} summary={e=>`${e.participants.length} participants · round ${e.round}`} status={e=>e.phase} onSelect={id=>{setSelectedId(id);setCandidateKey("");setCustom("");}} onCreate={title=>{const next=newEncounter(title);setGame(g=>updateCampaign(g,c=>({...c,encounters:[...c.encounters,next]})));setSelectedId(next.id);setCandidateKey("");}} placeholder="New encounter title" createLabel="Add encounter">
    {e?<><CampaignPanel title="Encounter control" action={<CStatus value={e.phase}/>}>
      <CField label="Encounter title" value={e.title} onChange={title=>patch({title})}/>
      <CSelect label="Linked mission" value={e.missionId} options={[{value:"",label:"No linked mission"},...c.missions.map(m=>({value:m.id,label:m.title}))]} onChange={missionId=>patch({missionId})}/>
      {e.phase==="active"?<div className="encounter-turn"><div><span>ROUND</span><strong>{e.round}</strong></div><div><span>CURRENT PARTICIPANT</span><strong>{current?.name||"No ready participants"}</strong></div><div className="campaign-row"><CButton onClick={()=>change(e=>advanceEncounter(e,-1))} disabled={!current}>Previous turn</CButton><CButton variant="primary" onClick={()=>change(e=>advanceEncounter(e))} disabled={!current}>Next turn</CButton></div></div>:null}
      <div className="campaign-row">{e.phase==="planned"&&<CButton variant="primary" disabled={!!active||!e.participants.some(p=>p.status==="ready")} onClick={()=>setGame(g=>updateCampaign(g,c=>startEncounter(c,e.id)))}>Start encounter</CButton>}{e.phase==="planned"&&active&&<p className="campaign-help">End "{active.title}" first.</p>}{e.phase==="active"&&<CButton variant="danger" onClick={()=>{if(window.confirm("End the encounter and archive its final round/order?"))setGame(g=>updateCampaign(g,c=>endEncounter(c,e.id)));}}>End encounter</CButton>}{e.phase==="ended"&&<span className="campaign-help">Ended {displayDate(e.endedAt)} · final round {e.round}</span>}<CButton onClick={()=>setMode({mode:"DmSheet"})}>Open crew & threats</CButton><CButton onClick={()=>setMode({mode:"DmRoll"})}>Dice roller</CButton></div>
      <CField label="Encounter notes (Warden only)" value={e.notes} onChange={notes=>patch({notes})} multiline/>
    </CampaignPanel><CampaignPanel title="Participant order" action={<span className="campaign-count">{e.participants.filter(p=>p.status==="ready").length} ready</span>}>
      <p className="campaign-help">A manual round and turn tracker. Arrange participants according to your table's ruling; it does not impose an initiative system.</p>
      {e.phase!=="ended"&&<><div className="campaign-inline-form"><CSelect label="Add from campaign" value={candidateKey} onChange={setCandidateKey} options={[{value:"",label:"Choose player, monster or NPC"},...available.map(x=>({value:key(x),label:`${x.name} (${x.kind})`}))]}/><CButton variant="primary" disabled={!chosen} onClick={()=>chosen&&add(chosen)}>Add participant</CButton></div><form className="campaign-inline-form" onSubmit={ev=>{ev.preventDefault();if(custom.trim()){add({kind:"custom",sourceId:uuidv4(),name:custom.trim(),detail:""});setCustom("");}}}><input aria-label="Custom participant name" className="input" placeholder="Custom participant" value={custom} onChange={ev=>setCustom(ev.target.value)}/><CButton type="submit" disabled={!custom.trim()}>Add custom</CButton></form></>}
      {!e.participants.length&&<Empty>No participants. Add crew or threats from this campaign.</Empty>}
      <div className="encounter-order">{e.participants.map((p,index)=>{const source=candidates.find(x=>key(x)===key(p));const isCurrent=e.phase==="active"&&p.id===e.activeId;return <div className={`encounter-participant ${isCurrent?"is-current":""} ${p.status==="out"?"is-out":""}`} key={p.id}>
        <div className="encounter-participant-head"><span className="encounter-order-index">{index+1}</span><div className="campaign-record-copy"><strong>{source?.name||p.name}</strong><small>{p.kind} · {source?.detail||(p.kind==="custom"?"Manual participant":"Source unavailable")}</small></div><CStatus value={isCurrent?"current":p.status}/></div>
        {e.phase!=="ended"&&<div className="campaign-row encounter-action-row"><CButton label={`Move ${p.name} up`} disabled={index===0} onClick={()=>change(e=>moveParticipant(e,p.id,-1))}>↑</CButton><CButton label={`Move ${p.name} down`} disabled={index===e.participants.length-1} onClick={()=>change(e=>moveParticipant(e,p.id,1))}>↓</CButton>{e.phase==="active"&&<CButton disabled={p.status==="out"||isCurrent} onClick={()=>patch({activeId:p.id})}>Set turn</CButton>}<CButton onClick={()=>toggle(p)}>{p.status==="ready"?"Mark out":"Restore"}</CButton>{source&&typeof source.combat==="number"&&<CButton onClick={()=>log({type:"StatRollMessage",props:rollStat({stat:{name:"combat",value:source.combat!},skill:null,rollMode:"normal"}),wardenOnly:true})}>Combat roll</CButton>}{source&&typeof source.instinct==="number"&&<CButton onClick={()=>log({type:"StatRollMessage",props:rollStat({stat:{name:"instinct",value:source.instinct!},skill:null,rollMode:"normal"}),wardenOnly:true})}>Instinct roll</CButton>}<CButton variant="danger" label={`Remove ${p.name}`} onClick={()=>change(e=>updateParticipants(e,e.participants.filter(x=>x.id!==p.id)))}>Remove</CButton></div>}
        <input aria-label={`Notes for ${p.name}`} placeholder="Participant notes" className="input" value={p.notes} onChange={ev=>{const notes=ev.target.value;change(e=>({...e,participants:replaceRecord(e.participants,p.id,x=>({...x,notes}))}));}}/>
      </div>;})}</div>
    </CampaignPanel><div className="campaign-footer-actions"><CButton variant="danger" disabled={e.phase==="active"} onClick={()=>confirmedDelete(e.title,()=>setGame(g=>updateCampaign(g,c=>({...c,encounters:c.encounters.filter(x=>x.id!==e.id)}))))}>Delete encounter</CButton></div></>:<CampaignPanel title="Encounter control"><Empty>Create an encounter and add participants to track rounds, turns and threats.</Empty></CampaignPanel>}
  </RecordBrowser></div>;
}
