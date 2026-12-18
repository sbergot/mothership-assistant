import { useState } from "react";
import type { RevealedElement } from "Rules/types";
import type { CampaignGroup } from "./types";
import { CampaignPanel, Empty } from "./CampaignUI";

const groups:CampaignGroup[]=["Briefing","Missions","World","Journal","Recaps"];
export function PlayerCampaign({elements,connected}:{elements:RevealedElement[];connected:boolean}) {
  const [filter,setFilter]=useState<"All"|CampaignGroup>("All"),[query,setQuery]=useState("");
  const campaign=elements.filter(e=>e.scope==="campaign"&&groups.includes(e.group as CampaignGroup));
  const shown=campaign.filter(e=>(filter==="All"||e.group===filter)&&`${e.name} ${e.description}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="campaign-workspace player-campaign">
    <header className="warden-page-header"><div><span className="warden-page-kicker">CREW INFORMATION</span><h1>Campaign briefing</h1></div><span className="warden-live-status"><span className={`connection-status-indicator ${connected?"is-ready":"is-waiting"}`}/>{connected?"Synced":"Offline"}</span></header>
    {!connected&&<p className="campaign-help">Connect to the Warden to receive updated campaign information. Any currently shown information is from the last connection in this workspace.</p>}
    <nav className="campaign-tabs" aria-label="Player campaign sections">{(["All",...groups] as const).map(g=><button key={g} aria-current={filter===g?"page":undefined} className={filter===g?"is-active":""} onClick={()=>setFilter(g)}>{g}{g!=="All"&&<span>{campaign.filter(e=>e.group===g).length}</span>}</button>)}</nav>
    <input type="search" aria-label="Search campaign briefing" placeholder="Search shared information..." className="input" value={query} onChange={e=>setQuery(e.target.value)}/>
    {shown.length?<div className="campaign-two-column">{shown.map((e,i)=><CampaignPanel title={e.name} key={`${e.group}-${e.name}-${i}`} action={<span className="campaign-count">{e.group}</span>}><p className="campaign-public-text">{e.description||"No details supplied."}</p></CampaignPanel>)}</div>:<CampaignPanel title="Shared information"><Empty>{campaign.length?"No matching published entries.":"No campaign information has been published by the Warden yet."}</Empty></CampaignPanel>}
  </div>;
}
