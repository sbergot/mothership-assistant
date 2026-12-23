import test from "node:test";
import assert from "node:assert/strict";
import {createMultiplayerServer} from "../server/multiplayer.mjs";
import {createServer} from "vite";
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn,description){for(let i=0;i<200;i++){if(fn())return;await delay(25);}throw Error("Timed out: "+description);}
function event(target,name){return new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error("Timed out "+name)),5000);target.on(name,(...args)=>{clearTimeout(timeout);resolve(args);});});}

test("actual HTTP relay + production transport adapter: 8 simultaneous clients, isolation, fanout, reconnect, failure isolation",async()=>{
 const server=createMultiplayerServer({pollTimeout:250});await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const base="http://127.0.0.1:"+server.address().port;
 const vite=await createServer({server:{middlewareMode:true},appType:"custom"});
 const originalFetch=globalThis.fetch,originalWindow=globalThis.window;
 const peers=[];
 globalThis.window=new EventTarget();
 globalThis.fetch=(url,options)=>originalFetch(typeof url==="string"&&url.startsWith("/")?base+url:url,options);
 const post=async(action,body)=>{const r=await originalFetch(base+"/__mothership/"+action,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});return [r.status,await r.json()];};
 try {
  const {RelayPeer}=await vite.ssrLoadModule("/src/Services/relayPeer.ts");
  const host=new RelayPeer("ms-abcdef");peers.push(host);await event(host,"open");
  const joined=new Map(),received=new Map();
  host.on("connection",c=>{joined.set(c.metadata.characterId,c);c.on("data",data=>{received.set(c.metadata.characterId,data);c.send({type:"targeted",for:c.metadata.characterId,data});});});
  const clients=Array.from({length:8},()=>new RelayPeer());peers.push(...clients);
  await Promise.all(clients.map(c=>event(c,"open")));
  const channels=clients.map((peer,i)=>peer.connect("ms-abcdef",{metadata:{browserId:"browser",characterId:"crew-"+i,protocolVersion:4}}));
  const delivered=channels.map(()=>[]);channels.forEach((c,i)=>c.on("data",d=>delivered[i].push(d)));
  await Promise.all(channels.map(c=>event(c,"open")));
  await waitFor(()=>joined.size===8,"all 8 players admitted to transport");
  channels.forEach((c,i)=>c.send({type:"chat",i}));
  await waitFor(()=>delivered.every(list=>list.length===1),"all targeted responses");
  for(let i=0;i<8;i++){assert.deepEqual(received.get("crew-"+i),{type:"chat",i});assert.deepEqual(delivered[i][0],{type:"targeted",for:"crew-"+i,data:{type:"chat",i}});}
  for(const c of joined.values()){c.send({type:"public",index:1});c.send({type:"public",index:2});}
  await waitFor(()=>delivered.every(list=>list.length===3),"ordered broadcast");
  delivered.forEach(list=>assert.deepEqual(list.slice(1).map(x=>x.index),[1,2]));
  const [duplicate]=await post("register",{host:"ms-abcdef"});assert.equal(duplicate,409);
  const [strangerStatus,stranger]=await post("register",{});assert.equal(strangerStatus,200);
  assert.equal((await post("send",{token:stranger.token,id:channels[1].id,data:{type:"snoop"}}))[0],403);
  assert.equal((await post("poll",{token:"invalid"}))[0],410);
  assert.equal((await post("leave",{token:stranger.token}))[0],200);
  clients[0].destroy();await waitFor(()=>!joined.get("crew-0").open,"disconnected player");
  assert.ok(channels.slice(1).every(c=>c.open));
  const replacement=new RelayPeer();peers.push(replacement);await event(replacement,"open");
  const again=replacement.connect("ms-abcdef",{metadata:{browserId:"browser",characterId:"crew-0"}});await event(again,"open");
  const reply=event(again,"data");again.send({type:"reconnect"});assert.equal((await reply)[0].for,"crew-0");
  assert.ok(channels.slice(1).every(c=>c.open));
  // An unrelated unavailable session must not affect the host or its crew.
  const unknown=new RelayPeer();peers.push(unknown);await event(unknown,"open");
  const err=event(unknown,"error");unknown.connect("ms-missing",{metadata:{browserId:"x",characterId:"x"}});assert.equal((await err)[0].message,"peer-unavailable");
  assert.ok(channels.slice(1).every(c=>c.open));
  const html=await originalFetch(base+"/warden/demo/journal").then(r=>r.text());assert.ok(html.includes("window.__MOTHERSHIP_RELAY__=true"));
 }finally{
  for(const peer of peers)peer.destroy();
  await delay(150);globalThis.fetch=originalFetch;globalThis.window=originalWindow;
  server.closeAllConnections();await new Promise(r=>server.close(r));await vite.close();
 }
});
test("relay host can be reclaimed after expiry and invalid origins are refused",async()=>{
 const server=createMultiplayerServer({ttl:50,pollTimeout:30});await new Promise(r=>server.listen(0,"127.0.0.1",r));const base="http://127.0.0.1:"+server.address().port;
 const post=(action,body,origin)=>fetch(base+"/__mothership/"+action,{method:"POST",headers:{"Content-Type":"application/json",...(origin?{Origin:origin}:{})},body:JSON.stringify(body)});
 try{
  assert.equal((await post("register",{host:"ms-abcd"},"https://other.invalid")).status,403);
  const r=await post("register",{host:"ms-abcd"});assert.equal(r.status,200);const old=await r.json();
  await delay(1150);
  assert.equal((await post("poll",{token:old.token})).status,410);
  assert.equal((await post("register",{host:"ms-abcd"})).status,200);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
});
