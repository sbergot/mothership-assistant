import {useEffect,useRef,useState,type PointerEvent} from "react";
import {createPortal} from "react-dom";
import {clampWindow,normalizeLayout,snapWindow,dockLayout,windowKey,legacyWindowKey,migrateWindowLayout,resizeWindow,resizeEdges,windowMinimum,WINDOW_TITLE_HEIGHT,type ResizeEdge,type WindowRect,type WindowLayout} from "./windowState";
import "./floating.css";
const specs=[
 ["library",".map-library-bar","Map library", "library"],["publication",".map-topline,.studio-map-status","Map status","library"],
 ["tools",".map-tools,.studio-toolbar","Tools","tools"],["options",".studio-canvas-controls","Tool options","tools"],
 ["inspector",".map-inspector,.studio-inspector","Inspector","inspector"],["objects",".studio-object-list,.player-map-objects","Objects","objects"],
 ["minimap",".map-minimap","Navigation","minimap"],["hud",".map-token-hud","Token actions","hud"],["journal",".jn-map-panel","Journal","journal"],["chat",".session-message-column","Session chat","chat"]
] as const;
type Target={id:string;title:string;group:string;el:HTMLElement;mount:HTMLElement};
function read(scope:string){try{const saved=localStorage.getItem(windowKey(scope));return saved!==null?normalizeLayout(JSON.parse(saved)):migrateWindowLayout(JSON.parse(localStorage.getItem(legacyWindowKey(scope))||"{}"));}catch{return {};}}
const labels:Record<ResizeEdge,string>={n:"top",s:"bottom",e:"right",w:"left",ne:"top right",nw:"top left",se:"bottom right",sw:"bottom left"};
export function FloatingWindows({root,scope,reset,preset,groups}:{root:React.RefObject<HTMLDivElement>;scope:string;reset:number;preset:string;groups:string}){
 const [layout,setLayout]=useState<WindowLayout>(()=>read(scope)),[targets,setTargets]=useState<Target[]>([]),[size,setSize]=useState({w:innerWidth,h:innerHeight,top:60});
 const cache=useRef(new Map<HTMLElement,Target>()),current=useRef(layout);current.current=layout;
 const drag=useRef<{id:string;start:WindowRect;x:number;y:number;edge?:ResizeEdge;pointer:number}|null>(null);
 const save=()=>{try{localStorage.setItem(windowKey(scope),JSON.stringify(current.current));}catch{}};
 const priorReset=useRef(reset);useEffect(()=>{if(priorReset.current!==reset){priorReset.current=reset;setLayout({});}},[reset]);
 useEffect(()=>{const reopen=(event:Event)=>{const d=(event as CustomEvent).detail;if(d?.scope!==scope)return;const ids=targets.filter(t=>t.group===d.group).map(t=>t.id);setLayout(l=>Object.fromEntries(Object.entries(l).map(([id,r])=>[id,ids.includes(id)?{...r,closed:false,collapsed:false}:r])));};window.addEventListener("mothership-map-reopen",reopen);return()=>window.removeEventListener("mothership-map-reopen",reopen);},[scope,targets]);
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
  let frame=0;const queue=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(scan);};const ob=new MutationObserver(queue);ob.observe(document.body,{childList:true,subtree:true});const chat=document.querySelector(".session-message-column")?.parentElement;if(chat&&!el.contains(chat))ob.observe(chat,{childList:true,subtree:true});const ro=new ResizeObserver(queue);const bar=el.querySelector(".immersive-controls");if(bar)ro.observe(bar);window.addEventListener("resize",queue);scan();
  return()=>{cancelAnimationFrame(frame);ob.disconnect();ro.disconnect();document.removeEventListener("pointerdown",raise,true);window.removeEventListener("resize",queue);for(const [node,t] of cache.current){t.mount.remove();delete node.dataset.floatingId;node.removeAttribute("data-float-collapsed");node.removeAttribute("data-float-closed");for(const p of ["--fw-x","--fw-y","--fw-w","--fw-h","--fw-z"])node.style.removeProperty(p);}cache.current.clear();};
 },[root]);
 function defaults(id:string):WindowRect{
  const {w,h,top}=size,player=scope.startsWith("player"),studio=scope==="studio",mobile=w<680;
  const right=Math.min(studio?440:400,w-16,Math.max(320,w*.42)),left=mobile?8:studio?168:146,libraryW=Math.min(w-16,player?270:310),libraryH=player?94:164,publicationH=player?74:studio?112:96;
  const table:Record<string,WindowRect>={
   library:{x:left,y:top,w:libraryW,h:libraryH},publication:{x:left,y:top+libraryH+8,w:libraryW,h:publicationH},
   tools:{x:8,y:top,w:studio?150:130,h:Math.min(studio?520:242,h-top-75)},
   options:{x:left,y:h-182,w:Math.min(w-16,420),h:108},
   inspector:{x:w-right-8,y:top,w:right,h:Math.min(700,h-top-84)},
   objects:{x:left,y:h-274,w:Math.min(w-16,220),h:196},
   doors:{x:left+228,y:h-274,w:190,h:166},
   minimap:{x:w-188,y:h-238,w:180,h:170},
   journal:{x:Math.max(8,w-430),y:top+12,w:Math.min(w-16,410),h:Math.min(520,h-top-20)},hud:{x:8,y:h-122,w:Math.min(w-16,360),h:88},chat:{x:8,y:h-400,w:Math.min(w-16,320),h:310}
  };return table[id]||{x:8,y:top,w:280,h:220};
 }
 const docked=dockLayout(layout,targets.filter(t=>groups.split(" ").includes(t.group)||t.group==="hud").map(t=>t.id),size.w,size.h,size.top);
 function rect(id:string){return docked[id]||clampWindow(layout[id]||defaults(id),size.w,size.h,size.top,windowMinimum(id));}
 useEffect(()=>{for(const t of targets){const r=rect(t.id);for(const [k,v] of Object.entries({x:r.x,y:r.y,w:r.w,h:r.collapsed?WINDOW_TITLE_HEIGHT:r.h,z:20+(r.z||0)}))t.el.style.setProperty("--fw-"+k,k==="z"?String(v):v+"px");t.el.dataset.floatCollapsed=String(!!r.collapsed);t.el.dataset.floatClosed=String(!!r.closed);}},[layout,targets,size,preset,groups]);
 useEffect(()=>{const timer=setTimeout(save,125);return()=>clearTimeout(timer);},[layout]);
 useEffect(()=>()=>save(),[]);
 function patch(id:string,update:Partial<WindowRect>){setLayout(l=>({...l,[id]:{...(l[id]||rect(id)),...update}}));}
 function start(e:PointerEvent<HTMLElement>,id:string,edge?:ResizeEdge){
  if(e.button!==0||drag.current)return;
  const r=rect(id);if(edge&&r.collapsed)return;
  e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);
  drag.current={id,start:r,x:e.clientX,y:e.clientY,edge,pointer:e.pointerId};
  patch(id,{...r,dock:undefined,z:Math.min(9999,Math.max(0,...Object.values(layout).map(v=>v.z||0))+1)});
 }
 function move(e:PointerEvent<HTMLElement>){
  const d=drag.current;if(!d||d.pointer!==e.pointerId)return;
  e.preventDefault();e.stopPropagation();
  const dx=e.clientX-d.x,dy=e.clientY-d.y,minimum=windowMinimum(d.id);
  const next=d.edge?resizeWindow(d.start,d.edge,dx,dy,size.w,size.h,size.top,minimum):snapWindow({...d.start,x:d.start.x+dx,y:d.start.y+dy},targets.filter(t=>t.id!==d.id&&!layout[t.id]?.closed&&groups.split(" ").includes(t.group)).map(t=>rect(t.id)),size.w,size.h,size.top,minimum);
  patch(d.id,{x:next.x,y:next.y,w:next.w,h:next.h,dock:undefined});
 }
 function end(e:PointerEvent<HTMLElement>){if(drag.current?.pointer!==e.pointerId)return;drag.current=null;save();}
 function cycleDock(id:string){const r=rect(id);const dock=r.dock==="left"?"right":r.dock==="right"?undefined:"left";patch(id,{x:r.x,y:r.y,dock});}
 const bar=root.current?.querySelector(".immersive-controls");
 return <>{bar&&targets.some(t=>layout[t.id]?.closed&&groups.split(" ").includes(t.group))&&createPortal(<select aria-label="Restore closed window" className="float-restore" value="" onChange={e=>patch(e.target.value,{closed:false})}><option value="">Restore window…</option>{targets.filter(t=>layout[t.id]?.closed&&groups.split(" ").includes(t.group)).map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select>,bar)}{targets.map(t=>createPortal(<><header className="float-title" aria-label={t.title+" window"}><div className="float-drag" role="button" tabIndex={0} aria-label={"Move "+t.title+" window"} onPointerDown={e=>start(e,t.id)} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onKeyDown={e=>{const delta:{[key:string]:[number,number]}={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]};if(delta[e.key]){e.preventDefault();e.stopPropagation();const [x,y]=delta[e.key];const r=rect(t.id);patch(t.id,clampWindow({...r,x:r.x+x,y:r.y+y},size.w,size.h,size.top,windowMinimum(t.id)));}}}>⠿ {t.title}</div><button type="button" className="float-dock" title={rect(t.id).dock?"Docked "+rect(t.id).dock+" · click to change":"Dock left · click again for right or float"} aria-label={"Dock "+t.title+" window"} aria-pressed={!!rect(t.id).dock} onClick={()=>cycleDock(t.id)}>{rect(t.id).dock==="left"?"◧":rect(t.id).dock==="right"?"◨":"⊞"}</button><button type="button" aria-label={(rect(t.id).collapsed?"Expand ":"Minimize ")+t.title} onClick={()=>patch(t.id,{collapsed:!rect(t.id).collapsed})}>{rect(t.id).collapsed?"+":"−"}</button><button type="button" aria-label={"Close "+t.title+" window"} onClick={()=>patch(t.id,{closed:true})}>×</button></header>{!rect(t.id).collapsed&&resizeEdges.map(edge=><div key={edge} className={"float-edge float-edge-"+edge} role={edge==="se"?"button":undefined} tabIndex={edge==="se"?0:undefined} aria-label={edge==="se"?"Resize "+t.title+" window":undefined} aria-hidden={edge!=="se"?true:undefined} title={"Resize "+labels[edge]+" edge"} onPointerDown={e=>start(e,t.id,edge)} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onKeyDown={edge==="se"?e=>{const delta:Record<string,[number,number]>={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]};if(delta[e.key]){e.preventDefault();e.stopPropagation();const [dx,dy]=delta[e.key];patch(t.id,resizeWindow(rect(t.id),edge,dx,dy,size.w,size.h,size.top,windowMinimum(t.id)));}}:undefined}/>)}</>,t.mount,t.id))}</>;
}
