import {describe,it,expect} from "vitest";
import {zipSync,strToU8} from "fflate";
import {activeEntries,decodePack,dependencyCheck,encodePack,gear,installPack,newEntry,parsePack,parsePublicCatalog,publicCatalog,removePack,rollEntry,searchEntries,type Pack} from "./pack";
function pack(id="demo.flight",version="1.0.0"):Pack{return {manifest:{schemaVersion:1,id,name:"Test pack",version,author:"Original",license:"CC0-1.0",description:"Hidden manifest",dependencies:[],minAppVersion:"0.6.0"},entries:[{...newEntry(),id:"gun",name:"Test tool",public:true,description:"Public info"},{...newEntry("creature"),id:"secret",name:"Hidden creature",description:"Private secret",public:true}]};}
describe("content packs",()=>{
 it("round trips original package",()=>{const p=pack();expect(decodePack(encodePack(p))).toEqual(p);});
 it("rejects path traversal, extra executable files and malformed ZIP",()=>{
  for(const name of ["../content.json","script.js","/content.json","assets/payload.svg"]){const bytes=zipSync({"manifest.json":strToU8("{}"),[name]:strToU8("[]")});expect(()=>decodePack(bytes)).toThrow();}
  expect(()=>decodePack(new Uint8Array(30))).toThrow();
 });
 it("rejects oversized expanded content before inflation",()=>{const bytes=zipSync({"manifest.json":strToU8("{}"),"content.json":new Uint8Array(1500001)});expect(()=>decodePack(bytes)).toThrow(/too large/);});
 it("rejects mismatched headers",()=>{const b=encodePack(pack());b[22]=255;expect(()=>decodePack(b)).toThrow();});
 it("blocks prototype keys, arbitrary commands, bad IDs and invalid damage",()=>{
  for(const patch of [{damageDice:999999},{id:"../bad"},{command:"eval"},{kind:"script"},{cost:-1},{public:"true"}]){const p=pack();Object.assign(p.entries[0],patch);expect(()=>parsePack(p)).toThrow();}
  const p=pack();p.entries[0]=JSON.parse('{"__proto__":{},"id":"x","name":"x","kind":"weapon"}');expect(()=>parsePack(p)).toThrow();
 });
 it("rejects duplicate IDs and unsupported version",()=>{const p=pack();p.entries.push(p.entries[0]);expect(()=>parsePack(p)).toThrow(/Duplicate/);p.entries.pop();p.manifest.minAppVersion="9.0.0";expect(()=>parsePack(p)).toThrow(/newer/);});
 it("installs and updates transactionally, protects exact dependencies",()=>{const a=pack(),b=pack("demo.second");b.manifest.dependencies=[{id:a.manifest.id,version:"1.0.0"}];expect(()=>installPack([],b)).toThrow();const installed=installPack(installPack([],a),b);expect(()=>removePack(installed,a.manifest.id)).toThrow();expect(()=>installPack(installed,pack(a.manifest.id,"2.0.0"))).toThrow();expect(()=>installPack(installed,a)).toThrow();expect(()=>dependencyCheck(installed,[b.manifest.id])).toThrow();expect(installed.length).toBe(2);expect(installPack([a],pack(a.manifest.id,"2.0.0"))[0].manifest.version).toBe("2.0.0");});
 it("hides dependent content when a backup activates only the dependent pack",()=>{const a=pack(),b=pack("demo.second");b.manifest.dependencies=[{id:a.manifest.id,version:a.manifest.version}];expect(activeEntries([a,b],[b.manifest.id])).toEqual([]);expect(publicCatalog([a,b],[b.manifest.id])).toEqual([]);});
 it("rejects duplicate projected IDs",()=>{const p=pack(),rows=publicCatalog([p],[p.manifest.id]);expect(parsePublicCatalog([...rows,...rows])).toEqual([]);});
 it("rejects cyclic dependencies",()=>{const a=pack(),b=pack("demo.second");a.manifest.dependencies=[{id:b.manifest.id,version:b.manifest.version}];b.manifest.dependencies=[{id:a.manifest.id,version:a.manifest.version}];expect(()=>dependencyCheck([a,b])).toThrow(/cycle/);});
 it("only sends opted-in gear from active packs; does not transmit unrelated fields",()=>{const p=pack();p.entries[0].options=["HIDDEN"];const rows=publicCatalog([p],[p.manifest.id]);expect(rows.length).toBe(1);expect(JSON.stringify(rows)).not.toMatch(/secret|Hidden|HIDDEN/);expect(publicCatalog([p],[])).toEqual([]);expect(parsePublicCatalog(rows)).toEqual(rows);expect(parsePublicCatalog(activeEntries([p]))).toEqual([]);});
 it("copies self-contained gear and retains identity/provenance after uninstall",()=>{const p=pack(),x=activeEntries([p])[0],w=gear(x);expect(w).toMatchObject({name:"Test tool",damage:[{damageType:"xd10",amount:1}],contentSource:{packId:p.manifest.id,version:"1.0.0",entryId:"gun"}});expect(removePack([p],p.manifest.id)).toEqual([]);expect(w?.name).toBe("Test tool");});
 it("executes only bounded declarative rolls",()=>{expect(rollEntry({...newEntry("action"),name:"Scan",dice:10},()=>.99)).toBe("Scan: 10 (d10)");expect(rollEntry(newEntry("table"),()=>0)).toBe("Nothing happens");expect(()=>rollEntry(newEntry("weapon"))).toThrow();});
 it("benchmarks 10,000 searchable records",()=>{const p=pack();p.entries=Array.from({length:10000},(_,i)=>({...newEntry(),id:"e-"+i,name:"Entry "+i}));const rows=activeEntries([p]);const t=performance.now();for(let i=0;i<20;i++)expect(searchEntries(rows,"Entry 999","weapon").length).toBe(11);console.info("10,000 entries × 20 searches:",(performance.now()-t).toFixed(1),"ms");});
});
