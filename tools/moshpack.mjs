#!/usr/bin/env node
import {readFileSync,writeFileSync} from "node:fs";
import {createServer} from "vite";
const [command,input,output]=process.argv.slice(2);
if(!["validate","build","inspect"].includes(command)||!input){console.error("Usage: node tools/moshpack.mjs validate|inspect PACK.moshpack | build FOLDER OUTPUT.moshpack");process.exit(2);}
const vite=await createServer({server:{middlewareMode:true,watch:null},appType:"custom"});
try{
 const {parsePack,encodePack,decodePack}=await vite.ssrLoadModule("/src/Content/pack.ts");
 const pack=command==="build"?parsePack({manifest:JSON.parse(readFileSync(input+"/manifest.json","utf8")),entries:JSON.parse(readFileSync(input+"/content.json","utf8"))}):decodePack(new Uint8Array(readFileSync(input)));
 if(command==="build"){if(!output)throw Error("Output path required");writeFileSync(output,encodePack(pack),{flag:"wx"});}
 console.log(command==="inspect"?JSON.stringify(pack,null,2):"Valid: "+pack.manifest.id+" @ "+pack.manifest.version+" ("+pack.entries.length+" entries)");
}catch(e){console.error(e.message);process.exitCode=1;}finally{await vite.close();}
