"""Production preview smoke. Requires Python Playwright and a Chromium executable."""
import os, signal, subprocess, time, urllib.request
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
server=subprocess.Popen(["npm","run","preview","--","--host","127.0.0.1","--port","4173","--strictPort"],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True)
base="http://127.0.0.1:4173"
gid="12345678-1234-1234-1234-123456789abc"
game={"title":"QA workspace","monsters":[],"npcs":[],"customEntries":[],"messages":[],"timers":[],"ships":[]}
char={"id":"qa","name":"QA crew","characterClass":"marine","pronouns":"","personalNotes":"Preserved journal note","thumbnailPath":"","strength":40,"speed":30,"intellect":30,"combat":40,"sanity":20,"fear":20,"body":20,"stress":2,"minStress":2,"maxWounds":2,"wounds":0,"maxHealth":15,"health":15,"bleeding":0,"credits":0,"trinket":"","patch":"","traumaResponse":"","highScore":0,"bonusStat":"speed","skillInProgress":None,"skillTrainingYearsRemaining":0,"skillTrainingMonthsRemaining":0,"skills":[],"equipment":[],"armor":[],"weapons":[],"items":[],"conditions":[],"creationComplete":True,"woundEffects":[],"contractors":[]}
try:
 for i in range(50):
  try:
   urllib.request.urlopen(base,timeout=1);break
  except Exception:time.sleep(.2)
 else:raise RuntimeError("Preview failed to start")
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None,args=["--no-sandbox"],headless=True)
  c=browser.new_context(viewport={"width":1440,"height":920})
  p=c.new_page();p.set_default_timeout(10000);errors=[];p.on("pageerror",lambda e:errors.append(str(e)))
  p.goto(base);p.get_by_text("ASSISTANT · v0.5.6").wait_for()
  p.evaluate("(data)=>{localStorage.setItem('games',JSON.stringify(data.games));localStorage.setItem('characters',JSON.stringify(data.characters));localStorage.setItem('mothership.map.windows.v2.studio',JSON.stringify({library:{x:140,y:65,w:700,h:700}}));}",{"games":{gid:{"id":gid,"value":game}},"characters":{"qa":{"id":"qa","value":char}}})
  p.goto(base+"/warden/"+gid+"/map-studio");p.get_by_label("New map name").fill("Large deck")
  p.get_by_label("New map size").select_option("96x96");p.get_by_role("button",name="Create map",exact=True).click()
  saved=p.evaluate("(id)=>JSON.parse(localStorage.games)[id].value.campaign.maps[0]",gid)
  assert (saved["cols"],saved["rows"],saved["width"],saved["height"])==(96,96,9600,9600)
  p.get_by_role("button",name="Immersive",exact=True).click()
  overlay=p.locator(".immersive-controls")
  if not p.locator('[data-floating-id="library"]').is_visible():overlay.get_by_role("button",name="Maps",exact=True).click()
  library=p.locator('[data-floating-id="library"]');library.wait_for()
  assert library.bounding_box()["width"]<=320 and library.bounding_box()["height"]<=180
  assert library.locator("form").evaluate("(el)=>el.getBoundingClientRect().height")<85
  assert library.locator(".campaign-field").evaluate("(el)=>el.getBoundingClientRect().height")<65
  def resize(panel,edge,dx,dy):
   handle=panel.locator(".float-edge-"+edge);handle.wait_for()
   r=handle.bounding_box();x=r["x"]+r["width"]/2;y=r["y"]+r["height"]/2
   p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+dx,y+dy,steps=6);p.mouse.up()
   p.wait_for_timeout(200)
  before=library.bounding_box();resize(library,"e",60,0);after=library.bounding_box()
  assert abs(after["width"]-before["width"]-60)<3
  before=after;resize(library,"s",0,50);after=library.bounding_box();assert abs(after["height"]-before["height"]-50)<3
  before=after;resize(library,"w",20,0);after=library.bounding_box();assert abs(after["x"]-before["x"]-20)<3 and abs(after["x"]+after["width"]-before["x"]-before["width"])<3
  library.get_by_role("button",name="Minimize Map library",exact=True).click();assert library.bounding_box()["height"]<=41
  library.get_by_role("button",name="Expand Map library",exact=True).click();assert abs(library.bounding_box()["height"]-after["height"])<3
  if not p.locator('[data-floating-id="inspector"]').is_visible():overlay.get_by_role("button",name="Inspector",exact=True).click()
  inspector=p.locator('[data-floating-id="inspector"]');inspector.wait_for();before=inspector.bounding_box();resize(inspector,"sw",-40,25);after=inspector.bounding_box()
  assert abs(after["width"]-before["width"]-40)<3
  # The old title-bar resize button is gone; the keyboard-accessible corner remains.
  assert p.locator(".float-title .float-resize").count()==0
  assert inspector.locator(".float-edge").count()==8
  p.get_by_role("button",name="Exit full screen",exact=True).click();p.reload()
  p.get_by_role("button",name="Immersive",exact=True).click();library.wait_for()
  assert library.bounding_box()["width"]>320
  p.set_viewport_size({"width":750,"height":600});p.wait_for_timeout(250)
  for panel in p.locator("[data-floating-id]:visible").all():
   r=panel.bounding_box();assert r["x"]>=0 and r["y"]>=0 and r["x"]+r["width"]<=751 and r["y"]+r["height"]<=601
  p.get_by_role("button",name="Exit full screen",exact=True).click()
  p.set_viewport_size({"width":1440,"height":920})
  p.goto(base+"/warden/"+gid+"/maps")
  p.get_by_role("button",name="Add token",exact=True).click()
  stage=p.locator(".map-stage");stage.scroll_into_view_if_needed();rect=stage.bounding_box()
  p.mouse.click(rect["x"]+rect["width"]*.25,rect["y"]+rect["height"]*.35)
  p.get_by_role("button",name="Route",exact=True).click()
  rect=stage.bounding_box()
  p.mouse.click(rect["x"]+rect["width"]*.4,rect["y"]+rect["height"]*.35)
  p.mouse.click(rect["x"]+rect["width"]*.4,rect["y"]+rect["height"]*.55)
  p.get_by_role("button",name="Confirm move",exact=True).click()
  saved=p.evaluate("(id)=>JSON.parse(localStorage.games)[id].value.campaign.maps[0]",gid)
  assert len(saved["markers"][0]["lastPath"])==3
  p.get_by_role("button",name="Flashlight",exact=True).click()
  saved=p.evaluate("(id)=>JSON.parse(localStorage.games)[id].value.campaign.maps[0]",gid)
  assert saved["lighting"]["sources"][0]["markerId"]==saved["markers"][0]["id"]
  if os.environ.get("QA_SCREENSHOT_PATH"):p.screenshot(path=os.environ["QA_SCREENSHOT_PATH"])
  assert errors==[],errors
  browser.close()
  print("PASS large map, compact windows, resize, saved layout, waypoint movement and linked flashlight.")
finally:
 try:os.killpg(server.pid,signal.SIGTERM)
 except ProcessLookupError:pass
