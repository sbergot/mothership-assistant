import http from "node:http";
import {randomUUID,randomBytes} from "node:crypto";
import {createReadStream,existsSync,statSync} from "node:fs";
import {resolve,extname,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {networkInterfaces} from "node:os";

const MAX_BODY=32*1024*1024,MAX_QUEUE=64*1024*1024,MAX_PEERS=128,MAX_PER_HOST=32;
const PREFIX="/__mothership/";
const lanAddresses=()=>{try{return [...new Set(Object.values(networkInterfaces()).flatMap(list=>(list??[]).filter(ip=>ip.family==="IPv4"&&!ip.internal).map(ip=>ip.address)))];}catch{return [];}};
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".svg":"image/svg+xml",".woff":"font/woff",".woff2":"font/woff2",".ttf":"font/ttf",".otf":"font/otf",".ico":"image/x-icon"};
const json=(res,status,value)=>{if(!res.destroyed&&!res.writableEnded){res.writeHead(status,{"Content-Type":"application/json","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});res.end(JSON.stringify(value));}};
const fail=(res,status,reason)=>json(res,status,{error:reason});
async function body(req){
 let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>MAX_BODY)throw Error("Payload exceeds 32 MB");chunks.push(chunk);}
 return JSON.parse(Buffer.concat(chunks).toString("utf8")||"{}");
}
export function createMultiplayerServer({dist=resolve("dist"),ttl=90000,pollTimeout=20000}={}){
 const peers=new Map(),tokens=new Map(),channels=new Map();
 function flush(p){if(!p.poll||!p.queue.length)return;const {res,timer}=p.poll;p.poll=null;clearTimeout(timer);const events=p.queue;p.queue=[];p.bytes=0;json(res,200,{events});}
 function enqueue(p,event){if(!p||!tokens.has(p.token))return false;const size=Buffer.byteLength(JSON.stringify(event));if(p.bytes+size>MAX_QUEUE||p.queue.length>=1024){remove(p);return false;}p.queue.push(event);p.bytes+=size;flush(p);return true;}
 function endChannel(c,except){if(!channels.delete(c.id))return;for(const p of [c.host,c.player])if(p!==except)enqueue(p,{type:"close",id:c.id});}
 function remove(p){if(!tokens.delete(p.token))return;peers.delete(p.id);if(p.poll){clearTimeout(p.poll.timer);fail(p.poll.res,410,"Peer expired");p.poll=null;}for(const c of channels.values())if(c.host===p||c.player===p)endChannel(c,p);}
 const cleanup=setInterval(()=>{for(const p of peers.values())if(Date.now()-p.seen>ttl)remove(p);},1000);cleanup.unref();
 const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url??"/","http://localhost");
  if(url.pathname.startsWith(PREFIX)){
   if(req.method!=="POST")return fail(res,405,"POST required");
   if(req.headers.origin){try{if(new URL(req.headers.origin).host!==req.headers.host)return fail(res,403,"Cross-origin request denied");}catch{return fail(res,403,"Invalid origin");}}
   try{
    const b=await body(req);if(!b||typeof b!=="object"||Array.isArray(b))return fail(res,400,"Invalid request");
    const action=url.pathname.slice(PREFIX.length);
    if(action==="register"){
     if(peers.size>=MAX_PEERS)return fail(res,503,"Relay is at capacity");
     const host=typeof b.host==="string";
     if(host&&!/^ms-[a-f0-9-]{1,256}$/i.test(b.host))return fail(res,400,"Invalid session code");
     const id=host?b.host.toLowerCase():randomUUID();
     if(peers.has(id))return fail(res,409,"unavailable-id");
     const p={id,host,token:randomBytes(32).toString("hex"),seen:Date.now(),queue:[],bytes:0,poll:null};
     peers.set(id,p);tokens.set(p.token,p);return json(res,200,{id,token:p.token});
    }
    const p=tokens.get(b.token);if(!p)return fail(res,410,"Peer expired; reconnect");
    p.seen=Date.now();
    if(action==="poll"){
     if(p.poll)return fail(res,409,"Poll already pending");
     const timer=setTimeout(()=>{if(p.poll?.res===res){p.poll=null;json(res,200,{events:[]});}},pollTimeout);
     p.poll={res,timer};res.on("close",()=>{if(p.poll?.res===res){clearTimeout(timer);p.poll=null;}});flush(p);return;
    }
    if(action==="leave"){remove(p);return json(res,200,{});}
    if(action==="connect"){
     const host=peers.get(b.to);
     if(p.host||!host?.host)return fail(res,404,"peer-unavailable");
     if(typeof b.id!=="string"||b.id.length>128||channels.has(b.id))return fail(res,409,"Invalid channel");
     if([...channels.values()].some(c=>c.player===p))return fail(res,409,"Player already connected");
     if([...channels.values()].filter(c=>c.host===host).length>=MAX_PER_HOST)return fail(res,503,"Session is full");
     const metadata=b.metadata;if(!metadata||typeof metadata.browserId!=="string"||typeof metadata.characterId!=="string"||metadata.browserId.length>256||metadata.characterId.length>256)return fail(res,400,"Invalid identity");
     const c={id:b.id,host,player:p};channels.set(c.id,c);
     if(!enqueue(host,{type:"offer",id:c.id,peer:p.id,metadata})){endChannel(c);return fail(res,503,"Host unavailable");}
     enqueue(p,{type:"accept",id:c.id});return json(res,200,{});
    }
    const c=channels.get(b.id);if(!c||c.host!==p&&c.player!==p)return fail(res,403,"Channel unavailable");
    if(action==="close"){endChannel(c,p);return json(res,200,{});}
    if(action==="send"){
     if(!b.data||typeof b.data!=="object"||Array.isArray(b.data))return fail(res,400,"Invalid message");
     if(!enqueue(c.host===p?c.player:c.host,{type:"data",id:c.id,data:b.data}))return fail(res,410,"Recipient unavailable");
     return json(res,200,{});
    }
    return fail(res,404,"Unknown relay action");
   }catch(e){return fail(res,400,e instanceof Error?e.message:"Invalid request");}
  }
  if(req.method!=="GET"&&req.method!=="HEAD")return fail(res,405,"GET required");
  let file;try{file=resolve(dist,"."+decodeURIComponent(url.pathname));}catch{return fail(res,400,"Invalid path");}
  const root=resolve(dist);if(file!==root&&!file.startsWith(root+sep))return fail(res,403,"Forbidden");
  if(!existsSync(file)||!statSync(file).isFile()){if(extname(url.pathname))return fail(res,404,"Not found");file=resolve(dist,"index.html");}
  if(!existsSync(file))return fail(res,503,"Run npm run build first");
  if(file===resolve(dist,"index.html")){
   const {readFile}=await import("node:fs/promises");const addresses=lanAddresses();const html=(await readFile(file,"utf8")).replace("<head>","<head><script>window.__MOTHERSHIP_RELAY__=true;window.__MOTHERSHIP_LAN_ADDRESSES__="+JSON.stringify(addresses)+";</script>");
   res.writeHead(200,{"Content-Type":mime[".html"],"Cache-Control":"no-store"});return res.end(req.method==="HEAD"?"":html);
  }
  res.writeHead(200,{"Content-Type":mime[extname(file)]??"application/octet-stream","X-Content-Type-Options":"nosniff"});if(req.method==="HEAD")return res.end();createReadStream(file).pipe(res);
 });
 server.on("close",()=>{clearInterval(cleanup);for(const p of peers.values())remove(p);});
 return server;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=Number(process.env.PORT||4173),host=process.env.HOST||"0.0.0.0";
 const server=createMultiplayerServer();server.listen(port,host,()=>{console.log(`Mothership LAN relay listening on http://localhost:${port}`);for(const address of lanAddresses())console.log(`Crew invite: http://${address}:${port}`);console.log("Trusted LAN/VPN only; use HTTPS reverse proxy for remote deployment.");});
}
