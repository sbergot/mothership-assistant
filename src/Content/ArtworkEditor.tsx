import {useEffect,useRef,useState} from "react";
import {imageLabels,imageLimits,imageRolesFor,type ImageRole} from "./artwork";
import {prepareImage,savePackImage} from "./imageLibrary";
import type {Entry,PublicEntry} from "./pack";
import {Action} from "./ContentFields";
export function ArtworkEditor({entry,onChange}:{entry:Entry;onChange:(e:Entry)=>void}){
 const latest=useRef({entry,onChange});latest.current={entry,onChange};
 const alive=useRef(true);useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 const [busy,setBusy]=useState<ImageRole|null>(null),[error,setError]=useState("");
 function change(role:ImageRole,url?:string){const {entry,onChange}=latest.current;const images={...entry.images};if(url)images[role]=url;else delete images[role];const next={...entry};if(Object.keys(images).length)next.images=images;else delete next.images;onChange(next);}
 async function upload(role:ImageRole,file:File){setBusy(role);setError("");try{const image=await prepareImage(file,role);if(alive.current)change(role,image);}catch(e){if(alive.current)setError(e instanceof Error?e.message:"Image import failed.");}finally{if(alive.current)setBusy(null);}}
 return <div className="cp-artwork-editor"><p className="cp-muted">Images are embedded in the package and optimized locally. Only illustrations on public gear are shared automatically. Portraits, tokens and backgrounds remain local until explicitly used and shared.</p>{error&&<p role="alert" className="cp-error">{error}</p>}
 {imageRolesFor(entry.kind).map(role=><div className="cp-art-slot" key={role}><div className="cp-art-slot-preview">{entry.images?.[role]?<img src={entry.images[role]} alt={imageLabels[role]}/>:<span>No image</span>}</div><div><strong>{imageLabels[role]}</strong><p className="cp-muted">{imageLimits[role].dimension}px maximum · {Math.round(imageLimits[role].length/1000)} KB encoded budget</p><label className="cp-btn cp-upload">{busy===role?"Optimizing…":entry.images?.[role]?"Replace":"Choose image"}<input type="file" accept=".png,.jpg,.jpeg,.webp" disabled={!!busy} aria-label={"Upload "+imageLabels[role]} onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void upload(role,file);}}/></label>{entry.images?.[role]&&<Action disabled={!!busy} onClick={()=>change(role)}>Remove</Action>}</div></div>)}</div>;
}
export function ImageLibraryActions({item}:{item:PublicEntry}){
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[error,setError]=useState(false);
 const roles=(["portrait","token","background"] as const).filter(r=>item.entry.images?.[r]);
 if(!roles.length)return null;
 return <div className="cp-image-actions"><strong>Reuse artwork</strong>{roles.map(role=><Action key={role} disabled={busy} onClick={async()=>{setBusy(true);setNotice("");setError(false);try{setNotice(await savePackImage(item,role));}catch(e){setNotice(e instanceof Error?e.message:"Save failed.");setError(true);}finally{setBusy(false);}}}>Save {imageLabels[role].toLowerCase()} to library</Action>)}{notice&&<p className={error?"cp-error":"cp-success"} role="status">{notice}</p>}</div>;
}
