import {useEffect,useState} from "react";
export function StorageWarning(){
 const [failed,setFailed]=useState(false);
 useEffect(()=>{const fail=()=>setFailed(true);window.addEventListener("mothership-storage-error",fail);return()=>window.removeEventListener("mothership-storage-error",fail);},[]);
 if(!failed)return null;
 return <aside role="alert" style={{position:"fixed",bottom:12,left:12,right:12,maxWidth:650,zIndex:13000,background:"#402c24",color:"#fff",border:"1px solid #e4c578",padding:12,borderRadius:4}}>Browser storage could not save a change. Keep this page open and export a backup before refreshing. <button type="button" onClick={()=>setFailed(false)}>Dismiss</button></aside>;
}
