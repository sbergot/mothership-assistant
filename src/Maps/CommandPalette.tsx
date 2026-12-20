import {useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
export type Command={label:string;hint?:string;group:string;run():void};
export function CommandPalette({commands,close}:{commands:Command[];close():void}){
 const [query,setQuery]=useState(""),[index,setIndex]=useState(0),input=useRef<HTMLInputElement>(null);
 const matches=commands.filter(c=>(c.label+" "+c.group+" "+(c.hint||"")).toLowerCase().includes(query.trim().toLowerCase()));
 useEffect(()=>{input.current?.focus();},[]);
 useEffect(()=>{document.querySelector(".map-command-palette .is-current")?.scrollIntoView({block:"nearest"});},[index]);
 const run=(c?:Command)=>{if(c){close();c.run();}};
 return createPortal(<div className="map-command-backdrop" onPointerDown={e=>{if(e.target===e.currentTarget)close();}}><section className="map-command-palette" role="dialog" aria-modal="true" aria-label="Map commands" onKeyDown={e=>{
  if(e.key==="Escape"){e.preventDefault();e.stopPropagation();close();}
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();setIndex(i=>Math.max(0,Math.min(matches.length-1,i+(e.key==="ArrowDown"?1:-1))));}
  if(e.key==="Enter"&&e.target===input.current){e.preventDefault();run(matches[index]);}
  if(e.key==="Tab"){e.preventDefault();input.current?.focus();}
 }}><header><strong>Map commands</strong><button type="button" aria-label="Close commands" onClick={close}>Esc</button></header><input ref={input} aria-label="Search map commands" placeholder="Find a tool or action…" value={query} onChange={e=>{setQuery(e.target.value);setIndex(0);}}/><div className="map-command-results">{matches.length?matches.map((c,i)=><button key={c.label} type="button" className={index===i?"is-current":""} onMouseEnter={()=>setIndex(i)} onClick={()=>run(c)}><span><small>{c.group}</small>{c.label}</span>{c.hint&&<kbd>{c.hint}</kbd>}</button>):<p>No matching commands.</p>}</div><footer>↑ ↓ Navigate · Enter Run · Esc Close</footer></section></div>,document.body);
}
