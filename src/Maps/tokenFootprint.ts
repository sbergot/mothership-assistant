import {gridMetrics,snapGrid} from "./gridState";
import type {MapRecord,Point} from "./mapState";
import type {TokenStyle} from "./studioState";
type Grid=Pick<MapRecord,"cols"|"rows"|"gridMode"|"calibration"|"snap">;
export function tokenFootprint(map:Grid,style:TokenStyle){const g=gridMetrics(map);return {width:g.stepX*style.widthCells,height:g.stepY*style.heightCells*(map.gridMode==="hex"?4/3:1)};}
export function tokenPixels(map:Grid,style:TokenStyle,w:number,h:number){const f=tokenFootprint(map,style);return {width:f.width*w,height:f.height*h};}
export function snapTokenPoint(map:Grid,p:Point,style:TokenStyle):Point{
 if(!map.snap||map.gridMode!=="square")return snapGrid(map,p);
 const g=gridMetrics(map);
 const axis=(v:number,step:number,offset:number,cells:number)=>{const phase=offset+(Number.isInteger(cells)&&cells%2===0?0:step/2);return Math.max(0,Math.min(1,phase+Math.round((v-phase)/step)*step));};
 return {x:axis(p.x,g.stepX,g.offsetX,style.widthCells),y:axis(p.y,g.stepY,g.offsetY,style.heightCells)};
}
