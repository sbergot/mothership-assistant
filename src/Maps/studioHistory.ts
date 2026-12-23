import type {MapRecord} from "./mapState";
export type HistoryEntry={label:string;time:number;coalesce?:string;changes:Partial<Record<keyof MapRecord,{before:unknown;after:unknown}>>};
export type MapHistory={past:HistoryEntry[];future:HistoryEntry[]};
export const emptyHistory=():MapHistory=>({past:[],future:[]});
const equal=(a:unknown,b:unknown)=>a===b||JSON.stringify(a)===JSON.stringify(b);
export function createHistoryEntry(before:MapRecord,after:MapRecord,label:string,coalesce?:string,time=Date.now()):HistoryEntry{
 const changes:HistoryEntry["changes"]={};
 for(const k of [...new Set([...Object.keys(before),...Object.keys(after)])] as (keyof MapRecord)[])if(k!=="id"&&k!=="shared"&&!equal(before[k],after[k]))changes[k]={before:before[k],after:after[k]};
 return {label,time,coalesce,changes};
}
export function pushHistory(state:MapHistory,entry:HistoryEntry):MapHistory{
 if(!Object.keys(entry.changes).length)return state;
 let past=state.past.slice();const previous=past[past.length-1];
 if(entry.coalesce&&previous?.coalesce===entry.coalesce&&entry.time-previous.time<700&&!state.future.length){
  const merged={...previous.changes};for(const k of Object.keys(entry.changes) as (keyof MapRecord)[]){const c=entry.changes[k]!;merged[k]={before:merged[k]?.before??c.before,after:c.after};if(equal(merged[k]!.before,merged[k]!.after))delete merged[k];}
  past.pop();if(Object.keys(merged).length)past.push({...entry,changes:merged});
 }else past.push(entry);
 // Bound memory independently of imported map size; retain at least the last transaction.
 past=past.slice(-60);while(past.length>1&&JSON.stringify(past).length>4_000_000)past.shift();
 return {past,future:[]};
}
export function applyHistory(map:MapRecord,state:MapHistory,direction:"undo"|"redo"):{error:string}|{map:MapRecord;history:MapHistory;entry:HistoryEntry}|null{
 const stack=direction==="undo"?state.past:state.future,entry=stack[stack.length-1];if(!entry)return null;
 const fields=Object.keys(entry.changes) as (keyof MapRecord)[];
 const expected=direction==="undo"?"after":"before",target=direction==="undo"?"before":"after";
 // Changes made by another client or view are never overwritten by a stale history entry.
 if(fields.some(k=>!equal(map[k],entry.changes[k]![expected])))return {error:"History conflicts with a newer change. Nothing was overwritten."} as const;
 const next={...map,...Object.fromEntries(fields.map(k=>[k,entry.changes[k]![target]]))} as MapRecord;
 const history=direction==="undo"?{past:state.past.slice(0,-1),future:[...state.future,entry]}:{past:[...state.past,entry],future:state.future.slice(0,-1)};
 return {map:next,history,entry};
}
