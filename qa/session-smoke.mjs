import {createServer} from "vite";
const {WebSocketServer}=await import(process.env.QA_WS_MODULE || "ws");
const {chromium:playwright}=await import(process.env.QA_PLAYWRIGHT_MODULE || "playwright");
const chromium=process.env.QA_CHROMIUM_MODULE ? (await import(process.env.QA_CHROMIUM_MODULE)).default : null;
import {resolve} from "node:path";
import assert from "node:assert/strict";
const peers=new Map(), links=new Map();
const wsServer=new WebSocketServer({port:9001,host:"127.0.0.1"});
wsServer.on("connection",ws=>{
  let peer;
  ws.on("message",raw=>{
    const m=JSON.parse(raw);
    function deliver(to,msg){ const s=peers.get(to); if(s?.readyState===1)s.send(JSON.stringify(msg)); }
    if(m.type==="register"){ peer=m.peer;if(peers.has(peer)){ ws.send(JSON.stringify({type:"error",reason:"unavailable-id"}));return;}peers.set(peer,ws);ws.send(JSON.stringify({type:"ready"}));return; }
    if(m.type==="offer"){if(!peers.has(m.to)){ws.send(JSON.stringify({type:"error",reason:"peer-unavailable"}));return;}links.set(m.id,[peer,m.to]);}
    if(m.type==="close") links.delete(m.id);
    deliver(m.to,{...m,from:peer});
  });
  ws.on("close",()=>{if(peers.get(peer)===ws)peers.delete(peer);for(const [id,pair] of links)if(pair.includes(peer)){const other=peers.get(pair.find(v=>v!==peer));if(other?.readyState===1)other.send(JSON.stringify({type:"close",id}));links.delete(id);}});
});
const server=await createServer({server:{host:"127.0.0.1",port:5178},resolve:{alias:{peerjs:resolve("qa/peerMock.ts")}}});
await server.listen();
const {initCharacter}=await server.ssrLoadModule("/src/Services/characterServices.ts");
const browser=await playwright.launch(chromium ? {executablePath:await chromium.executablePath(),args:chromium.args,headless:true} : {headless:true});
const errors=[];
const url="http://127.0.0.1:5178";
const gameId="12345678-1234-1234-1234-123456789abc", code="ms-"+gameId;
const hostUrl=url+"/warden/"+gameId+"/connections";
const game={title:"QA campaign",monsters:[],npcs:[],customEntries:[],messages:[],timers:[],ships:[]};
async function setup(name,host=false) {
  const context=await browser.newContext({viewport:{width:1380,height:900}});
  await context.addInitScript(({name,host,game,gameId,char})=>{
    if(host && !localStorage.getItem("games"))localStorage.setItem("games",JSON.stringify({[gameId]:{id:gameId,value:game}}));
    if(!host && !localStorage.getItem("characters"))localStorage.setItem("characters",JSON.stringify({[name]:{id:name,value:char}}));
  },{name,host,game,gameId,char:{...initCharacter(),id:name,name,health:15,maxHealth:15,maxWounds:2,creationComplete:true,strength:40,combat:40,characterClass:"marine"}});
  const page=await context.newPage();page.on("pageerror",error=>errors.push(name+": "+error.message));page.on("dialog",d=>d.accept());
  return {context,page};
}
const wait=async (p,t)=>p.getByText(t,{exact:false}).first().waitFor({timeout:20000});
const row=(h,name)=>h.locator(".rounded-md.border").filter({hasText:name}).first();
async function chat(p,msg) {
  if(await p.getByRole("button",{name:"Show session messages"}).isVisible())await p.getByRole("button",{name:"Show session messages"}).click();
  await p.getByRole("textbox",{name:"Chat message"}).fill(msg);
  await p.getByRole("button",{name:"Send",exact:true}).click();
}
try{
  const {page:h}=await setup("warden",true);
  const {page:a}=await setup("Ripley");
  const {page:b}=await setup("Dallas");
  await h.goto(hostUrl);await wait(h,"Ready to host");
  await h.getByLabel("Session description").fill("Test mission");
  await a.goto(url+"/?session="+code);
  assert.equal(await a.getByPlaceholder("Enter a Warden session code").inputValue(),code);
  await a.goto(url+"/player/Ripley/character?session="+code);await wait(h,"Ripley");await row(h,"Ripley").getByText("Connected",{exact:true}).waitFor();
  await h.getByRole("button",{name:"Lock session",exact:true}).click();
  await b.goto(url+"/player/Dallas/online?session="+code);await wait(b,"Access refused");await wait(b,"locked this session");
  assert.equal(await h.getByText("Dallas",{exact:true}).count(),0);
  await h.reload();await wait(h,"Ready to host");await row(h,"Ripley").getByText("Connected",{exact:true}).waitFor({timeout:25000});
  assert.equal(await h.getByLabel("Session description").inputValue(),"Test mission");
  await wait(h,"Locked");console.log("PASS invite link, initial join, lock, persistent settings/roster and recognized reconnect");
  await h.getByRole("button",{name:"Unlock session",exact:true}).click();await b.getByRole("button",{name:"Retry connection"}).click();await row(h,"Dallas").getByText("Connected",{exact:true}).waitFor({timeout:25000});
  await row(h,"Dallas").getByRole("button",{name:"Remove",exact:true}).click();await wait(b,"removed your character");await row(h,"Dallas").getByText("Removed",{exact:true}).waitFor();
  await h.reload();await wait(h,"Ready to host");await row(h,"Dallas").getByText("Removed",{exact:true}).waitFor();
  await row(h,"Dallas").getByRole("button",{name:"Allow rejoin"}).click();await b.getByRole("button",{name:"Retry connection"}).click();await row(h,"Dallas").getByText("Connected",{exact:true}).waitFor({timeout:25000});
  console.log("PASS second player, removal, persistent removal, allow rejoin");
  await b.getByRole("dialog").getByRole("button",{name:"Close",exact:true}).last().click();
  await chat(a,"public QA message");
  await h.getByRole("button",{name:"Show session messages"}).click();await wait(h,"public QA message");
  await b.getByRole("button",{name:"Show session messages"}).click();await wait(b,"public QA message");
  await h.getByLabel("Warden-only note").check();await chat(h,"private QA note");await wait(h,"private QA note");
  assert.equal(await a.getByText("private QA note",{exact:false}).count(),0);
  assert.equal(await b.getByText("private QA note",{exact:false}).count(),0);
  console.log("PASS three-way public chat and private note isolation");
  await h.goto(url+"/");await a.waitForTimeout(1000);
  await chat(a,"queued offline message");
  await a.getByRole("button",{name:"Hide session messages"}).click();
  await a.getByRole("button",{name:"Roll",exact:true}).click();
  await a.getByRole("button",{name:"Stat check",exact:true}).click();
  await a.getByRole("dialog").getByRole("button",{name:"roll",exact:true}).click();
  await a.locator(".roll-popup-results").waitFor();
  await a.getByRole("button",{name:"Close action window"}).click();
  assert.equal(await a.locator(".roll-popup-results").count(),0);
  let queue=await a.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith("mothership.outbox.v1.")).map(k=>JSON.parse(localStorage[k])));
  assert.ok(queue.flat().some(m=>m.props.content==="queued offline message"));
  const rollId=queue.flat().find(m=>m.type==="StatRollMessage")?.messageId;
  assert.ok(rollId);
  await a.reload();await a.getByRole("button",{name:"Show session messages"}).click();await wait(a,"queued offline message");
  await h.goto(hostUrl);await wait(h,"Ready to host");await row(h,"Ripley").getByText("Connected",{exact:true}).waitFor({timeout:30000});
  await h.getByRole("button",{name:"Show session messages"}).click();await wait(h,"queued offline message");
  await a.waitForFunction(()=>!Object.keys(localStorage).some(k=>k.startsWith("mothership.outbox.v1.")),{timeout:20000});
  assert.equal(await h.getByText("queued offline message",{exact:false}).count(),1);
  await h.waitForFunction(({gameId,rollId})=>JSON.parse(localStorage.games)[gameId].value.messages.filter(m=>m.messageId===rollId).length===1,{gameId,rollId});
  assert.equal(await a.locator(".roll-popup-results").count(),0);
  console.log("PASS offline roll popup, chat and roll survive reload and deliver exactly once");
  await h.getByRole("button",{name:"Hide session messages"}).click();
  await h.goto(url+"/warden/"+gameId+"/crew");await h.getByRole("button",{name:"Monsters",exact:false}).first().click();await h.getByLabel("New monster").fill("Test monster");await h.getByRole("button",{name:"Create monster"}).click();
  const edit=h.getByRole("button",{name:"Edit name"});await edit.waitFor();const css=await edit.evaluate(e=>({color:getComputedStyle(e).color,bg:getComputedStyle(e).backgroundColor,width:e.getBoundingClientRect().width}));assert.equal(css.color,"rgb(36, 36, 36)");assert.equal(css.bg,"rgb(231, 229, 223)");assert.ok(css.width>=32);await edit.click();await h.getByLabel("Edit entry name").fill("Renamed monster");await h.getByRole("button",{name:"Finish editing name"}).click();await wait(h,"Renamed monster");await h.getByRole("button",{name:"Reveal to players"}).click();await h.getByRole("button",{name:"Hide from players"}).waitFor();
  await h.getByRole("button",{name:"NPCs",exact:false}).first().click();await h.getByLabel("New NPC").fill("Test NPC");await h.getByRole("button",{name:"Create NPC"}).click();await h.getByRole("button",{name:"Delete entry"}).click();await h.getByText("No entries yet.",{exact:false}).waitFor();
  await a.locator(".companion-sidebar-session").getByText("Connected",{exact:true}).waitFor({timeout:30000});
  const secondTab=await a.context().newPage();secondTab.on("pageerror",error=>errors.push("duplicate tab: "+error.message));
  await secondTab.goto(url+"/player/Ripley/online?session="+code);
  await wait(secondTab,"Connected to the Warden.");
  await a.getByRole("button",{name:"Online",exact:false}).first().click();await wait(a,"another tab");
  await secondTab.close();
  await a.getByRole("button",{name:"Retry connection"}).click();await wait(a,"Connected to the Warden.");
  console.log("PASS duplicate tab takeover stops old tab reconnect loop");
  await h.setViewportSize({width:390,height:844});await h.goto(hostUrl);await wait(h,"Ready to host");assert.ok(await h.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
  assert.deepEqual(errors,[]);console.log("PASS visible monster/NPC buttons, edit/reveal/delete, 390px mobile layout, no page errors");
}finally{await browser.close();await server.close();wsServer.close();}
