import {useRef,useState,type ReactNode} from "react";
import {checklistProgress,toggleChecklist} from "./journalState";

/** Small Markdown subset only. React escapes every text node; HTML is never interpreted. */
function inline(text:string):ReactNode[]{
 const parts=text.split(/(\*\*[^*\n]+\*\*|_[^_\n]+_|`[^`\n]+`)/g);
 return parts.map((p,i)=>p.startsWith("**")&&p.endsWith("**")&&p.length>4?<strong key={i}>{p.slice(2,-2)}</strong>:p.startsWith("_")&&p.endsWith("_")&&p.length>2?<em key={i}>{p.slice(1,-1)}</em>:p.startsWith("`")&&p.endsWith("`")&&p.length>2?<code key={i}>{p.slice(1,-1)}</code>:p);
}
export function NotePreview({body,onChange}:{body:string;onChange?:(body:string)=>void}){
 if(!body.trim())return <p className="journal-empty">No content yet.</p>;
 const blocks:ReactNode[]=[],lines=body.split("\n");
 for(let i=0;i<lines.length;i++){
  const line=lines[i],heading=/^(#{1,3})\s+(.+)$/.exec(line),check=/^\s*[-*] \[([ xX])\]\s(.*)$/.exec(line),bullet=/^\s*[-*]\s+(.*)$/.exec(line),number=/^\s*(\d+)\.\s+(.*)$/.exec(line);
  if(heading){blocks.push(heading[1].length===1?<h2 key={i}>{inline(heading[2])}</h2>:<h3 key={i}>{inline(heading[2])}</h3>);}
  else if(check){const index=i;blocks.push(<label className="journal-task" key={i}><input type="checkbox" checked={check[1]!==" "} disabled={!onChange} onChange={()=>onChange?.(toggleChecklist(body,index))}/><span className={check[1]!==" "?"is-complete":""}>{inline(check[2]||"Task")}</span></label>);}
  else if(bullet||number)blocks.push(<p className="journal-bullet" key={i}><span>{number?number[1]+".":"•"}</span><span>{inline((bullet??number)![bullet?1:2])}</span></p>);
  else if(/^>\s?/.test(line))blocks.push(<blockquote key={i}>{inline(line.replace(/^>\s?/,""))}</blockquote>);
  else if(/^---+$/.test(line))blocks.push(<hr key={i}/>);
  else blocks.push(line?<p key={i}>{inline(line)}</p>:<div className="journal-line-break" key={i}/>);
 }
 return <div className="journal-preview-content">{blocks}</div>;
}
export function NoteContent({body,onChange}:{body:string;onChange:(body:string)=>void}){
 const ref=useRef<HTMLTextAreaElement>(null),[preview,setPreview]=useState(false);
 const progress=checklistProgress(body);
 function format(prefix:string,suffix="",line=false){
  const el=ref.current;if(!el)return;
  let start=el.selectionStart,end=el.selectionEnd;
  if(line)start=start===0?0:body.lastIndexOf("\n",start-1)+1;
  const selection=body.slice(start,end),replacement=line?selection.split("\n").map(v=>prefix+v).join("\n"):prefix+(selection||"text")+suffix;
  onChange(body.slice(0,start)+replacement+body.slice(end));
  window.requestAnimationFrame(()=>{el.focus();el.setSelectionRange(start+prefix.length,start+replacement.length-suffix.length);});
 }
 const tools=[{label:"Bold",text:"B",do:()=>format("**","**")},{label:"Italic",text:"I",do:()=>format("_","_")},{label:"Heading",text:"H",do:()=>format("## ","",true)},{label:"Bulleted list",text:"• List",do:()=>format("- ","",true)},{label:"Numbered list",text:"1. List",do:()=>format("1. ","",true)},{label:"Checklist",text:"☐ Task",do:()=>format("- [ ] ","",true)},{label:"Quote",text:"❯ Quote",do:()=>format("> ","",true)},{label:"Inline code",text:"Code",do:()=>format("`","`")}];
 return <div className="journal-content">
  <div className="journal-content-header"><div className="journal-segment"><button type="button" aria-pressed={!preview} onClick={()=>setPreview(false)}>Write</button><button type="button" aria-pressed={preview} onClick={()=>setPreview(true)}>Read / checklist</button></div>{progress.total>0&&<span className="journal-task-count">{progress.done}/{progress.total} tasks</span>}</div>
  {!preview?<><div className="journal-format-toolbar" aria-label="Note formatting">{tools.map(t=><button type="button" key={t.label} title={t.label} aria-label={t.label} onMouseDown={e=>e.preventDefault()} onClick={t.do}>{t.text}</button>)}</div><textarea className="input journal-body" ref={ref} aria-label="Entry content" value={body} onChange={e=>onChange(e.target.value)} placeholder="Write a log, capture a clue, or build a checklist…" spellCheck/></>:<div className="journal-reading-pane"><NotePreview body={body} onChange={onChange}/></div>}
  <div className="journal-content-footer"><span>{body.trim()?body.trim().split(/\s+/).length:0} words</span><span>Changes saved as you type</span></div>
 </div>;
}
