import {ImageEditor} from "./ImageEditor";
import {uuidv4} from "Services/storageServices";
import {downloadJson} from "Services/libraryServices";
import {useEffect,useRef,useState} from "react";
import {CButton,CField,CSelect,Empty} from "Campaign/CampaignUI";
import {assetCategories,expandFiles,importAsset,inspectPdf,listAssets,removeAsset,saveAsset,readAssetBackup,type Asset,type AssetCategory,type ImportFile} from "./assetStore";
export type AssetEntity={id:string;name:string;kind:"crew"|"npc"|"hostile";health?:number;maxHealth?:number;portrait?:string};
export function AssetPanel({assets,setAssets,entities,onBackground,onToken,onProp,onReplace,canReplace}:{assets:Asset[];setAssets(a:Asset[]):void;entities:AssetEntity[];onBackground(a:Asset):void;onToken(a:Asset):void;onProp(a:Asset):void;onReplace(a:Asset):void;canReplace:boolean}){
 const [adjusting,setAdjusting]=useState(false);
 const [showImport,setShowImport]=useState(!assets.length);
 const [query,setQuery]=useState(""),[category,setCategory]=useState(""),[selected,setSelected]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const [pdf,setPdf]=useState<{item:ImportFile;total:number;rest:ImportFile[]}|null>(null),[pages,setPages]=useState("1");
 const folder=useRef<HTMLInputElement>(null),files=useRef<HTMLInputElement>(null),latest=useRef(assets);
 latest.current=assets;
 useEffect(()=>{folder.current?.setAttribute("webkitdirectory","");},[]);
 const asset=assets.find(a=>a.id===selected),filtered=assets.filter(a=>(!category||category===a.category)&&`${a.name} ${a.tags} ${a.source}`.toLowerCase().includes(query.toLowerCase()));
 async function store(items:Asset[]){let added=0,dupes=0;const next=[...latest.current];for(const a of items){
   if(next.some(x=>x.digest===a.digest)){dupes++;continue;}
   const unique=next.some(x=>x.id===a.id)?{...a,id:uuidv4()}:a;await saveAsset(unique);next.push(unique);added++;
 }latest.current=next;setAssets(next);return {added,dupes};}
 async function process(queue:ImportFile[],initial?:{added:number;dupes:number;errors:string[]}){
  setBusy(true);let summary=initial||{added:0,dupes:0,errors:[] as string[]};
  try{for(let i=0;i<queue.length;i++){
    const item=queue[i];try{
     if(/\.pdf$/i.test(item.file.name)){const total=await inspectPdf(item.file);setPdf({item,total,rest:queue.slice(i+1)});setPages("1");setMessage(`Imported ${summary.added} · ${summary.dupes} duplicates skipped. Select PDF pages.`);return;}
     const res=await store(await importAsset(item.file,item.path));summary.added+=res.added;summary.dupes+=res.dupes;
    }catch(e){summary.errors.push(`${item.path}: ${e instanceof Error?e.message:"Import failed"}`);}
    setMessage(`Processing ${i+1}/${queue.length} · ${summary.added} imported`);
  }}finally{setBusy(false);}
  setMessage(`Imported ${summary.added} · ${summary.dupes} duplicates skipped.${summary.errors.length?` ${summary.errors.length} failed: ${summary.errors.slice(0,3).join("; ")}`:""}`);
 }
 async function start(input:File[]){if(!input.length||busy||pdf)return;setBusy(true);setMessage("Reading files…");try{for(const backup of input.filter(f=>/\.json$/i.test(f.name))){const res=await store(await readAssetBackup(backup));setMessage(`Restored ${res.added} assets · ${res.dupes} duplicates skipped.`);}const images=input.filter(f=>!/\.json$/i.test(f.name));if(!images.length){setBusy(false);return;}const queue=await expandFiles(images);if(!queue.length){setMessage("No supported images or PDFs found.");setBusy(false);return;}await process(queue);}catch(e){setMessage(e instanceof Error?e.message:"Import failed");setBusy(false);}finally{if(files.current)files.current.value="";if(folder.current)folder.current.value="";}}
 async function finishPdf(skip=false){
  if(!pdf||busy)return;setBusy(true);
  try{let res={added:0,dupes:0};if(!skip)res=await store(await importAsset(pdf.item.file,pdf.item.path,pages));const rest=pdf.rest;setPdf(null);await process(rest,{...res,errors:[]});}catch(e){setMessage(e instanceof Error?e.message:"PDF import failed");setBusy(false);}
 }
 async function edit(changes:Partial<Asset>){if(!asset)return;const next={...asset,...changes};try{const all=latest.current.map(a=>a.id===next.id?next:a);latest.current=all;setAssets(all);await saveAsset(next);}catch(e){setMessage("Could not save asset changes.");}}
 return <div className="studio-assets">
  {adjusting&&asset&&<ImageEditor source={asset.image} name={asset.name} dark={!!document.querySelector(".is-map-fullscreen")} onClose={()=>setAdjusting(false)} onApply={async file=>{const [a]=await importAsset(file,asset.category+"/"+file.name);if(!a)throw Error("Image could not be prepared.");await store([{...a,category:asset.category,tags:asset.tags}]);setSelected(latest.current.find(x=>x.digest===a.digest)?.id||"");setMessage("Adjusted copy saved. Original preserved.");}}/>}
  <button type="button" className="campaign-button campaign-button-normal" aria-expanded={showImport} onClick={()=>setShowImport(v=>!v)}>{showImport?"Hide importer":"+ Import assets"}</button>
  <div hidden={!showImport} className="studio-asset-import" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void start([...e.dataTransfer.files]);}}>
   <label className="studio-import-btn">Import files / ZIP<input ref={files} type="file" multiple accept=".png,.jpg,.jpeg,.webp,.svg,.pdf,.zip,.json" aria-label="Import map and token files" disabled={busy||!!pdf} onChange={e=>void start([...e.target.files||[]])}/></label>
   <label className="studio-import-btn">Import folder<input ref={folder} type="file" multiple aria-label="Import asset folder" disabled={busy||!!pdf} onChange={e=>void start([...e.target.files||[]])}/></label>
  <CButton disabled={busy||!assets.length} onClick={()=>downloadJson("mothership-map-assets.json",{format:"mothership-map-assets",version:1,assets})}>Export asset library</CButton></div>
  {pdf&&<section className="studio-pdf-select"><strong>{pdf.item.file.name}</strong><p>{pdf.total} pages detected</p><CField label="PDF pages to import" value={pages} onChange={setPages} placeholder="1,3-5"/><div className="map-action-row"><CButton variant="primary" disabled={busy} onClick={()=>void finishPdf()}>Import selected pages</CButton><CButton disabled={busy} onClick={()=>void finishPdf(true)}>Skip PDF</CButton></div></section>}
  {message&&<p role="status" className="studio-import-status">{message}</p>}
  <input className="input" type="search" aria-label="Search assets" placeholder="Search name or tags" value={query} onChange={e=>setQuery(e.target.value)}/>
  <CSelect label="Asset category" value={category} options={[{value:"",label:"All categories"},...assetCategories.map(c=>({value:c,label:c}))]} onChange={setCategory}/>
  {asset&&<div className="studio-asset-detail"><div className="prop-image-preview"><img src={asset.thumbnail} alt="Selected asset"/><strong>{asset.name}</strong></div>   <div className="studio-asset-actions"><CButton variant="primary" onClick={()=>onProp(asset)}>Place prop</CButton><CButton onClick={()=>onToken(asset)}>Place token</CButton><CButton onClick={()=>setAdjusting(true)}>Adjust image</CButton><CButton onClick={()=>onBackground(asset)}>Use as background</CButton><CButton disabled={!canReplace} onClick={()=>onReplace(asset)}>Replace selected image</CButton><CButton variant="danger" onClick={async()=>{if(!window.confirm(`Remove ${asset.name} from the asset library? Placed images remain on maps.`))return;try{await removeAsset(asset.id);const all=await listAssets();setAssets(all);setSelected("");}catch{setMessage("Could not delete asset.");}}}>Delete asset</CButton></div><details><summary>Asset metadata &amp; entity link</summary><CField label="Asset name" value={asset.name} onChange={name=>void edit({name})}/><CField label="Asset tags" value={asset.tags} onChange={tags=>void edit({tags})} placeholder="deck, cargo, crew"/><CSelect label="Category" value={asset.category} options={assetCategories.map(c=>({value:c,label:c}))} onChange={category=>void edit({category:category as AssetCategory})}/>
   <CSelect label="Assign asset to entity" value={asset.entityId?`${asset.entityKind}:${asset.entityId}`:""} options={[{value:"",label:"No linked entity"},...entities.map(e=>({value:`${e.kind}:${e.id}`,label:`${e.kind} · ${e.name}` })),...(asset.entityId&&!entities.some(e=>e.id===asset.entityId&&e.kind===asset.entityKind)?[{value:`${asset.entityKind}:${asset.entityId}`,label:"Previously linked entity"}]:[])]} onChange={v=>{const [kind,...id]=v.split(":");void edit({entityKind:kind as Asset["entityKind"],entityId:id.join(":")});}}/>
</details></div>}
  <div className="studio-asset-grid" aria-label="Asset library">{filtered.map(a=><button type="button" className={a.id===selected?"is-selected":""} key={a.id} draggable onDragStart={e=>{e.dataTransfer.setData("application/x-mothership-asset",a.id);e.dataTransfer.setData("application/x-mothership-asset-mode",["Objects","Environments"].includes(a.category)?"prop":"token");e.dataTransfer.effectAllowed="copy";}} title={`Drag ${a.name} onto map`} onClick={()=>setSelected(a.id)}><img alt="" src={a.thumbnail}/><span>{a.name}</span><small>{a.category}</small></button>)}</div>
  {!filtered.length&&<Empty>No matching assets. Import images, PDF pages or a folder.</Empty>}

 </div>
}
