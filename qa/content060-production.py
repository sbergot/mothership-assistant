"""Content catalog + 3 independent browser contexts. Build first."""
import os, signal, subprocess, time, urllib.request, json
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
server=subprocess.Popen(["node","server/multiplayer.mjs"],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True,env={**os.environ,"PORT":"4173","HOST":"127.0.0.1"})
base="http://127.0.0.1:4173"
gid="12345678-1234-1234-1234-123456789abc"
game={"title":"QA workspace","monsters":[],"npcs":[],"customEntries":[],"messages":[],"timers":[],"ships":[]}
char={"id":"qa","name":"QA crew","characterClass":"marine","pronouns":"","personalNotes":"Preserved journal note","thumbnailPath":"","strength":40,"speed":30,"intellect":30,"combat":40,"sanity":20,"fear":20,"body":20,"stress":2,"minStress":2,"maxWounds":2,"wounds":0,"maxHealth":15,"health":15,"bleeding":0,"credits":0,"trinket":"","patch":"","traumaResponse":"","highScore":0,"bonusStat":"speed","skillInProgress":None,"skillTrainingYearsRemaining":0,"skillTrainingMonthsRemaining":0,"skills":[],"equipment":[],"armor":[],"weapons":[],"items":[],"conditions":[],"creationComplete":True,"woundEffects":[],"contractors":[]}
try:
 for i in range(50):
  try:
   urllib.request.urlopen(base,timeout=1);break
  except Exception:time.sleep(.2)
 else:raise RuntimeError("Relay failed to start")
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None,args=["--no-sandbox"],headless=True)
  c=browser.new_context(viewport={"width":1440,"height":920})
  p=c.new_page();p.set_default_timeout(20000)
  errors=[];p.on("pageerror",lambda e:errors.append(str(e)))
  p.goto(base)
  p.evaluate("(data)=>localStorage.setItem('games',JSON.stringify(data))",{gid:{"id":gid,"value":game}})
  folder=os.path.join(ROOT,"examples","demo.salvage")
  pack={"manifest":json.load(open(os.path.join(folder,"manifest.json"))),"entries":json.load(open(os.path.join(folder,"content.json")))}
  p.evaluate("(pack)=>localStorage.setItem('mothership-content-registry-v1',JSON.stringify([pack]))",pack)
  p.goto(base+"/warden/"+gid+"/library")
  p.get_by_role("button",name="Installed packs",exact=True).click()
  p.get_by_role("button",name="Salvage Bay Supply",exact=False).click()
  p.get_by_role("button",name="Activate for campaign",exact=True).click()
  p.get_by_role("button",name="Deactivate",exact=True).wait_for()
  p.goto(base+"/warden/"+gid+"/connections")
  p.get_by_text("Ready to host",exact=True).wait_for()
  code=p.locator("#warden-session-code").input_value()
  crew=[]
  for i in range(3):
   context=browser.new_context(viewport={"width":1440,"height":920})
   player=context.new_page();player.set_default_timeout(20000);player.on("pageerror",lambda e:errors.append(str(e)))
   player.goto(base)
   cid="qa-"+str(i);record={**char,"id":cid,"name":"Crew "+str(i)}
   player.evaluate("(data)=>localStorage.setItem('characters',JSON.stringify(data))",{cid:{"id":cid,"value":record}})
   crew.append((player,cid))
  # Dispatch three independent navigation requests without waiting for admission.
  for player,cid in crew:player.goto(base+"/player/"+cid+"/character?session="+code,wait_until="commit")
  p.get_by_text("3 connected · 3 registered",exact=False).wait_for()
  for player,cid in crew:
   player.get_by_role("button",name="Gear",exact=True).click()
   player.get_by_role("button",name="Add equipment",exact=True).click()
   player.get_by_text("Hull Strain Patch",exact=True).wait_for()
   assert player.get_by_text("Salvage bay finds",exact=True).count()==0
   player.get_by_role("button",name="Back",exact=True).click()
  def chat(page,content):
   toggle=page.get_by_role("button",name="Show session messages")
   if toggle.is_visible():toggle.click()
   page.get_by_role("textbox",name="Chat message").fill(content)
   page.get_by_role("button",name="Send",exact=True).click()
  chat(crew[0][0],"Relay test message")
  for player,_ in crew:
   toggle=player.get_by_role("button",name="Show session messages")
   if toggle.is_visible():toggle.click()
   player.get_by_text("Relay test message",exact=True).wait_for()
  crew[0][0].reload()
  p.get_by_text("3 connected · 3 registered",exact=False).wait_for()
  p.reload();p.get_by_text("3 connected · 3 registered",exact=False).wait_for(timeout=90000)
  assert errors==[],errors
  browser.close()
  print("PASS content catalog and 3-browser LAN smoke")
finally:
 try:os.killpg(server.pid,signal.SIGTERM)
 except ProcessLookupError:pass
