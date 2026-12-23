import type {MapRecord,Point} from "./mapState";
import {gridMetrics} from "./gridState";
import {bounds} from "./studioEditing";
import {editable,type MapElement,type LayerKey} from "./studioState";
import {uuidv4} from "Services/storageServices";

export const roomTypes={
 empty:{label:"Empty compartment",material:"deck",color:"#53636b",minimum:[2,2]},
 crew:{label:"Crew quarters",material:"deck",color:"#55636a",minimum:[4,3]},
 medbay:{label:"Medical bay",material:"medical",color:"#607a79",minimum:[4,3]},
 engineering:{label:"Engineering",material:"grate",color:"#545955",minimum:[4,4]},
 bridge:{label:"Command bridge",material:"deck",color:"#465a69",minimum:[4,3]},
 cargo:{label:"Cargo hold",material:"cargo",color:"#595d56",minimum:[3,3]},
 laboratory:{label:"Research lab",material:"medical",color:"#536d71",minimum:[4,3]},
 airlock:{label:"Airlock",material:"hazard",color:"#635a46",minimum:[2,2]},
 corridor:{label:"Corridor",material:"grate",color:"#535d63",minimum:[1,1]},
} as const;
export type RoomType=keyof typeof roomTypes;
export type Side="north"|"east"|"south"|"west";
export type SmartRoomOptions={type:RoomType;entrance:Side;furnished:boolean;secondDoor:boolean;shared:boolean;connect:boolean};
export const defaultRoomOptions:SmartRoomOptions={type:"crew",entrance:"south",furnished:true,secondDoor:false,shared:false,connect:true};
type Rect={x:number;y:number;w:number;h:number};
export type RoomPlan={elements:MapElement[];error?:string;detail:string};
const intersects=(a:Rect,b:Rect,gap=0)=>a.x+a.w+gap>b.x+1e-7&&b.x+b.w+gap>a.x+1e-7&&a.y+a.h+gap>b.y+1e-7&&b.y+b.h+gap>a.y+1e-7;
const empty=(error:string):RoomPlan=>({elements:[],error,detail:error});
const opposite:Record<Side,Side>={north:"south",south:"north",east:"west",west:"east"};
const sides:Side[]=["north","east","south","west"];
/** Builds in calibrated cell units, preserving fixture widths and circulation regardless of screen zoom.
 * Preview IDs are deterministic and never persisted. All objects are independently editable records.
 */
