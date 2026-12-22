import {ImageEditor} from "./ImageEditor";
import {useEffect,useMemo,useRef,useState} from "react";
import {assetCategories,importAsset,listAssets,saveAsset,type Asset} from "./assetStore";
import {useRegistry} from "Content/registry";
import {listPortraits,type PortraitRecord} from "Services/portraitLibrary";
import {artworkCategory,emptyTokenArtwork,type TokenArtwork} from "./tokenArtwork";
import type {Marker} from "./mapState";
import type {AssetEntity} from "./AssetPanel";
import "./tokenArtwork.css";

type Props={marker:Marker;entities:AssetEntity[];immersive:boolean;onClose():void;onApply(art:TokenArtwork):string;onAssetsChanged?():void};
type Candidate={art:TokenArtwork;name:string;asset?:Asset};
const supported=/\.(png|jpe?g|webp|svg)$/i;
function portraitFile(blob:Blob,name:string){
 const ext=blob.type==="image/png"?"png":blob.type==="image/jpeg"?"jpg":blob.type==="image/webp"?"webp":"";
 if(!ext)throw Error("Unsupported portrait format. Import a PNG, JPEG or WebP.");
 return new File([blob],name+"."+ext,{type:blob.type});
}
function PortraitTile({portrait,selected,onClick,disabled}:{portrait:PortraitRecord;selected:boolean;onClick():void;disabled:boolean}){
 const [src,setSrc]=useState("");
 useEffect(()=>{const url=URL.createObjectURL(portrait.blob);setSrc(url);return()=>URL.revokeObjectURL(url);},[portrait.blob]);
 return <button type="button" className={"ta-tile"+(selected?" active":"")} aria-pressed={selected} disabled={disabled} onClick={onClick}>{src&&<img src={src} alt="" loading="lazy"/>}<strong>{portrait.name}</strong><small>{portrait.folder}</small></button>;
}
export function TokenArtworkDialog({marker,entities,immersive,onClose,onApply,onAssetsChanged}:Props){
 const dialog=useRef<HTMLDialogElement>(null),input=useRef<HTMLInputElement>(null),alive=useRef(true),last=useRef({onApply,onAssetsChanged});last.current={onApply,onAssetsChanged};
 const [assets,setAssets]=useState<Asset[]>([]),[portraits,setPortraits]=useState<PortraitRecord[]>([]),[assetError,setAssetError]=useState(""),[portraitError,setPortraitError]=useState("");
 const registry=useRegistry();
 const [tab,setTab]=useState<"assets"|"portraits"|"packs"|"upload">("assets"),[query,setQuery]=useState(""),[category,setCategory]=useState(""),[page,setPage]=useState(0);
 const [candidate,setCandidate]=useState<Candidate>({art:{image:marker.style.image,assetId:marker.style.assetId},name:marker.style.image?"Current artwork":"Default marker"}),[selected,setSelected]=useState(""),[busy,setBusy]=useState(false),[storeCopy,setStoreCopy]=useState(true),[error,setError]=useState(""),[drag,setDrag]=useState(false);
 const running=useRef(false);
 const [adjusting,setAdjusting]=useState(false);
 useEffect(()=>{alive.current=true;const el=dialog.current;const focus=document.activeElement as HTMLElement|null;el?.showModal();
  listAssets().then(a=>{if(alive.current)setAssets(a);}).catch(()=>{if(alive.current)setAssetError("Local map asset library unavailable. Upload still works.");});
  listPortraits().then(p=>{if(alive.current)setPortraits(p);}).catch(()=>{if(alive.current)setPortraitError("Local portrait library unavailable.");});
  return()=>{alive.current=false;if(el?.open)el.close();if(focus?.isConnected)focus.focus();};
 },[]);
 const linked=entities.find(e=>e.kind===marker.kind&&e.id===(marker.kind==="crew"?marker.characterId:marker.style.sourceId));
 const filtered=useMemo(()=>assets.filter(a=>(!category||a.category===category)&&[a.name,a.tags,a.source].some(s=>s.toLowerCase().includes(query.toLowerCase()))).sort((a,b)=>a.name.localeCompare(b.name)),[assets,category,query]);
 const filteredPortraits=useMemo(()=>portraits.filter(p=>(p.name+" "+p.folder).toLowerCase().includes(query.toLowerCase())),[portraits,query]);
 const packImages=useMemo(()=>registry.flatMap(p=>p.entries.flatMap(entry=>{const url=entry.images?.token||entry.images?.portrait||entry.images?.artwork;return url?[{id:p.manifest.id+":"+entry.id,name:entry.name,pack:p.manifest.name,url,tags:entry.tags.join(" ")}]:[];})).filter(a=>(a.name+" "+a.pack+" "+a.tags).toLowerCase().includes(query.toLowerCase())),[registry,query]);
 const count=tab==="assets"?filtered.length:tab==="packs"?packImages.length:filteredPortraits.length,pageCount=Math.max(1,Math.ceil(count/30)),currentPage=Math.min(page,pageCount-1);
 function switchTab(next:typeof tab){setTab(next);setPage(0);setQuery("");setCategory("");setError("");}
 function chooseAsset(a:Asset){setCandidate({art:{image:a.token,assetId:a.id},name:a.name});setSelected(a.id);setError("");}
 async function chooseFile(file:File,key="",name=file.name){
  if(running.current)return;running.current=true;setBusy(true);setError("");
  try{
   if(!supported.test(file.name))throw Error("Choose PNG, JPEG, WebP or SVG artwork.");
   const [a]=await importAsset(file,artworkCategory(marker.kind)+"/"+file.name);
   if(!a?.token)throw Error("No usable token image found.");
   if(!alive.current)return;
   const existing=assets.find(x=>x.digest===a.digest);
   if(existing){chooseAsset(existing);return;}
   setCandidate({art:{image:a.token,assetId:""},name:name.replace(/\.[^.]+$/,""),asset:{...a,category:artworkCategory(marker.kind)}});setSelected(key);
  }catch(e){if(alive.current)setError(e instanceof Error?e.message:"Image preparation failed.");}
  finally{running.current=false;if(alive.current)setBusy(false);}
 }
 function inputFile(file?:File){if(file){switchTab("upload");void chooseFile(file);}}
 async function useEmbedded(value:string|undefined,name:string,key:string){try{
   if(!value||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value)||value.length>2_000_000)throw Error("No supported embedded portrait. Choose a portrait or upload artwork.");
   const [head,data]=value.split(","),mime=head.slice(5,-7);const blob=new Blob([Uint8Array.from(atob(data),s=>s.charCodeAt(0))],{type:mime});void chooseFile(portraitFile(blob,name),key,name);
  }catch(e){setError(e instanceof Error?e.message:"Portrait unavailable.");}}
 async function apply(){
  if(running.current)return;running.current=true;setBusy(true);setError("");
  let art=candidate.art;
  try{
   if(candidate.asset&&storeCopy){const all=await listAssets(),existing=all.find(a=>a.digest===candidate.asset!.digest);const a=existing??candidate.asset;if(!existing)await saveAsset(a);art={...art,assetId:a.id};last.current.onAssetsChanged?.();}
   if(!alive.current)return;
   const result=last.current.onApply(art);if(result){setError(result);return;}
   onClose();
  }catch(e){if(alive.current)setError((e instanceof Error?e.message:"Unable to save artwork.")+" If library storage is unavailable, uncheck Save a reusable copy and try again.");}
  finally{running.current=false;if(alive.current)setBusy(false);}
 }
 return <dialog ref={dialog} className={"ta-dialog"+(immersive?" ta-dark":"")} aria-modal="true" aria-labelledby="ta-title" onCancel={e=>{e.preventDefault();if(!busy)onClose();}} onClick={e=>{if(e.target===e.currentTarget&&!busy)onClose();}} onPaste={e=>{const file=[...e.clipboardData.files].find(f=>f.type.startsWith("image/"));if(file&&!busy){e.preventDefault();const ext=file.type==="image/png"?"png":file.type==="image/jpeg"?"jpg":file.type==="image/webp"?"webp":"";if(ext)inputFile(new File([file],"Clipboard image."+ext,{type:file.type}));else setError("Paste PNG, JPEG or WebP artwork.");}}}>
  {adjusting&&candidate.art.image&&<ImageEditor source={candidate.asset?.image||assets.find(a=>a.id===candidate.art.assetId)?.image||candidate.art.image} name={candidate.name} token dark={immersive} onClose={()=>setAdjusting(false)} onApply={async file=>{const [a]=await importAsset(file,artworkCategory(marker.kind)+"/"+file.name);if(!a?.token)throw Error("Image could not be prepared.");setCandidate({art:{image:a.token,assetId:""},name:a.name,asset:a});setSelected("");}}/>}
  <div className="ta-shell">
   <header className="ta-head"><div><h2 id="ta-title">Token artwork</h2><span>{marker.label||"Unnamed marker"}</span></div><button type="button" className="ta-btn" disabled={busy} onClick={onClose} aria-label="Close artwork editor">×</button></header>
   <div className="ta-body">
    <div className="ta-browser">
     <nav className="ta-tabs" aria-label="Artwork source">{(["assets","portraits","packs","upload"] as const).map(t=><button key={t} type="button" aria-pressed={tab===t} className={tab===t?"active":""} disabled={busy} onClick={()=>switchTab(t)}>{t==="assets"?"Map assets":t==="portraits"?"Portraits":t==="packs"?"Content packs":"Upload"}</button>)}</nav>
     {tab!=="upload"&&<div className="ta-filter"><input className="input" aria-label="Search artwork" type="search" placeholder={tab==="assets"?"Search assets and tags…":tab==="packs"?"Search pack artwork…":"Search portraits…"} value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}}/>{tab==="assets"&&<select className="input" aria-label="Artwork category" value={category} onChange={e=>{setCategory(e.target.value);setPage(0);}}><option value="">All categories</option>{assetCategories.map(c=><option key={c}>{c}</option>)}</select>}</div>}
     {tab==="assets"&&<>{assetError&&<p role="status">{assetError}</p>}<div className="ta-grid">{filtered.slice(currentPage*30,currentPage*30+30).map(a=><button type="button" disabled={busy} key={a.id} className={"ta-tile"+(candidate.art.assetId===a.id?" active":"")} aria-pressed={candidate.art.assetId===a.id} onClick={()=>chooseAsset(a)}><img src={a.thumbnail} alt="" loading="lazy"/><strong>{a.name}</strong><small>{a.category}</small></button>)}</div>{!filtered.length&&<p className="ta-empty">No matching assets. Upload an image or choose a portrait.</p>}</>}
     {tab==="portraits"&&<>{portraitError&&<p role="status">{portraitError}</p>}{linked?.portrait?.startsWith("data:image/")&&<button type="button" className="ta-btn ta-linked" disabled={busy} onClick={()=>void useEmbedded(linked.portrait,linked.name,"linked")}>Use linked portrait · {linked.name}</button>}<div className="ta-grid">{filteredPortraits.slice(currentPage*30,currentPage*30+30).map(p=><PortraitTile key={p.id} portrait={p} selected={selected===p.id} disabled={busy} onClick={()=>{try{void chooseFile(portraitFile(p.blob,p.name),p.id,p.name);}catch(e){setError(e instanceof Error?e.message:"Portrait unavailable.");}}}/>)}</div>{!filteredPortraits.length&&<p className="ta-empty">No matching local portraits. You can upload an image instead.</p>}</>}
     {tab==="packs"&&<><div className="ta-grid">{packImages.slice(currentPage*30,currentPage*30+30).map(a=><button type="button" key={a.id} disabled={busy} className={"ta-tile"+(selected===a.id?" active":"")} aria-pressed={selected===a.id} onClick={()=>void useEmbedded(a.url,a.name,a.id)}><img src={a.url} alt="" loading="lazy"/><strong>{a.name}</strong><small>{a.pack}</small></button>)}</div>{!packImages.length&&<p className="ta-empty">No matching illustrated pack artwork. Install an illustrated .moshpack or upload an image.</p>}</>}
     {tab!=="upload"&&count>30&&<div className="ta-pager"><button type="button" className="ta-btn" disabled={!currentPage||busy} onClick={()=>setPage(currentPage-1)}>Previous</button><span>{currentPage+1} / {pageCount}</span><button type="button" className="ta-btn" disabled={currentPage+1>=pageCount||busy} onClick={()=>setPage(currentPage+1)}>Next</button></div>}
     <label className={"ta-drop"+(drag?" dragging":"")+(tab==="upload"?" expanded":"")} onDragOver={e=>{e.preventDefault();setDrag(true);}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);if(!busy)inputFile(e.dataTransfer.files[0]);}}>
      <strong>{busy?"Processing artwork…":"Choose image or drop here"}</strong><small>PNG, JPG, WebP, SVG · paste from clipboard</small><input ref={input} type="file" aria-label="Upload token artwork" accept=".png,.jpg,.jpeg,.webp,.svg" disabled={busy} onChange={e=>{inputFile(e.target.files?.[0]);e.target.value="";}}/>
     </label>
    </div>
    <aside className="ta-preview"><h3>Preview</h3><div className="ta-preview-stage"><div className={"ta-token"+(marker.kind==="pin"||marker.kind==="object"?" square":"")} style={{borderColor:marker.style.border,backgroundColor:marker.style.color,transform:"rotate("+marker.style.rotation+"deg)",aspectRatio:marker.kind==="pin"?1:marker.style.widthCells/marker.style.heightCells}}>{candidate.art.image?<img src={candidate.art.image} alt="Selected token artwork"/>:<span>{marker.kind==="pin"?"◆":marker.kind==="hostile"?"!":marker.kind==="object"?"□":marker.label.slice(0,2).toUpperCase()||"?"}</span>}</div></div><strong>{candidate.art.image?candidate.name:"Default marker"}</strong><small>{marker.style.widthCells} × {marker.style.heightCells} cells · {marker.style.rotation}°</small>
     <button type="button" className="ta-btn" disabled={busy||!candidate.art.image} onClick={()=>setAdjusting(true)}>Adjust image</button>
     <button type="button" className="ta-btn" disabled={busy||!candidate.art.image} onClick={()=>{setCandidate({art:emptyTokenArtwork,name:"Default marker"});setSelected("");setError("");}}>Remove artwork</button>
     {candidate.asset&&<label className="ta-check"><input type="checkbox" checked={storeCopy} disabled={busy} onChange={e=>setStoreCopy(e.target.checked)}/> Save a reusable copy to map assets</label>}
     <p className="ta-privacy">Only the selected artwork changes. The marker keeps its existing position, visibility and linked entity. {marker.shared?"Players who can see this marker will see the new image.":"This marker is private."}</p>
    </aside>
   </div>
   {error&&<p className="ta-error" role="alert">{error}</p>}
   <footer className="ta-footer"><button type="button" className="ta-btn" disabled={busy} onClick={onClose}>Cancel</button><button type="button" className="ta-btn primary" disabled={busy} onClick={()=>void apply()}>{busy?"Working…":"Apply artwork"}</button></footer>
  </div>
 </dialog>;
}
