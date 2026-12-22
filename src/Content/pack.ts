import {zipSync,unzipSync,strToU8,strFromU8} from "fflate";
import type {WeaponExt,Equipment,Armor,DamageType,RollMode,CriticalType} from "Rules/types";

import {parseImages,type Images} from "./artwork";
export const PACK_API="0.6.2";
export const kinds=["weapon","equipment","armor","npc","creature","table","action","map","adventure","asset"] as const;
export type Kind=typeof kinds[number];
export type Entry={images?:Images;id:string;kind:Kind;name:string;description:string;public:boolean;tags:string[];cost:number;damageDice:number;damageType:DamageType;damageMode:RollMode;critical:CriticalType;antiArmor:boolean;range:"adjacent"|"close"|"long"|"extreme";category:"Firearm"|"Industrial"|"Melee";magazine:number;ap:number;combat:number;instinct:number;health:number;wounds:number;options:string[];dice:number;cols:number;rows:number;rooms:{name:string;x:number;y:number;width:number;height:number}[]};
export type Manifest={schemaVersion:1|2;id:string;name:string;version:string;author:string;license:string;description:string;minAppVersion:string;dependencies:{id:string;version:string}[]};
export type Pack={manifest:Manifest;entries:Entry[]};
export type PublicEntry={packId:string;version:string;entry:Entry};
export type Registry=Pack[];
const MAX_FILE=1_500_000, MAX_ENTRIES=10000;
const idPattern=/^[a-z0-9][a-z0-9.-]{0,79}$/;
const versionPattern=/^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/;
function fail(message:string):never {throw new Error(message);}
function object(v:unknown):Record<string,unknown>{if(!v||typeof v!=="object"||Array.isArray(v))fail("Expected object");const x=v as Record<string,unknown>;for(const k of Object.keys(x))if(["__proto__","constructor","prototype"].includes(k))fail("Forbidden property");return x;}
function allowed(o:Record<string,unknown>,keys:string[]){for(const k of Object.keys(o))if(!keys.includes(k))fail("Unknown field: "+k);}
function string(v:unknown,label:string,max=5000,required=false):string{if(typeof v!=="string"||v.length>max||required&&!v.trim()||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v))fail("Invalid "+label);return v;}
function id(v:unknown){const s=string(v,"ID",80,true);if(!idPattern.test(s))fail("Invalid ID: "+s);return s;}
function ver(v:unknown){const s=string(v,"version",25,true);if(!versionPattern.test(s))fail("Use numeric major.minor.patch");return s;}
export function cmp(a:string,b:string){const aa=a.split(".").map(Number),bb=b.split(".").map(Number);for(let i=0;i<3;i++)if(aa[i]!==bb[i])return aa[i]-bb[i];return 0;}
function num(v:unknown,label:string,min:number,max:number){if(typeof v!=="number"||!Number.isSafeInteger(v)||v<min||v>max)fail("Invalid "+label);return v;}
function list(v:unknown,max:number):unknown[]{if(!Array.isArray(v)||v.length>max)fail("Invalid list");return v;}
function choice<T extends string>(v:unknown,choices:readonly T[]):T{if(!choices.includes(v as T))fail("Invalid choice: "+String(v));return v as T;}
export function newEntry(kind:Kind="weapon"):Entry{return {id:"new-entry",kind,name:"",description:"",public:false,tags:[],cost:0,damageDice:1,damageType:"xd10",damageMode:"normal",critical:"Gunshot",antiArmor:false,range:"close",category:"Firearm",magazine:1,ap:1,combat:30,instinct:30,health:10,wounds:2,options:["Nothing happens","A distant signal"],dice:10,cols:12,rows:8,rooms:[]};}
export function parseEntry(value:unknown):Entry {
 const o=object(value);allowed(o,[...Object.keys(newEntry()),"images"]);const k=choice(o.kind,kinds),d=newEntry(k);
 if(o.public!==undefined&&typeof o.public!=="boolean")fail("Invalid visibility");if(o.antiArmor!==undefined&&typeof o.antiArmor!=="boolean")fail("Invalid antiArmor");
 return {...(o.images!==undefined?{images:parseImages(o.images,k)}:{}),id:id(o.id),kind:k,name:string(o.name,"name",120,true),description:string(o.description??"","description"),public:o.public===true,tags:list(o.tags??[],20).map(v=>string(v,"tag",40,true)),cost:num(o.cost??d.cost,"cost",0,100000000),damageDice:num(o.damageDice??d.damageDice,"damage amount",1,20),damageType:choice(o.damageType??d.damageType,["xd5","xd10","xd20","fixedDamage","fixedWounds"]),damageMode:choice(o.damageMode??d.damageMode,["normal","advantage","disadvantage"]),critical:choice(o.critical??d.critical,["Gunshot","Blunt Force","Bleeding","Gore","Fire/Explosives"]),antiArmor:o.antiArmor===true,range:choice(o.range??d.range,["adjacent","close","long","extreme"]),category:choice(o.category??d.category,["Firearm","Industrial","Melee"]),magazine:num(o.magazine??d.magazine,"magazine",0,1000),ap:num(o.ap??d.ap,"armor",0,100),combat:num(o.combat??d.combat,"combat",0,100),instinct:num(o.instinct??d.instinct,"instinct",0,100),health:num(o.health??d.health,"health",1,10000),wounds:num(o.wounds??d.wounds,"wounds",1,100),options:list(o.options??d.options,100).map(v=>string(v,"table option",500,true)),dice:num(o.dice??d.dice,"die sides",2,100),cols:num(o.cols??d.cols,"columns",2,96),rows:num(o.rows??d.rows,"rows",2,96),rooms:list(o.rooms??[],100).map(v=>{const r=object(v);allowed(r,["name","x","y","width","height"]);const x=num(r.x,"room x",0,95),y=num(r.y,"room y",0,95),width=num(r.width,"room width",1,96),height=num(r.height,"room height",1,96);if(x+width>num(o.cols??d.cols,"columns",2,96)||y+height>num(o.rows??d.rows,"rows",2,96))fail("Room extends outside map");return {name:string(r.name,"room name",100,true),x,y,width,height};})};
}
export function parsePack(value:unknown):Pack{
 const p=object(value);allowed(p,["manifest","entries"]);const m=object(p.manifest);
 allowed(m,["schemaVersion","id","name","version","author","license","description","minAppVersion","dependencies"]);
 if(m.schemaVersion!==1&&m.schemaVersion!==2)fail("Unsupported pack schema");
 const manifest:Manifest={schemaVersion:m.schemaVersion,id:id(m.id),name:string(m.name,"pack name",120,true),version:ver(m.version),author:string(m.author,"author",120,true),license:string(m.license,"license",200,true),description:string(m.description??"","description"),minAppVersion:ver(m.minAppVersion??"0.6.0"),dependencies:list(m.dependencies??[],30).map(v=>{const x=object(v);allowed(x,["id","version"]);return {id:id(x.id),version:ver(x.version)};})};
 if(!manifest.id.includes("."))fail("Use a namespaced pack ID (author.pack)");
 if(cmp(manifest.minAppVersion,PACK_API)>0)fail("Pack requires a newer application");
 if(new Set(manifest.dependencies.map(d=>d.id)).size!==manifest.dependencies.length||manifest.dependencies.some(d=>d.id===manifest.id))fail("Invalid dependencies");
 const entries=list(p.entries,MAX_ENTRIES).map(parseEntry);
 if(manifest.schemaVersion===1&&entries.some(e=>e.images!==undefined||e.kind==="asset"))fail("Artwork requires schema 2");
 if(manifest.schemaVersion===2&&cmp(manifest.minAppVersion,"0.6.2")<0)fail("Schema 2 requires minimum app version 0.6.2");
 if(new Set(entries.map(e=>e.id)).size!==entries.length)fail("Duplicate entry IDs");
 if(entries.some(e=>e.kind==="asset"&&!Object.keys(e.images??{}).length))fail("Visual assets require an image");
 if(entries.some(e=>e.kind==="table"&&!e.options.length))fail("Tables require results");
 const out={manifest,entries};if(strToU8(JSON.stringify(out)).length>MAX_FILE)fail("Pack exceeds the 1.5 MB content limit");return out;
}
export function encodePack(pack:Pack){const p=parsePack(pack);return zipSync({"manifest.json":strToU8(JSON.stringify(p.manifest,null,2)),"content.json":strToU8(JSON.stringify(p.entries))},{level:6});}
/** Fixed two-file format; inspect the central directory before allocating inflated data. */
function crc32(bytes:Uint8Array){let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
export function decodePack(bytes:Uint8Array):Pack{
 if(bytes.length>MAX_FILE||bytes.length<22)fail("Invalid or oversized package");
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=(i:number)=>v.getUint16(i,true),u32=(i:number)=>v.getUint32(i,true);
 const end=bytes.length-22;if(u32(end)!==0x06054b50||u16(end+4)||u16(end+6)||u16(end+8)!==2||u16(end+10)!==2||u16(end+20))fail("Expected a two-file ZIP without comments");
 let at=u32(end+16),total=0;const start=at;if(at+u32(end+12)!==end)fail("Invalid ZIP directory");
 const names=new Set<string>();const checks=new Map<string,{size:number;crc:number}>();const spans:{start:number;end:number}[]=[];
 for(let i=0;i<2;i++){
  if(at+46>end||u32(at)!==0x02014b50)fail("Invalid ZIP record");
  const flags=u16(at+8),method=u16(at+10),compressed=u32(at+20),size=u32(at+24),n=u16(at+28),extra=u16(at+30),comment=u16(at+32),offset=u32(at+42);
  if(flags&~0x800||![0,8].includes(method)||at+46+n+extra+comment>end||offset+30>start||u32(offset)!==0x04034b50)fail("Unsupported ZIP record");
  const name=strFromU8(bytes.subarray(at+46,at+46+n));
  if(!["manifest.json","content.json"].includes(name)||names.has(name))fail("Unexpected or duplicate archive path");
  names.add(name);checks.set(name,{size,crc:u32(at+16)});total+=size;if(total>MAX_FILE||size>MAX_FILE||compressed>MAX_FILE)fail("Expanded package too large");
  const ln=u16(offset+26),le=u16(offset+28);
  if(u16(offset+6)!==flags||u16(offset+8)!==method||u32(offset+14)!==u32(at+16)||u32(offset+18)!==compressed||u32(offset+22)!==size||offset+30+ln+le+compressed>start||strFromU8(bytes.subarray(offset+30,offset+30+ln))!==name)fail("ZIP headers disagree");
  spans.push({start:offset,end:offset+30+ln+le+compressed});at+=46+n+extra+comment;
 }
 if(at!==end)fail("Invalid ZIP directory length");
 spans.sort((a,b)=>a.start-b.start);if(spans[0].start!==0||spans[0].end!==spans[1].start||spans[1].end!==start)fail("Unexpected ZIP data");
 const files=unzipSync(bytes);for(const [name,check] of checks){const f=files[name];if(!f||f.length!==check.size||crc32(f)!==check.crc)fail("ZIP checksum mismatch");}return parsePack({manifest:JSON.parse(strFromU8(files["manifest.json"])),entries:JSON.parse(strFromU8(files["content.json"]))});
}
export function dependencyCheck(registry:Registry,ids:string[]=registry.map(p=>p.manifest.id)){
 const byId=new Map(registry.map(p=>[p.manifest.id,p])),active=new Set(ids),done=new Set<string>(),visiting=new Set<string>();
 function visit(key:string){if(done.has(key))return;if(visiting.has(key))fail("Dependency cycle: "+key);const pack=byId.get(key);if(!pack)fail("Missing package: "+key);visiting.add(key);for(const d of pack.manifest.dependencies){if(!active.has(d.id)||byId.get(d.id)?.manifest.version!==d.version)fail("Requires "+d.id+" @ "+d.version);visit(d.id);}visiting.delete(key);done.add(key);}
 ids.forEach(visit);
}
export function installPack(registry:Registry,pack:Pack):Registry{const p=parsePack(pack),old=registry.find(x=>x.manifest.id===p.manifest.id);if(old&&cmp(p.manifest.version,old.manifest.version)<=0)fail("Install a newer version; existing package was not changed");const next=[...registry.filter(x=>x.manifest.id!==p.manifest.id),p];dependencyCheck(next);return next;}
export function removePack(registry:Registry,key:string):Registry{const next=registry.filter(p=>p.manifest.id!==key);dependencyCheck(next);return next;}
export function activeEntries(registry:Registry,ids?:string[]):PublicEntry[]{const selected=ids===undefined?registry:registry.filter(p=>ids.includes(p.manifest.id));
 const byId=new Map(selected.map(p=>[p.manifest.id,p])),memo=new Map<string,boolean>();
 function eligible(key:string,stack=new Set<string>()):boolean{if(memo.has(key))return memo.get(key)!;if(stack.has(key))return false;const p=byId.get(key);if(!p)return false;const next=new Set(stack).add(key);const ok=p.manifest.dependencies.every(d=>byId.get(d.id)?.manifest.version===d.version&&eligible(d.id,next));memo.set(key,ok);return ok;}
 return selected.filter(p=>eligible(p.manifest.id)).flatMap(p=>p.entries.map(entry=>({packId:p.manifest.id,version:p.manifest.version,entry})));}
export function publicCatalog(registry:Registry,ids:string[]):PublicEntry[]{return activeEntries(registry,ids).filter(x=>x.entry.public&&["weapon","armor","equipment"].includes(x.entry.kind)).map(x=>({...x,entry:{...newEntry(x.entry.kind),id:x.entry.id,name:x.entry.name,description:x.entry.description,public:true,tags:x.entry.tags,cost:x.entry.cost,damageDice:x.entry.damageDice,damageType:x.entry.damageType,damageMode:x.entry.damageMode,critical:x.entry.critical,antiArmor:x.entry.antiArmor,range:x.entry.range,category:x.entry.category,magazine:x.entry.magazine,ap:x.entry.ap,...(x.entry.images?.artwork?{images:{artwork:x.entry.images.artwork}}:{}),options:[]}}));}
export function parsePublicCatalog(value:unknown):PublicEntry[]{try{const rows=list(value,MAX_ENTRIES);const parsed=rows.map(v=>{const o=object(v);allowed(o,["packId","version","entry"]);return {packId:id(o.packId),version:ver(o.version),entry:parseEntry(o.entry)};});if(new Set(parsed.map(sourceKey)).size!==parsed.length||parsed.some(x=>!x.entry.public||!["weapon","armor","equipment"].includes(x.entry.kind)||Object.keys(x.entry.images??{}).some(k=>k!=="artwork")))return [];return parsed;}catch{return [];}}
export function sourceKey(x:PublicEntry){return x.packId+":"+x.entry.id;}
export function damageLabel(e:Entry){const type=e.damageType==="fixedDamage"?" DMG":e.damageType==="fixedWounds"?" Wounds":e.damageType.slice(1)+" DMG";return e.damageDice+type+(e.antiArmor?" (AA)":"")+(e.damageMode==="normal"?"":e.damageMode==="advantage"?" [+]":" [-]");}
export function gear(x:PublicEntry):WeaponExt|Equipment|Armor|null{
 const e=x.entry,key=sourceKey(x),base={...(e.images?.artwork?{artwork:e.images.artwork}:{}),id:key,name:e.name,equipped:true,cost:e.cost,contentSource:{packId:x.packId,version:x.version,entryId:e.id}};
 if(e.kind==="weapon")return {...base,baseType:key,weaponType:e.name,type:e.category,weaponRange:e.range,damageString:damageLabel(e),damage:[{damageType:e.damageType,amount:e.damageDice,rollMode:e.damageMode,antiArmor:e.antiArmor}],shots:e.magazine||null,magazineSize:e.magazine||null,magazines:e.magazine?1:null,critical:e.critical,special:e.description};
 if(e.kind==="equipment")return {...base,baseType:key,description:e.description,quantity:1};
 if(e.kind==="armor")return {...base,armorType:key,armorPoints:e.ap,damageReduction:0,oxygenSupply:0,notes:e.description,armorSpeed:"normal"};
 return null;
}
export function searchEntries(rows:PublicEntry[],query:string,kind?:Kind){const q=query.trim().toLowerCase();return rows.filter(x=>(!kind||x.entry.kind===kind)&&(!q||[x.entry.name,x.entry.description,x.packId,...x.entry.tags].some(s=>s.toLowerCase().includes(q))));}
export function rollEntry(e:Entry,random=Math.random):string{if(e.kind==="table")return e.options[Math.floor(random()*e.options.length)]??"";if(e.kind==="action")return e.name+": "+(1+Math.floor(random()*e.dice))+" (d"+e.dice+")";return fail("Not a rollable entry");}
