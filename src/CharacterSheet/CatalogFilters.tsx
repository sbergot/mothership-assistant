import {useState} from "react";
type Item={id:string;name:string;contentSource?:{packId:string};weaponType?:string;description?:string;notes?:string;special?:string};
export function useCatalogFilters<T extends Item>(items:T[]){
 const [query,setQuery]=useState(""),[source,setSource]=useState("all");
 const sources=[...new Set(items.map(x=>x.contentSource?.packId??(x.id.startsWith("base-")?"core":"local")))].sort();
 const matches=(item:T)=>{const origin=item.contentSource?.packId??(item.id.startsWith("base-")?"core":"local");return (source==="all"||origin===source)&&[item.name,item.weaponType,item.description,item.special,item.notes,origin].some(x=>String(x??"").toLowerCase().includes(query.trim().toLowerCase()));};
 const count=items.filter(matches).length;
 const controls=<div className="catalog-filter-toolbar"><label>Search catalog<input className="input" aria-label="Search catalog" placeholder="Name, source or description…" value={query} onChange={e=>setQuery(e.target.value)}/></label><label>Source<select className="input" aria-label="Catalog source" value={source} onChange={e=>setSource(e.target.value)}><option value="all">All sources</option>{sources.map(s=><option key={s} value={s}>{s==="core"?"Core rules":s==="local"?"Local custom":s}</option>)}</select></label><small>{count} results</small>{count===0&&<button type="button" className="sheet-outline-button" onClick={()=>{setQuery("");setSource("all");}}>Clear filters</button>}</div>;
 return {matches,controls,count};
}
