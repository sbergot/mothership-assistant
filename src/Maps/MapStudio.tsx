import {makeProp,propImageBytes,drawingBytes,PROP_IMAGE_BUDGET} from "./propState";
import "./workspace064.css";
import {useInspectorWidth,InspectorWidthControls} from "./InspectorWidth";
import {TokenArtworkDialog} from "./TokenArtworkDialog";
import {artworkError,setTokenArtwork,TOKEN_ART_BUDGET,type TokenArtwork} from "./tokenArtwork";
import {MapJournalPanel,takeMapJump} from "Journal/MapJournalPanel";
import {campaignRefs,activeNotes} from "Journal/knowledge";
import {MapLinks,MarkerLinks,JournalRead} from "./TacticalControls";
import {hierarchyLabel,moveWardenToken,revealAroundToken,toggleTokenLight} from "./tacticalState";
import {mapSizes} from "./mapDimensions";
import {roomTypes,defaultRoomOptions,planRoom,commitModule,positionModule,joinRoom,type SmartRoomOptions,type RoomPlan,type RoomType,type Side} from "./smartRooms";
import {weldWall,propagateJoints,insertDoor,splitWallSegment} from "./structure";
import {createHistoryEntry,pushHistory,applyHistory,emptyHistory,type MapHistory} from "./studioHistory";
import {MapGeometry} from "./MapGeometry";
import {defaultLayers} from "./studioState";
import {tokenFootprint} from "./tokenFootprint";
import "./studio054.css";
import {normalizeElements} from "./studioState";
import {bounds,copyObjects,moveGroup,transformObjects,alignObjects} from "./studioEditing";
import {uuidv4} from "Services/storageServices";
import {snapTokenPoint} from "./tokenFootprint";
import type {MapSignal,MapSignalRequest} from "./mapSignals";
import {useMapFullscreen} from "./MapFullscreen";
import {applyFog} from "./fogState";
import {confirmFogDisabled,confirmPublish,GridSettings,GridCalibrationControls,FogControls,LightingControls,useAdvancedMap,audienceOptions,gridResize} from "./MapAdvancedControls";
import {SessionPanelContext} from "UI/sessionPanelContext";
import {useContext,useEffect,useRef,useState} from "react";
import type {Character,Game} from "Rules/types";
import type {ReadWriteGame} from "DmSession/types";
import {normalizeCampaign,replaceRecord,updateCampaign} from "Campaign/campaignState";
import {CampaignPanel,CButton,CField,CSelect,Empty,confirmedDelete,statuses} from "Campaign/CampaignUI";
import {MapBoard,type MapTool} from "./MapBoard";
import {CAMPAIGN_IMAGE_LIMIT,newMap,newMarker,snapPoint,projectMaps,normalizeMaps,type MapRecord,type Marker,type Point} from "./mapState";
import {editable,layerKeys,layerNames,toolLayer,stamps,normalizeTokenStyle,type LayerKey,type MapElement,type ElementKind} from "./studioState";
import {AssetPanel,type AssetEntity} from "./AssetPanel";
import {TokenInspector} from "./TokenInspector";
import {listAssets,type Asset} from "./assetStore";
import "./maps.css";
import "./studio.css";

