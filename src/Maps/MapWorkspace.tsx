import {mapSizes} from "./mapDimensions";
import {snapTokenPoint} from "./tokenFootprint";
import {canSignal,type MapSignal,type MapSignalRequest} from "./mapSignals";
import {useMapFullscreen} from "./MapFullscreen";
import {applyFog} from "./fogState";
import {confirmFogDisabled,confirmPublish,GridSettings,GridCalibrationControls,FogControls,LightingControls,useAdvancedMap,audienceOptions,gridResize} from "./MapAdvancedControls";
import {gridMetrics} from "./gridState";
import {editable} from "./studioState";
import { useState, useRef, useEffect } from "react";
import type { Character, Game } from "Rules/types";
import type { ReadWriteGame } from "DmSession/types";
import { normalizeCampaign, replaceRecord, updateCampaign } from "Campaign/campaignState";
import { CampaignPanel, CButton, CField, CSelect, Empty, confirmedDelete, statuses } from "Campaign/CampaignUI";
import { MapBoard, type MapTool } from "./MapBoard";
import { CAMPAIGN_IMAGE_LIMIT, newMap, newMarker, readMapImage, snapPoint, isVisible, type MapRecord, type Marker, type MapMove, type PublicMap, type Point } from "./mapState";
import "./maps.css";

