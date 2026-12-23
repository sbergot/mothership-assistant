import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createServer} from "vite";
test("release demo archives, validator, public projection and removal",async()=>{
 const vite=await createServer({server:{middlewareMode:true,watch:null},appType:"custom"});
 try{
 const {decodePack,installPack,activeEntries,publicCatalog,parsePublicCatalog,gear,removePack}=await vite.ssrLoadModule("/src/Content/pack.ts");
 const a=decodePack(new Uint8Array(readFileSync("examples/demo.salvage-1.0.0.moshpack"))),b=decodePack(new Uint8Array(readFileSync("examples/demo.echo-1.0.0.moshpack")));
 const registry=installPack(installPack([],a),b);
 const wire=JSON.parse(JSON.stringify({type:"ContentCatalogResponse",props:{entries:publicCatalog(registry,[a.manifest.id,b.manifest.id])}}));
 assert.equal(wire.props.entries.length,3);assert.ok(!JSON.stringify(wire).includes("Caretaker Rill"));assert.ok(!JSON.stringify(wire).includes("Relay Nine"));
 const copy=gear(parsePublicCatalog(wire.props.entries)[0]);assert.equal(copy.name,"Arc Splice Cutter");assert.equal(copy.damage[0].damageType,"xd5");
 assert.equal(removePack(removePack(registry,b.manifest.id),a.manifest.id).length,0);assert.equal(copy.name,"Arc Splice Cutter");
 assert.equal(activeEntries(registry,[]).length,0);
 }finally{await vite.close();}
});