const tools:{id:MapTool;label:string;glyph:string}[]=[
 {id:"select",label:"Select",glyph:"↖"},{id:"pan",label:"Pan",glyph:"✥"},{id:"draw",label:"Draw",glyph:"✎"},{id:"wall",label:"Wall",glyph:"╱"},{id:"room",label:"Room",glyph:"▭"},{id:"smartRoom",label:"Smart room",glyph:"▧"},{id:"polygon",label:"Polygon",glyph:"⬠"},{id:"door",label:"Door",glyph:"◧"},{id:"grid",label:"Grid",glyph:"▦"},{id:"measure",label:"Measure",glyph:"↔"},{id:"text",label:"Text",glyph:"T"},{id:"paint",label:"Paint",glyph:"▨"},{id:"erase",label:"Eraser",glyph:"⌫"},{id:"reveal",label:"Reveal",glyph:"☼"},{id:"hide",label:"Hide fog",glyph:"◩"},{id:"stamp",label:"Stamp",glyph:"▣"},{id:"light",label:"Light",glyph:"✳"},{id:"pin",label:"Pin",glyph:"◆"},{id:"token",label:"Token",glyph:"●"}
];
const iconPaths:Record<string,string>={select:"M4 3l15 10-7 1-3 7z",pan:"M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3M19 9l3 3-3 3M9 19l3 3 3-3",draw:"M4 20l4-1 12-12-3-3L5 16zM14 7l3 3",wall:"M3 19L21 5M3 15L17 4M7 20L21 9",room:"M3 4h18v16H3z",smartRoom:"M3 3h18v18H3zM3 9h8v12M11 13h10M15 5h4",polygon:"M12 3l9 7-4 11H7L3 10z",door:"M5 21V3h14v18M6 4l10 3v14l-10-2zM13 13h1",grid:"M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18",measure:"M3 12l18 0M3 8v8M21 8v8M8 10v4M12 10v4M16 10v4",text:"M4 4h16M12 4v16M7 20h10",paint:"M5 20h14M4 13l9-10 8 8-9 10zM5 13h15",erase:"M3 14l10-10 8 8-8 8H8zM9 8l8 8",reveal:"M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8",hide:"M3 3l18 18M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z",stamp:"M4 12h16v8H4zM8 12V8a4 4 0 1 1 8 0v4",light:"M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10",pin:"M12 3l8 9-8 9-8-9z",token:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18"};
function ToolGlyph({id}:{id:string}){return <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={iconPaths[id]}/></svg>;}
type Tab="layers"|"properties"|"assets"|"fog"|"lighting"|"grid"|"build";
export function MapStudio({game,setGame,characters,onRoll,signal,onSignal}:{game:Game;setGame:ReadWriteGame["setGame"];characters:Character[];onRoll?:()=>void;signal?:MapSignal|null;onSignal?(request:MapSignalRequest):void}){
 const fullscreen=useMapFullscreen("studio",onRoll);
 const inspectorWidth=useInspectorWidth();
 const [creatingMap,setCreatingMap]=useState(false);
 const [journalId,setJournalId]=useState(""),[journalOpen,setJournalOpen]=useState(false);
 const [newSize,setNewSize]=useState("12x8");
 const campaign=normalizeCampaign(game.campaign),maps=campaign.maps;
 const chat=useContext(SessionPanelContext);
 const [mapId,setMapId]=useState(""),[draft,setDraft]=useState(""),[tool,setTool]=useState<MapTool>("select"),[layer,setLayer]=useState<LayerKey>("terrain"),[tab,setTab]=useState<Tab>("layers");
 const [selected,setSelected]=useState(""),[selectedElement,setSelectedElement]=useState(""),[color,setColor]=useState("#a4b0ae"),[size,setSize]=useState(7),[label,setLabel]=useState("Room"),[stamp,setStamp]=useState("Crate");
 const [presets,setPresets]=useState<{name:string;elements:MapElement[]}[]>(()=>{try{const raw=JSON.parse(localStorage.getItem("mothership.studio.presets.v1")||"[]");return Array.isArray(raw)?raw.slice(0,20).flatMap(p=>typeof p?.name==="string"?[{name:p.name.slice(0,60),elements:normalizeElements(p.elements).slice(0,100)}]:[]):[];}catch{return [];}});
 const [presetName,setPresetName]=useState(""),[presetId,setPresetId]=useState("0");
 const [roomOptions,setRoomOptions]=useState<SmartRoomOptions>(defaultRoomOptions),[autoSelect,setAutoSelect]=useState(true),[connectWalls,setConnectWalls]=useState(true),[anchoredDoor,setAnchoredDoor]=useState(true),[moduleSelection,setModuleSelection]=useState(false);
 const [moduleRotation,setModuleRotation]=useState(0),[repeatModule,setRepeatModule]=useState(false),[moduleSource,setModuleSource]=useState<MapElement[]>([]);
 const [stampW,setStampW]=useState(1),[stampH,setStampH]=useState(1),[stampRotation,setStampRotation]=useState(0);
 const [assetMode,setAssetMode]=useState<"token"|"prop">("token");
 const [assetId,setAssetId]=useState(""),[assetW,setAssetW]=useState(1),[assetH,setAssetH]=useState(1),[assetRotation,setAssetRotation]=useState(0),[repeatAsset,setRepeatAsset]=useState(false);
 const [multi,setMulti]=useState<string[]>([]),[query,setQuery]=useState(""),[clip,setClip]=useState<MapElement[]>([]);
 const [assets,setAssets]=useState<Asset[]>([]),[notice,setNotice]=useState(""),[preview,setPreview]=useState(false),[previewMap,setPreviewMap]=useState<import("./mapState").PublicMap|null>(null);
 const [artTarget,setArtTarget]=useState<{mapId:string;markerId:string}|null>(null);
 const [histories,setHistories]=useState<Record<string,MapHistory>>({});
 const map=maps.find(m=>m.id===mapId)??maps[0],marker=map?.markers.find(m=>m.id===selected),element=map?.elements.find(e=>e.id===selectedElement);
 const artMarker=artTarget?.mapId===map?.id&&!preview?map?.markers.find(t=>t.id===artTarget.markerId):undefined;
 const historyState=histories[map?.id??""]??emptyHistory(),undo=historyState.past,redo=historyState.future;
 const advanced=useAdvancedMap(map,change,setTool);
 const current=useRef(map);current.current=map;
 const entities:AssetEntity[]=[...characters.map(c=>({id:c.id,name:c.name,kind:"crew" as const,portrait:c.thumbnailPath,health:c.health,maxHealth:c.maxHealth})),...game.npcs.map(n=>({id:n.id,name:n.name,kind:"npc" as const,portrait:n.thumbnailPath})),...game.monsters.map(n=>({id:n.id,name:n.name,kind:"hostile" as const,portrait:n.thumbnailPath,health:n.health,maxHealth:n.maxHealth}))];
 useEffect(()=>{listAssets().then(setAssets).catch(()=>setNotice("Asset storage unavailable in this browser."));},[]);
 useEffect(()=>{setArtTarget(null);setSelected("");setSelectedElement("");setMulti([]);setModuleSelection(false);setPreview(false);setTool("select");setModuleSource([]);},[map?.id]);
 useEffect(()=>{if(!preview||!map){setPreviewMap(null);return;}let live=true;setPreviewMap(null);void projectMaps([{...map,shared:true}],undefined,advanced.audience).then(result=>{if(live)setPreviewMap(result[0]??null);});return()=>{live=false;};},[preview,JSON.stringify(map),advanced.audience]);
 function change(update:(m:MapRecord)=>MapRecord,record=true,description="Edit map",coalesce?:string):boolean{
  const before=current.current;if(!before)return false;const proposed=update(before);if(proposed===before)return false;const next=normalizeMaps([proposed])[0];if(!next||JSON.stringify(next)===JSON.stringify(before))return false;
  const previousSize=drawingBytes(before.elements),nextSize=drawingBytes(next.elements);
  if(proposed.elements.length>2000||proposed.elements.some(e=>e.points.length>500)||nextSize>previousSize&&maps.reduce((sum,m)=>sum+drawingBytes(m.elements),0)-previousSize+nextSize>550000){setNotice("Campaign drawing budget reached. Remove unused geometry or archive a map.");return false;}
  const prevArt=propImageBytes(before.elements),nextArt=propImageBytes(next.elements);if(nextArt>prevArt&&maps.reduce((n,m)=>n+propImageBytes(m.elements),0)-prevArt+nextArt>PROP_IMAGE_BUDGET){setNotice("Campaign prop artwork budget reached. Remove unused props.");return false;}
  let accepted=false;
  setGame(g=>updateCampaign(g,c=>({...c,maps:replaceRecord(c.maps,before.id,m=>{if(JSON.stringify(m)!==JSON.stringify(before))return m;accepted=true;return next;})})));
  if(!accepted){setNotice("Map changed in another view. Try the edit again.");return false;}
  current.current=next;
  if(record){const entry=createHistoryEntry(before,next,description,coalesce);setHistories(h=>({...h,[before.id]:pushHistory(h[before.id]??emptyHistory(),entry)}));}
  return true;
 }
 function patch(v:Partial<MapRecord>){change(m=>({...m,...v}),true,"Map settings",Object.keys(v).join(","));}
 function layerChange(key:LayerKey,v:Partial<MapRecord["layers"][LayerKey]>){change(m=>({...m,layers:{...m.layers,[key]:{...m.layers[key],...v}}}),true,"Layer settings",key+Object.keys(v).join(","));}
 function history(direction:"undo"|"redo"){
  if(!map)return;const result=applyHistory(map,historyState,direction);
  if(!result)return;if("error" in result){setNotice(result.error||"History conflict.");return;}
  if(!confirmFogDisabled(map,result.map.fog))return;
  if(map.shared&&["fogState","revealed","layers","image"].some(k=>k in result.entry.changes)&&!window.confirm("This history step changes a published map's visibility or background. Previously sent information cannot be recalled. Continue?"))return;
  if(change(()=>result.map,false)){setHistories(h=>({...h,[map.id]:result.history}));setSelected("");setSelectedElement("");setMulti([]);setModuleSelection(false);setNotice((direction==="undo"?"Undid: ":"Redid: ")+result.entry.label);}
 }
 function chooseTool(t:MapTool){
  setTool(t);setNotice("");if(t!=="select"&&t!=="route"){setMulti([]);setSelectedElement("");setSelected("");setModuleSelection(false);}
  if(t==="smartRoom"){setLayer("terrain");setTab("build");fullscreen.showInspector();return;}
  if(t==="light"){fullscreen.showInspector();setLayer("lighting");setTab("lighting");setTool("placeLight");return;}
  if(t==="wallChain")setLayer("walls");if(t==="corridor"){setLayer("terrain");setRoomOptions(o=>({...o,type:"corridor"}));setTool("smartRoom");setTab("build");fullscreen.showInspector();return;}
  if(t in toolLayer){setLayer(toolLayer[t as ElementKind]);}
  if(t==="token"||t==="pin")setLayer("tokens");
  if(t==="hide"||t==="reveal"){setLayer("fog");setTab("fog");if(map&&editable(map.layers,"fog")&&!map.fog)patch({fog:true});}
  if(t==="grid"){fullscreen.showInspector();setSelected("");setSelectedElement("");setMulti([]);setTab("grid");}
 }
 function advancedTool(t:MapTool){setTool(t);if(t==="fogRect"||t==="fogPoly"||t==="reveal"||t==="hide")setLayer("fog");if(t==="placeLight")setLayer("lighting");}
 function chooseLayer(key:LayerKey){setLayer(key);setTool("select");setSelected("");setSelectedElement("");setMulti([]);setModuleSelection(false);setNotice("");}
 function selectMarker(id:string){setSelected(id);if(id){setLayer("tokens");setModuleSelection(false);setSelectedElement("");setMulti([]);setTab("properties");fullscreen.showInspector();}}
 function selectElement(id:string,additive=false){
  if(!id){setSelectedElement("");setMulti([]);setModuleSelection(false);return;}
  setSelected("");setTab("properties");
  const e=map?.elements.find(v=>v.id===id);if(!e)return;
  if(moduleSelection&&multi.includes(id)&&!additive){setSelectedElement(id);return;}
  setModuleSelection(false);if(e.layer!==layer){setLayer(e.layer);additive=false;}
  const group=e.group?map!.elements.filter(v=>v.group===e.group):[];
  // A smart room's cross-layer module is selected explicitly; a wall is independently selectable.
  const ids=group.length&&group.every(v=>v.layer===e.layer)?group.filter(v=>!v.locked&&!v.hidden).map(v=>v.id):[id];
  const next=additive?(multi.includes(id)?multi.filter(v=>!ids.includes(v)):[...new Set([...multi,...ids])]):multi.includes(id)&&e.layer===layer&&!moduleSelection?multi:ids;
  setMulti(next);setSelectedElement(next.includes(id)?id:next[0]||"");
 }
 function selectMany(ids:string[]){setMulti(ids);setSelectedElement(ids[0]||"");setSelected("");setModuleSelection(false);if(ids.length)setTab("properties");}
 function selectModule(){
  if(!map||!element?.group)return;
  const group=map.elements.filter(e=>e.group===element.group);
  if(group.some(e=>e.hidden||e.locked||!editable(map.layers,e.layer))){setNotice("Unlock and show every component layer before selecting the complete module.");return;}
  setMulti(group.map(e=>e.id));setModuleSelection(true);setTool("select");setNotice(`${group.length} module components selected. Cross-layer editing enabled for this module.`);
 }
 const chosen=()=>map?.elements.filter(e=>multi.includes(e.id)&&(moduleSelection||e.layer===layer)&&!e.locked&&!e.hidden&&editable(map.layers,e.layer))||[];
 function applyBatch(updates:MapElement[],description="Transform selection"){
  if(!updates.length)return;
  change(m=>{
   if(updates.some(v=>{const e=m.elements.find(e=>e.id===v.id);return !e||e.locked||e.hidden||!editable(m.layers,e.layer)||(!moduleSelection&&e.layer!==layer);}))return m;
   let elements=connectWalls?propagateJoints(m.elements,updates,m.layers):m.elements.map(e=>updates.find(v=>v.id===e.id)||e);
   if(!elements){setNotice("A connected wall or door is locked or hidden. Unlock it or disable connected joints.");return m;}
   if(connectWalls)for(const e of updates.filter(v=>v.kind==="wall"&&JSON.stringify(m.elements.find(e=>e.id===v.id)?.points)!==JSON.stringify(v.points))){
    const updated=elements.find(v=>v.id===e.id);if(updated)elements=weldWall(elements.filter(v=>v.id!==e.id),updated,m.layers);
   }
   return {...m,elements};
  },true,description);
 }
 function duplicate(from=chosen()){if(!from.length||!map)return;const copies=copyObjects(from.filter(e=>editable(map.layers,e.layer)&&!e.hidden&&!e.locked));if(!copies.length)return;if(change(m=>({...m,elements:[...m.elements,...copies]}),true,"Duplicate selection")){setMulti(copies.map(e=>e.id));setSelectedElement(copies[0].id);setModuleSelection(copies.some(e=>e.layer!==copies[0].layer));setLayer(copies[0].layer);}}
 function removeBatch(){const ids=chosen().map(e=>e.id);if(!ids.length)return;if(change(m=>({...m,elements:m.elements.filter(e=>!ids.includes(e.id))}),true,"Delete selection"))selectMany([]);}
 function storePresets(next:typeof presets){const data=JSON.stringify(next);if(data.length>200000){setNotice("Construction preset storage limit reached.");return;}try{localStorage.setItem("mothership.studio.presets.v1",data);setPresets(next);}catch{setNotice("Unable to save construction presets.");}}
 function savePreset(){const list=chosen();if(!presetName.trim()||!list.length||list.length>100)return;storePresets([...presets.filter(p=>p.name!==presetName.trim()),{name:presetName.trim().slice(0,60),elements:list.map(e=>({...e,shared:false}))}].slice(-20));setPresetName("");setNotice("Construction module saved.");}
 function pastePreset(){const p=presets[Number(presetId)];if(p){setModuleSource(p.elements);setTool("module");setTab("build");fullscreen.showInspector();setModuleSelection(false);setMulti([]);setSelectedElement("");setNotice("Move the preview over the map, then click to place the module.");}}
 function buildRoom(a:Point,b:Point):RoomPlan{
  if(!map)return {elements:[],error:"No map",detail:"No map"};
  const result=planRoom(map,a,b,roomOptions);
  if(result.error)return result;
  const join=joinRoom(map,result.elements,roomOptions.connect);
  return join.error?{...result,error:join.error,detail:join.error}:result;
 }
 function commitRoom(plan:RoomPlan){
  if(plan.error){setNotice(plan.error);return;}
  const placed=commitModule(plan.elements);if(change(m=>{const r=joinRoom(m,placed,roomOptions.connect);if(r.error){setNotice(r.error);return m;}return {...m,elements:r.elements};},true,"Build "+roomTypes[roomOptions.type].label)){setNotice(plan.detail+" · created as one transaction");}
 }
 function previewModule(p:Point):RoomPlan{
  if(!map)return {elements:[],error:"No map",detail:"No map"};
  const result=positionModule(moduleSource,p,moduleRotation,map.width/map.height);
  if(result.error)return result;
  if(result.elements.some(e=>!editable(map.layers,e.layer)))return {...result,error:"Unlock and show the required module layers",detail:"Unlock and show the required module layers"};
  const collision=result.elements.some(e=>e.kind==="room"||e.kind==="polygon"?map.elements.some(v=>v.kind==="room"||v.kind==="polygon"?(()=>{const a=bounds([e]),b=bounds([v]);return a.left<b.right-1e-6&&a.right>b.left+1e-6&&a.top<b.bottom-1e-6&&a.bottom>b.top+1e-6;})():false):false);
  if(collision)return {...result,error:"Module overlaps an existing room",detail:"Module overlaps an existing room"};
  if(result.elements.some(e=>e.kind==="room")){const joined=joinRoom(map,result.elements,roomOptions.connect);if(joined.error)return {...result,error:joined.error,detail:joined.error};}
  return result;
 }
 function placeModule(plan:RoomPlan){if(plan.error){setNotice(plan.error);return;}const placed=commitModule(plan.elements,false);if(change(m=>{if(placed.some(e=>!editable(m.layers,e.layer)))return m;if(placed.some(e=>e.kind==="room")){const joined=joinRoom(m,placed,roomOptions.connect);if(joined.error){setNotice(joined.error);return m;}return {...m,elements:joined.elements};}return {...m,elements:[...m.elements,...placed]};},true,"Place construction module")){setNotice(plan.detail+" · placed");if(!repeatModule){setTool("select");setLayer(placed[0].layer);setSelectedElement(placed[0].id);setMulti(placed.map(e=>e.id));setModuleSelection(true);setTab("properties");}}}
 function transferLayer(id:string,target:LayerKey){change(m=>{const e=m.elements.find(v=>v.id===id);if(!e||e.locked||!editable(m.layers,e.layer)||!editable(m.layers,target)||!["terrain","walls","doors","objects","notes","lighting"].includes(target))return m;return {...m,elements:replaceRecord(m.elements,id,v=>({...v,layer:target,shared:false,group:undefined}))};});setSelectedElement("");setMulti([]);}
 function groupBatch(){const id=uuidv4();applyBatch(chosen().map(e=>({...e,group:id})));}
 function orderObject(id:string,front:boolean){change(m=>{const e=m.elements.find(v=>v.id===id);if(!e||e.locked||!editable(m.layers,e.layer)||e.layer!==layer)return m;const others=m.elements.filter(v=>v.id!==id);return {...m,elements:front?[...others,e]:[e,...others]};});}
 function objectMeta(id:string,patch:Partial<MapElement>){change(m=>({...m,elements:m.elements.map(e=>e.id===id&&e.layer===layer&&editable(m.layers,layer)?{...e,...patch}:e)}),true,"Object properties","meta:"+id+Object.keys(patch).join(","));}
 useEffect(()=>{setQuery("");},[layer]);useEffect(()=>{setClip([]);},[map?.id]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(preview||!map||document.querySelector('[aria-modal="true"]')||(e.target as HTMLElement)?.closest("input,textarea,select,button,[contenteditable=true]"))return;if(!(e.target as HTMLElement)?.closest(".map-viewport"))return;const k=e.key.toLowerCase();if(e.ctrlKey||e.metaKey){if(k==="c"||k==="x"){e.preventDefault();setClip(chosen());if(k==="x")removeBatch();}if(k==="v"){e.preventDefault();duplicate(clip);}if(k==="d"){e.preventDefault();duplicate();}}else if(k==="delete"){e.preventDefault();removeBatch();}};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key);});

 function editMarker(v:Partial<Marker>){if(marker?.style.locked&&(v.x!==undefined||v.y!==undefined))return;change(m=>editable(m.layers,"tokens")?{...m,markers:replaceRecord(m.markers,selected,t=>({...t,...v}))}:m);}
 function editElement(v:MapElement){
  const before=current.current,prior=before?.elements.find(e=>e.id===v.id);
  if(!before||!editable(before.layers,v.layer)||prior?.locked||prior?.hidden)return;
  if(prior&&JSON.stringify(prior.points)!==JSON.stringify(v.points)){applyBatch([v]);return;}
  if(change(m=>({...m,elements:prior?replaceRecord(m.elements,v.id,()=>v):v.kind==="wall"&&connectWalls?weldWall(m.elements,v,m.layers):[...m.elements,v]}),true,prior?"Object properties":"Draw "+v.kind,prior?"object:"+v.id:undefined)){
   if(!prior){setSelected("");setLayer(v.layer);setSelectedElement(v.id);setMulti([v.id]);setModuleSelection(false);setTab("properties");}
  }
 }
 function placeDoor(v:MapElement){
  if(change(m=>{const elements=insertDoor(m,v);if(!elements){setNotice("Hatch must fit on one unlocked wall segment.");return m;}return {...m,elements};},true,"Insert hatch")){
   setSelectedElement(v.id);setMulti([v.id]);setLayer("doors");setTab("properties");setNotice("Hatch inserted into bulkhead.");
  }
 }
 function deleteElement(id:string){if(change(m=>({...m,elements:m.elements.filter(e=>e.id!==id||e.layer!==layer||e.locked||!editable(m.layers,e.layer))}),true,"Delete object"))selectMany([]);}
 function deleteMarker(id:string){change(m=>editable(m.layers,"tokens")?{...m,markers:m.markers.filter(t=>t.id!==id)}:m);setSelected("");}
 function place(p:Point){if(!map||!editable(map.layers,"tokens")||layer!=="tokens")return;const t=newMarker(p,tool==="pin"?"pin":"crew");change(m=>({...m,markers:[...m.markers,t]}));setTool("select");selectMarker(t.id);}
 function applyAsset(a:Asset,p:Point,fromClick=false,mode=assetMode){
  if(mode==="prop"){
   if(!map)return;
   const prop=makeProp(map,p,a,assetW,assetH,assetRotation);
   if(!prop){setNotice("Unlock the furniture layer and choose a position inside the map.");return;}
   if(change(m=>({...m,elements:[...m.elements,prop]}),true,"Place prop")){
    setLayer("objects");if(!fromClick||!repeatAsset){setTool("select");setSelected("");setSelectedElement(prop.id);setMulti([prop.id]);setTab("properties");fullscreen.showInspector();}setNotice(a.name+" placed as a private prop.");
   }return;
  }
  if(!map||!editable(map.layers,"tokens")){setNotice("Show and unlock the token layer before placing assets.");return;}
  const kind=a.entityKind||({Characters:"crew",Monsters:"hostile",NPCs:"npc"} as Record<string,Marker["kind"]>)[a.category]||"object";
  const entity=entities.find(e=>e.id===a.entityId&&e.kind===kind);
  const style=normalizeTokenStyle({image:a.token,assetId:a.id,sourceId:a.entityId,health:entity?.health,maxHealth:entity?.maxHealth,showHealth:!!entity?.maxHealth,widthCells:assetW,heightCells:assetH,rotation:assetRotation});
  const at=snapTokenPoint(map,p,style),footprint=tokenFootprint(map,style);if(at.x-footprint.width/2<-.00001||at.y-footprint.height/2<-.00001||at.x+footprint.width/2>1.00001||at.y+footprint.height/2>1.00001){setNotice("Token footprint extends beyond the map.");return;}
  const marker={...newMarker(at,kind),label:entity?.name||a.name,characterId:kind==="crew"?a.entityId:"",style};
  // Keep the embedded token art bounded so campaign JSON remains usable.
  if(maps.reduce((n,m)=>n+m.markers.reduce((sum,t)=>sum+t.style.image.length,0),0)+a.token.length>TOKEN_ART_BUDGET){setNotice("Campaign token image budget reached. Remove unused token images.");return;}
  if(change(m=>({...m,markers:[...m.markers,marker]}),true,"Place asset")){setLayer("tokens");if(!fromClick||!repeatAsset){setTool("select");selectMarker(marker.id);}setNotice(a.name+" placed.");}
 }
 function beginAsset(a:Asset,mode:"token"|"prop"="token"){setAssetMode(mode);setAssetId(a.id);setTool("assetPlace");setLayer(mode==="prop"?"objects":"tokens");setMulti([]);setSelected("");setSelectedElement("");setModuleSelection(false);setTab("assets");setNotice("Move the asset preview over the map and click to place.");}
 const activeAsset=assets.find(a=>a.id===assetId);
 function applyBackground(a:Asset){
  if(!map||!editable(map.layers,"background")||map.layers.fog.locked){setNotice("Show and unlock the background layer first.");return;}
  if(maps.filter(m=>m.id!==map.id).reduce((n,m)=>n+m.image.length,0)+a.image.length>CAMPAIGN_IMAGE_LIMIT){setNotice("Campaign background image budget reached.");return;}
  patch({image:a.image,width:a.width,height:a.height,revealed:[],fogState:null,calibration:null});setNotice("Background set. Fog and grid alignment reset.");
 }
 function applyMarkerArtwork(markerId:string,art:TokenArtwork):string{
  if(!map||preview)return "No editable map selected.";
  const error=artworkError(maps,map.id,markerId,art);if(error)return error;
  const before=current.current;if(!before||!before.markers.some(t=>t.id===markerId))return "This marker is no longer available.";
  const after=setTokenArtwork(before,markerId,art);
  if(after===before)return "";
  if(!change(m=>setTokenArtwork(m,markerId,art),true,"Change token artwork"))return "Could not change artwork. Check the token layer and try again.";
  return "";
 }
 function openArtwork(markerId:string){if(!map||preview||!editable(map.layers,"tokens")||!map.markers.some(t=>t.id===markerId))return;selectMarker(markerId);setArtTarget({mapId:map.id,markerId});}
 function replaceArt(a:Asset){if(!marker)return;const error=applyMarkerArtwork(marker.id,{image:a.token,assetId:a.id});if(error)setNotice(error);else{setTab("properties");setNotice("Token artwork updated.");}}
 const toggle=(label:string,checked:boolean,onChange:(v:boolean)=>void)=><label className="map-toggle"><input type="checkbox" checked={checked} onChange={e=>onChange(e.target.checked)}/>{label}</label>;
 const number=(label:string,value:number,min:number,max:number,onChange:(v:number)=>void,step=1)=><label className="studio-field">{label}<input className="input" type="number" aria-label={label} value={value} min={min} max={max} step={step} onChange={e=>onChange(Math.max(min,Math.min(max,Number(e.target.value)||min)))}/></label>;
 const canEdit=map&&editable(map.layers,layer);
 return <div ref={fullscreen.ref} className={`map-workspace studio-workspace${fullscreen.className} ${inspectorWidth.className}`}>{fullscreen.controls(<><CButton disabled={!map||!undo.length||preview} onClick={()=>history("undo")}>Undo</CButton><CButton disabled={!map||!redo.length||preview} onClick={()=>history("redo")}>Redo</CButton><CButton disabled={!map} onClick={()=>setPreview(p=>!p)}>{preview?"Exit player preview":"Player preview"}</CButton></>)}
  {artMarker&&<TokenArtworkDialog key={artTarget!.mapId+":"+artMarker.id} marker={artMarker} entities={entities} immersive={fullscreen.active} onClose={()=>setArtTarget(null)} onApply={art=>applyMarkerArtwork(artMarker.id,art)} onAssetsChanged={()=>void listAssets().then(setAssets).catch(()=>{})}/>}
  {(fullscreen.active?fullscreen.panels.journal:journalOpen)&&<MapJournalPanel notes={campaign.journal} change={fn=>setGame(g=>updateCampaign(g,c=>({...c,journal:fn(c.journal)})))} selectedId={journalId||marker?.journalId||map?.journalId||""} onSelect={setJournalId} onClose={()=>{setJournalOpen(false);fullscreen.hideJournal();}} onMap={setMapId} context={map?.name} contextMapId={map?.id} refs={campaignRefs(campaign,activeNotes(campaign.journal))} warden/>}<header className="studio-heading"><div><h1>Map Studio</h1><p>2D cartography · {maps.length} {maps.length===1?"map":"maps"}</p></div><div className="map-action-row"><InspectorWidthControls value={inspectorWidth.value} setValue={inspectorWidth.setValue}/>{fullscreen.button}{chat&&<button type="button" className="campaign-button campaign-button-normal studio-chat-toggle" aria-label={chat.visible?"Hide session messages":"Show session messages"} onClick={chat.toggle}>{chat.visible?"Hide chat":"Chat"}</button>}<CButton disabled={!map||!undo.length||preview} onClick={()=>history("undo")}>Undo</CButton><CButton disabled={!map||!redo.length||preview} onClick={()=>history("redo")}>Redo</CButton><CButton disabled={!map} variant={preview?"primary":"normal"} onClick={()=>setPreview(p=>!p)}>{preview?"Exit player preview":"Player preview"}</CButton></div></header>
  <div className="map-library-bar">{maps.length>0&&<CButton onClick={()=>setCreatingMap(v=>!v)}>{creatingMap?"Cancel new map":"+ New map"}</CButton>}{(!maps.length||creatingMap)&&<form onSubmit={e=>{e.preventDefault();if(!draft.trim())return;const m=newMap(draft.trim(),newSize);setGame(g=>updateCampaign(g,c=>({...c,maps:[...c.maps,m]})));setMapId(m.id);setDraft("");setCreatingMap(false);}}><input className="input" aria-label="New map name" placeholder="New map name" value={draft} onChange={e=>setDraft(e.target.value)}/><select className="input map-create-size" aria-label="New map size" title="New map size in cells" value={newSize} onChange={e=>setNewSize(e.target.value)}>{mapSizes.map(p=><option key={p.value} value={p.value}>{p.label}</option>)}</select><CButton type="submit" disabled={!draft.trim()} variant="primary">Create map</CButton></form>}
   {map&&<CSelect label="Map library" value={map.id} onChange={setMapId} options={maps.map(m=>({value:m.id,label:hierarchyLabel(maps,m.id)}))}/>}
  </div>
  {!map?<CampaignPanel title="Create a map"><Empty>Create a map, then start drawing or import an asset from your library.</Empty></CampaignPanel>:<>
  <div className="studio-map-status"><strong>{map.name}</strong><span className={`map-visibility ${map.shared?"is-shared":""}`}>{map.shared?"Published":"Private"}</span>{toggle("Publish map to players",map.shared,shared=>{if(confirmPublish(map,shared))change(m=>({...m,shared}),false);})}<span className="studio-active-layer">{layerNames[layer]}{!canEdit?" · Locked/hidden":""}</span></div>
  {notice&&<p className="map-move-notice" role="status">{notice}</p>}
  {preview?<div className="studio-preview"><p>Player preview — unpublished geometry, hidden layers and fogged areas are excluded.</p><CSelect label="Preview as" value={advanced.audience} options={audienceOptions(game,characters,map)} onChange={advanced.setAudience}/>{previewMap?<MapBoard key={previewMap.id} immersive={fullscreen.active} cameraScope={"preview:"+advanced.audience} map={previewMap} tool="pan" selected="" warden={false} onSelect={()=>{}}/>:<p>Preparing preview…</p>}</div>:<div className="studio-layout">
   <nav className="studio-toolbar" aria-label="Map Studio tools">{tools.map(t=><button type="button" key={t.id} title={t.label} aria-label={t.label} aria-pressed={tool===t.id||t.id==="light"&&tool==="placeLight"} className={tool===t.id||t.id==="light"&&tool==="placeLight"?"is-active":""} onClick={()=>chooseTool(t.id)}><ToolGlyph id={t.id}/><small>{t.label}</small></button>)}<button type="button" className={tool==="wallChain"?"is-active":""} onClick={()=>chooseTool("wallChain")}>Wall chain</button><button type="button" className={tool==="corridor"?"is-active":""} onClick={()=>chooseTool("corridor")}>Corridor</button></nav>
   <div className="studio-canvas-column">
    <div className="studio-canvas-controls">
      <span>{tool==="module"?"Place module":tool==="assetPlace"?"Place asset":tools.find(t=>t.id===tool)?.label??(tool==="calibrate"?"Calibrate grid":tool==="fogRect"?"Fog rectangle":tool==="fogPoly"?"Fog polygon":tool==="placeLight"?"Place light":"Grid")} · {layerNames[layer]}</span>
      {(tool in toolLayer||tool==="wallChain"||tool==="corridor")&&<><label>Color <input type="color" aria-label="Tool color" value={color} onChange={e=>setColor(e.target.value)}/></label><label>Size <input aria-label="Tool size" type="range" min={1} max={30} value={size} onChange={e=>setSize(Number(e.target.value))}/></label></>}
      {(tool==="text"||tool==="draw")&&<select aria-label="Drawing layer" value={layer} onChange={e=>setLayer(e.target.value as LayerKey)}>{(["notes","terrain","objects"] as LayerKey[]).map(k=><option key={k} value={k}>{layerNames[k]}</option>)}</select>}
      {tool==="text"&&<input className="input" aria-label="Annotation text" value={label} onChange={e=>setLabel(e.target.value)}/>}
      {(tool==="paint"||tool==="room"||tool==="polygon")&&<select aria-label="Floor material" value={color} onChange={e=>setColor(e.target.value)}>{![ "#849498","#6d7777","#9b7956","#6d514a","#8fbac1","#447e91","#527455","#a46b36"].includes(color)&&<option value={color}>Custom color</option>}{[["#849498","Steel deck"],["#6d7777","Concrete"],["#9b7956","Dust / sand"],["#6d514a","Rock"],["#8fbac1","Ice"],["#447e91","Water"],["#527455","Organic"],["#a46b36","Hazard floor" ]].map(([v,n])=><option key={v} value={v}>{n}</option>)}</select>}
      {tool==="select"&&<>{toggle("Auto layer select",autoSelect,setAutoSelect)}{toggle("Connected joints",connectWalls,setConnectWalls)}</>}
      {tool==="door"&&toggle("Anchor to wall",anchoredDoor,setAnchoredDoor)}
      {(tool==="wall"||tool==="wallChain")&&toggle("Connect walls",connectWalls,setConnectWalls)}
      {tool==="smartRoom"&&<><select aria-label="Room template" value={roomOptions.type} onChange={e=>setRoomOptions(o=>({...o,type:e.target.value as RoomType}))}>{Object.entries(roomTypes).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</select><button type="button" className="studio-inline-btn" onClick={()=>{setTab("build");fullscreen.showInspector();}}>Room settings</button></>}
      {tool==="module"&&<button type="button" className="studio-inline-btn" onClick={()=>setModuleRotation(r=>(r+90)%360)}>Rotate 90° · {moduleRotation}°</button>}
      {tool==="assetPlace"&&<button type="button" className="studio-inline-btn" onClick={()=>setAssetRotation(r=>(r+90)%360)}>Rotate 90° · {assetRotation}°</button>}
      {tool==="stamp"&&<><select aria-label="Stamp preset" value={stamp} onChange={e=>setStamp(e.target.value)}>{stamps.map(s=><option key={s}>{s}</option>)}</select>{number("Fixture width (cells)",stampW,.5,8,setStampW,.5)}{number("Fixture height (cells)",stampH,.5,8,setStampH,.5)}<button type="button" className="studio-inline-btn" onClick={()=>{setStampRotation(r=>(r+90)%360);setStampW(stampH);setStampH(stampW);}}>Rotate 90° · {stampRotation}°</button></>}
    </div>
    <MapBoard key={map.id} immersive={fullscreen.active} cameraScope="studio" onGridSettings={()=>chooseTool("grid")} signal={signal} onSignal={onSignal} onToolChange={chooseTool} onNavigate={setMapId} onJournal={id=>{setJournalId(id);setJournalOpen(true);fullscreen.showJournal();}} onExplore={id=>change(m=>revealAroundToken(m,id))} onFlashlight={id=>change(m=>toggleTokenLight(m,id))} onInspect={()=>{setTab("properties");fullscreen.showInspector();}} onArtwork={openArtwork} onRoll={onRoll} onUndo={()=>history("undo")} onRedo={()=>history("redo")} onToggleLock={id=>change(m=>editable(m.layers,"tokens")&&layer==="tokens"?{...m,markers:replaceRecord(m.markers,id,t=>({...t,style:{...t.style,locked:!t.style.locked}}))}:m)} onToggleShare={id=>change(m=>editable(m.layers,"tokens")&&layer==="tokens"?{...m,markers:replaceRecord(m.markers,id,t=>({...t,shared:!t.shared}))}:m)} {...advanced.board} map={map} tool={tool} selected={selected} selectedElement={selectedElement} selectedElements={multi} onBoxSelect={selectMany} warden studio activeLayer={layer} autoLayerSelect={autoSelect} moduleSelection={moduleSelection} connectWalls={connectWalls} anchoredDoor={anchoredDoor} buildRoom={buildRoom} onRoomCommit={commitRoom} modulePreview={previewModule} onModuleCommit={placeModule} onNotice={setNotice} onDoorInsert={placeDoor} stampFootprint={{w:stampW,h:stampH,rotation:stampRotation}} assetGhost={activeAsset?{image:activeAsset.token,w:assetW,h:assetH,rotation:assetRotation}:undefined} onAssetPlace={p=>{if(activeAsset)applyAsset(activeAsset,p,true);}} drawColor={color} drawSize={size} drawText={label} stamp={stamp} onSelect={selectMarker} onElementSelect={selectElement} onElementChange={editElement} onBatchChange={applyBatch} onDuplicate={()=>duplicate()} onDeleteSelection={removeBatch} onElementErase={deleteElement} onMarkerErase={deleteMarker} onPlace={place} onFog={cells=>advanced.fog({kind:"cells",cells},tool==="reveal")} onResizeMarker={(id,w,h)=>change(m=>layer==="tokens"&&editable(m.layers,"tokens")?{...m,markers:replaceRecord(m.markers,id,t=>t.style.locked?t:{...t,style:{...t.style,widthCells:w,heightCells:h}})}:m)} canMove={m=>!m.style.locked&&layer==="tokens"&&!!canEdit} onMove={(id,p,path)=>change(m=>moveWardenToken(m,id,p,path),true,"Move token")} onAssetDrop={(id,p,mode)=>{const a=assets.find(a=>a.id===id);if(a)applyAsset(a,p,false,mode);}}/>
    <p className="map-hint">{!canEdit?"This layer is hidden or locked. Choose an editable layer.":tool==="polygon"?"Click vertices, then Finish polygon.":["room","wall","door","draw","paint"].includes(tool)?"Drag on the canvas to create the object.":tool==="smartRoom"?"Drag a compartment footprint. Floors, walls, hatches and furniture are created together.":tool==="module"?"Move preview, click to place. Escape cancels the preview.":tool==="assetPlace"?"Click to place the preview token.":tool==="select"?(autoSelect?"Click any visible unlocked object; the editor switches to its layer.":"Select or move objects on the active layer only."):tool==="erase"?"Click an object on the active layer to remove it.":tool==="reveal"||tool==="hide"?"Brush over fog cells.":tool==="measure"?"Click two points to measure.":"Click the map or drag an asset from the library."}</p>
   <div className="studio-object-list"><strong>{moduleSelection?"Module selection":layerNames[layer]+" objects"}</strong><input className="input" aria-label="Search objects" placeholder="Search objects" value={query} onChange={e=>setQuery(e.target.value)}/><div className="studio-batch-actions"><CButton disabled={!chosen().length} onClick={()=>setClip(chosen())}>Copy</CButton><CButton disabled={!chosen().length} onClick={()=>{setClip(chosen());removeBatch();}}>Cut</CButton><CButton disabled={!clip.length} onClick={()=>duplicate(clip)}>Paste</CButton><CButton disabled={!chosen().length} onClick={()=>duplicate()}>Duplicate</CButton><CButton disabled={chosen().length<2} onClick={groupBatch}>Group</CButton><CButton disabled={!chosen().length} onClick={()=>applyBatch(chosen().map(e=>({...e,group:undefined})))}>Ungroup</CButton><CButton disabled={!chosen().length} onClick={removeBatch}>Delete selection</CButton></div><details><summary>Construction presets</summary><CField label="Preset name" value={presetName} onChange={setPresetName}/><CButton disabled={!presetName.trim()||!chosen().length} onClick={savePreset}>Save selection as preset</CButton>{presets.length>0&&<><CSelect label="Saved construction preset" value={presetId} options={presets.map((p,i)=>({value:String(i),label:p.name}))} onChange={setPresetId}/><CButton onClick={pastePreset}>Place preset</CButton><CButton onClick={()=>{storePresets(presets.filter((_,i)=>i!==Number(presetId)));setPresetId("0");}}>Remove preset</CButton></>}</details><div>{layer==="tokens"?map.markers.filter(t=>t.label.toLowerCase().includes(query.toLowerCase())).map(t=><button key={t.id} type="button" className={selected===t.id?"is-selected":""} onClick={()=>selectMarker(t.id)}>{t.label}</button>):map.elements.filter(e=>e.layer===layer&&(e.name||e.text||e.stamp||e.kind).toLowerCase().includes(query.toLowerCase())).map(e=><button key={e.id} type="button" className={multi.includes(e.id)||selectedElement===e.id?"is-selected":""} onClick={ev=>selectElement(e.id,ev.shiftKey||ev.ctrlKey||ev.metaKey)}>{e.name||(e.kind==="text"?e.text:e.kind==="stamp"?e.stamp:e.kind)}{e.locked?" · Locked":""}{e.hidden?" · Hidden":""}{e.kind==="door"?e.open?" · Open":" · Closed":""}</button>)}</div></div>
   </div>
   <aside className="studio-inspector">
    <div className="studio-tabs">{(["build","layers","properties","assets","grid","fog","lighting"] as Tab[]).map(t=><button type="button" key={t} onClick={()=>setTab(t)} className={tab===t?"is-active":""}>{t==="build"?"Build":t==="layers"?"Layers":t==="properties"?"Properties":t==="assets"?"Assets":t==="grid"?"Grid setup":t==="fog"?"Exploration":"Lighting"}</button>)}</div>
    {tab==="build"&&<CampaignPanel title="Construction">
      <div className="studio-build-section"><strong>Smart room</strong><div className="studio-room-gallery">{Object.entries(roomTypes).map(([key,v])=>{const mini=planRoom({...map,cols:8,rows:6,calibration:null,gridMode:"square",elements:[],layers:defaultLayers()},{x:.08,y:.08},{x:.92,y:.92},{...defaultRoomOptions,type:key as RoomType});return <button type="button" key={key} className={roomOptions.type===key?"is-active":""} aria-pressed={roomOptions.type===key} onClick={()=>{setRoomOptions(o=>({...o,type:key as RoomType}));setTool("smartRoom");setLayer("terrain");setModuleSelection(false);setMulti([]);setSelectedElement("");}}><div className="studio-room-thumbnail"><MapGeometry elements={mini.elements} layers={defaultLayers()} interactive={false}/></div><span>{v.label}</span><small>{v.minimum[0]} × {v.minimum[1]} min.</small></button>;})}</div>
      <CSelect label="Entrance side" value={roomOptions.entrance} options={statuses("north","east","south","west")} onChange={entrance=>setRoomOptions(o=>({...o,entrance:entrance as Side}))}/>
      {toggle("Generate furnishings",roomOptions.furnished,furnished=>setRoomOptions(o=>({...o,furnished})))}{toggle("Opposite exit",roomOptions.secondDoor,secondDoor=>setRoomOptions(o=>({...o,secondDoor})))}{toggle("Connect adjacent room",roomOptions.connect,connect=>setRoomOptions(o=>({...o,connect})))}{toggle("Share generated objects with players",roomOptions.shared,shared=>setRoomOptions(o=>({...o,shared})))}
      <CButton variant="primary" onClick={()=>chooseTool("smartRoom")}>Draw smart room</CButton><p className="map-hint">Drag the room footprint. Furniture fits around a clear access route. Adjacent walls can be reused and cut for hatches, if unlocked.</p>
      </div>
      <div className="studio-build-section"><strong>Saved modules</strong><CField label="Module name" value={presetName} onChange={setPresetName}/><CButton disabled={!chosen().length||!presetName.trim()} onClick={savePreset}>Save selection as module</CButton>{presets.length>0&&<><CSelect label="Choose module" value={presetId} options={presets.map((p,i)=>({value:String(i),label:p.name+" · "+p.elements.length+" pieces"}))} onChange={setPresetId}/><CSelect label="Module rotation" value={String(moduleRotation)} options={["0","90","180","270"].map(value=>({value,label:value+"°"}))} onChange={v=>setModuleRotation(Number(v))}/>{toggle("Repeat module placement",repeatModule,setRepeatModule)}<CButton variant="primary" onClick={pastePreset}>Place module on map</CButton></>}</div>
      <div className="studio-build-section"><strong>Edit history</strong><small>{undo.length} undo · {redo.length} redo</small><div className="map-action-row"><CButton disabled={!undo.length} onClick={()=>history("undo")}>Undo</CButton><CButton disabled={!redo.length} onClick={()=>history("redo")}>Redo</CButton></div>{undo.slice(-5).reverse().map((entry,i)=><div className="studio-history-row" key={i}>{entry.label}</div>)}</div>
    </CampaignPanel>}
    {tab==="layers"&&<CampaignPanel title="Layers"><div className="studio-layers">{[...layerKeys].reverse().map(k=>{const l=map.layers[k];return <div key={k} className={`studio-layer ${layer===k?"is-active":""}`}><button type="button" className="studio-layer-name" onClick={()=>chooseLayer(k)} aria-pressed={layer===k}>{layerNames[k]}{k==="notes"&&<small>WARDEN ONLY</small>}</button><div className="studio-layer-controls"><button type="button" aria-label={`${l.visible?"Hide":"Show"} ${layerNames[k]} layer`} aria-pressed={l.visible} onClick={()=>layerChange(k,{visible:!l.visible})}>{l.visible?"Visible":"Hidden"}</button><button type="button" aria-label={`${l.locked?"Unlock":"Lock"} ${layerNames[k]} layer`} onClick={()=>layerChange(k,{locked:!l.locked})}>{l.locked?"Locked":"Unlocked"}</button></div><label className="studio-opacity"><input type="range" min={0} max={100} value={Math.round(l.opacity*100)} aria-label={`${layerNames[k]} opacity`} onChange={e=>layerChange(k,{opacity:Number(e.target.value)/100})}/><span>{Math.round(l.opacity*100)}%</span></label></div>;})}</div><p className="map-hint">Auto layer selection switches to the clicked layer; disable it for layer-only selection. Locked and hidden layers cannot be edited. Fog visibility and opacity affect the Warden display only; concealed areas stay private.</p></CampaignPanel>}
    {tab==="properties"&&<CampaignPanel title={marker?"Token properties":element?"Object properties":"Map & grid settings"}>
     {marker?<><TokenInspector marker={marker} entities={entities} update={editMarker} locked={!editable(map.layers,"tokens")||layer!=="tokens"} chooseImage={()=>openArtwork(marker.id)} remove={()=>confirmedDelete(marker.label,()=>deleteMarker(marker.id))}><MarkerLinks map={map} maps={maps} marker={marker} journal={campaign.journal} update={editMarker} disabled={!editable(map.layers,"tokens")||layer!=="tokens"}/><JournalRead entry={campaign.journal.find(n=>n.id===marker.journalId)}/></TokenInspector></>:element?<>{element.group&&<CButton variant={moduleSelection?"primary":"normal"} onClick={moduleSelection?()=>{setModuleSelection(false);setMulti([element.id]);}:selectModule}>{moduleSelection?"Edit component only":"Select complete module"}</CButton>}{moduleSelection&&<div className="map-action-row"><CButton disabled={!chosen().length} onClick={()=>{if(!map.shared||window.confirm("Share the selected module with players wherever its geometry is revealed?"))applyBatch(chosen().map(e=>({...e,shared:e.layer!=="notes"})),"Share module");}}>Share module</CButton><CButton disabled={!chosen().length} onClick={()=>applyBatch(chosen().map(e=>({...e,shared:false})),"Make module private")}>Make module private</CButton></div>}{element.image&&<div className="prop-image-preview"><img src={element.image} alt="Prop artwork"/><CButton onClick={()=>setTab("assets")}>Change prop image</CButton></div>}<CField label="Object name" value={element.name||""} onChange={name=>{if(!element.locked)objectMeta(element.id,{name});}}/><CSelect disabled={!!element.image} label="Move to layer" value={element.layer} options={([element.layer,"terrain","objects","notes"] as LayerKey[]).filter((k,i,a)=>a.indexOf(k)===i).map(k=>({value:k,label:layerNames[k]}))} onChange={k=>transferLayer(element.id,k as LayerKey)}/><div className="map-action-row"><CButton disabled={!canEdit} onClick={()=>objectMeta(element.id,{locked:!element.locked})}>{element.locked?"Unlock object":"Lock object"}</CButton><CButton disabled={!canEdit} onClick={()=>objectMeta(element.id,{hidden:!element.hidden})}>{element.hidden?"Show object":"Hide object"}</CButton><CButton disabled={!canEdit||element.locked} onClick={()=>orderObject(element.id,true)}>Bring to front</CButton><CButton disabled={!canEdit||element.locked} onClick={()=>orderObject(element.id,false)}>Send to back</CButton></div>
     <fieldset className="studio-fieldset" disabled={!canEdit||element.layer!==layer||element.locked||element.hidden}>
       {number("Object opacity",Math.round((element.opacity??1)*100),0,100,v=>editElement({...element,opacity:v/100}))}
       <div className="map-action-row"><CButton onClick={()=>applyBatch(transformObjects(chosen(),1.15,0))}>Scale +</CButton><CButton onClick={()=>applyBatch(transformObjects(chosen(),.85,0))}>Scale −</CButton><CButton onClick={()=>applyBatch(transformObjects(chosen(),1,moduleSelection||element.kind==="stamp"&&element.points.length===2?90:15,map.width/map.height))}>Rotate {moduleSelection||element.kind==="stamp"&&element.points.length===2?"90°":"15°"}</CButton><CButton disabled={chosen().length<2} onClick={()=>applyBatch(alignObjects(chosen(),"x"))}>Align left</CButton><CButton disabled={chosen().length<2} onClick={()=>applyBatch(alignObjects(chosen(),"y"))}>Align top</CButton><CButton disabled={chosen().length<3} onClick={()=>applyBatch(alignObjects(chosen(),"x",true))}>Distribute horizontally</CButton></div>
       {element.kind==="wall"&&<CSelect label="Wall style" value={element.wallStyle||"solid"} options={statuses("solid","dashed","reinforced","bulkhead")} onChange={wallStyle=>editElement({...element,wallStyle})}/>}
       {element.kind==="wall"&&<div className="studio-batch-actions"><CButton onClick={()=>{const next=splitWallSegment(element,Math.floor((element.points.length-2)/2));change(m=>({...m,elements:replaceRecord(m.elements,element.id,()=>next)}),true,"Split wall segment");}}>Insert midpoint</CButton></div>}
       {element.kind==="door"&&<CSelect label="Door type" value={element.doorType||"standard"} options={statuses("standard","airlock","blast","double","hatch")} onChange={doorType=>editElement({...element,doorType})}/>}
       <strong>{element.kind} · {layerNames[element.layer]}</strong><label className="studio-color-row">Color <input type="color" aria-label="Object color" value={element.color} onChange={e=>editElement({...element,color:e.target.value})}/></label>{number("Object size",element.size,1,40,size=>editElement({...element,size}))}
       {element.kind==="text"&&<CField label="Text" value={element.text} onChange={text=>editElement({...element,text})}/>}
       {element.kind==="stamp"&&<CSelect label="Stamp" value={element.stamp} options={stamps.map(s=>({value:s,label:s}))} onChange={stamp=>editElement({...element,stamp})}/>}
       {element.kind==="door"&&<CButton variant="primary" onClick={()=>editElement({...element,open:!element.open})}>{element.open?"Close door":"Open door"}</CButton>}
       {element.layer!=="notes"&&toggle("Share object with players",element.shared,shared=>editElement({...element,shared}))}<CButton variant="danger" onClick={()=>deleteElement(element.id)}>Delete object</CButton>
      </fieldset><CButton onClick={()=>selectElement("")}>Map settings</CButton></>:<>
       <MapLinks map={map} maps={maps} journal={campaign.journal} update={patch}/><JournalRead entry={campaign.journal.find(n=>n.id===map.journalId)}/><CField label="Map name" value={map.name} onChange={name=>patch({name})}/><CSelect label="Map type" value={map.kind} options={statuses("deck","tactical","location","system")} onChange={kind=>patch({kind:kind as MapRecord["kind"]})}/>
       <CButton onClick={()=>setTab("grid")}>Grid alignment & settings</CButton>
       <CButton onClick={()=>setTab("assets")}>Import / select background</CButton><CButton disabled={!map.image||!editable(map.layers,"background")||map.layers.fog.locked} onClick={()=>patch({image:"",revealed:[],fogState:null,calibration:null})}>Remove background</CButton>
       <fieldset className="studio-fieldset" disabled={!editable(map.layers,"fog")}>{toggle("Enable fog of war",map.fog,fog=>{if(confirmFogDisabled(map,fog))patch({fog});})}{map.fog&&<div className="map-action-row"><CButton onClick={()=>change(m=>applyFog(m,"",{kind:"all"},true))}>Reveal all</CButton><CButton onClick={()=>change(m=>applyFog(m,"",{kind:"all"},false))}>Hide all</CButton></div>}</fieldset>
       <CField label="Player briefing" value={map.description} onChange={description=>patch({description})} multiline/><CField label="Warden-only notes" value={map.notes} onChange={notes=>patch({notes})} multiline/>
       <CButton variant="danger" onClick={()=>confirmedDelete(map.name,()=>{setGame(g=>updateCampaign(g,c=>({...c,maps:c.maps.filter(m=>m.id!==map.id)})));setMapId("");})}>Delete map</CButton>
     </>}
    </CampaignPanel>}
    {tab==="grid"&&<CampaignPanel title="Grid alignment"><GridSettings map={map} change={change}/><GridCalibrationControls map={map} change={change} advanced={advanced} setTool={advancedTool}/></CampaignPanel>}
    {tab==="fog"&&<CampaignPanel title="Exploration & visibility"><FogControls map={map} change={change} advanced={advanced} setTool={advancedTool} audiences={audienceOptions(game,characters,map)}/></CampaignPanel>}
    {tab==="lighting"&&<CampaignPanel title="Lighting"><LightingControls map={map} change={change} advanced={advanced} setTool={advancedTool}/></CampaignPanel>}
    {tab==="assets"&&<CampaignPanel title="Asset library" action={<span className="campaign-count">{assets.length}</span>}><div className="studio-build-section"><strong>Placement</strong><div className="studio-placement-grid">{number("Width (cells)",assetW,.5,8,setAssetW,.5)}{number("Height (cells)",assetH,.5,8,setAssetH,.5)}{number("Rotation",assetRotation,-360,360,setAssetRotation,15)}</div>{toggle("Repeat placement",repeatAsset,setRepeatAsset)}<p className="map-hint">Place prop for furniture or Place token for actors. Objects and Environments drag onto the furniture layer.</p></div><AssetPanel assets={assets} setAssets={setAssets} entities={entities} onBackground={applyBackground} onToken={a=>beginAsset(a,"token")} onProp={a=>beginAsset(a,"prop")} onReplace={a=>{if(element?.image&&element.layer==="objects")editElement({...element,image:a.token});else replaceArt(a);}} canReplace={!!marker&&editable(map.layers,"tokens")||!!element?.image&&element.layer===layer&&!!canEdit&&!element.locked}/></CampaignPanel>}
   </aside></div>}
  </>}
 </div>
}