export function planRoom(map:Pick<MapRecord,"cols"|"rows"|"gridMode"|"calibration"|"elements"|"layers">,a:Point,b:Point,options:SmartRoomOptions):RoomPlan{
 const g=gridMetrics(map),left=Math.min(a.x,b.x),top=Math.min(a.y,b.y),dx=Math.abs(a.x-b.x),dy=Math.abs(a.y-b.y),w=dx/g.stepX,h=dy/g.stepY;
 const preset=roomTypes[options.type];
 if(options.type==="corridor"&&Math.max(w,h)<2-1e-6)return empty("Corridor must be at least two cells long.");
 if(w+1e-6<preset.minimum[0]||h+1e-6<preset.minimum[1])return empty(`Needs at least ${preset.minimum[0]} × ${preset.minimum[1]} cells`);
 if(left<0||top<0||left+dx>1+1e-6||top+dy>1+1e-6)return empty("Room must fit inside the map");
 const layers:LayerKey[]=["terrain","walls","doors",...(options.furnished?["objects" as const]:[])];
 if(layers.some(k=>!editable(map.layers,k)))return empty("Unlock and show the floor, wall, door and required furniture layers.");
 const roomBox={x:left,y:top,w:dx,h:dy};
 // Do not silently overwrite existing compartments (including private/hidden ones).
 if(map.elements.some(e=>e.kind==="room"||e.kind==="polygon"?intersects(roomBox,(()=>{const b=bounds([e]);return {x:b.left,y:b.top,w:b.right-b.left,h:b.bottom-b.top};})()):false))return empty("Room overlaps an existing floor. Draw beside it or edit the existing module.");
 const interior={x:left+1e-6,y:top+1e-6,w:Math.max(0,dx-2e-6),h:Math.max(0,dy-2e-6)};
 if(map.elements.some(e=>["wall","door","stamp"].includes(e.kind)&&intersects(interior,(()=>{const b=bounds([e]);return {x:b.left,y:b.top,w:b.right-b.left,h:b.bottom-b.top};})())))return empty("Existing structure or furniture occupies this compartment. Move it before building.");
 const points:MapElement[]=[];
 const toPoint=(x:number,y:number):Point=>({x:Math.min(1,left+x*g.stepX),y:Math.min(1,top+y*g.stepY)});
 const add=(kind:MapElement["kind"],layer:LayerKey,p:Point[],color:string,size:number,name:string,extra:Partial<MapElement>={})=>points.push({id:"preview-"+points.length,group:"preview",kind,layer,points:p,color,size,text:"",stamp:"",open:false,shared:options.shared,name,...extra});
 add("room","terrain",[toPoint(0,0),toPoint(w,h)],preset.color,2,preset.label,{material:preset.material});
 const entrance:Side=options.type==="corridor"?(w>=h?"west":"north"):options.entrance,exits=options.secondDoor||options.type==="airlock"||options.type==="corridor"?[entrance,opposite[entrance]]:[entrance];
 const reserved:Rect[]=[];
 // A central circulation spine connects opposite exits. A perpendicular branch reaches the rest of the room.
 const vertical=entrance==="north"||entrance==="south";
 reserved.push(vertical?{x:w/2-.55,y:0,w:1.1,h}:{x:0,y:h/2-.55,w,h:1.1});
 if(w>=5&&h>=5)reserved.push(vertical?{x:.18,y:h/2-.42,w:w-.36,h:.84}:{x:w/2-.42,y:.18,w:.84,h:h-.36});
 for(const side of sides){
  const horizontal=side==="north"||side==="south",length=horizontal?w:h;
  const p=(n:number)=>horizontal?toPoint(n,side==="north"?0:h):toPoint(side==="west"?0:w,n);
  const wall=(start:number,end:number)=>{if(end-start>.025)add("wall","walls",[p(start),p(end)],"#a0a8a6",8,preset.label+" bulkhead",{wallStyle:"bulkhead"});};
  if(exits.includes(side)){
   const opening=Math.min(1.05,length*.58),start=(length-opening)/2,end=start+opening;
   wall(0,start);wall(end,length);
   add("door","doors",[p(start),p(end)],options.type==="airlock"?"#d5a35b":"#829da4",7,preset.label+" hatch",{doorType:options.type==="airlock"?"airlock":"standard"});
  }else wall(0,length);
 }
 const placed:Rect[]=[];
 const fixture=(stamp:string,fw:number,fh:number,candidates:[number,number][],color="#7e9197",facing=0):boolean=>{
  for(const [x,y] of candidates){const r={x,y,w:fw,h:fh};
   if(x<.18||y<.18||x+fw>w-.18+1e-7||y+fh>h-.18+1e-7||reserved.some(v=>intersects(v,r,.07))||placed.some(v=>intersects(v,r,.16)))continue;
   placed.push(r);add("stamp","objects",[toPoint(x,y),toPoint(x+fw,y+fh)],color,2,stamp,{stamp,facing});return true;
  }return false;
 };
 const corners=(fw:number,fh:number):[number,number][]=>[[.25,.25],[w-fw-.25,.25],[.25,h-fh-.25],[w-fw-.25,h-fh-.25]];
 const perimeter=(fw:number,fh:number):[number,number][]=>{
  const c=corners(fw,fh);for(let x=.25;x+fw<w-.2;x+=fw+.28)c.push([x,.25],[x,h-fh-.25]);for(let y=.25;y+fh<h-.2;y+=fh+.28)c.push([.25,y],[w-fw-.25,y]);return c;
 };
 const put=(name:string,fw:number,fh:number,count:number,color?:string)=>{for(let i=0;i<count;i++)if(!fixture(name,fw,fh,perimeter(fw,fh),color))break;};
 if(options.furnished)switch(options.type){
  case "crew":put("Bunk",.76,1.65,Math.min(6,Math.floor(w*h/5)),"#9eb1a6");put("Crew locker",.48,.65,3);put("Table",.85,.85,1);break;
  case "medbay":put("Medical bed",.8,1.55,Math.min(4,Math.floor(w*h/6)),"#b8c5c0");put("Med station",.65,.72,2,"#93b7b2");put("Scanner",.75,.78,1);break;
  case "engineering":put("Reactor",1.3,1.3,1,"#d3a564");put("Generator",.95,.85,2);put("Life support",.68,1.05,2);put("Tool rack",.52,.8,2);break;
  case "bridge":put("Workstation",1.12,.62,4,"#83aab3");put("Control chair",.58,.58,2);put("Bulkhead console",.95,.48,2);break;
  case "cargo":put("Storage rack",.7,1.1,Math.min(8,Math.floor(w*h/4)),"#a29170");put("Crate",.64,.64,4,"#b4a07a");break;
  case "laboratory":put("Lab bench",1.12,.7,3,"#a2b9ae");put("Bio pod",.72,1.18,2,"#79ac9d");put("Scanner",.72,.72,1);break;
  case "airlock":put("Bulkhead console",.52,.52,1);put("Crew locker",.48,.56,1);break;
  case "corridor":put("Bulkhead console",.48,.48,Math.min(4,Math.floor(w*h/8)));break;
 }
 return {elements:points,detail:`${preset.label} · ${w.toFixed(1)} × ${h.toFixed(1)} cells · ${placed.length} fixtures · ${exits.length} hatches`};
}
export function commitModule(elements:MapElement[],shared?:boolean):MapElement[]{
 const group=uuidv4();
 return elements.map(e=>({...e,id:uuidv4(),group,locked:false,hidden:false,shared:shared===undefined?e.shared:shared&&e.layer!=="notes"}));
}
/** Place an intact cross-layer module centered on the cursor; never clamp individual points. */
export function positionModule(elements:MapElement[],p:Point,rotation:number,aspect:number):RoomPlan{
 if(!elements.length)return empty("Choose a construction module");
 const b=bounds(elements),cx=(b.left+b.right)/2,cy=(b.top+b.bottom)/2,rad=rotation*Math.PI/180;
 const transformed=elements.map(e=>{
  const points=e.points.map(q=>{const u=(q.x-cx)*aspect,v=q.y-cy;return {x:p.x+(u*Math.cos(rad)-v*Math.sin(rad))/aspect,y:p.y+u*Math.sin(rad)+v*Math.cos(rad)};});
  return {...e,points, ...(e.kind==="stamp"&&e.points.length===2?{facing:((e.facing??0)+rotation)%360}:{})};
 });
 const next=bounds(transformed);if(next.left<-1e-6||next.right>1+1e-6||next.top<-1e-6||next.bottom>1+1e-6)return empty("Module extends beyond the map");
 return {elements:transformed.map(e=>({...e,points:e.points.map(p=>({x:Math.max(0,Math.min(1,p.x)),y:Math.max(0,Math.min(1,p.y))}))})),detail:`${elements.length} pieces · ${rotation}°`};
}

