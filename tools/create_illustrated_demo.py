"""Rebuild the original, procedural technical illustrations (Pillow required)."""
from PIL import Image, ImageDraw
from pathlib import Path
import base64, io, json, random
OUT=Path(__file__).resolve().parents[1]/"examples/demo.illustrated"
OUT.mkdir(parents=True, exist_ok=True)
def encoded(im):
    b=io.BytesIO();im.save(b,format="WEBP",quality=86,method=6)
    return "data:image/webp;base64,"+base64.b64encode(b.getvalue()).decode()
def plate(w,h):
    im=Image.new("RGB",(w,h));d=ImageDraw.Draw(im)
    for y in range(h):
        c=int(22+14*y/h);d.line((0,y,w,y),fill=(c,c+5,c+9))
    return im,d
def caption(d,w,h,title,sub):
    d.rectangle((13,13,w-14,h-14),outline="#65767a",width=1)
    d.rectangle((13,h-54,w-14,h-14),fill="#151b20")
    d.text((24,h-47),title,fill="#e2c475",font_size=17)
    d.text((24,h-28),sub,fill="#a7b4bb",font_size=12)
im,d=plate(480,300)
for x in range(30,460,26):d.line((x,35,x,235),fill="#303c42")
for y in range(35,240,26):d.line((30,y,450,y),fill="#303c42")
d.rounded_rectangle((120,86,345,193),radius=15,fill="#9ba5a5",outline="#d4d6c8",width=3)
d.rounded_rectangle((134,102,330,178),radius=8,fill="#3c484d",outline="#171b1c",width=3)
d.rectangle((146,113,258,164),fill="#112c2e",outline="#6b9a9d",width=2)
for i in range(7):d.line((156+i*13,124,156+i*13,153),fill="#559e97",width=4)
d.rounded_rectangle((269,113,315,157),radius=5,fill="#cbb365")
d.ellipse((284,126,301,143),fill="#242e33")
d.polygon([(170,185),(192,220),(270,220),(294,185)],fill="#647276",outline="#d4d6c8")
for x in [134,320]:
 for y in [98,181]:d.ellipse((x-4,y-4,x+4,y+4),fill="#11191b")
caption(d,480,300,"B-12 / BREACH SENSOR","FIELD EQUIPMENT   /   CONTACT SURVEY")
gear=encoded(im)
im,d=plate(320,400)
d.ellipse((36,25,284,273),fill="#303e43",outline="#627176",width=2)
d.polygon([(45,343),(72,260),(116,230),(204,230),(247,260),(275,343)],fill="#626a64",outline="#a1a49a",width=3)
d.polygon([(90,82),(113,48),(207,48),(230,82),(237,167),(211,222),(109,222),(83,167)],fill="#8b9384",outline="#d1d0bb",width=3)
d.rounded_rectangle((94,100,226,171),radius=14,fill="#14252c",outline="#b4bdaf",width=4)
d.polygon([(101,112),(202,112),(165,156),(101,156)],fill="#3b6568")
d.rectangle((120,181,200,210),fill="#464f4b",outline="#aaa99a",width=2)
for x in range(127,198,12):d.line((x,189,x,201),fill="#1a2325",width=4)
d.rectangle((84,126,97,158),fill="#d7bc70");d.rectangle((223,126,236,158),fill="#d7bc70")
d.rectangle((120,270,200,301),fill="#283237",outline="#a9ad9f",width=2)
d.text((139,276),"17",fill="#d7bc70",font_size=16)
caption(d,320,400,"TECH / IONA VENN","RELAY MAINTENANCE")
portrait=encoded(im)
token=Image.new("RGBA",(192,192));td=ImageDraw.Draw(token)
td.ellipse((4,4,188,188),fill="#202a2f",outline="#d6b86e",width=7)
crop=im.crop((65,40,255,230)).resize((170,170));mask=Image.new("L",(170,170));ImageDraw.Draw(mask).ellipse((0,0,169,169),fill=255);token.paste(crop,(11,11),mask)
td.ellipse((5,5,187,187),outline="#d6b86e",width=5)
token_url=encoded(token)
# 12 × 8 deck, 60px per cell: top-down maintenance bay
im=Image.new("RGB",(720,480),"#151b20");d=ImageDraw.Draw(im)
for x in range(0,720,60):
 for y in range(0,480,60):
    d.rectangle((x+1,y+1,x+58,y+58),fill="#303b40",outline="#3e4b50")
def room(x,y,w,h):
    d.rectangle((x*60+5,y*60+5,(x+w)*60-5,(y+h)*60-5),fill="#455155",outline="#9aa4a1",width=8)
room(0,0,5,3);room(7,0,5,3);room(0,5,5,3);room(7,5,5,3)
d.rectangle((6,185,714,295),fill="#515a5b",outline="#80908f",width=5)
d.rectangle((305,6,415,474),fill="#515a5b",outline="#80908f",width=5)
for x,y in [(20,20),(440,20),(20,320),(440,320)]:
 for i in range(3):
    d.rounded_rectangle((x+i*75,y,x+i*75+62,y+45),radius=4,fill="#28363b",outline="#899b9b",width=2)
    d.rectangle((x+i*75+7,y+7,x+i*75+45,y+14),fill="#8b9c80")
for x,y in [(120,178),(540,178),(120,300),(540,300)]:
    d.rectangle((x-30,y-6,x+30,y+6),fill="#182427")
    for i in range(-27,28,10):d.line((x+i,y-5,x+i+5,y+5),fill="#c6aa61",width=3)
d.ellipse((318,198,402,282),fill="#203338",outline="#6c9c99",width=4)
for i in range(4):d.ellipse((330+i*7,210+i*7,390-i*7,270-i*7),outline="#658a89",width=2)
background=encoded(im)
manifest={"schemaVersion":2,"id":"demo.illustrated","name":"Relay 17: Field Dossier","version":"1.0.0","author":"Mothership Assistant demo","license":"CC0-1.0 (original demo assets)","description":"Original technical illustrations, portable portraits, a transparent token and a 12 × 8 deck plan.","minAppVersion":"0.6.2","dependencies":[]}
entries=[
 {"id":"breach-sensor","kind":"equipment","name":"B-12 Breach Sensor","description":"Handheld contact survey device. Detects changes in local pressure and reports a rough direction.","public":True,"cost":180,"tags":["survey","salvage"],"images":{"artwork":gear}},
 {"id":"iona-venn","kind":"npc","name":"Iona Venn","description":"Relay maintenance technician. Knows the air handling network but refuses to enter the lower deck alone.","combat":25,"instinct":40,"wounds":2,"images":{"portrait":portrait,"token":token_url}},
 {"id":"maintenance-bay","kind":"map","name":"Relay 17 maintenance bay","description":"Private deck layout. Import it into a campaign and configure the fog before sharing.","cols":12,"rows":8,"images":{"background":background}},
 {"id":"technician-token","kind":"asset","name":"Relay technician","description":"Reusable visual asset with portrait and transparent map token.","tags":["crew","technician"],"images":{"portrait":portrait,"token":token_url}}
]
(OUT/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
(OUT/"content.json").write_text(json.dumps(entries,indent=2)+"\n")
print("Generated original technical artwork:",[len(x) for x in (gear,portrait,token_url,background)])
