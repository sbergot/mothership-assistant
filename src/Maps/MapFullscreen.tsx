import {ReactNode,useContext,useEffect,useRef,useState} from "react";
import {SessionPanelContext} from "UI/sessionPanelContext";
import "./fullscreen.css";
import {FloatingWindows} from "./FloatingWindows";
type Panels={tools:boolean;inspector:boolean;library:boolean;objects:boolean;minimap:boolean;journal:boolean};
const defaults:Panels={tools:true,inspector:false,library:false,objects:false,minimap:true,journal:false};
function readPanels(key:string):Panels{try{const p=JSON.parse(localStorage.getItem(key)||"{}");return Object.fromEntries(Object.entries(defaults).map(([k,v])=>[k,typeof p[k]==="boolean"?p[k]:v])) as Panels;}catch{return defaults;}}
export function useMapFullscreen(scope="map",onRoll?:()=>void){
 const ref=useRef<HTMLDivElement>(null),[active,setActive]=useState(false),[fallback,setFallback]=useState(false),[clean,setClean]=useState(false);
 const key="mothership.map.overlays.v1."+scope,[panels,setPanels]=useState(()=>readPanels(key));
 const button=useRef<HTMLButtonElement>(null),chat=useContext(SessionPanelContext);
 const wasNative=useRef(false);
 const [reset,setReset]=useState(0),[preset,setPreset]=useState("custom");
 function applyPreset(value:string){setPreset(value);setReset(n=>n+1);setClean(value==="minimal");if(value!=="minimal")setPanels({tools:true,library:value==="editing",inspector:value==="editing"||value==="combat",objects:value==="combat",minimap:true,journal:false});}
 function panel(k:keyof Panels){setPanels(p=>({...p,[k]:!p[k]}));}
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(panels));}catch{}},[key,panels]);
 async function native(){try{await document.documentElement.requestFullscreen();if(document.fullscreenElement===document.documentElement){wasNative.current=true;setFallback(false);return;}}catch{}setFallback(true);}
 function immersive(){setActive(true);setFallback(true);setClean(false);}
 async function exit(){if(wasNative.current&&document.fullscreenElement===document.documentElement){try{await document.exitFullscreen();}catch{}}wasNative.current=false;setActive(false);setFallback(false);setClean(false);requestAnimationFrame(()=>button.current?.focus());}
 async function toggle(){if(active){void exit();return;}immersive();await native();}
 useEffect(()=>{
  const sync=()=>{if(wasNative.current&&!document.fullscreenElement){wasNative.current=false;setFallback(true);setActive(false);setClean(false);}};
  document.addEventListener("fullscreenchange",sync);return()=>document.removeEventListener("fullscreenchange",sync);
 },[]);
 useEffect(()=>{
  if(!active)return;
  document.body.classList.add("map-immersive-active");
  const old=document.body.style.overflow;document.body.style.overflow="hidden";
  const escape=(event:KeyboardEvent)=>{
   if(event.defaultPrevented||document.querySelector('[aria-modal="true"]'))return;
   const target=event.target as HTMLElement|null;if(target?.closest("input,textarea,select,[contenteditable=true]"))return;
   if(event.key==="Escape"&&fallback){queueMicrotask(()=>{if(!event.defaultPrevented){if(clean)setClean(false);else void exit();}});}
   if(event.key.toLowerCase()==="u"&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&target?.closest(".map-viewport")){event.preventDefault();setClean(v=>!v);}
  };
  window.addEventListener("keydown",escape);
  return()=>{document.body.style.overflow=old;document.body.classList.remove("map-immersive-active");window.removeEventListener("keydown",escape);};
 },[active,fallback,clean]);
 useEffect(()=>()=>{if(wasNative.current&&document.fullscreenElement===document.documentElement)void document.exitFullscreen().catch(()=>{});},[]);
 useEffect(()=>{
  if(!active||!ref.current)return;
  const root=ref.current, bar=root.querySelector(".immersive-controls"), library=root.querySelector(".map-library-bar");
  const layout=()=>{root.style.setProperty("--map-overlay-top",((bar?.getBoundingClientRect().height||48)+16)+"px");root.style.setProperty("--map-library-height",((library?.getBoundingClientRect().height||0)+8)+"px");};
  const observer=new ResizeObserver(layout);if(bar)observer.observe(bar);if(library)observer.observe(library);layout();return()=>observer.disconnect();
 },[active,clean,panels.library]);
 const controls=(extra?:ReactNode)=>active?<><div className="immersive-controls" aria-label="Map overlays">
  <button type="button" title="Toggle map interface (U)" aria-label={clean?"Show map interface":"Hide map interface"} aria-pressed={!clean} onClick={()=>setClean(v=>!v)}>{clean?"Show UI":"Clean view"}</button>
  {!clean&&<><button type="button" aria-pressed={panels.library} onClick={()=>panel("library")}>Maps</button><button type="button" aria-pressed={panels.tools} onClick={()=>panel("tools")}>Tools</button><button type="button" aria-pressed={panels.inspector} onClick={()=>panel("inspector")}>Inspector</button><button type="button" aria-pressed={panels.objects} onClick={()=>panel("objects")}>Objects</button><button type="button" aria-pressed={panels.minimap} onClick={()=>panel("minimap")}>Minimap</button><button type="button" aria-pressed={panels.journal} onClick={()=>{if(!panels.journal)window.dispatchEvent(new CustomEvent("mothership-map-reopen",{detail:{scope,group:"journal"}}));panel("journal");}}>Journal</button>{chat&&<button type="button" aria-pressed={chat.visible} onClick={chat.toggle}>Chat</button>}{onRoll&&<button type="button" onClick={onRoll}>Roll dice</button>}{fallback&&<button type="button" onClick={()=>void native()}>Native fullscreen</button>}{extra}<select aria-label="Workspace layout" value={preset} onChange={e=>applyPreset(e.target.value)}><option value="custom">Workspace</option><option value="exploration">Exploration</option><option value="editing">Editing</option><option value="combat">Combat</option><option value="minimal">Minimal</option></select><button type="button" onClick={()=>{setReset(n=>n+1);setPanels(defaults);setPreset("custom");}}>Reset layout</button></>}
  <button type="button" aria-label="Exit full screen" onClick={()=>void exit()}>Exit</button>
 </div><FloatingWindows root={ref} scope={scope} reset={reset} preset={preset} groups={Object.entries(panels).filter(([,v])=>v).map(([k])=>k).concat(chat?.visible?["chat"]:[]).join(" ")}/></>:null;
 return {ref,active,panels,clean,showJournal:()=>{setClean(false);setPanels(p=>({...p,journal:true}));window.dispatchEvent(new CustomEvent("mothership-map-reopen",{detail:{scope,group:"journal"}}));},hideJournal:()=>setPanels(p=>({...p,journal:false})),showInspector:()=>{setClean(false);setPanels(p=>({...p,inspector:true}));window.dispatchEvent(new CustomEvent("mothership-map-reopen",{detail:{scope,group:"inspector"}}));},controls,className:active?" is-map-fullscreen"+(fallback?" map-fullscreen-fallback":"")+(clean?" map-clean-view":"")+Object.entries(panels).map(([k,v])=>v?" map-overlay-"+k:"").join(""):"",
 button:<><button ref={button} className="campaign-button campaign-button-normal map-fullscreen-button" type="button" aria-label="Full screen" onClick={()=>void toggle()}>⛶ Full screen</button><button type="button" className="campaign-button campaign-button-normal" onClick={immersive}>Immersive</button></>};
}
