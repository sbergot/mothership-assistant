import {createServer} from "vite";
const {WebSocketServer}=await import(process.env.QA_WS_MODULE || "ws");
const {chromium:playwright}=await import(process.env.QA_PLAYWRIGHT_MODULE || "playwright");
const chromium=process.env.QA_CHROMIUM_MODULE ? (await import(process.env.QA_CHROMIUM_MODULE)).default : null;
import {resolve} from "node:path";
import assert from "node:assert/strict";
const peers=new Map(), links=new Map(),wire=[],identities=new Map();
const wsServer=new WebSocketServer({port:9001,host:"127.0.0.1"});
wsServer.on("connection",ws=>{
  let peer;
  ws.on("message",raw=>{
    const m=JSON.parse(raw);
    if(m.type==="data")wire.push({sender:identities.get(peer),recipient:identities.get(m.to),message:m.data});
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
  },{name,host,game,gameId,char:{...initCharacter(),id:name,name,health:15,maxHealth:15,maxWounds:2,creationComplete:true,strength:40,combat:40,characterClass:"marine",personalNotes:name==="Ripley"?"RIPLEY LEGACY PRIVATE":""}});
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
try{
 const {page:h}=await setup("warden",true),{page:a}=await setup("Ripley"),{page:b}=await setup("Dallas");
 const button=(p,name)=>p.getByRole("button",{name,exact:true});
 const overlay=(p,name)=>p.locator(".immersive-controls").getByRole("button",{name,exact:true});
 const viewport=p=>p.locator(".map-viewport"),stage=p=>p.locator(".map-stage");
 const checkEdges=async p=>{await p.waitForFunction(()=>{const r=document.querySelector(".is-map-fullscreen .map-viewport")?.getBoundingClientRect();return r&&Math.abs(r.left)<2&&Math.abs(r.top)<2&&Math.abs(r.width-innerWidth)<2&&Math.abs(r.height-innerHeight)<2;});};
 const point=async(p,x,y)=>{const r=await stage(p).boundingBox();return {x:r.x+r.width*x,y:r.y+r.height*y};};
 const at=async(p,x,y)=>{const q=await point(p,x,y);await p.mouse.click(q.x,q.y);};
 await h.goto(base+"/maps");await h.getByLabel("New map name").fill("Immersive station");await button(h,"Create map").click();
 await button(h,"Add token").click();await at(h,.4,.4);await h.getByLabel("Marker name").fill("Visible crew");await h.getByLabel("Share marker with players").check();
 await h.getByLabel("Publish map to players").check();
 await a.goto(url+"/player/Ripley/maps?session="+code);await b.goto(url+"/player/Dallas/maps?session="+code);
 await a.getByRole("button",{name:"Map marker: Visible crew",exact:true}).waitFor();await b.getByRole("button",{name:"Map marker: Visible crew",exact:true}).waitFor();
 await button(h,"Full screen").click();await checkEdges(h);
 assert.equal(await h.locator(".map-inspector").isVisible(),false);await overlay(h,"Inspector").click();await h.locator(".map-inspector").waitFor();await checkEdges(h);
 const ins=h.locator(".map-inspector"),original=await ins.boundingBox();const handle=h.getByRole("button",{name:"Move Inspector window",exact:true});await handle.waitFor();
 const hb=await handle.boundingBox();await h.mouse.move(hb.x+25,hb.y+8);await h.mouse.down();await h.mouse.move(hb.x-205,hb.y+85,{steps:10});await h.mouse.up();await h.waitForTimeout(200);
 const moved=await ins.boundingBox();assert.ok(moved.x<original.x-180&&moved.y>original.y+50,JSON.stringify({original,moved}));
 const resize=h.getByRole("button",{name:"Resize Inspector window",exact:true});const rb=await resize.boundingBox();await h.mouse.move(rb.x+8,rb.y+8);await h.mouse.down();await h.mouse.move(rb.x+68,rb.y-52,{steps:8});await h.mouse.up();await h.waitForTimeout(180);assert.ok((await ins.boundingBox()).width>moved.width+40);
 assert.equal(await ins.evaluate(e=>getComputedStyle(e).backgroundColor),"rgb(32, 37, 44)");
 await h.getByRole("button",{name:"Minimize Inspector",exact:true}).click();assert.ok((await ins.boundingBox()).height<=35);await h.getByRole("button",{name:"Expand Inspector",exact:true}).click();
 await screenshot(h,"v052-floating-inspector.png");await overlay(h,"Inspector").click();
 // Reopen after hiding and verify preserved rectangle.
 await overlay(h,"Inspector").click();assert.ok(Math.abs((await ins.boundingBox()).x-moved.x)<2);await overlay(h,"Inspector").click();
 // Cursor anchor remains under the same point during wheel zoom, and right drag pans without editing.
 const before=await stage(h).boundingBox();const tokenArt=h.getByRole("button",{name:"Map marker: Visible crew",exact:true}).locator("span").first();const tokenBefore=await tokenArt.boundingBox();assert.ok(Math.abs(tokenBefore.width/before.width-1/12)<.003);const cursor={x:before.x+before.width*.55,y:before.y+before.height*.45};await h.mouse.move(cursor.x,cursor.y);await h.mouse.wheel(0,-320);await h.waitForFunction(w=>document.querySelector(".map-stage").getBoundingClientRect().width>w+3,before.width);
 const after=await stage(h).boundingBox();const tokenAfter=await tokenArt.boundingBox();assert.ok(Math.abs(tokenAfter.width/after.width-1/12)<.003);assert.ok(tokenAfter.width>tokenBefore.width);assert.ok(Math.abs((cursor.x-after.x)/after.width-.55)<.01);assert.ok(Math.abs((cursor.y-after.y)/after.height-.45)<.01);
 const oldData=JSON.stringify((await storedCampaign(h)).maps[0]);
 await h.mouse.move(650,420);await h.mouse.down({button:"right"});await h.mouse.move(730,465,{steps:5});await h.mouse.up({button:"right"});const panned=await stage(h).boundingBox();assert.ok(Math.abs(panned.x-after.x-80)<3);assert.equal(JSON.stringify((await storedCampaign(h)).maps[0]),oldData);
 await button(h,"Fit").click();await h.getByRole("button",{name:"Map marker: Visible crew",exact:true}).click();
 await h.locator(".map-token-hud").waitFor();await h.locator(".map-token-hud").getByRole("button",{name:"Focus",exact:true}).click();
 await h.locator(".map-minimap").waitFor();await h.locator(".map-mini-art").click({position:{x:50,y:35}});
 await overlay(h,"Hide map interface").click();assert.equal(await h.locator(".map-minimap").isVisible(),false);await checkEdges(h);await overlay(h,"Show map interface").click();
 await overlay(h,"Chat").click();await h.locator(".session-message-column").waitFor();await checkEdges(h);await overlay(h,"Chat").click();
 await overlay(h,"Roll dice").click();await h.getByRole("dialog",{name:"Map dice roll"}).waitFor();await h.getByRole("dialog",{name:"Map dice roll"}).getByRole("button",{name:"roll",exact:true}).click();await h.getByRole("button",{name:"Close map dice roll"}).click();await checkEdges(h);
 await button(h,"Fit").click();await button(h,"Focus crew").click();await at(h,.45,.5);await a.getByRole("status",{name:"Map ping"}).waitFor();await b.getByRole("status",{name:"Map ping"}).waitFor();
 await screenshot(h,"v051-warden.png");
 await button(h,"Exit full screen").click();await h.locator(".is-map-fullscreen").waitFor({state:"detached"});
 await h.reload();await button(h,"Immersive").click();await checkEdges(h);await overlay(h,"Inspector").click();const restored=await h.locator(".map-inspector").boundingBox();assert.ok(Math.abs(restored.x-moved.x)<2,JSON.stringify({restored,moved}));
 await h.getByRole("button",{name:"Map marker: Visible crew",exact:true}).click();
 await h.getByLabel("Token footprint",{exact:true}).selectOption("2");await h.getByLabel("Height (cells)").fill("4");await overlay(h,"Inspector").click();
 const geometry=await stage(h).boundingBox(),body=await tokenArt.boundingBox();assert.ok(Math.abs(body.width/geometry.width-2/12)<.003);assert.ok(Math.abs(body.height/geometry.height-4/8)<.003);
 const grip=h.getByRole("button",{name:"Resize token footprint",exact:true}),gr=await grip.boundingBox();await h.mouse.move(gr.x+gr.width/2,gr.y+gr.height/2);await h.mouse.down();await h.mouse.move(gr.x+gr.width/2+geometry.width/24,gr.y+gr.height/2,{steps:5});await h.mouse.up();
 await h.waitForFunction(()=>JSON.parse(localStorage.games)["12345678-1234-1234-1234-123456789abc"].value.campaign.maps[0].markers[0].style.widthCells===3);
 await button(h,"Exit full screen").click();
 // Player camera persistence and native/fallback mode with actual overlay chat & dice.
 await button(a,"Immersive").click();await checkEdges(a);await a.mouse.move(680,450);await a.mouse.wheel(0,-250);await a.waitForTimeout(200);const saved=await a.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith("mothership.map.camera.v1.player")).map(k=>JSON.parse(localStorage[k]))[0]);assert.ok(saved.zoom>1);
 await overlay(a,"Chat").click();await a.locator(".session-message-column").waitFor();await overlay(a,"Chat").click();await overlay(a,"Roll dice").click();await a.getByRole("button",{name:"Stat check"}).waitFor();await a.getByRole("button",{name:"Stat check"}).click();await a.getByRole("dialog").waitFor();await a.getByRole("button",{name:"Close action window"}).click();await checkEdges(a);
 await screenshot(a,"v051-player.png");await button(a,"Exit full screen").click();await a.reload();await a.getByRole("button",{name:"Map marker: Visible crew",exact:true}).waitFor();assert.ok((await a.locator(".map-camera").innerText()).includes(Math.round(saved.zoom*100)+"%"));
 // Studio maintains editing while viewport is edge-to-edge.
 await h.goto(base+"/map-studio");await button(h,"Full screen").click();await checkEdges(h);await h.getByRole("navigation",{name:"Map Studio tools"}).getByRole("button",{name:"Room",exact:true}).click();await button(h,"Fit").click();
 const st=await stage(h).boundingBox();await h.mouse.move(st.x+st.width*.35,st.y+st.height*.35);await h.mouse.down();await h.mouse.move(st.x+st.width*.55,st.y+st.height*.55,{steps:8});await h.mouse.up();assert.ok((await storedCampaign(h)).maps[0].elements.some(e=>e.kind==="room"));
 await screenshot(h,"v052-studio.png");
 // Exit Studio and exercise object metadata and duplication with the same map.
 await button(h,"Exit full screen").click();await h.getByRole("button",{name:"Layers",exact:true}).click();await h.getByRole("button",{name:"Floor & terrain",exact:false}).first().click();await h.locator(".studio-object-list").getByRole("button",{name:"room",exact:true}).click();await h.getByLabel("Object name").fill("Deck compartment");await h.locator(".studio-object-list").getByRole("button",{name:"Duplicate",exact:true}).click();assert.equal((await storedCampaign(h)).maps[0].elements.filter(e=>e.kind==="room").length,2);
 const objectList=h.locator(".studio-object-list");
 await objectList.getByRole("button",{name:"Deck compartment",exact:true}).first().click();await objectList.getByRole("button",{name:"Deck compartment",exact:true}).last().click({modifiers:["Shift"]});
 // Duplicate selects the newly created copy, so selection can be toggled explicitly.
 const selectedCount=await objectList.locator("button.is-selected").count();if(selectedCount!==2){await objectList.getByRole("button",{name:"Deck compartment",exact:true}).first().click({modifiers:["Shift"]});if(await objectList.locator("button.is-selected").count()!==2)await objectList.getByRole("button",{name:"Deck compartment",exact:true}).last().click({modifiers:["Shift"]});}
 await objectList.getByRole("button",{name:"Group",exact:true}).click();const grouped=(await storedCampaign(h)).maps[0].elements.filter(e=>e.kind==="room");assert.ok(grouped[0].group&&grouped[0].group===grouped[1].group);
 await objectList.getByText("Construction presets",{exact:true}).click();await objectList.getByLabel("Preset name").fill("Deck module");await objectList.getByRole("button",{name:"Save selection as preset"}).click();await objectList.getByRole("button",{name:"Place preset"}).click();assert.equal((await storedCampaign(h)).maps[0].elements.filter(e=>e.kind==="room").length,4);assert.equal((await storedCampaign(h)).maps[0].elements.filter(e=>e.kind==="room"&&!e.shared).length,2);
 await h.getByRole("button",{name:"Lock object",exact:true}).click();assert.ok((await storedCampaign(h)).maps[0].elements.some(e=>e.locked));
 await button(h,"Full screen").click();await checkEdges(h);
 await button(h,"Exit full screen").click();await a.setViewportSize({width:390,height:844});await button(a,"Immersive").click();await checkEdges(a);await noOverflow(a);await screenshot(a,"v051-mobile.png");await button(a,"Exit full screen").click();
 assert.deepEqual(errors,[]);console.log("PASS floating inspector movement, resize, collapse, color, layout retention across reload, grid-relative token zoom, custom rectangular sizing and drag resize, prior immersive features, Studio duplication, grouping, construction presets and lock");
}catch(e){console.error(errors);if(process.env.QA_SCREENSHOT_DIR){for(const [i,context] of browser.contexts().entries())for(const p of context.pages())await screenshot(p,`immersive-failure-${i}.png`).catch(()=>{});}throw e;}finally{await browser.close();await server.close();wsServer.close();}
