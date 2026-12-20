import {TacticalSettingsPanel} from "./TacticalControls";
import {MAX_GRID_CELLS,blankDimensions,mapSizes,presetDimensions} from "./mapDimensions";
import {useEffect,useState} from "react";
import type {Character,Game} from "Rules/types";
import {CButton,CField,CSelect} from "Campaign/CampaignUI";
import type {MapRecord,Point} from "./mapState";
import {applyFog,ensureFog,fogProfile,hideLayerFor,resetAudience,tokenRegion,roomRegion,FOG_SIZE,maskRuns,type FogRegion} from "./fogState";
import {calibrateGrid,gridMetrics,normalizeCalibration,type GridCalibration} from "./gridState";
import {editable,layerKeys,layerNames,type LayerKey} from "./studioState";
import {newLight,type Light,type LightKind} from "./lightingState";
import type {MapTool} from "./MapBoard";
import "./advanced.css";

type Change=(update:(m:MapRecord)=>MapRecord)=>void;
function NumberField({label,value,min,max,step=1,change}:{label:string;value:number;min:number;max:number;step?:number;change(n:number):void}){
 return <label className="advanced-number">{label}<input className="input" type="number" aria-label={label} min={min} max={max} step={step} value={+value.toFixed(3)} onChange={e=>{if(e.target.value!=="")change(Math.max(min,Math.min(max,Number(e.target.value)||min)));}}/></label>;
}
function Check({label,checked,change}:{label:string;checked:boolean;change(v:boolean):void}){return <label className="map-toggle"><input type="checkbox" checked={checked} onChange={e=>change(e.target.checked)}/>{label}</label>}
function Slider({label,value,change}:{label:string;value:number;change(v:number):void}){return <label className="advanced-slider">{label}<span>{Math.round(value*100)}%</span><input aria-label={label} type="range" min="0" max="100" value={Math.round(value*100)} onChange={e=>change(Number(e.target.value)/100)}/></label>}
export function confirmFogDisabled(map:MapRecord,enabled:boolean){
 return enabled||!map.shared||!map.fog||window.confirm("Disable fog on this published map? All shared background pixels and objects outside hidden layers will be delivered to players. Previously sent information cannot be recalled.");
}
export function confirmPublish(map:MapRecord,shared:boolean){
 return !shared||map.fog||!map.image||window.confirm("Publish without fog? Players will receive the entire visible background image. Enable fog first to keep unexplored map areas private.");
}
export function gridResize(m:MapRecord,patch:Partial<MapRecord>):MapRecord{
 // Grid is presentation/measurement; existing visibility is in map coordinates.
 return {...m,...patch,fogState:m.fogState??(m.revealed.length?ensureFog(m):null),revealed:[]};
}
export function useAdvancedMap(map:MapRecord|undefined,change:Change,setTool:(tool:MapTool)=>void){
 const [audience,setAudience]=useState(""),[action,setAction]=useState<"reveal"|"hide">("reveal"),[span,setSpan]=useState({columns:1,rows:1}),[error,setError]=useState(""),[lightKind,setLightKind]=useState<LightKind>("point"),[lightId,setLightId]=useState("");
 useEffect(()=>{setAudience("");setAction("reveal");setError("");setLightId("");},[map?.id]);
 const fog=(region:FogRegion,reveal:boolean)=>change(m=>applyFog(m,audience,region,reveal));
 const calibration=(a:Point,b:Point)=>{
  const aligned=calibrateGrid(a,b,span.columns,span.rows);
  if(!aligned){setError("Choose two intersections separated on both axes. Minimum spacing: 0.5% of the map.");return;}
  change(m=>gridResize(m,{calibration:aligned,grid:true,gridMode:"square"}));setError("");setTool("grid");
 };
 const placeLight=(p:Point)=>{const l=newLight(p,lightKind);change(m=>editable(m.layers,"lighting")&&m.lighting.sources.length<80?{...m,lighting:{...m.lighting,sources:[...m.lighting.sources,l]}}:m);setLightId(l.id);setTool("select");};
 return {audience,setAudience,action,setAction,span,setSpan,error,setError,lightKind,setLightKind,lightId,setLightId,fog,calibration,placeLight,
  board:{calibrationSpan:span,calibrationError:error,fogAudience:audience,onCalibration:calibration,onFogRegion:(r:FogRegion)=>fog(r,action==="reveal"),onLightPlace:placeLight}};
}
type Advanced=ReturnType<typeof useAdvancedMap>;
export function audienceOptions(game:Game,characters:Character[],map:MapRecord){
 const ids=new Map<string,string>();
 for(const p of game.session?.players??[])ids.set(p.characterId,p.name||p.characterId);
 for(const c of characters)ids.set(c.id,c.name||c.id);
 for(const m of map.markers)if(m.characterId&&!ids.has(m.characterId))ids.set(m.characterId,m.label||m.characterId);
 for(const p of map.fogState?.players??[])if(!ids.has(p.characterId))ids.set(p.characterId,"Previously assigned character");
 return [{value:"",label:"Everyone / default crew"},...Array.from(ids,([value,label])=>({value,label}))];
}
export function GridSettings({map,change}:{map:MapRecord;change:Change}){
 const patch=(v:Partial<MapRecord>)=>change(m=>({...m,...v}));
 const setDimensions=(cols:number,rows:number)=>change(m=>gridResize(m,{...(m.image?{cols,rows}:blankDimensions(cols,rows)),calibration:null}));
 return <section className="advanced-section"><CSelect label="Grid type" value={map.gridMode} options={[{value:"square",label:"Square"},{value:"hex",label:"Hexagonal (staggered rows)"},{value:"none",label:"Gridless"}]} onChange={v=>patch({gridMode:v as MapRecord["gridMode"],grid:v!=="none"})}/>
  <CSelect label="Map size preset" value={mapSizes.find(p=>p.cols===map.cols&&p.rows===map.rows)?.value??"custom"} options={[{value:"custom",label:"Custom size"},...mapSizes.map(p=>({value:p.value,label:p.label+" cells"}))]} onChange={v=>{if(v!=="custom"){const d=presetDimensions(v);setDimensions(d.cols,d.rows);}}}/>
  <div className="map-number-fields"><NumberField label="Grid columns" value={map.cols} min={2} max={MAX_GRID_CELLS} change={cols=>setDimensions(Math.floor(cols),map.rows)}/><NumberField label="Grid rows" value={map.rows} min={2} max={MAX_GRID_CELLS} change={rows=>setDimensions(map.cols,Math.floor(rows))}/></div>
  <p className="map-hint">{map.width} × {map.height} canvas pixels. Choose your map size before drawing; resizing retains normalized object positions, changing their size in grid cells. Imported images keep their native aspect ratio.</p>
  <Check label="Grid snapping" checked={map.snap} change={snap=>patch({snap})}/><label className="studio-color-row">Grid color <input type="color" aria-label="Grid color" value={map.gridColor} onChange={e=>patch({gridColor:e.target.value})}/></label>
  <Slider label="Grid opacity" value={map.gridOpacity} change={gridOpacity=>patch({gridOpacity})}/><div className="map-number-fields"><NumberField label="Units per cell" value={map.scale} min={.01} max={100000} step={.1} change={scale=>patch({scale})}/><CField label="Measurement unit" value={map.unit} onChange={unit=>patch({unit})}/></div>
 </section>;
}
export function GridCalibrationControls({map,change,advanced,setTool}:{map:MapRecord;change:Change;advanced:Advanced;setTool:(t:MapTool)=>void}){
 const [nudge,setNudge]=useState(1);
 const g=gridMetrics(map),update=(patch:Partial<GridCalibration>)=>change(m=>gridResize(m,{calibration:normalizeCalibration({...gridMetrics(m),...patch})}));
 return <section className="advanced-section"><h3>Align to imported map</h3><p className="map-hint">{map.width} × {map.height} px · {map.calibration?"Custom alignment":"Fit to map bounds"}. Zoom in for precise placement.</p>
  <div className="map-number-fields"><NumberField label="Cell width (px)" value={g.stepX*map.width} min={map.width*.005} max={map.width} step={.25} change={v=>update({stepX:v/map.width})}/><NumberField label="Cell height (px)" value={g.stepY*map.height} min={map.height*.005} max={map.height} step={.25} change={v=>update({stepY:v/map.height})}/><NumberField label="Origin X (px)" value={g.offsetX*map.width} min={-map.width} max={map.width} step={.25} change={v=>update({offsetX:v/map.width})}/><NumberField label="Origin Y (px)" value={g.offsetY*map.height} min={-map.height} max={map.height} step={.25} change={v=>update({offsetY:v/map.height})}/></div>
  <div className="map-number-fields"><NumberField label="Nudge step (px)" value={nudge} min={.25} max={64} step={.25} change={setNudge}/><CButton onClick={()=>{const px=g.stepX*map.width;update({stepY:px/map.height});}}>Square pixel cells</CButton></div>
  <div className="advanced-nudges">{[{label:"←",dx:-1,dy:0},{label:"↑",dx:0,dy:-1},{label:"↓",dx:0,dy:1},{label:"→",dx:1,dy:0}].map(d=><CButton key={d.label} label={`Nudge grid ${d.label} by chosen step`} onClick={()=>update({offsetX:g.offsetX+d.dx*nudge/map.width,offsetY:g.offsetY+d.dy*nudge/map.height})}>{d.label}</CButton>)}<CButton onClick={()=>change(m=>gridResize(m,{calibration:null}))}>Fit to bounds</CButton></div>
  <h3>Two-point calibration</h3><p className="map-hint">Count the columns and rows between two diagonal printed grid intersections. Enter those counts, then click both intersections on the canvas. A cyan grid previews alignment before the second click. Square grids only; hex grids use manual spacing and offset above.</p>
  <div className="map-number-fields"><NumberField label="Cells across" value={advanced.span.columns} min={1} max={100} change={columns=>advanced.setSpan(v=>({...v,columns:Math.floor(columns)}))}/><NumberField label="Cells down" value={advanced.span.rows} min={1} max={100} change={rows=>advanced.setSpan(v=>({...v,rows:Math.floor(rows)}))}/></div>
  <CButton variant="primary" onClick={()=>{advanced.setError("");setTool("calibrate");}}>Pick two intersections</CButton>{advanced.error&&<p role="alert" className="map-error">{advanced.error}</p>}
 </section>;
}
export function FogControls({map,change,advanced,setTool,audiences}:{map:MapRecord;change:Change;advanced:Advanced;setTool:(t:MapTool)=>void;audiences:{value:string;label:string}[]}){
 const [room,setRoom]=useState(""),[token,setToken]=useState(""),[radius,setRadius]=useState(3),[layer,setLayer]=useState<LayerKey>("objects");
 const p=fogProfile(map,advanced.audience),rooms=map.elements.filter(e=>e.kind==="room"||e.kind==="polygon"),target=map.markers.find(m=>m.id===token),selectedRoom=rooms.find(r=>r.id===room);
 const percent=(mask:string)=>Math.round(maskRuns(mask,true).reduce((n,r)=>n+r.length,0)/FOG_SIZE**2*100);
 const begin=(tool:MapTool,action:"reveal"|"hide")=>{advanced.setAction(action);if(!map.fog)change(m=>({...m,fog:true}));setTool(tool);};
 const apply=(region:FogRegion)=>{if(!map.fog)change(m=>({...m,fog:true}));advanced.fog(region,advanced.action==="reveal");};
 return <section className="advanced-section"><TacticalSettingsPanel map={map} change={change}/><CSelect label="Fog audience" value={advanced.audience} options={audiences} onChange={advanced.setAudience}/><p className="map-hint">Everyone edits the default and all existing player layouts. Individual edits create a separate visibility profile. Player preview uses this audience.</p>
  <div className="advanced-stats"><span><strong>{percent(p.visible)}%</strong> Visible</span><span><strong>{percent(p.explored)}%</strong> Explored</span></div>
  {map.fogState&&map.fogState.players.length>=40&&advanced.audience&&!map.fogState.players.some(p=>p.characterId===advanced.audience)&&<p role="alert" className="map-error">This map has 40 individual profiles. Reset an unused profile before creating another.</p>}
  <fieldset className="studio-fieldset" disabled={!editable(map.layers,"fog")||!!(map.fogState&&map.fogState.players.length>=40&&advanced.audience&&!map.fogState.players.some(p=>p.characterId===advanced.audience))}>
  <Check label="Enable fog of war" checked={map.fog} change={fog=>{if(confirmFogDisabled(map,fog))change(m=>({...m,fog}));}}/>
  <div className="advanced-button-grid"><CButton variant={advanced.action==="reveal"?"primary":"normal"} onClick={()=>advanced.setAction("reveal")}>Reveal mode</CButton><CButton variant={advanced.action==="hide"?"primary":"normal"} onClick={()=>advanced.setAction("hide")}>Conceal mode</CButton><CButton onClick={()=>begin("fogRect",advanced.action)}>Rectangle</CButton><CButton onClick={()=>begin("fogPoly",advanced.action)}>Polygon area</CButton><CButton onClick={()=>begin("reveal","reveal")}>Reveal brush</CButton><CButton onClick={()=>begin("hide","hide")}>Conceal brush</CButton></div>
  <p className="map-hint">Drag a rectangle, or click polygon vertices and finish on the board. Previously explored areas remain remembered without sending concealed artwork.</p>
  <div className="advanced-button-grid"><CButton onClick={()=>{if(!map.fog)change(m=>({...m,fog:true}));advanced.fog({kind:"all"},true);}}>Reveal audience</CButton><CButton onClick={()=>{if(!map.fog)change(m=>({...m,fog:true}));advanced.fog({kind:"all"},false);}}>Conceal audience</CButton></div>
  <h3>Reveal by room</h3><p className="map-hint">Includes the room border at fog-tile precision.</p><CSelect label="Room region" value={room} options={[{value:"",label:"Choose a drawn room"},...rooms.map((r,i)=>({value:r.id,label:`${r.kind==="polygon"?"Polygon room":"Room"} ${i+1}`}))]} onChange={setRoom}/><CButton disabled={!selectedRoom} onClick={()=>selectedRoom&&apply(roomRegion(selectedRoom))}>{advanced.action==="reveal"?"Reveal":"Conceal"} room</CButton>
  <h3>Token exploration</h3><CSelect label="Exploration token" value={token} options={[{value:"",label:"Choose a token"},...map.markers.map(t=>({value:t.id,label:t.label}))]} onChange={setToken}/><NumberField label="Vision radius (cells)" value={radius} min={.25} max={40} step={.25} change={setRadius}/><CButton disabled={!target} onClick={()=>target&&apply(tokenRegion(map,target,radius))}>{advanced.action==="reveal"?"Reveal":"Conceal"} around token</CButton>
  <h3>Audience layer visibility</h3><CSelect label="Visibility layer" value={layer} options={layerKeys.filter(k=>k!=="fog"&&k!=="notes").map(k=>({value:k,label:layerNames[k]}))} onChange={v=>setLayer(v as LayerKey)}/><Check label="Conceal layer from audience" checked={p.hiddenLayers.includes(layer)} change={hidden=>change(m=>hideLayerFor(m,advanced.audience,layer,hidden))}/><p className="map-hint">Hidden layers and their assets are removed from recipient data. GM annotations are always private.</p>
  {advanced.audience&&<CButton onClick={()=>change(m=>resetAudience(m,advanced.audience))}>Reset to default crew visibility</CButton>}
  </fieldset>
 </section>;
}
export function LightingControls({map,change,advanced,setTool}:{map:MapRecord;change:Change;advanced:Advanced;setTool:(t:MapTool)=>void}){
 const source=map.lighting.sources.find(l=>l.id===advanced.lightId);
 const patch=(v:Partial<Light>)=>change(m=>editable(m.layers,"lighting")?{...m,lighting:{...m.lighting,sources:m.lighting.sources.map(l=>l.id===source?.id?{...l,...v}:l)}}:m);
 const ambient=(n:number)=>change(m=>editable(m.layers,"lighting")?{...m,lighting:{...m.lighting,ambient:n}}:m);
 const names:Record<LightKind,string>={point:"Point light",flashlight:"Flashlight",emergency:"Emergency light",darkness:"Darkness zone"};
 return <fieldset className="studio-fieldset advanced-section" disabled={!editable(map.layers,"lighting")}><Slider label="Ambient light" value={map.lighting.ambient} change={ambient}/><div className="advanced-button-grid"><CButton onClick={()=>ambient(1)}>Normal light</CButton><CButton onClick={()=>ambient(.18)}>Emergency ambience</CButton><CButton onClick={()=>ambient(.45)}>Dim corridors</CButton><CButton onClick={()=>ambient(0)}>Blackout</CButton></div>
  <CSelect label="New light type" value={advanced.lightKind} options={Object.entries(names).map(([value,label])=>({value,label}))} onChange={v=>advanced.setLightKind(v as LightKind)}/><CButton variant="primary" disabled={map.lighting.sources.length>=80} onClick={()=>setTool("placeLight")}>Place light on map</CButton><p className="map-hint">Select a type, then click the canvas. Flashlights can follow tokens. Lighting does not automatically reveal fog or cast wall shadows.</p>
  <CSelect label="Light source" value={advanced.lightId} options={[{value:"",label:"Select a light"},...map.lighting.sources.map(l=>({value:l.id,label:l.name||names[l.kind]}))]} onChange={advanced.setLightId}/>
  {source&&<><CField label="Light name" value={source.name} onChange={name=>patch({name})}/><Check label="Light enabled" checked={source.enabled} change={enabled=>patch({enabled})}/><Check label="Share light with players" checked={source.shared} change={shared=>patch({shared})}/>
  <CSelect label="Light type" value={source.kind} options={Object.entries(names).map(([value,label])=>({value,label}))} onChange={kind=>patch({kind:kind as LightKind})}/>
  <label className="studio-color-row">Light color <input type="color" aria-label="Light color" value={source.color} onChange={e=>patch({color:e.target.value})}/></label>
  <NumberField label="Light radius (cells)" value={source.radius} min={.25} max={40} step={.25} change={radius=>patch({radius})}/><Slider label="Light intensity" value={source.intensity} change={intensity=>patch({intensity})}/>
  {source.kind==="flashlight"&&<div className="map-number-fields"><NumberField label="Direction (°)" value={source.direction} min={-360} max={360} change={direction=>patch({direction})}/><NumberField label="Cone angle (°)" value={source.cone} min={10} max={180} change={cone=>patch({cone})}/></div>}
  <CSelect label="Follow token" value={source.markerId} options={[{value:"",label:"Fixed location"},...map.markers.map(m=>({value:m.id,label:m.label}))]} onChange={markerId=>patch({markerId})}/>
  {!source.markerId&&<div className="map-number-fields"><NumberField label="Light X (%)" value={100*source.x} min={0} max={100} step={.25} change={x=>patch({x:x/100})}/><NumberField label="Light Y (%)" value={100*source.y} min={0} max={100} step={.25} change={y=>patch({y:y/100})}/></div>}
  <CButton variant="danger" onClick={()=>{change(m=>editable(m.layers,"lighting")?{...m,lighting:{...m.lighting,sources:m.lighting.sources.filter(l=>l.id!==source.id)}}:m);advanced.setLightId("");}}>Delete light</CButton></>}
 </fieldset>;
}