/** Integrate a new room at a touching boundary. Existing coincident wall spans are reused.
 * Door openings cut an existing unlocked collinear wall only with explicit connection enabled.
 * No general polygon boolean or inference of existing room ownership.
 */
export function joinRoom(map:Pick<MapRecord,"elements"|"layers">,module:MapElement[],connect:boolean):{elements:MapElement[];error?:string}{
 module=module.map(e=>({...e}));
 let existing=[...map.elements];
 const additions:MapElement[]=[];
 const epsilon=1e-6;
 // Parameter interval of segment B overlapping A, only when collinear.
 function overlap(a:Point,b:Point,c:Point,d:Point):[number,number]|null{
  const vx=b.x-a.x,vy=b.y-a.y,len=vx*vx+vy*vy;if(len<epsilon*epsilon)return null;
  const cross=(p:Point)=>Math.abs((p.x-a.x)*vy-(p.y-a.y)*vx)/Math.sqrt(len);
  if(cross(c)>epsilon||cross(d)>epsilon)return null;
  const dot=(p:Point)=>((p.x-a.x)*vx+(p.y-a.y)*vy)/len;
  const lo=Math.max(0,Math.min(dot(c),dot(d))),hi=Math.min(1,Math.max(dot(c),dot(d)));
  return hi-lo>epsilon?[lo,hi]:null;
 }
 function subtract(a:Point,b:Point,cuts:[number,number][]):Point[][]{
  const merged:[number,number][]=[];for(const cut of cuts.sort((a,b)=>a[0]-b[0])){const last=merged[merged.length-1];if(last&&cut[0]<=last[1]+epsilon)last[1]=Math.max(last[1],cut[1]);else merged.push([...cut]);}
  const at=(t:number)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  const result:Point[][]=[];let from=0;for(const [lo,hi] of merged){if(lo-from>epsilon)result.push([at(from),at(lo)]);from=Math.max(from,hi);}
  if(1-from>epsilon)result.push([at(from),b]);return result;
 }
 const portals=module.filter(e=>e.kind==="door");
 for(const portal of portals){
  for(const old of existing.filter(e=>e.kind==="door")){
   if(old.points.length>=2&&overlap(portal.points[0],portal.points[1],old.points[0],old.points[1]))return {elements:map.elements,error:"A hatch already occupies this boundary. Choose another entrance."};
  }
  let blocked=false;
  existing=existing.flatMap(old=>{
   if(old.kind!=="wall")return [old];
   const cuts=old.points.slice(1).map((b,i)=>overlap(old.points[i],b,portal.points[0],portal.points[1]));
   if(!cuts.some(Boolean))return [old];
   if(!connect||old.locked||old.hidden||!editable(map.layers,old.layer)){blocked=true;return [old];}
   // Do not turn a private shared boundary into newly public information.
   portal.shared=portal.shared&&old.shared;
   const pieces:Point[][]=[];
   old.points.slice(1).forEach((b,i)=>{
    const a=old.points[i],cut=cuts[i];
    for(const piece of cut?subtract(a,b,[cut]):[[a,b]]){
     const last=pieces[pieces.length-1];
     if(last&&Math.hypot(last[last.length-1].x-piece[0].x,last[last.length-1].y-piece[0].y)<epsilon)last.push(piece[1]);else pieces.push(piece);
    }
   });
   return pieces.map((points,i)=>({...old,id:i===0?old.id:uuidv4(),points}));
  });
  if(blocked)return {elements:map.elements,error:"Entrance meets an existing wall. Enable Connect adjacent room and unlock the wall, or choose another side."};
 }
 for(const e of module){
  if(e.kind!=="wall"){additions.push(e);continue;}
  const pieces:Point[][]=[];let touched=false;
  for(let j=1;j<e.points.length;j++){
   const a=e.points[j-1],b=e.points[j];const cuts:[number,number][]=[];
   for(const old of existing.filter(e=>e.kind==="wall"||e.kind==="door"))for(let i=1;i<old.points.length;i++){const c=overlap(a,b,old.points[i-1],old.points[i]);if(c){if(old.hidden)return {elements:map.elements,error:"A hidden structure occupies this boundary. Show it or choose another footprint."};cuts.push(c);}}
   touched=touched||cuts.length>0;
   for(const piece of cuts.length?subtract(a,b,cuts):[[a,b]]){
    const last=pieces[pieces.length-1];if(last&&Math.hypot(last[last.length-1].x-piece[0].x,last[last.length-1].y-piece[0].y)<epsilon)last.push(piece[1]);else pieces.push(piece);
   }
  }
  if(!touched){additions.push(e);continue;}
  if(!connect)return {elements:map.elements,error:"Boundary touches an existing structure. Enable Connect adjacent room to reuse it."};
  pieces.forEach((points,i)=>additions.push({...e,id:i===0?e.id:uuidv4(),points}));
 }
 return {elements:[...existing,...additions]};
}
