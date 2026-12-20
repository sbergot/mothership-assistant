"""Compact workspace production smoke. Requires Python Playwright and a Chromium executable."""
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
  p.goto(base);p.get_by_text("ASSISTANT · v0.5.8").wait_for()
  p.evaluate("(data)=>{localStorage.setItem('games',JSON.stringify(data.games));localStorage.setItem('characters',JSON.stringify(data.characters));}",{"games":{gid:{"id":gid,"value":game}},"characters":{"qa":{"id":"qa","value":char}}})
  p.goto(base+"/warden/"+gid+"/journal")
  p.get_by_role("button",name="New note",exact=True).first.click()
  p.get_by_label("Entry title").fill("QA field log")
  p.get_by_label("Entry content").fill("Test discovery")
  p.get_by_role("button",name="Done",exact=True).click()
  p.get_by_role("heading",name="QA field log").wait_for()
  p.reload();p.get_by_role("heading",name="QA field log").wait_for()
  assert not p.locator(".jn-properties").is_visible()
  p.get_by_role("button",name="Properties",exact=True).click()
  p.get_by_label("Folder / path").fill("Station / Medical deck")
  saved=p.evaluate("(id)=>JSON.parse(localStorage.games)[id].value.campaign.journal[0]",gid)
  assert saved["body"].strip()=="Test discovery" and saved["folder"]=="Station / Medical deck"
  # Desktop geometry: no duplicate journal heading or stacked campaign navigation.
  assert p.locator(".journal-workspace-heading").count()==0
  assert p.locator(".warden-page-header .compact-section-nav").count()==1
  top=p.locator(".jn-shell").bounding_box()["y"]
  assert top<145,top
  assert p.locator(".jn-shell").bounding_box()["height"]>700
  p.get_by_role("button",name="Focus",exact=True).click()
  assert not p.locator(".jn-navigator").is_visible()
  assert not p.locator(".jn-properties").is_visible()
  p.get_by_role("button",name="Exit focus",exact=True).click()
  assert p.locator(".jn-navigator").is_visible() and p.locator(".jn-properties").is_visible()
  p.locator(".jn-notebook-menu > summary").click()
  assert p.get_by_role("button",name="Export backup",exact=True).is_visible()
  with p.expect_download() as exported:
   p.get_by_role("button",name="Export backup",exact=True).click()
  assert exported.value.suggested_filename=="warden-journal.json"
  p.keyboard.press("Escape")
  assert not p.get_by_role("button",name="Export backup",exact=True).is_visible()
  nav=p.get_by_role("navigation",name="Campaign sections",exact=True)
  nav.get_by_role("button",name="World",exact=False).click()
  assert p.url.endswith("/world")
  nav.get_by_role("button",name="Journal",exact=False).click()
  p.get_by_role("heading",name="QA field log").wait_for()
  p.goto(base+"/player/qa/journal")
  tabs=p.get_by_role("group",name="Journal sections")
  tabs.get_by_role("button",name="My notes",exact=False).wait_for()
  p.locator(".jn-notebook-menu > summary").click()
  p.get_by_text("Notebook scope & legacy data",exact=True).click()
  p.get_by_role("button",name="Copy character sheet notes",exact=True).click()
  p.get_by_role("heading",name="Character notes",exact=True).wait_for()
  tabs.get_by_role("button",name="Warden handouts",exact=False).click()
  p.get_by_role("heading",name="Waiting for Warden",exact=True).wait_for()
  tabs.get_by_role("button",name="Campaign reference",exact=False).click()
  tabs.get_by_role("button",name="My notes",exact=False).click()
  p.get_by_role("heading",name="Character notes",exact=True).wait_for()
  p.set_viewport_size({"width":390,"height":844})
  p.locator(".jn-shell").wait_for()
  assert p.evaluate("document.documentElement.scrollWidth <= innerWidth+2")
  p.locator(".jn-notebook-menu > summary").click()
  menu=p.locator(".jn-notebook-popover").bounding_box()
  assert menu["x"]>=0 and menu["x"]+menu["width"]<=392,menu
  p.keyboard.press("Escape")
  p.set_viewport_size({"width":1440,"height":920})
  p.goto(base+"/warden/"+gid+"/maps")
  p.get_by_label("New map name").fill("QA deck")
  p.get_by_role("button",name="Create map",exact=True).click()
  p.get_by_role("button",name="Immersive",exact=True).click()
  p.locator(".immersive-controls").get_by_role("button",name="Journal",exact=True).click()
  p.locator('[data-floating-id="journal"]').wait_for()
  assert p.locator('[data-floating-id="journal"] .float-edge').count()==8
  p.get_by_role("heading",name="QA field log").wait_for()
  assert errors==[],errors
  browser.close()
  print("PASS compact journals, backup menu, focus, campaign navigation, player tabs, narrow screen, map journal.")
finally:
 try:os.killpg(server.pid,signal.SIGTERM)
 except ProcessLookupError:pass
