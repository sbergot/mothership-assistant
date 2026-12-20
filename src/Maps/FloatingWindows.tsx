import {useEffect,useRef,useState,type PointerEvent} from "react";
import {createPortal} from "react-dom";
import {clampWindow,normalizeLayout,snapWindow,windowKey,type WindowRect,type WindowLayout} from "./windowState";
import "./floating.css";
const specs=[
 ["library",".map-library-bar","Map library", "library"],["publication",".map-topline,.studio-map-status","Map status","library"],
 ["tools",".map-tools,.studio-toolbar","Tools","tools"],["options",".studio-canvas-controls","Tool options","tools"],
 ["inspector",".map-inspector,.studio-inspector","Inspector","inspector"],["objects",".studio-object-list,.player-map-objects","Objects","objects"],
 ["minimap",".map-minimap","Navigation","minimap"],["hud",".map-token-hud","Token actions","hud"],["chat",".session-message-column","Session chat","chat"]
] as const;
type Target={id:string;title:string;group:string;el:HTMLElement;mount:HTMLElement};
function read(scope:string){try{return normalizeLayout(JSON.parse(localStorage.getItem(windowKey(scope))||"{}"));}catch{return {};}}
export function FloatingWindows({root,scope,reset,preset,groups}:{root:React.RefObject<HTMLDivElement>;scope:string;reset:number;preset:string;groups:string}){
 const [layout,setLayout]=useState<WindowLayout>(()=>read(scope)),[targets,setTargets]=useState<Target[]>([]),[size,setSize]=useState({w:innerWidth,h:innerHeight,top:60});
 const cache=useRef(new Map<HTMLElement,Target>()),current=useRef(layout);current.current=layout;
 const drag=useRef<{id:string;start:WindowRect;x:number;y:number;resize:boolean;pointer:number}|null>(null);
 const save=()=>{try{localStorage.setItem(windowKey(scope),JSON.stringify(current.current));}catch{}};
 const priorReset=useRef(reset);useEffect(()=>{if(priorReset.current!==reset){priorReset.current=reset;setLayout({});}},[reset]);
 const oldGroups=useRef(groups);useEffect(()=>{if(oldGroups.current!==groups){const previous=oldGroups.current.split(" "),now=groups.split(" ");oldGroups.current=groups;setLayout(l=>Object.fromEntries(Object.entries(l).map(([id,r])=>[id,now.includes(targets.find(t=>t.id===id)?.group||"")&&!previous.includes(targets.find(t=>t.id===id)?.group||"")?{...r,closed:false}:r])));}},[groups,targets]);
 useEffect(()=>{const el=root.current;if(!el)return;
  const raise=(event:globalThis.PointerEvent)=>{const node=(event.target as Element|null)?.closest?.("[data-floating-id]") as HTMLElement|null;if(!node||!cache.current.has(node))return;const id=node.dataset.floatingId!;setLayout(prev=>{const r=prev[id]||{x:parseFloat(node.style.getPropertyValue("--fw-x")),y:parseFloat(node.style.getPropertyValue("--fw-y")),w:parseFloat(node.style.getPropertyValue("--fw-w")),h:parseFloat(node.style.getPropertyValue("--fw-h"))};const max=Math.max(0,...Object.values(prev).map(v=>v.z||0));return (r.z||0)===max?prev:{...prev,[id]:{...r,z:max+1}};});};document.addEventListener("pointerdown",raise,true);
  const scan=()=>{const found:Target[]=[];function add(id:string,title:string,group:string,node:Element|null){if(!(node instanceof HTMLElement)||found.some(t=>t.el===node))return;let target=cache.current.get(node);if(!target){const mount=document.createElement("div");mount.className="float-title-mount";node.prepend(mount);node.dataset.floatingId=id;target={id,title,group,el:node,mount};cache.current.set(node,target);}else if(!node.contains(target.mount))node.prepend(target.mount);found.push(target);}
   for(const [id,selector,title,group] of specs) add(id,title,group,id==="chat"?document.querySelector(selector):el.querySelector(selector));
   for(const node of el.querySelectorAll(".map-marker-list:not(.player-map-objects)")){const door=node.querySelector("strong")?.textContent?.startsWith("Door controls");add(door?"doors":"objects",door?"Door controls":"Objects","objects",node);}
   for(const [node,t] of cache.current)if(!found.some(x=>x.el===node)){t.mount.remove();delete node.dataset.floatingId;node.removeAttribute("data-float-collapsed");node.removeAttribute("data-float-closed");for(const p of ["--fw-x","--fw-y","--fw-w","--fw-h","--fw-z"])node.style.removeProperty(p);cache.current.delete(node);}
   setTargets(prev=>prev.length===found.length&&prev.every((t,i)=>t===found[i])?prev:found);
   const bar=el.querySelector(".immersive-controls");const top=Math.ceil(bar?.getBoundingClientRect().bottom??52)+8;setSize(s=>s.w===innerWidth&&s.h===innerHeight&&s.top===top?s:{w:innerWidth,h:innerHeight,top});
  };
  let frame=0;const queue=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(scan);};const ob=new MutationObserver(queue);ob.observe(document.body,{childList:true,subtree:true});const chat=document.querySelector(".session-message-column")?.parentElement;if(chat&&!el.contains(chat))ob.observe(chat,{childList:true,subtree:true});window.addEventListener("resize",queue);scan();
  return()=>{cancelAnimationFrame(frame);ob.disconnect();document.removeEventListener("pointerdown",raise,true);window.removeEventListener("resize",queue);for(const [node,t] of cache.current){t.mount.remove();delete node.dataset.floatingId;node.removeAttribute("data-float-collapsed");node.removeAttribute("data-float-closed");for(const p of ["--fw-x","--fw-y","--fw-w","--fw-h","--fw-z"])node.style.removeProperty(p);}cache.current.clear();};
 },[root]);
 function defaults(id:string):WindowRect{const {w,h,top}=size;const mobile=w<680;const right=Math.min(340,w-16),left=mobile?8:150;const table:Record<string,WindowRect>={
 library:{x:left,y:top,w:mobile?w-16:490,h:128},publication:{x:left,y:top+136,w:mobile?w-16:490,h:90},
 tools:{x:8,y:top,w:scope==="studio"?145:120,h:scope==="studio"?Math.min(570,h-top-75):Math.min(265,h-top-75)},
 options:{x:left,y:h-150,w:Math.min(w-16,510),h:85},inspector:{x:w-right-8,y:top,w:right,h:Math.min(670,h-top-70)},
 objects:{x:left,y:h-280,w:Math.min(w-16,220),h:205},doors:{x:left+228,y:h-280,w:210,h:205},
 minimap:{x:w-200,y:h-270,w:190,h:205},hud:{x:8,y:h-120,w:Math.min(w-16,480),h:94},chat:{x:8,y:h-450,w:Math.min(w-16,360),h:380}
 };return table[id]||{x:8,y:top,w:280,h:220};}
 function rect(id:string){return clampWindow(layout[id]||defaults(id),size.w,size.h,size.top);}
 useEffect(()=>{for(const t of targets){const r=rect(t.id);for(const [k,v] of Object.entries({x:r.x,y:r.y,w:r.w,h:r.collapsed?34:r.h,z:20+(r.z||0)}))t.el.style.setProperty("--fw-"+k,k==="z"?String(v):v+"px");t.el.dataset.floatCollapsed=String(!!r.collapsed);t.el.dataset.floatClosed=String(!!r.closed);}},[layout,targets,size,preset]);
 useEffect(()=>{const timer=setTimeout(save,125);return()=>clearTimeout(timer);},[layout]);
 useEffect(()=>()=>save(),[]);
 function patch(id:string,update:Partial<WindowRect>){setLayout(l=>({...l,[id]:{...rect(id),...update}}));}
 function start(e:PointerEvent<HTMLElement>,id:string,resize=false){if(e.button!==0)return;e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);const r=rect(id);drag.current={id,start:r,x:e.clientX,y:e.clientY,resize,pointer:e.pointerId};patch(id,{z:Math.min(9999,Math.max(0,...Object.values(layout).map(v=>v.z||0))+1)});}
 function move(e:PointerEvent<HTMLElement>){const d=drag.current;if(!d||d.pointer!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;const r=d.resize?{...d.start,w:d.start.w+dx,h:d.start.h+dy}:{...d.start,x:d.start.x+dx,y:d.start.y+dy};const next=d.resize?clampWindow(r,size.w,size.h,size.top):snapWindow(r,targets.filter(t=>t.id!==d.id).map(t=>rect(t.id)),size.w,size.h,size.top);patch(d.id,{x:next.x,y:next.y,w:next.w,h:next.h});}
 function end(){drag.current=null;save();}
 return <>{targets.map(t=>createPortal(<header className="float-title" aria-label={t.title+" window"}><div className="float-drag" role="button" tabIndex={0} aria-label={"Move "+t.title+" window"} onPointerDown={e=>start(e,t.id)} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onKeyDown={e=>{const delta:{[key:string]:[number,number]}={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]};if(delta[e.key]){e.preventDefault();e.stopPropagation();const [x,y]=delta[e.key];const r=rect(t.id);patch(t.id,clampWindow({...r,x:r.x+x,y:r.y+y},size.w,size.h,size.top));}}}>⠿ {t.title}</div><button type="button" aria-label={(rect(t.id).collapsed?"Expand ":"Minimize ")+t.title} onClick={()=>patch(t.id,{collapsed:!rect(t.id).collapsed})}>{rect(t.id).collapsed?"+":"−"}</button><button type="button" aria-label={"Close "+t.title+" window"} onClick={()=>patch(t.id,{closed:true})}>×</button><button type="button" className="float-resize" title="Drag to resize" aria-label={"Resize "+t.title+" window"} onPointerDown={e=>start(e,t.id,true)} onPointerMove={move} onPointerUp={end} onPointerCancel={end}><span aria-hidden="true" className="float-resize-mark"/></button></header>,t.mount,t.id))}</>;
}
