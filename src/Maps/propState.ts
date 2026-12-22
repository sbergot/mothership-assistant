import type {MapRecord,Point} from "./mapState";
import {editable,newElement,normalizeTokenStyle,raster,type MapElement} from "./studioState";
import {snapTokenPoint,tokenFootprint} from "./tokenFootprint";
export const PROP_IMAGE_BUDGET=750000;
export function propImageBytes(elements:MapElement[]){return elements.reduce((n,e)=>n+(e.image?.length||0),0);}
export function drawingBytes(elements:MapElement[]){return JSON.stringify(elements.map(({image,...e})=>e)).length;}
export function makeProp(map:MapRecord,p:Point,asset:{name:string;token:string},widthCells:number,heightCells:number,rotation:number):MapElement|null{
 if(!editable(map.layers,"objects")||!raster(asset.token,32000))return null;
 const style=normalizeTokenStyle({widthCells,heightCells,rotation}),at=snapTokenPoint(map,p,style),f=tokenFootprint(map,style);
 const a={x:at.x-f.width/2,y:at.y-f.height/2},b={x:at.x+f.width/2,y:at.y+f.height/2};
 if(a.x<-.000001||a.y<-.000001||b.x>1.000001||b.y>1.000001)return null;
 return {...newElement("stamp",[a,b],"objects","#9ca8aa",1),name:asset.name.slice(0,100),image:asset.token,facing:style.rotation,shared:false};
}
