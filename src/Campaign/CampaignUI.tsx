import { ReactNode, useState } from "react";

export function CampaignPanel({title,action,children,className=""}:{title:string;action?:ReactNode;children:ReactNode;className?:string}) {
  return <section className={`campaign-panel ${className}`}><header className="campaign-panel-header"><h2>{title}</h2>{action}</header><div className="campaign-panel-body">{children}</div></section>;
}
export function CButton({children,onClick,disabled=false,variant="normal",type="button",label}:{children:ReactNode;onClick?:()=>void;disabled?:boolean;variant?:"normal"|"primary"|"danger";type?:"button"|"submit";label?:string}) {
  return <button type={type} onClick={onClick} disabled={disabled} aria-label={label} className={`campaign-button campaign-button-${variant}`}>{children}</button>;
}
export function CField({label,value,onChange,placeholder="",multiline=false,type="text",disabled=false}:{label:string;value:string;onChange:(value:string)=>void;placeholder?:string;multiline?:boolean;type?:string;disabled?:boolean}) {
  return <label className="campaign-field"><span>{label}</span>{multiline?<textarea aria-label={label} className="input" value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} rows={4} disabled={disabled}/>:<input aria-label={label} className="input" type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} disabled={disabled}/>}</label>;
}
export function CSelect({label,value,onChange,options,disabled=false}:{label:string;value:string;onChange:(value:string)=>void;options:{value:string;label:string}[];disabled?:boolean}) {
  return <label className="campaign-field"><span>{label}</span><select aria-label={label} className="input" value={value} onChange={e=>onChange(e.target.value)} disabled={disabled}>{options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>;
}
export function ShareToggle({checked,onChange,label="Share with players",disabled=false}:{checked:boolean;onChange:(value:boolean)=>void;label?:string;disabled?:boolean}) {
  return <label className="campaign-share-toggle"><input aria-label={label} type="checkbox" disabled={disabled} checked={checked} onChange={e=>onChange(e.target.checked)}/><span><strong>{label}</strong><small>{checked?"Visible in player campaign briefing":"Private to the Warden"}</small></span></label>;
}
export function CStatus({value}:{value:string}) {return <span className={`campaign-status campaign-status-${value.toLowerCase().replace(/[^a-z0-9-]/g,"-")}`}>{value.replace(/-/g," ")}</span>;}
export const statuses=(...values:string[])=>values.map(value=>({value,label:value[0].toUpperCase()+value.slice(1)}));
export function Empty({children}:{children:ReactNode}){return <p className="campaign-empty">{children}</p>;}
export function confirmedDelete(name:string,action:()=>void){if(window.confirm(`Delete "${name || "this record"}"? This cannot be undone.`)) action();}
export function RecordBrowser<T extends {id:string}>({title,items,selectedId,onSelect,onCreate,createLabel,placeholder,name,summary,status,children,extra}:{title:string;items:T[];selectedId:string;onSelect:(id:string)=>void;onCreate:(title:string)=>void;createLabel:string;placeholder:string;name:(item:T)=>string;summary?:(item:T)=>string;status?:(item:T)=>string;children:ReactNode;extra?:ReactNode}) {
  const [draft,setDraft]=useState(""),[query,setQuery]=useState("");
  const filtered=items.filter(item=>`${name(item)} ${summary?.(item)??""} ${status?.(item)??""}`.toLowerCase().includes(query.toLowerCase().trim()));
  return <div className="campaign-browser">
    <CampaignPanel title={title} action={<span className="campaign-count">{items.length}</span>}>
      <form className="campaign-create" onSubmit={e=>{e.preventDefault();if(!draft.trim())return;onCreate(draft.trim());setDraft("");setQuery("");}}>
        <input aria-label={placeholder} className="input" placeholder={placeholder} value={draft} onChange={e=>setDraft(e.target.value)} maxLength={150}/>
        {extra}
        <CButton type="submit" variant="primary" disabled={!draft.trim()}>{createLabel}</CButton>
      </form>
      {items.length>0&&<input className="input campaign-search" aria-label={`Search ${title.toLowerCase()}`} placeholder="Search..." type="search" value={query} onChange={e=>setQuery(e.target.value)}/>}
      <div className="campaign-record-list">
        {filtered.length?filtered.map(item=><button type="button" className={`campaign-record ${item.id===selectedId?"is-selected":""}`} key={item.id} aria-current={item.id===selectedId?"true":undefined} onClick={()=>onSelect(item.id)}><span className="campaign-record-copy"><strong>{name(item)||"Untitled"}</strong>{summary&&<small>{summary(item)}</small>}</span>{status&&<CStatus value={status(item)}/>}</button>):<Empty>{items.length?"No matching records.":"No records yet."}</Empty>}
      </div>
    </CampaignPanel>
    <div className="campaign-detail">{children}</div>
  </div>;
}
export function displayDate(value:string) {
  if(!value) return "Not scheduled";
  if(/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date=new Date(value);return Number.isFinite(date.getTime())?date.toLocaleString([], {dateStyle:"medium",timeStyle:"short"}):value;
}
