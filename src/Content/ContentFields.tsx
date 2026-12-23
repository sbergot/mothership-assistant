import {useState,type ReactNode} from "react";
import {damageLabel,rollEntry,type Entry,type Kind} from "./pack";
import {singular,kindGlyph} from "./studioState";
export function Field({label,value,onChange,multiline=false,hint,maxLength,required=false,onBlur}:{label:string;value:string;onChange:(v:string)=>void;multiline?:boolean;hint?:string;maxLength?:number;required?:boolean;onBlur?:()=>void}){return <label className="cp-field"><span>{label}{required&&<span className="cp-required"> *</span>}</span>{multiline?<textarea className="input" value={value} maxLength={maxLength} onBlur={onBlur} onChange={e=>onChange(e.target.value)}/>:<input className="input" value={value} maxLength={maxLength} onBlur={onBlur} onChange={e=>onChange(e.target.value)}/>} {hint&&<small>{hint}</small>}</label>;}
export function Num({label,value,onChange,min,max,hint}:{label:string;value:number;onChange:(n:number)=>void;min:number;max:number;hint?:string}){return <label className="cp-field"><span>{label}</span><input className="input" type="number" min={min} max={max} step={1} value={Number.isFinite(value)?value:""} onChange={e=>onChange(e.target.value===""?min:Number(e.target.value))}/>{hint&&<small>{hint}</small>}</label>;}
export function Select({label,value,onChange,options}:{label:string;value:string;onChange:(s:string)=>void;options:(string|[string,string])[]}){return <label className="cp-field"><span>{label}</span><select className="input" value={value} onChange={e=>onChange(e.target.value)}>{options.map(o=>{const [key,label]=typeof o==="string"?[o,o]:o;return <option value={key} key={key}>{label}</option>;})}</select></label>;}
export function Action({children,onClick,primary=false,danger=false,disabled=false,title}:{children:ReactNode;onClick:()=>void;primary?:boolean;danger?:boolean;disabled?:boolean;title?:string}){return <button type="button" className={"cp-btn"+(primary?" primary":"")+(danger?" danger":"")} onClick={onClick} disabled={disabled} title={title}>{children}</button>;}
export function KindIcon({kind}:{kind:Kind}){return <span className="cp-kind-icon" aria-hidden="true">{kindGlyph[kind]}</span>;}
export function isGear(e:Entry){return ["weapon","equipment","armor"].includes(e.kind);}
export function statSummary(e:Entry):[string,string][]{
 switch(e.kind){
 case "weapon":return [["Damage",damageLabel(e)],["Range",e.range],["Magazine",e.magazine?String(e.magazine):"None"],["Credits",String(e.cost)]];
 case "armor":return [["Armor",e.ap+" AP"],["Credits",String(e.cost)]];
 case "equipment":return [["Credits",String(e.cost)]];
 case "npc":return [["Combat",String(e.combat)],["Instinct",String(e.instinct)],["Wounds",String(e.wounds)]];
 case "creature":return [["Combat",String(e.combat)],["Instinct",String(e.instinct)],["Health",String(e.health)],["Wounds",String(e.wounds)],["Damage",damageLabel(e)]];
 case "map":return [["Grid",e.cols+" × "+e.rows],["Rooms",String(e.rooms.length)]];
 case "table":return [["Results",String(e.options.length)]];
 case "action":return [["Roll","d"+e.dice]];
 default:return [];
 }
}
export function MapPreview({entry,selected=-1,onSelect}:{entry:Entry;selected?:number;onSelect?:(i:number)=>void}){
 const c=Math.max(2,Math.min(96,entry.cols||2)),r=Math.max(2,Math.min(96,entry.rows||2));return <svg className="cp-map-preview" viewBox={`0 0 ${c*20} ${r*20}`} role="img" aria-label="Map room layout preview">
 <rect width={c*20} height={r*20} fill="#242a30"/>{entry.images?.background&&<image href={entry.images.background} width={c*20} height={r*20} preserveAspectRatio="none"/>}
 {Array.from({length:c+1},(_,i)=><path key={"x"+i} d={`M${i*20} 0 V${r*20}`} stroke="#41494f" strokeWidth=".6"/>)}
 {Array.from({length:r+1},(_,i)=><path key={"y"+i} d={`M0 ${i*20} H${c*20}`} stroke="#41494f" strokeWidth=".6"/>)}
 {entry.rooms.map((room,i)=><g key={i} onClick={onSelect?()=>onSelect(i):undefined} style={onSelect?{cursor:"pointer"}:undefined}><rect x={room.x*20} y={room.y*20} width={Math.max(0,room.width)*20} height={Math.max(0,room.height)*20} fill={selected===i?"#bba05e":"#4d626a"} fillOpacity={entry.images?.background ? .35:1} stroke={selected===i?"#f5d378":"#9eb1b5"} strokeWidth="1.5"/><text x={(room.x+room.width/2)*20} y={(room.y+room.height/2)*20} textAnchor="middle" dominantBaseline="middle" fontSize="7" fill="#fff">{room.name.slice(0,22)}</text></g>)}
 </svg>;
}
export function EntryPreview({entry,native=false,allowTest=false}:{entry:Entry;native?:boolean;allowTest?:boolean}){
 const [result,setResult]=useState("");return <div className="cp-entry-preview"><div className="cp-preview-type"><KindIcon kind={entry.kind}/><span>{singular[entry.kind]}</span>{!native&&<span className={"cp-pill "+(entry.public&&isGear(entry)?"positive":"")}>{entry.public&&isGear(entry)?"Player catalog":"Private"}</span>}</div><h3>{entry.name||"Unnamed entry"}</h3>
 {(entry.images?.artwork||entry.images?.portrait||entry.images?.token)&&<img className="cp-entry-art" alt={entry.name+" illustration"} src={entry.images.artwork||entry.images.portrait||entry.images.token}/>}
 {entry.images?.token&&(entry.images.artwork||entry.images.portrait)&&<div className="cp-token-preview"><img src={entry.images.token} alt="Map token"/><span>Map token</span></div>}
 {<dl className="cp-stat-grid">{(native&&isGear(entry)?[["Credits",String(entry.cost)]]:statSummary(entry)).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
 {entry.description&&<p className="cp-description">{entry.description}</p>}{entry.tags.length>0&&<div className="cp-tags">{entry.tags.map((t,i)=><span key={i}>{t}</span>)}</div>}
 {entry.kind==="map"&&<MapPreview entry={entry}/>}
 {entry.kind==="table"&&<ol className="cp-preview-results">{entry.options.map((o,i)=><li key={i}>{o||"Empty result"}</li>)}</ol>}
 {allowTest&&["table","action"].includes(entry.kind)&&<><Action disabled={entry.kind==="table"&&!entry.options.length} onClick={()=>setResult(rollEntry(entry))}>Test roll</Action>{result&&<div role="status" className="cp-result">{result}</div>}</>}
 </div>;
}
