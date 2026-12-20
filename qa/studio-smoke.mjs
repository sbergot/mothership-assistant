import {createServer} from "vite";
const {WebSocketServer}=await import(process.env.QA_WS_MODULE || "ws");
const {chromium:playwright}=await import(process.env.QA_PLAYWRIGHT_MODULE || "playwright");
const chromium=process.env.QA_CHROMIUM_MODULE ? (await import(process.env.QA_CHROMIUM_MODULE)).default : null;
import {resolve} from "node:path";
import assert from "node:assert/strict";
import {zipSync} from "fflate";
import {mkdtemp, mkdir, writeFile, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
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
function fixturePDF(){
 const objs=["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>","<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 5 0 R >>","<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 6 0 R >>"];
 for(const stream of ["0.4 0.6 0.8 rg 0 0 300 200 re f","0.1 0.7 0.2 rg 0 0 300 200 re f"])objs.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
 let pdf="%PDF-1.4\n",offsets=[0];for(let i=0;i<objs.length;i++){offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${objs[i]}\nendobj\n`;}const xref=pdf.length;pdf+="xref\n0 7\n0000000000 65535 f \n"+offsets.slice(1).map(o=>String(o).padStart(10,"0")+" 00000 n \n").join("")+`trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;return Buffer.from(pdf);
}
let temp;
try{
 const {page:h}=await setup("warden",true),{page:a}=await setup("Ripley");
 await h.goto(base+"/map-studio");await h.getByRole("heading",{name:"Map Studio",exact:true}).waitFor();
 await h.getByLabel("New map name").fill("Orion Station");await h.getByRole("button",{name:"Create map",exact:true}).click();
 const tool=name=>h.getByRole("navigation",{name:"Map Studio tools"}).getByRole("button",{name,exact:true});
 const clickAt=async(x,y)=>{const r=await h.locator(".map-stage").boundingBox();await h.mouse.click(r.x+r.width*x,r.y+r.height*y);};
 const drag=async(x,y,x2,y2)=>{const r=await h.locator(".map-stage").boundingBox();await h.mouse.move(r.x+r.width*x,r.y+r.height*y);await h.mouse.down();await h.mouse.move(r.x+r.width*x2,r.y+r.height*y2,{steps:10});await h.mouse.up();};
 const count=async()=> (await storedCampaign(h)).maps[0].elements.length;
 // Prevent editing locked or hidden layers.
 await tool("Room").click();await drag(.12,.12,.43,.45);assert.equal(await count(),1);
 await h.getByRole("button",{name:"Layers",exact:true}).click();await h.getByRole("button",{name:"Lock Floor & terrain layer",exact:true}).click();
 await tool("Room").click();await drag(.5,.2,.9,.45);assert.equal(await count(),1);
 await h.getByRole("button",{name:"Unlock Floor & terrain layer",exact:true}).click();
 await tool("Polygon").click();await clickAt(.55,.53);await clickAt(.8,.53);await clickAt(.8,.83);await h.getByRole("button",{name:"Finish polygon",exact:true}).click();assert.equal(await count(),2);
 await tool("Wall").click();await drag(.12,.13,.43,.13);assert.equal(await count(),3);
 const originalWall=(await storedCampaign(h)).maps[0].elements[2],wp=originalWall.points;
 await tool("Select").click();await drag((wp[0].x+wp[1].x)/2,wp[0].y,(wp[0].x+wp[1].x)/2+.09,wp[0].y+.13);
 const movedWall=(await storedCampaign(h)).maps[0].elements[2];assert.notDeepEqual(movedWall.points,wp);
 await tool("Eraser").click();await clickAt((movedWall.points[0].x+movedWall.points[1].x)/2,movedWall.points[0].y);assert.equal(await count(),2);
 await h.getByRole("button",{name:"Undo",exact:true}).click();assert.equal(await count(),3);
 await tool("Door").click();await drag(.22,.13,.32,.13);assert.equal(await count(),4);
 await h.getByRole("button",{name:"Open door",exact:true}).click();assert.ok((await storedCampaign(h)).maps[0].elements[3].open);
 await tool("Text").click();await h.getByLabel("Annotation text").fill("SECRET GM ANNOTATION");await clickAt(.5,.5);assert.equal(await count(),5);
 await tool("Paint").click();await drag(.15,.55,.44,.55);assert.equal(await count(),6);
 await tool("Stamp").click();await h.getByLabel("Stamp preset").selectOption("Terminal");await clickAt(.3,.3);assert.equal(await count(),7);
 await h.getByRole("button",{name:"Undo",exact:true}).click();assert.equal(await count(),6);await h.getByRole("button",{name:"Redo",exact:true}).click();assert.equal(await count(),7);
 await tool("Grid").click();await h.getByLabel("Grid type").selectOption("hex");assert.ok(await h.locator(".map-vector-grid").isVisible());await h.getByLabel("Grid type").selectOption("none");assert.equal(await h.locator(".map-vector-grid").count(),0);await h.getByLabel("Grid type").selectOption("square");
 await h.getByLabel("Units per cell").fill("2");await h.getByLabel("Measurement unit").fill("m");await tool("Measure").click();await clickAt(.2,.2);await clickAt(.6,.2);await h.locator(".map-measure span").waitFor();assert.match(await h.locator(".map-measure span").innerText(),/m$/);
 await h.getByRole("button",{name:"Assets",exact:true}).click();
 const png=Buffer.from(await h.evaluate(()=>{const c=document.createElement("canvas");c.width=128;c.height=128;const x=c.getContext("2d");x.fillStyle="#49a7b3";x.fillRect(25,25,70,70);return c.toDataURL("image/png").split(",")[1];}),"base64");
 temp=await mkdtemp(resolve(tmpdir(),"mship-assets-"));await mkdir(resolve(temp,"Characters"));await writeFile(resolve(temp,"Characters/Pilot.png"),png);
 await h.getByLabel("Import asset folder").setInputFiles(temp);await h.locator(".studio-asset-grid").getByRole("button",{name:/Pilot/}).waitFor();
 const svg=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><script>window.pwned=1</script><rect x="10" y="10" width="80" height="80" fill="#CB8855" onclick="window.pwned=1"/><image href="https://invalid.example/a.png"/></svg>');
 const zip=Buffer.from(zipSync({"Objects/Crate.svg":new Uint8Array(svg)}));
 await h.getByLabel("Import map and token files").setInputFiles({name:"objects.zip",mimeType:"application/zip",buffer:zip});await h.locator(".studio-asset-grid").getByRole("button",{name:/Crate/}).waitFor();assert.equal(await h.evaluate(()=>window.pwned),undefined);
 await h.getByLabel("Import map and token files").setInputFiles({name:"Duplicate.png",mimeType:"image/png",buffer:png});await wait(h,"1 duplicates skipped");
 await h.getByLabel("Import map and token files").setInputFiles({name:"plans.pdf",mimeType:"application/pdf",buffer:fixturePDF()});await h.getByLabel("PDF pages to import").waitFor();await h.getByLabel("PDF pages to import").fill("2");await h.getByRole("button",{name:"Import selected pages",exact:true}).click();await h.locator(".studio-asset-grid").getByRole("button",{name:/plans - Page 2/}).waitFor();
 // Actual decoded transparency of token art.
 await h.locator(".studio-asset-grid").getByRole("button",{name:/Pilot/}).click();
 await h.getByLabel("Asset name").fill("Engineer");await h.locator(".studio-asset-grid").getByRole("button",{name:/Engineer/}).waitFor();
 // Connect player, then link the reusable image to character.
 await a.goto(url+"/player/Ripley/maps?session="+code);await wait(a,"Your Warden has not published");
 await h.getByLabel("Assign asset to entity").selectOption("crew:Ripley");
 await h.locator(".studio-asset-grid").getByRole("button",{name:/Engineer/}).dragTo(h.locator(".map-stage"));
 await h.getByLabel("Width (cells)").waitFor();
 await h.getByLabel("Width (cells)").fill("1.5");await h.getByLabel("Rotation (°)").fill("45");
 await h.getByLabel("Share marker with players").check();await h.getByLabel("Allow linked player to move").check();await h.getByLabel("Show health indicator").check();await h.getByLabel("Status indicator").fill("Injured");
 const token=(await storedCampaign(h)).maps[0].markers[0];assert.equal(token.characterId,"Ripley");assert.equal(token.style.rotation,45);assert.equal(token.style.widthCells,1.5);
 const alpha=await h.locator(".map-token-image img").evaluate(async img=>{await img.decode();const c=document.createElement("canvas");c.width=img.naturalWidth;c.height=img.naturalHeight;const x=c.getContext("2d");x.drawImage(img,0,0);return x.getImageData(0,0,1,1).data[3];});assert.equal(alpha,0);
 await h.getByLabel("Publish map to players").check();await a.getByRole("button",{name:"Map marker: Ripley",exact:true}).waitFor();assert.ok(!JSON.stringify(wire).includes("SECRET GM ANNOTATION"));
 await h.getByRole("button",{name:"Layers",exact:true}).click();await h.getByRole("button",{name:"Hide Walls & structure layer",exact:true}).click();
 await a.waitForFunction(()=>![...document.querySelectorAll(".map-geometry-shape")].some(e=>e.getAttribute("aria-label")==="Map object: wall"));
 await h.getByRole("button",{name:"Lock Characters & tokens layer",exact:true}).click();await a.getByRole("button",{name:"Map marker: Ripley",exact:true}).click();assert.equal(await a.getByRole("button",{name:"Move token →",exact:true}).count(),0);
 await h.getByRole("button",{name:"Player preview",exact:true}).click();await h.locator(".studio-preview .map-stage").waitFor();assert.equal(await h.locator(".studio-preview").getByText("SECRET GM ANNOTATION").count(),0);
 await h.getByRole("button",{name:"Exit player preview",exact:true}).click();
 await noOverflow(h);await screenshot(h,"studio-desktop.png");await h.setViewportSize({width:390,height:844});await noOverflow(h);await screenshot(h,"studio-mobile.png");
 await h.reload();await h.getByRole("heading",{name:"Map Studio",exact:true}).waitFor();assert.equal((await storedCampaign(h)).maps[0].elements.length,7);
 await h.getByRole("button",{name:"Assets",exact:true}).click();await h.locator(".studio-asset-grid").getByRole("button",{name:/Engineer/}).waitFor();
 const dp=h.waitForEvent("download");await h.getByRole("button",{name:"Export asset library",exact:true}).click();const downloaded=await dp;
 const {readFile}=await import("node:fs/promises");const restored=await readFile(await downloaded.path());assert.equal(JSON.parse(restored.toString()).assets.length,3);
 // Restoring into the same library skips duplicates without modifying the existing assets.
 await h.getByLabel("Import map and token files").setInputFiles({name:"mothership-map-assets.json",mimeType:"application/json",buffer:restored});await wait(h,"3 duplicates skipped");
 assert.deepEqual(errors,[]);console.log("PASS studio geometry, polygon, object move/erase, layer locks, undo/redo, grid modes, measure, PNG folder, duplicate, sanitized SVG in ZIP, PDF page, token art alpha, drag/drop, linkage, live privacy, preview, persistence and asset backup");
}finally{if(temp)await rm(temp,{recursive:true,force:true});await browser.close();await server.close();wsServer.close();}
