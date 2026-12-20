import {useEffect,useRef,useState} from "react";
import "./fullscreen.css";
export function useMapFullscreen(){
 const ref=useRef<HTMLDivElement>(null),[active,setActive]=useState(false),[fallback,setFallback]=useState(false);
 const button=useRef<HTMLButtonElement>(null);
 async function toggle(){
  const el=ref.current;if(!el)return;
  if(active){
   if(document.fullscreenElement===el){try{await document.exitFullscreen();}catch{}}
   setActive(false);setFallback(false);button.current?.focus();return;
  }
  if(el.requestFullscreen){try{await el.requestFullscreen();if(document.fullscreenElement===el){setActive(true);return;}}catch{}}
  setFallback(true);setActive(true);
 }
 useEffect(()=>{
  const el=ref.current;
  const sync=()=>{if(document.fullscreenElement===el){setActive(true);setFallback(false);}else if(!fallback)setActive(false);};
  document.addEventListener("fullscreenchange",sync);
  return()=>document.removeEventListener("fullscreenchange",sync);
 },[fallback]);
 useEffect(()=>{
  if(!active)return;
  const old=document.body.style.overflow;document.body.style.overflow="hidden";
  const escape=(event:KeyboardEvent)=>{if(event.key==="Escape"&&fallback){setActive(false);setFallback(false);button.current?.focus();}};
  window.addEventListener("keydown",escape);
  return()=>{document.body.style.overflow=old;window.removeEventListener("keydown",escape);};
 },[active,fallback]);
 // Size the board against the actual header/tool heights, including wrapped toolbars.
 useEffect(()=>{
  const el=ref.current;if(!active||!el)return;
  let frame=0;
  const fit=()=>{
   cancelAnimationFrame(frame);
   frame=requestAnimationFrame(()=>{
    const root=el.getBoundingClientRect(),board=el.querySelector<HTMLElement>(".map-viewport"),inspector=el.querySelector<HTMLElement>(".map-inspector,.studio-inspector");
    if(board)el.style.setProperty("--fullscreen-map-height",Math.max(260,Math.floor(root.height-(board.getBoundingClientRect().top-root.top+el.scrollTop)-14))+"px");
    if(inspector)el.style.setProperty("--fullscreen-inspector-height",Math.max(220,Math.floor(root.height-(inspector.getBoundingClientRect().top-root.top+el.scrollTop)-14))+"px");
   });
  };
  const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(fit):null;
  for(const node of [el,...Array.from(el.querySelectorAll(".map-heading,.studio-heading,.map-library-bar,.map-topline,.studio-map-status,.map-tools,.map-camera,.studio-canvas-toolbar"))])observer?.observe(node);
  window.addEventListener("resize",fit);fit();
  return()=>{cancelAnimationFrame(frame);observer?.disconnect();window.removeEventListener("resize",fit);el.style.removeProperty("--fullscreen-map-height");el.style.removeProperty("--fullscreen-inspector-height");};
 });
 useEffect(()=>{const el=ref.current;return()=>{if(document.fullscreenElement===el)void document.exitFullscreen().catch(()=>{});};},[]);
 return {ref,active,className:active?" is-map-fullscreen"+(fallback?" map-fullscreen-fallback":""):"",button:<button ref={button} className="campaign-button campaign-button-normal map-fullscreen-button" type="button" aria-label={active?"Exit full screen":"Full screen"} aria-pressed={active} onClick={()=>void toggle()}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">{active?<path d="M9 3v6H3m12-6v6h6M3 15h6v6m12-6h-6v6"/>:<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>}</svg>{active?"Exit full screen":"Full screen"}</button>};
}
