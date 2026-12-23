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
  p.goto(base);p.get_by_text("ASSISTANT · v0.5.3").wait_for()
  p.evaluate("(data)=>{localStorage.setItem('games',JSON.stringify(data.games));localStorage.setItem('characters',JSON.stringify(data.characters));}",{"games":{gid:{"id":gid,"value":game}},"characters":{"qa":{"id":"qa","value":char}}})
  p.reload();p.get_by_text("QA workspace",exact=False).first.wait_for()
  p.goto(base+"/player/qa/character");p.get_by_text("QA crew",exact=False).first.wait_for()
  p.goto(base+"/characters/new");p.locator("body").wait_for();assert "could not be displayed" not in p.locator("body").inner_text()
  p.goto(base+"/warden/"+gid+"/map-studio");p.get_by_label("New map name").fill("Test deck");p.get_by_role("button",name="Create map",exact=True).click()
  p.get_by_role("button",name="Immersive",exact=True).click()
  p.wait_for_function("()=>{const r=document.querySelector('.map-viewport').getBoundingClientRect();return r.width===innerWidth&&r.height===innerHeight}")
  def button(name):return p.get_by_role("button",name=name,exact=True)
  def point(x,y):
   r=p.locator(".map-stage").bounding_box();return r["x"]+r["width"]*x,r["y"]+r["height"]*y
  def click(x,y):p.mouse.click(*point(x,y))
  def drag(x,y,x2,y2):
   p.mouse.move(*point(x,y));p.mouse.down();p.mouse.move(*point(x2,y2),steps=8);p.mouse.up()
  def saved():return p.evaluate("(id)=>JSON.parse(localStorage.games)[id].value.campaign.maps[0]",gid)
  # Command palette, room creation, selection and direct resize.
  button("Commands Ctrl K").click();p.get_by_label("Search map commands").fill("room");p.locator(".map-command-results button").filter(has_text="Room").first.click()
  drag(.32,.33,.52,.57);assert len(saved()["elements"])==1
  button("Select").click();click(.42,.45)
  h=button("Resize selection se");h.wait_for();before=saved()["elements"][0]["points"][1]
  r=h.bounding_box();p.mouse.move(r["x"]+r["width"]/2,r["y"]+r["height"]/2);p.mouse.down();p.mouse.move(*point(.65,.65),steps=8);p.mouse.up()
  assert saved()["elements"][0]["points"][1]["x"]>before["x"]
  p.locator(".map-viewport").focus();p.keyboard.press("Control+k");p.get_by_label("Search map commands").fill("fit map");p.keyboard.press("Enter");assert p.get_by_role("dialog",name="Map commands").count()==0
  # Inspector docking, close/reopen, retained state.
  overlay=p.locator(".immersive-controls")
  if not p.locator(".studio-inspector").is_visible():overlay.get_by_role("button",name="Inspector",exact=True).click()
  button("Dock Inspector window").click();p.wait_for_timeout(200)
  assert p.locator(".studio-inspector").bounding_box()["x"]<20
  button("Dock Inspector window").click();p.wait_for_timeout(200)
  assert p.locator(".studio-inspector").bounding_box()["x"]>900
  button("Close Inspector window").click();p.get_by_label("Restore closed window").select_option("inspector");p.locator(".studio-inspector").wait_for()
  # Calibration preview; inspector on right, use open canvas.
  button("Grid").click();p.get_by_label("Cells across").fill("4");p.get_by_label("Cells down").fill("4");button("Pick two intersections").click()
  overlay.get_by_role("button",name="Inspector",exact=True).click()
  click(.25,.25);p.mouse.move(*point(.65,.65));p.get_by_text("Click opposite grid intersection",exact=True).wait_for();click(.65,.65)
  assert abs(saved()["calibration"]["stepX"]-.1)<.01
  button("Exit full screen").click();p.reload();assert saved()["calibration"] is not None
  assert p.evaluate("JSON.parse(localStorage.characters).qa.value.personalNotes")=="Preserved journal note"
  if os.environ.get("QA_SCREENSHOT_PATH"):p.screenshot(path=os.environ["QA_SCREENSHOT_PATH"])
  # Malformed storage does not crash or rewrite corrupt data on load.
  bad=browser.new_context();bp=bad.new_page();bp.on("pageerror",lambda e:errors.append(str(e)));bp.add_init_script("localStorage.setItem('characters','{broken');");bp.goto(base);bp.get_by_text("ASSISTANT · v0.5.3").wait_for();assert bp.evaluate("localStorage.characters")=="{broken"
  assert errors==[], errors
  browser.close()
  print("PASS production startup, saved character and Warden routes, creator, palette, drawing, sizing, docking, close/restore, calibration, reload and malformed storage.")
finally:
 try:os.killpg(server.pid,signal.SIGTERM)
 except ProcessLookupError:pass
