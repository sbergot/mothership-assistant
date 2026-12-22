import {useState} from "react";
type Width="standard"|"wide"|"hidden";
const key="mothership.map.inspector-width.v1";
export function useInspectorWidth(){
 const [value,set]=useState<Width>(()=>{try{const v=localStorage.getItem(key);return v==="wide"||v==="hidden"?v:"standard";}catch{return "standard";}});
 return {value,className:"map-inspector-"+value,setValue:(v:Width)=>{set(v);try{localStorage.setItem(key,v);}catch{/* preference only */}}};
}
export function InspectorWidthControls({value,setValue}:{value:Width;setValue(v:Width):void}){
 return <div className="inspector-width-controls" aria-label="Inspector layout"><button type="button" className="campaign-button campaign-button-normal" onClick={()=>setValue(value==="hidden"?"standard":"hidden")}>{value==="hidden"?"Show inspector":"Hide inspector"}</button>{value!=="hidden"&&<button type="button" className="campaign-button campaign-button-normal" onClick={()=>setValue(value==="wide"?"standard":"wide")}>{value==="wide"?"Standard width":"Wide inspector"}</button>}</div>;
}
