import type {Point} from "./mapState";
import {num,obj,type GridMode} from "./studioState";
export type GridCalibration={stepX:number;stepY:number;offsetX:number;offsetY:number};
type Grid={cols:number;rows:number;gridMode?:GridMode;calibration?:GridCalibration|null;snap?:boolean};
const mod=(n:number,s:number)=>{const r=n%s;return r<0?r+s:r;};
export function normalizeCalibration(v:unknown):GridCalibration|null{
 if(!v||typeof v!=="object")return null;
 const r=obj(v),stepX=num(r.stepX,.005,1,.1),stepY=num(r.stepY,.005,1,.1);
 return {stepX,stepY,offsetX:mod(num(r.offsetX,-1,1,0),stepX),offsetY:mod(num(r.offsetY,-1,1,0),stepY)};
}
export function gridMetrics(m:Grid):GridCalibration{
 return m.calibration??{stepX:1/(m.cols+(m.gridMode==="hex"?.5:0)),stepY:1/m.rows,offsetX:0,offsetY:0};
}
export function calibrateGrid(a:Point,b:Point,columns:number,rows:number){
 const stepX=Math.abs(a.x-b.x)/Math.max(1,columns),stepY=Math.abs(a.y-b.y)/Math.max(1,rows);
 if(stepX<.005||stepY<.005||stepX>1||stepY>1)return null;
 return normalizeCalibration({stepX,stepY,offsetX:Math.min(a.x,b.x),offsetY:Math.min(a.y,b.y)});
}
export function gridLines(step:number,offset:number){
 const lines:number[]=[];for(let i=-1;i<=Math.ceil(1/step)+1;i++){const p=offset+i*step;if(p>=-1e-8&&p<=1+1e-8)lines.push(p);}return lines;
}
function hexCenter(m:Grid,x:number,y:number):Point{
 const g=gridMetrics(m);return {x:g.offsetX+(x+.5+(Math.abs(y)%2?.5:0))*g.stepX,y:g.offsetY+(y+.5)*g.stepY};
}
function allowedHex(m:Grid,x:number,y:number){return !!m.calibration||x>=0&&x<m.cols&&y>=0&&y<m.rows;}
export function hexVertices(m:Grid,p:Point){
 const g=gridMetrics(m),rx=g.stepX/2,ry=g.stepY*2/3;
 return [[0,-ry],[rx,-ry/2],[rx,ry/2],[0,ry],[-rx,ry/2],[-rx,-ry/2]].map(([x,y])=>({x:p.x+x,y:p.y+y}));
}
export function gridHexCenters(m:Grid){
 const {stepX,stepY}=gridMetrics(m),centers:Point[]=[];
 for(let y=-1;y<1/stepY+2;y++)for(let x=-1;x<1/stepX+2;x++){
  if(!allowedHex(m,x,y))continue;const p=hexCenter(m,x,y);
  if(p.x>=-stepX/2&&p.x<=1+stepX/2&&p.y>=-stepY&&p.y<=1+stepY)centers.push(p);
 }
 return centers;
}
function nearbyHex(m:Grid,p:Point){
 const g=gridMetrics(m),row=Math.round((p.y-g.offsetY)/g.stepY-.5),out:{x:number;y:number;p:Point}[]=[];
 for(let y=row-2;y<=row+2;y++){
  const col=Math.round((p.x-g.offsetX)/g.stepX-.5-(Math.abs(y)%2?.5:0));
  for(let x=col-2;x<=col+2;x++)if(allowedHex(m,x,y))out.push({x,y,p:hexCenter(m,x,y)});
 }
 return out;
}
function nearestHex(m:Grid,p:Point,inside=false){
 const g=gridMetrics(m);
 // Scale vertical separation so nearest-center boundaries coincide with rendered hex edges.
 const metric=(q:Point)=>Math.hypot((q.x-p.x)/g.stepX,(q.y-p.y)/g.stepY*Math.sqrt(3)/2);
 const candidates=nearbyHex(m,p).filter(h=>!inside||h.p.x>=0&&h.p.x<=1&&h.p.y>=0&&h.p.y<=1);
 return candidates.reduce((a,b)=>metric(a.p)<=metric(b.p)?a:b,candidates[0]??{x:0,y:0,p});
}
export function snapGrid(m:Grid,p:Point,vertex=false):Point{
 const clamp=(n:number)=>Math.max(0,Math.min(1,n));
 if(!m.snap||m.gridMode==="none")return {x:clamp(p.x),y:clamp(p.y)};
 const {stepX,stepY,offsetX,offsetY}=gridMetrics(m);
 if(m.gridMode==="hex"){
  if(!vertex)return nearestHex(m,p,true).p;
  const candidates=nearbyHex(m,p).flatMap(h=>hexVertices(m,h.p)).filter(q=>q.x>=0&&q.x<=1&&q.y>=0&&q.y<=1);
  return candidates.reduce((a,b)=>Math.hypot((a.x-p.x)/stepX,(a.y-p.y)/stepY)<=Math.hypot((b.x-p.x)/stepX,(b.y-p.y)/stepY)?a:b,candidates[0]??p);
 }
 const axis=(v:number,step:number,offset:number)=>{
  const phase=offset+(vertex?0:step/2);
  const i=Math.max(Math.ceil(-phase/step-1e-9),Math.min(Math.floor((1-phase)/step+1e-9),Math.round((v-phase)/step)));
  return clamp(phase+i*step);
 };
 return {x:axis(p.x,stepX,offsetX),y:axis(p.y,stepY,offsetY)};
}
export function gridDistance(m:Grid,a:Point,b:Point){const g=gridMetrics(m);return Math.hypot((a.x-b.x)/g.stepX,(a.y-b.y)/g.stepY);}

export function brushCell(m:Grid,p:Point){
 if(m.gridMode==="hex"){const h=nearestHex(m,p);return `hex:${h.x}:${h.y}`;}
 const g=gridMetrics({...m,gridMode:"square"});
 const x=Math.floor((Math.min(1-1e-10,Math.max(0,p.x))-g.offsetX)/g.stepX),y=Math.floor((Math.min(1-1e-10,Math.max(0,p.y))-g.offsetY)/g.stepY);
 return `${x}:${y}`;
}

export function brushVertices(m:Grid,key:string):Point[]{
 if(key.startsWith("hex:")){const [,x,y]=key.split(":").map(Number);return hexVertices(m,hexCenter(m,x,y));}
 const [x,y]=key.split(":").map(Number),g=gridMetrics({...m,gridMode:"square"}),left=g.offsetX+x*g.stepX,top=g.offsetY+y*g.stepY;
 return [{x:left,y:top},{x:left+g.stepX,y:top},{x:left+g.stepX,y:top+g.stepY},{x:left,y:top+g.stepY}];
}
