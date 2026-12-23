import {useState,type ReactNode} from "react";
import {CField,CSelect,CButton,statuses} from "Campaign/CampaignUI";
import type {Marker} from "./mapState";
import type {TokenStyle} from "./studioState";
import type {AssetEntity} from "./AssetPanel";
export function TokenInspector({marker,update,entities,chooseImage,remove,locked,children}:{marker:Marker;update(v:Partial<Marker>):void;entities:AssetEntity[];chooseImage?():void;remove():void;locked:boolean;children?:ReactNode}){
 const [tab,setTab]=useState("Identity");
 const s=marker.style;
 const style=(v:Partial<TokenStyle>)=>update({style:{...s,...v}});
 const bool=(label:string,value:boolean,change:(v:boolean)=>void)=><label className="map-toggle"><input type="checkbox" checked={value} onChange={e=>change(e.target.checked)}/>{label}</label>;
 const number=(label:string,value:number,min:number,max:number,step:number,change:(v:number)=>void,disabled=false)=><label className="studio-field">{label}<input className="input" type="number" aria-label={label} value={value} disabled={disabled} min={min} max={max} step={step} onChange={e=>change(Math.max(min,Math.min(max,Number(e.target.value)||min)))}/></label>;
 return <><nav className="marker-property-tabs" aria-label="Marker properties">{["Identity","Appearance","Status","Notes"].map(t=><button type="button" key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</nav><fieldset className="studio-fieldset marker-properties" disabled={locked}>
   <div className="ta-inspector-art"><div className="ta-inspector-thumb">{s.image?<img src={s.image} alt="Current marker art"/>:<span aria-hidden="true">◇</span>}</div><div className="ta-inspector-actions"><strong>Artwork</strong>{chooseImage&&<CButton variant="primary" onClick={chooseImage}>{s.image?"Change image":"Add image"}</CButton>}</div></div>
   {tab==="Identity"&&<><CField label="Marker name" value={marker.label} onChange={label=>update({label})}/><CSelect label="Marker type" value={marker.kind} options={statuses("pin","crew","npc","hostile","object")} onChange={kind=>update({kind:kind as Marker["kind"],characterId:"",movable:false,liveLink:false,linkedStatus:"",style:{...s,sourceId:""}})}/>
   {bool("Share marker with players",marker.shared,shared=>update({shared}))}
   {["crew","npc","hostile"].includes(marker.kind)&&<CSelect label="Linked entity" value={marker.kind==="crew"?marker.characterId:s.sourceId} options={[{value:"",label:"Unassigned"},...entities.filter(e=>e.kind===marker.kind).map(e=>({value:e.id,label:e.name})),...((marker.kind==="crew"?marker.characterId:s.sourceId)&&!entities.some(e=>e.id===(marker.kind==="crew"?marker.characterId:s.sourceId)&&e.kind===marker.kind)?[{value:marker.kind==="crew"?marker.characterId:s.sourceId,label:"Previously assigned"}]:[])]} onChange={id=>{const e=entities.find(e=>e.id===id&&e.kind===marker.kind);update({label:e?.name||marker.label,characterId:marker.kind==="crew"?id:"",movable:false,liveLink:!!id,linkedStatus:"",style:{...s,sourceId:id,...(e?.maxHealth?{health:e.health??e.maxHealth,maxHealth:e.maxHealth}: {})}});}}/>}
   {(marker.characterId||s.sourceId)&&bool("Synchronize name, health and injury status",marker.liveLink===true,liveLink=>update({liveLink,linkedStatus:""}))}
   {marker.kind==="crew"&&bool("Allow linked player to move",marker.movable,movable=>update({movable:movable&&!!marker.characterId}))}
   {bool("Lock token movement",s.locked,locked=>style({locked}))}
   </>}{tab==="Appearance"&&<><div className="map-number-fields">{number("X (%)",+(marker.x*100).toFixed(2),0,100,.1,x=>update({x:x/100,lastPath:undefined}),s.locked)}{number("Y (%)",+(marker.y*100).toFixed(2),0,100,.1,y=>update({y:y/100,lastPath:undefined}),s.locked)}{number("Width (cells)",s.widthCells,.5,8,.5,widthCells=>style({widthCells}),s.locked)}{number("Height (cells)",s.heightCells,.5,8,.5,heightCells=>style({heightCells}),s.locked)}{number("Rotation (°)",s.rotation,-360,360,5,rotation=>style({rotation}))}</div>
   <CSelect label="Token footprint" value={s.widthCells===s.heightCells&&[.5,1,2,3,4].includes(s.widthCells)?String(s.widthCells):"custom"} options={[{value:"custom",label:"Custom footprint"},...([.5,1,2,3,4].map(n=>({value:String(n),label:n+" × "+n+" cells"})))]} onChange={v=>{if(v!=="custom"&&!s.locked)style({widthCells:Number(v),heightCells:Number(v)});}}/><div className="studio-color-row"><label>Border <input type="color" aria-label="Token border color" value={s.border} onChange={e=>style({border:e.target.value})}/></label><label>Color <input type="color" aria-label="Token color" value={s.color} onChange={e=>style({color:e.target.value})}/></label></div>
   {bool("Show name label",s.showLabel,showLabel=>style({showLabel}))}</>}{tab==="Status"&&<>{bool("Show health indicator",s.showHealth,showHealth=>style({showHealth}))}
   {s.showHealth&&<div className="map-number-fields">{number("Health",s.health,0,999,1,health=>style({health}))}{number("Max health",s.maxHealth,1,999,1,maxHealth=>style({maxHealth}))}</div>}
   <CField label="Status indicator" value={s.status} onChange={status=>style({status})} placeholder="Wounded, injured…"/>
   </>}{tab==="Notes"&&<><CField label="Player details" value={marker.details} onChange={details=>update({details})} multiline/><CField label="Private marker notes" value={marker.notes} onChange={notes=>update({notes})} multiline/>
   {children}</>}{tab==="Identity"&&<CButton variant="danger" onClick={remove}>Delete marker</CButton>}
 </fieldset>{locked&&<p className="map-hint">Unlock and show the token layer to edit this marker.</p>}</>
}
