import {createServer} from "vite";
const {WebSocketServer}=await import(process.env.QA_WS_MODULE || "ws");
const {chromium:playwright}=await import(process.env.QA_PLAYWRIGHT_MODULE || "playwright");
const chromium=process.env.QA_CHROMIUM_MODULE ? (await import(process.env.QA_CHROMIUM_MODULE)).default : null;
import {resolve} from "node:path";
import assert from "node:assert/strict";
const peers=new Map(), links=new Map(),wire=[];
const wsServer=new WebSocketServer({port:9001,host:"127.0.0.1"});
wsServer.on("connection",ws=>{
  let peer;
  ws.on("message",raw=>{
    const m=JSON.parse(raw);
    if(m.type==="data"&&m.data?.type==="CampaignMapsResponse")wire.push(m.data.props.maps);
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
const game={title:"QA campaign",monsters:[{id:"threat",name:"Test threat",combat:40,instinct:30,health:10,maxHealth:10,wounds:0,maxWounds:2,description:"",visibleToAll:false,excluded:false,attacks:[]}],npcs:[],customEntries:[],messages:[],timers:[],ships:[]};
async function setup(name,host=false) {
  const context=await browser.newContext({viewport:{width:1380,height:900}});
  await context.addInitScript(({name,host,game,gameId,char})=>{
    if(host && !localStorage.getItem("games"))localStorage.setItem("games",JSON.stringify({[gameId]:{id:gameId,value:game}}));
    if(!host && !localStorage.getItem("characters"))localStorage.setItem("characters",JSON.stringify({[name]:{id:name,value:char}}));
  },{name,host,game,gameId,char:{...initCharacter(),id:name,name,health:15,maxHealth:15,maxWounds:2,creationComplete:true,strength:40,combat:40,characterClass:"marine"}});
  const page=await context.newPage();page.setDefaultTimeout(15000);page.on("pageerror",error=>errors.push(name+": "+error.message));page.on("dialog",d=>d.accept());
  return {context,page};
}
const wait=async (p,t)=>p.getByText(t,{exact:false}).first().waitFor({timeout:20000});
const base=url+"/warden/"+gameId;
const nav=(p,name)=>p.locator("nav#companion-sidebar-navigation").getByRole("button",{name,exact:true});
const tab=(p,name)=>p.getByRole("navigation",{name:"Campaign sections"}).getByRole("button",{name:new RegExp(name)});
const storedCampaign=p=>p.evaluate(id=>JSON.parse(localStorage.games)[id].value.campaign,gameId);
const noOverflow=async p=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1), "Unexpected horizontal overflow");
const screenshot=async(p,name)=>{if(process.env.QA_SCREENSHOT_DIR){await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:resolve(process.env.QA_SCREENSHOT_DIR,name),fullPage:true});}};
try {
  const {page:h}=await setup("warden",true),{page:a}=await setup("Ripley"),{page:b}=await setup("Dallas");
  await h.goto(base+"/maps");
  await h.getByRole("heading",{name:"Interactive maps",exact:true}).waitFor();
  await h.getByLabel("New map name").fill("Deck 7");
  await h.getByRole("button",{name:"Create map",exact:true}).click();
  const data=await h.evaluate(()=>{const c=document.createElement("canvas");c.width=400;c.height=400;const x=c.getContext("2d");x.fillStyle="#ff2222";x.fillRect(0,0,400,400);return c.toDataURL("image/png").split(",")[1];});
  await h.getByLabel("Map background image").setInputFiles({name:"deck.png",mimeType:"image/png",buffer:Buffer.from(data,"base64")});
  await h.locator(".map-background").waitFor();
  await h.getByLabel("Map name",{exact:true}).waitFor();
  await h.getByLabel("Grid columns").fill("4");await h.getByLabel("Grid rows").fill("4");
  await h.getByLabel("Warden-only notes").fill("SECRET DECK NOTES");
  await h.getByLabel("Player briefing").fill("Escape route");
  await h.getByLabel("Enable fog of war").check();
  await a.goto(url+"/player/Ripley/maps?session="+code);
  await b.goto(url+"/player/Dallas/maps?session="+code);
  await wait(a,"Your Warden has not published");
  await wait(b,"Your Warden has not published");
  await h.getByLabel("Publish map to players").check();
  await a.locator(".map-topline").getByText("Deck 7").waitFor();await b.locator(".map-topline").getByText("Deck 7").waitFor();
  assert.equal(await a.locator(".map-background").count(),0);
  assert.equal(await a.getByText("SECRET DECK NOTES",{exact:false}).count(),0);
  async function clickAt(p,x,y){const r=await p.locator(".map-stage").boundingBox();await p.mouse.click(r.x+r.width*x,r.y+r.height*y);}
  await h.getByRole("button",{name:"Reveal",exact:true}).click();
  await clickAt(h,.125,.125);await clickAt(h,.375,.125);
  await a.locator(".map-background").waitFor();
  const original=(await storedCampaign(h)).maps[0].image;
  const pixels=await a.locator(".map-background").evaluate(async img=>{await img.decode();const c=document.createElement("canvas");c.width=img.naturalWidth;c.height=img.naturalHeight;const x=c.getContext("2d");x.drawImage(img,0,0);return {shown:[...x.getImageData(25,25,1,1).data],hidden:[...x.getImageData(350,350,1,1).data],src:img.src};});
  assert.ok(pixels.shown[0]>180);assert.ok(pixels.hidden[0]<50);assert.notEqual(pixels.src,original);
  assert.ok(!JSON.stringify(wire).includes(original));assert.ok(!JSON.stringify(wire).includes("SECRET DECK NOTES"));
  await h.getByRole("button",{name:"Add token",exact:true}).click();await clickAt(h,.125,.125);
  await h.getByLabel("Linked character").selectOption("Ripley");
  await h.getByLabel("Share marker with players").check();
  await h.getByLabel("Allow linked player to move").check();
  await h.getByLabel("Private marker notes").fill("SECRET TOKEN NOTES");
  await a.getByRole("button",{name:"Map marker: Ripley",exact:true}).waitFor();
  await b.getByRole("button",{name:"Map marker: Ripley",exact:true}).waitFor();
  assert.ok(!JSON.stringify(wire).includes("SECRET TOKEN NOTES"));
  await h.getByRole("button",{name:"Add pin",exact:true}).click();await clickAt(h,.875,.875);
  await h.getByLabel("Marker name").fill("Secret reactor");
  await h.getByLabel("Share marker with players").check();
  assert.equal(await a.getByRole("button",{name:"Map marker: Secret reactor",exact:true}).count(),0);
  assert.ok(!JSON.stringify(wire).includes("Secret reactor"));
  // Another player sees but cannot move the linked token.
  await b.getByRole("button",{name:"Map marker: Ripley",exact:true}).click();
  assert.equal(await b.getByRole("button",{name:"Move token →",exact:true}).count(),0);
  await a.getByRole("button",{name:"Map marker: Ripley",exact:true}).click();
  await a.getByRole("button",{name:"Move token →",exact:true}).click();
  await h.waitForFunction(id=>JSON.parse(localStorage.games)[id].value.campaign.maps[0].markers[0].x===.375,gameId);
  await a.getByRole("button",{name:"Move token ↓",exact:true}).click(); // fogged cell
  await a.waitForTimeout(300);
  assert.equal((await storedCampaign(h)).maps[0].markers[0].y,.125);
  await noOverflow(h);await noOverflow(a);
  await screenshot(h,"map-warden-desktop.png");await screenshot(a,"map-player-desktop.png");
  await h.getByRole("button",{name:"Map settings",exact:true}).click();
  await h.getByRole("button",{name:"Hide all",exact:true}).click();
  await a.locator(".map-background").waitFor({state:"detached"});
  await a.getByRole("button",{name:"Map marker: Ripley",exact:true}).waitFor({state:"detached"});
  await h.getByRole("button",{name:"Reveal all",exact:true}).click();
  await a.getByRole("button",{name:"Map marker: Secret reactor",exact:true}).waitFor();
  await h.reload();await h.getByRole("heading",{name:"Interactive maps",exact:true}).waitFor();
  assert.equal((await storedCampaign(h)).maps[0].markers.length,2);
  assert.ok(h.url().endsWith("/maps"));
  await a.getByRole("button",{name:"Map marker: Secret reactor",exact:true}).waitFor({timeout:40000});
  await h.setViewportSize({width:390,height:844});await noOverflow(h);await screenshot(h,"map-warden-mobile.png");
  await a.setViewportSize({width:390,height:844});await noOverflow(a);await screenshot(a,"map-player-mobile.png");
  await h.getByLabel("Publish map to players").uncheck();await wait(a,"Your Warden has not published");
  assert.deepEqual(errors,[]);
  console.log("PASS map creation, image upload, private fog pixels/markers/notes, Warden-authorized player movement, reload, reconnect, unpublish and responsive layouts");
} finally {await browser.close();await server.close();wsServer.close();}