function Toggle({label,checked,change,disabled=false}:{label:string;checked:boolean;change(v:boolean):void;disabled?:boolean}){
  return <label className="map-toggle"><input type="checkbox" checked={checked} onChange={e=>change(e.target.checked)} disabled={disabled}/>{label}</label>;
}
function ToolBar({tool,setTool,warden,fog}:{tool:MapTool;setTool(t:MapTool):void;warden:boolean;fog:boolean}){
  const tools: {id:MapTool;label:string}[]=[{id:"pan",label:"Pan"},{id:"select",label:"Select"},...(warden?[{id:"pin" as const,label:"Add pin"},{id:"token" as const,label:"Add token"},...(fog?[{id:"reveal" as const,label:"Reveal"},{id:"hide" as const,label:"Hide"}]:[])]:[]),{id:"measure",label:"Measure"}];
  return <div className="map-tools" aria-label="Map tools">{tools.map(t=><button type="button" key={t.id} aria-pressed={tool===t.id} className={tool===t.id?"is-active":""} onClick={()=>setTool(t.id)}>{t.label}</button>)}</div>;
}
export function WardenMaps({game,setGame,characters,onRoll,signal,onSignal}:{game:Game;setGame:ReadWriteGame["setGame"];characters:Character[];onRoll?:()=>void;signal?:MapSignal|null;onSignal?(request:MapSignalRequest):void}){
  const fullscreen=useMapFullscreen("warden",onRoll);
  const [newSize,setNewSize]=useState("12x8");
  const maps=normalizeCampaign(game.campaign).maps;
  const [id,setId]=useState(""),[draft,setDraft]=useState(""),[selected,setSelected]=useState(""),[tool,setTool]=useState<MapTool>("select");
  const [tab,setTab]=useState<"marker"|"settings"|"grid"|"fog"|"lighting">("settings"),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  const input=useRef<HTMLInputElement>(null);
  const map=maps.find(m=>m.id===id)??maps[0],marker=map?.markers.find(m=>m.id===selected);
  function edit(update:(m:MapRecord)=>MapRecord,mapId=map?.id){if(!mapId)return;setGame(g=>updateCampaign(g,c=>({...c,maps:replaceRecord(c.maps,mapId,update)})));}
  const advanced=useAdvancedMap(map,edit,setTool);
  function patch(changes:Partial<MapRecord>){edit(m=>({...m,...changes}));}
  function editMarker(changes:Partial<Marker>){edit(m=>editable(m.layers,"tokens")?({...m,markers:replaceRecord(m.markers,selected,t=>({...t,...changes}))}):m);}
  function selectMap(next:string){setId(next);setSelected("");setTool("select");setTab("settings");setError("");}
  function selectMarker(next:string){setSelected(next);if(next)setTab("marker");}
  function add(p:Point){if(!map||!editable(map.layers,"tokens"))return;const marker=newMarker(p,tool==="pin"?"pin":"crew");edit(m=>({...m,markers:[...m.markers,marker]}));selectMarker(marker.id);setTool("select");}
  async function upload(file:File){
    if(!map||!editable(map.layers,"background")||map.layers.fog.locked)return;const target=map.id;setBusy(true);setError("");
    try{
      const data=await readMapImage(file);
      if(maps.filter(m=>m.id!==target).reduce((sum,m)=>sum+m.image.length,0)+data.image.length>CAMPAIGN_IMAGE_LIMIT)throw new Error("Campaign map image storage limit reached. Remove an unused map image first.");
      edit(m=>editable(m.layers,"background")&&!m.layers.fog.locked?({...m,...data,revealed:[],fogState:null,calibration:null}):m,target);
    }catch(e){setError(e instanceof Error?e.message:"Unable to load image.");}finally{setBusy(false);if(input.current)input.current.value="";}
  }
  function changeGrid(key:"cols"|"rows",value:string){if(map?.layers.fog.locked)return;const n=Math.max(2,Math.min(40,Math.floor(Number(value)||2)));edit(m=>gridResize(m,{[key]:n,calibration:null}));}
  const move=(markerId:string,p:Point)=>edit(m=>editable(m.layers,"tokens")?({...m,markers:replaceRecord(m.markers,markerId,t=>t.style.locked?t:{...t,...snapTokenPoint(m,p,t.style)})}):m);
  return <div ref={fullscreen.ref} className={`map-workspace campaign-workspace${fullscreen.className}`}>{fullscreen.controls()}
    <header className="map-heading"><div><h1>Interactive maps</h1><p>Campaign maps, tactical movement and player visibility.</p></div><div className="map-fullscreen-heading-actions"><span className="campaign-count">{maps.length} {maps.length===1?"map":"maps"}</span>{fullscreen.button}</div></header>
    <div className="map-library-bar"><form onSubmit={e=>{e.preventDefault();if(!draft.trim())return;const m=newMap(draft.trim(),newSize);setGame(g=>updateCampaign(g,c=>({...c,maps:[...c.maps,m]})));selectMap(m.id);setDraft("");}}><input className="input" aria-label="New map name" placeholder="New map name" value={draft} maxLength={100} onChange={e=>setDraft(e.target.value)}/><select className="input map-create-size" aria-label="New map size" title="New map size in cells" value={newSize} onChange={e=>setNewSize(e.target.value)}>{mapSizes.map(p=><option key={p.value} value={p.value}>{p.label}</option>)}</select><CButton type="submit" variant="primary" disabled={!draft.trim()}>Create map</CButton></form>
      {maps.length>0&&<CSelect label="Map library" value={map?.id??""} options={maps.map(m=>({value:m.id,label:`${m.name||"Untitled"} · ${m.shared?"Shared":"Private"}`}))} onChange={selectMap}/>}</div>
    {!map?<CampaignPanel title="Map workspace"><Empty>Create a map to start with a blank grid or import a deck plan, location map or star chart.</Empty></CampaignPanel>:<>
      <div className="map-topline"><div><strong>{map.name||"Untitled"}</strong><span className={`map-visibility ${map.shared?"is-shared":""}`}>{map.shared?"Published":"Private"}</span></div><Toggle label="Publish map to players" checked={map.shared} change={shared=>{if(confirmPublish(map,shared))patch({shared});}}/></div>
      <div className="map-workbench">
        <div className="map-main"><ToolBar tool={tool} setTool={setTool} warden fog={map.fog}/><MapBoard key={map.id} immersive={fullscreen.active} cameraScope="warden" onGridSettings={()=>{setTab("grid");fullscreen.showInspector();}} signal={signal} onSignal={onSignal} onToolChange={setTool} onInspect={()=>{setTab("marker");fullscreen.showInspector();}} onRoll={onRoll} onToggleLock={id=>edit(m=>editable(m.layers,"tokens")?{...m,markers:replaceRecord(m.markers,id,t=>({...t,style:{...t.style,locked:!t.style.locked}}))}:m)} onToggleShare={id=>edit(m=>editable(m.layers,"tokens")?{...m,markers:replaceRecord(m.markers,id,t=>({...t,shared:!t.shared}))}:m)} {...advanced.board} map={map} tool={tool} selected={selected} warden onSelect={selectMarker} onPlace={add} onFog={cells=>advanced.fog({kind:"cells",cells},tool==="reveal")} onResizeMarker={(id,w,h)=>edit(m=>editable(m.layers,"tokens")?{...m,markers:replaceRecord(m.markers,id,t=>t.style.locked?t:{...t,style:{...t.style,widthCells:w,heightCells:h}})}:m)} canMove={t=>!!map&&editable(map.layers,"tokens")&&!t.style.locked} onMove={move}/>
          <p className="map-hint">{tool==="pan"?"Drag the board to pan.":tool==="select"?"Select or drag a marker.":tool==="pin"||tool==="token"?"Click or tap the map to place a marker.":tool==="measure"?"Select two points to measure distance in grid cells.":tool==="calibrate"?"Click the printed grid intersections.":tool==="placeLight"?"Click the map to place the light.":tool==="fogRect"?"Drag across the desired area.":tool==="fogPoly"?"Click each vertex and finish the polygon.":"Drag across cells to change visibility."} {map.fog&&" · Fog enabled"}</p>
          {map.layers.doors.visible&&map.elements.some(e=>e.kind==="door")&&<div className="map-marker-list"><strong>Door controls</strong><div>{map.elements.filter(e=>e.kind==="door"&&e.layer==="doors"&&!e.hidden).map((e,i)=><CButton key={e.id} disabled={!editable(map.layers,"doors")||e.locked||e.hidden} onClick={()=>edit(m=>editable(m.layers,"doors")?{...m,elements:replaceRecord(m.elements,e.id,d=>({...d,open:!d.open}))}:m)}>Door {i+1} · {e.open?"Close":"Open"}</CButton>)}</div></div>}<div className="map-marker-list"><strong>Map markers ({map.markers.length})</strong>{map.markers.length===0?<Empty>No markers placed yet.</Empty>:<div>{map.markers.map(m=><button key={m.id} type="button" className={selected===m.id?"is-selected":""} onClick={()=>selectMarker(m.id)}><span className={`map-dot marker-${m.kind}`}/>{m.label||"Unnamed"}<small>{m.shared&&isVisible(map,m,advanced.audience)?"Shared":"Hidden"}</small></button>)}</div>}</div>
        </div>
        <aside className="map-inspector">
          <div className="campaign-tabs"><button type="button" className={tab==="settings"?"is-active":""} onClick={()=>setTab("settings")}>Map settings</button><button type="button" className={tab==="marker"?"is-active":""} onClick={()=>setTab("marker")}>Marker</button><button type="button" className={tab==="grid"?"is-active":""} onClick={()=>setTab("grid")}>Grid</button><button type="button" className={tab==="fog"?"is-active":""} onClick={()=>setTab("fog")}>Exploration</button><button type="button" className={tab==="lighting"?"is-active":""} onClick={()=>setTab("lighting")}>Lighting</button></div>
          {tab==="settings"?<CampaignPanel title="Map settings">
            <CField label="Map name" value={map.name} onChange={name=>patch({name})}/>
            <CSelect label="Map type" value={map.kind} options={statuses("deck","tactical","location","system")} onChange={kind=>patch({kind:kind as MapRecord["kind"]})}/>
            <div className="map-image-actions"><label className="map-upload-label">Background image<input ref={input} aria-label="Map background image" type="file" accept="image/png,image/jpeg,image/webp" disabled={busy||!editable(map.layers,"background")||map.layers.fog.locked} onChange={e=>{const file=e.target.files?.[0];if(file)void upload(file);}}/></label><CButton disabled={busy||!map.image||!editable(map.layers,"background")||map.layers.fog.locked} onClick={()=>patch({image:"",revealed:[],fogState:null,calibration:null})}>Remove image</CButton></div>
            {busy&&<p role="status">Processing image…</p>}{error&&<p className="map-error" role="alert">{error}</p>}
            <div className="map-number-fields"><label>Columns<input className="input" type="number" aria-label="Grid columns" disabled={map.layers.fog.locked} min={2} max={40} value={map.cols} onChange={e=>changeGrid("cols",e.target.value)}/></label><label>Rows<input className="input" type="number" aria-label="Grid rows" disabled={map.layers.fog.locked} min={2} max={40} value={map.rows} onChange={e=>changeGrid("rows",e.target.value)}/></label></div>
            <Toggle label="Show grid" checked={map.grid&&map.gridMode!=="none"} change={grid=>patch({grid,gridMode:grid?(map.gridMode==="none"?"square":map.gridMode):"none"})}/><Toggle label="Snap markers to grid" checked={map.snap} change={snap=>patch({snap})}/>
            <Toggle label="Enable fog of war" disabled={!editable(map.layers,"fog")} checked={map.fog} change={fog=>{if(!confirmFogDisabled(map,fog))return;patch({fog});if(!fog&&(tool==="hide"||tool==="reveal"))setTool("select");}}/>
            {map.fog&&<div className="map-action-row"><CButton disabled={!editable(map.layers,"fog")} onClick={()=>edit(m=>applyFog(m,"",{kind:"all"},true))}>Reveal all</CButton><CButton disabled={!editable(map.layers,"fog")} onClick={()=>edit(m=>applyFog(m,"",{kind:"all"},false))}>Hide all</CButton></div>}
            <CField label="Player briefing" value={map.description} onChange={description=>patch({description})} multiline/>
            <CField label="Warden-only notes" value={map.notes} onChange={notes=>patch({notes})} multiline/>
            <CButton variant="danger" onClick={()=>confirmedDelete(map.name,()=>{setGame(g=>updateCampaign(g,c=>({...c,maps:c.maps.filter(m=>m.id!==map.id)})));selectMap("");})}>Delete map</CButton>
          </CampaignPanel>:tab==="grid"?<CampaignPanel title="Grid alignment">
            <GridSettings map={map} change={edit}/>
            <GridCalibrationControls map={map} change={edit} advanced={advanced} setTool={setTool}/></CampaignPanel>:tab==="fog"?<CampaignPanel title="Exploration & visibility"><FogControls map={map} change={edit} advanced={advanced} setTool={setTool} audiences={audienceOptions(game,characters,map)}/></CampaignPanel>:tab==="lighting"?<CampaignPanel title="Lighting"><LightingControls map={map} change={edit} advanced={advanced} setTool={setTool}/></CampaignPanel>:<CampaignPanel title="Marker details">{marker?<fieldset className="studio-fieldset" disabled={!editable(map.layers,"tokens")}><CField label="Marker name" value={marker.label} onChange={label=>editMarker({label})}/><CSelect label="Marker type" value={marker.kind} options={statuses("pin","crew","npc","hostile","object")} onChange={kind=>editMarker({kind:kind as Marker["kind"]})}/>
            <Toggle label="Share marker with players" checked={marker.shared} change={shared=>editMarker({shared})}/>
            {marker.kind==="crew"&&<><CSelect label="Linked character" value={marker.characterId} options={[{value:"",label:"Unassigned"},...characters.map(c=>({value:c.id,label:c.name||"Unnamed character"})),...(marker.characterId&&!characters.some(c=>c.id===marker.characterId)?[{value:marker.characterId,label:"Previously assigned character"}]:[])]} onChange={characterId=>editMarker({characterId,movable:false,label:characters.find(c=>c.id===characterId)?.name||marker.label})}/><Toggle label="Allow linked player to move" checked={marker.movable} disabled={!marker.characterId} change={movable=>editMarker({movable})}/></>}
            <div className="map-number-fields"><label>X (%)<input className="input" aria-label="Marker X percent" disabled={marker.style.locked} type="number" min={0} max={100} value={+(marker.x*100).toFixed(2)} onChange={e=>editMarker({x:Math.max(0,Math.min(100,Number(e.target.value)))/100})}/></label><label>Y (%)<input className="input" aria-label="Marker Y percent" disabled={marker.style.locked} type="number" min={0} max={100} value={+(marker.y*100).toFixed(2)} onChange={e=>editMarker({y:Math.max(0,Math.min(100,Number(e.target.value)))/100})}/></label></div>
            <CSelect label="Token footprint" value={marker.style.widthCells===marker.style.heightCells&&[.5,1,2,3,4].includes(marker.style.widthCells)?String(marker.style.widthCells):"custom"} options={[{value:"custom",label:"Custom footprint"},...[.5,1,2,3,4].map(n=>({value:String(n),label:n+" × "+n+" cells"}))]} onChange={v=>{if(v!=="custom"&&!marker.style.locked)editMarker({style:{...marker.style,widthCells:Number(v),heightCells:Number(v)}});}}/><div className="map-number-fields">{(["widthCells","heightCells"] as const).map((k,i)=><label key={k}>{i?"Height (cells)":"Width (cells)"}<input className="input" type="number" aria-label={i?"Height (cells)":"Width (cells)"} min=".5" max="8" step=".5" disabled={marker.style.locked} value={marker.style[k]} onChange={e=>editMarker({style:{...marker.style,[k]:Math.max(.5,Math.min(8,Number(e.target.value)||.5))}})}/></label>)}</div><CField label="Player details" value={marker.details} onChange={details=>editMarker({details})} multiline/><CField label="Private marker notes" value={marker.notes} onChange={notes=>editMarker({notes})} multiline/>
            <CButton variant="danger" onClick={()=>confirmedDelete(marker.label,()=>{edit(m=>editable(m.layers,"tokens")?({...m,markers:m.markers.filter(t=>t.id!==marker.id)}):m);setSelected("");})}>Delete marker</CButton></fieldset>:<Empty>Select a marker or place a new pin or token.</Empty>}</CampaignPanel>}
        </aside>
      </div>
    </>}
  </div>
}
export function PlayerMaps({maps,connected,characterId,move,onRoll,signal,onSignal}:{maps:PublicMap[];connected:boolean;characterId:string;move:(request:MapMove)=>void;onRoll?:()=>void;signal?:MapSignal|null;onSignal?(request:MapSignalRequest):void}){
  const fullscreen=useMapFullscreen("player:"+characterId,onRoll);
  const [id,setId]=useState(""),[selected,setSelected]=useState(""),[tool,setTool]=useState<MapTool>("select"),[notice,setNotice]=useState("");
  const map=maps.find(m=>m.id===id)??maps[0],marker=map?.markers.find(m=>m.id===selected);
  useEffect(()=>{if(signal?.focus&&Date.now()-signal.receivedAt<4000&&canSignal(maps.find(m=>m.id===signal.mapId),signal)){setId(signal.mapId);setSelected("");}},[signal?.id]);
  function tryMove(markerId:string,p:Point){
    if(!map||!connected)return;
    const m=map.markers.find(m=>m.id===markerId);if(!m)return;const dest=snapTokenPoint(map,p,m.style);
    if(!isVisible(map,dest)){setNotice("That destination is still under fog of war.");return;}
    setNotice("");move({mapId:map.id,markerId,...dest});
  }
  return <div ref={fullscreen.ref} className={`map-workspace campaign-workspace${fullscreen.className}`}>{fullscreen.controls()}<header className="map-heading"><div><h1>Interactive maps</h1><p>{connected?"Live maps published by your Warden.":"Connect to your Warden to receive live maps."}</p></div><div className="map-fullscreen-heading-actions"><span className="campaign-count">{maps.length} {maps.length===1?"map":"maps"}</span>{fullscreen.button}</div></header>
    {!map?<CampaignPanel title="Published maps"><Empty>{connected?"Your Warden has not published a map yet.":"No live maps available while offline."}</Empty></CampaignPanel>:<><div className="map-library-bar"><CSelect label="Published maps" value={map.id} options={maps.map(m=>({value:m.id,label:m.name}))} onChange={id=>{setId(id);setSelected("");}}/></div><div className="map-topline"><strong>{map.name}</strong><span className="map-visibility is-shared">{connected?"Live":"Disconnected"}</span></div>
    <div className="map-workbench"><div className="map-main"><ToolBar tool={tool} setTool={setTool} warden={false} fog={map.fog}/><MapBoard key={map.id} immersive={fullscreen.active} cameraScope={"player:"+characterId} signal={signal} onSignal={connected?onSignal:undefined} onToolChange={setTool} onInspect={fullscreen.showInspector} onRoll={onRoll} map={map} selected={selected} tool={tool} warden={false} onSelect={setSelected} canMove={m=>connected&&m.movable&&m.kind==="crew"&&m.characterId===characterId} onMove={tryMove}/><p className="map-hint">Pan, zoom or measure. Drag your own token if the Warden has allowed movement.</p>{notice&&<p className="map-move-notice" role="status">{notice}</p>}</div>
    {fullscreen.active&&<div className="map-marker-list player-map-objects"><strong>Visible markers ({map.markers.length})</strong>{map.markers.length?<div>{map.markers.map(m=><button type="button" className={selected===m.id?"is-selected":""} key={m.id} onClick={()=>setSelected(m.id)}>{m.label||"Unnamed"}</button>)}</div>:<Empty>No visible markers.</Empty>}</div>}<aside className="map-inspector"><CampaignPanel title="Map briefing"><p className="map-description">{map.description||"No briefing provided."}</p></CampaignPanel><CampaignPanel title="Visible markers">{map.markers.length?map.markers.map(m=><CButton key={m.id} onClick={()=>setSelected(m.id)}>{m.label||"Unnamed"}</CButton>):<Empty>No visible markers.</Empty>}{marker&&<div className="map-marker-details"><strong>{marker.label}</strong><p>{marker.details||"No details provided."}</p>{connected&&marker.movable&&marker.characterId===characterId&&marker.kind==="crew"&&<div className="map-action-row">{[{label:"←",dx:-1,dy:0},{label:"↑",dx:0,dy:-1},{label:"↓",dx:0,dy:1},{label:"→",dx:1,dy:0}].map(d=><CButton key={d.label} label={`Move token ${d.label}`} onClick={()=>tryMove(marker.id,{x:Math.max(0,Math.min(1,marker.x+d.dx*gridMetrics(map).stepX)),y:Math.max(0,Math.min(1,marker.y+d.dy*gridMetrics(map).stepY))})}>{d.label}</CButton>)}</div>}</div>}</CampaignPanel></aside></div></>}
  </div>
}
