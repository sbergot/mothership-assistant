import {createServer} from "vite";
const {WebSocketServer}=await import(process.env.QA_WS_MODULE || "ws");
const {chromium:playwright}=await import(process.env.QA_PLAYWRIGHT_MODULE || "playwright");
const chromium=process.env.QA_CHROMIUM_MODULE ? (await import(process.env.QA_CHROMIUM_MODULE)).default : null;
import {resolve} from "node:path";
import assert from "node:assert/strict";
const peers=new Map(), links=new Map(),wire=[],signals=[],identities=new Map();
const wsServer=new WebSocketServer({port:9001,host:"127.0.0.1"});
wsServer.on("connection",ws=>{
  let peer;
  ws.on("message",raw=>{
    const m=JSON.parse(raw);
    if(m.type==="data"&&m.data?.type==="CampaignMapsResponse")wire.push({recipient:identities.get(m.to),maps:m.data.props.maps});
    if(m.type==="data"&&m.data?.type==="CampaignMapSignal")signals.push({recipient:identities.get(m.to),props:m.data.props});
    function deliver(to,msg){ const s=peers.get(to); if(s?.readyState===1)s.send(JSON.stringify(msg)); }
    if(m.type==="register"){ peer=m.peer;if(peers.has(peer)){ ws.send(JSON.stringify({type:"error",reason:"unavailable-id"}));return;}peers.set(peer,ws);ws.send(JSON.stringify({type:"ready"}));return; }
    if(m.type==="offer"){identities.set(peer,m.metadata?.characterId);if(!peers.has(m.to)){ws.send(JSON.stringify({type:"error",reason:"peer-unavailable"}));return;}links.set(m.id,[peer,m.to]);}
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
 await h.getByLabel("New map name").fill("Calibrated station");await h.getByRole("button",{name:"Create map",exact:true}).click();
 const png=await h.evaluate(()=>{const c=document.createElement("canvas");c.width=480;c.height=480;const x=c.getContext("2d");x.fillStyle="#e53322";x.fillRect(0,0,480,240);x.fillStyle="#28c040";x.fillRect(0,240,480,240);return c.toDataURL("image/png").split(",")[1];});
 await h.getByLabel("Map background image").setInputFiles({name:"station.png",mimeType:"image/png",buffer:Buffer.from(png,"base64")});await h.locator(".map-background").waitFor();
 const click=async (x,y)=>{await h.locator(".map-stage").scrollIntoViewIfNeeded();const r=await h.locator(".map-stage").boundingBox();await h.mouse.click(r.x+r.width*x,r.y+r.height*y);};
 const drag=async(x,y,x2,y2)=>{await h.locator(".map-stage").scrollIntoViewIfNeeded();const r=await h.locator(".map-stage").boundingBox();await h.mouse.move(r.x+r.width*x,r.y+r.height*y);await h.mouse.down();await h.mouse.move(r.x+r.width*x2,r.y+r.height*y2,{steps:10});await h.mouse.up();};
 const button=(name)=>h.getByRole("button",{name,exact:true});
 const current=async()=> (await storedCampaign(h)).maps[0];
 await button("Grid").click();await h.getByLabel("Cells across").fill("4");await h.getByLabel("Cells down").fill("4");await button("Pick two intersections").click();await h.getByText("Click first grid intersection",{exact:true}).waitFor();await click(.07,.08);await h.getByText("Click opposite grid intersection",{exact:true}).waitFor();await click(.47,.48);await h.waitForFunction(()=>document.querySelector(".map-camera")?.textContent?.includes("aligned square"));
 const calibrated=await current();assert.ok(Math.abs(calibrated.calibration.stepX-.1)<.01);assert.ok(Math.abs(calibrated.calibration.offsetY-.08)<.01);
 await h.getByLabel("Origin X (px)").fill("24");assert.ok(Math.abs((await current()).calibration.offsetX-.05)<.001);
 await button("Map settings").click();await h.getByLabel("Enable fog of war").check();await h.getByLabel("Publish map to players").check();
 await a.goto(url+"/player/Ripley/maps?session="+code);await b.goto(url+"/player/Dallas/maps?session="+code);
 await a.locator(".map-topline").getByText("Calibrated station").waitFor();await b.locator(".map-topline").getByText("Calibrated station").waitFor();
 assert.equal(await a.locator(".map-background").count(),0);assert.equal(await b.locator(".map-background").count(),0);
 await button("Add pin").click();await click(.2,.2);await h.getByLabel("Marker name").fill("ALPHA CONTACT");await h.getByLabel("Share marker with players").check();
 await button("Add pin").click();await click(.7,.8);await h.getByLabel("Marker name").fill("BRAVO CONTACT");await h.getByLabel("Share marker with players").check();
 await button("Exploration").click();await h.getByLabel("Fog audience").selectOption("Ripley");await button("Rectangle").click();await drag(.02,.02,.98,.48);
 await a.getByRole("button",{name:"Map marker: ALPHA CONTACT",exact:true}).waitFor();assert.equal(await b.locator(".map-background").count(),0);
 await h.getByLabel("Fog audience").selectOption("Dallas");await button("Polygon area").click();await click(.02,.52);await click(.98,.52);await click(.98,.98);await click(.02,.98);await button("Finish fog polygon").click();
 await b.getByRole("button",{name:"Map marker: BRAVO CONTACT",exact:true}).waitFor();
 assert.equal(await a.getByRole("button",{name:"Map marker: BRAVO CONTACT",exact:true}).count(),0);assert.equal(await b.getByRole("button",{name:"Map marker: ALPHA CONTACT",exact:true}).count(),0);
 const pixels=async p=>p.locator(".map-background").evaluate(async img=>{await img.decode();const c=document.createElement("canvas");c.width=img.naturalWidth;c.height=img.naturalHeight;const x=c.getContext("2d");x.drawImage(img,0,0);return {upper:[...x.getImageData(100,100,1,1).data],lower:[...x.getImageData(300,360,1,1).data],src:img.src};});
 const pa=await pixels(a),pb=await pixels(b);assert.ok(pa.upper[0]>170&&pa.lower[1]<50);assert.ok(pb.lower[1]>150&&pb.upper[0]<50);assert.notEqual(pa.src,pb.src);
 const original=(await current()).image;assert.ok(!JSON.stringify(wire).includes(original));
 const ra=wire.filter(w=>w.recipient==="Ripley"),rb=wire.filter(w=>w.recipient==="Dallas");assert.ok(ra.length&&rb.length);assert.ok(!JSON.stringify(ra).includes("BRAVO CONTACT"));assert.ok(!JSON.stringify(rb).includes("ALPHA CONTACT"));
 for(const w of wire)for(const m of w.maps)assert.equal(m.fogState?.players.length??0,0);
 // Live camera focus must not disclose a coordinate to the other player.
 await button("Focus crew").click();await click(.25,.25);await a.getByRole("status",{name:"Map ping"}).waitFor();
 await h.waitForTimeout(450);assert.equal(signals.length,1);assert.equal(signals[0].recipient,"Ripley");assert.equal(signals[0].props.focus,true);assert.equal(await b.getByRole("status",{name:"Map ping"}).count(),0);
 await button("Ping").click();await click(.75,.75);await b.getByRole("status",{name:"Map ping"}).waitFor();await h.waitForTimeout(450);
 assert.equal(signals.length,2);assert.equal(signals[1].recipient,"Dallas");assert.equal(signals[1].props.focus,false);
 // Warden base view is still concealed: no signal may be sent into an unrevealed strip.
 await button("Focus crew").click();await click(.5,.5);await h.waitForTimeout(450);assert.equal(signals.length,2);
 // Make a player-only layer invisible and confirm it is completely absent from the recipient snapshot.
 await h.getByLabel("Visibility layer").selectOption("tokens");await h.getByLabel("Conceal layer from audience").check();
 await b.getByRole("button",{name:"Map marker: BRAVO CONTACT",exact:true}).waitFor({state:"detached"});
 await a.getByRole("button",{name:"Map marker: ALPHA CONTACT",exact:true}).waitFor();
 await h.getByLabel("Conceal layer from audience").uncheck();await b.getByRole("button",{name:"Map marker: BRAVO CONTACT",exact:true}).waitFor();
 await button("Lighting").click();await button("Emergency ambience").click();await h.getByLabel("New light type").selectOption("flashlight");await button("Place light on map").click();await click(.2,.2);
 await h.getByLabel("Light name").fill("RIPLEY FLASHLIGHT");await h.getByLabel("Light radius (cells)").fill("4");await h.getByLabel("Direction (°)").fill("45");await h.getByLabel("Cone angle (°)").fill("90");
 await a.locator(".map-lighting").waitFor();
 await h.waitForTimeout(300);
 assert.ok(wire.filter(w=>w.recipient==="Ripley").at(-1).maps[0].lighting.sources.some(l=>l.name==="RIPLEY FLASHLIGHT"));
 assert.ok(!JSON.stringify(wire.filter(w=>w.recipient==="Dallas")).includes("RIPLEY FLASHLIGHT"));
 await button("Exploration").click();await h.getByLabel("Fog audience").selectOption("Ripley");await button("Conceal audience").click();
 await a.locator(".map-background").waitFor({state:"detached"});assert.ok(await b.locator(".map-background").isVisible());
 const mask=await current();assert.ok(mask.fogState.players.find(p=>p.characterId==="Ripley").profile.explored.includes("f"));
 await screenshot(h,"advanced-exploration.png");
 // Shared grid settings persist into Studio; create a room and reveal it for the selected player.
 await h.goto(base+"/map-studio");await h.getByRole("heading",{name:"Map Studio",exact:true}).waitFor();await button("Grid").click();
 assert.ok(Math.abs(Number(await h.getByLabel("Origin X (px)").inputValue())-24)<.1);
 await button("Room").click();await drag(.15,.16,.4,.4);await button("Exploration").click();await h.getByLabel("Fog audience").selectOption("Ripley");await h.getByLabel("Room region").selectOption({index:1});await button("Reveal room").click();
 await a.locator(".map-background").waitFor();
 await button("Player preview").click();await h.getByLabel("Preview as").selectOption("Dallas");await h.locator(".studio-preview .map-background").waitFor();
 await button("Exit player preview").click();await button("Lighting").click();await screenshot(h,"advanced-lighting-studio.png");
 await noOverflow(h);await h.setViewportSize({width:390,height:844});await noOverflow(h);await screenshot(h,"advanced-lighting-mobile.png");
 await h.reload();await h.getByRole("heading",{name:"Map Studio",exact:true}).waitFor();
 const restored=await current();assert.ok(restored.calibration);assert.equal(restored.lighting.sources[0].name,"RIPLEY FLASHLIGHT");
 assert.deepEqual(errors,[]);console.log("PASS grid calibration, shared editor settings, distinct per-player wire snapshots and decoded redacted pixels, recipient-filtered live signals, layer restriction, conceal/exploration memory, polygon/room reveal, lighting, preview, mobile layout and save/reload");
} catch(e){console.error(errors);if(process.env.QA_SCREENSHOT_DIR){for(const [i,context] of browser.contexts().entries())for(const p of context.pages())await screenshot(p,`advanced-failure-${i}.png`).catch(()=>{});}throw e;} finally {await browser.close();await server.close();wsServer.close();}
