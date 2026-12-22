export type ImageSettings={left:number;right:number;top:number;bottom:number;rotation:number;flipX:boolean;flipY:boolean;brightness:number;contrast:number;saturation:number;maxSize:number};
export const defaultImageSettings=(maxSize=512):ImageSettings=>({left:0,right:0,top:0,bottom:0,rotation:0,flipX:false,flipY:false,brightness:100,contrast:100,saturation:100,maxSize});
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,Number.isFinite(n)?n:min));
export function imageLayout(w:number,h:number,s:ImageSettings,limit=s.maxSize){
 const left=clamp(s.left,0,95),right=clamp(s.right,0,95-left),top=clamp(s.top,0,95),bottom=clamp(s.bottom,0,95-top);
 const x=w*left/100,y=h*top/100,sw=w*(100-left-right)/100,sh=h*(100-top-bottom)/100;
 const rad=s.rotation*Math.PI/180,c=Math.abs(Math.cos(rad)),sn=Math.abs(Math.sin(rad));
 const rw=sw*c+sh*sn,rh=sw*sn+sh*c,scale=Math.min(1,limit/Math.max(rw,rh));
 return {x,y,sw,sh,rad,scale,width:Math.max(1,Math.round(rw*scale)),height:Math.max(1,Math.round(rh*scale))};
}
export function squareCrop(w:number,h:number){const dx=w>h?50*(1-h/w):0,dy=h>w?50*(1-w/h):0;return {left:dx,right:dx,top:dy,bottom:dy};}
export function drawAdjustedImage(canvas:HTMLCanvasElement,img:HTMLImageElement,s:ImageSettings,limit=s.maxSize){
 const l=imageLayout(img.naturalWidth,img.naturalHeight,s,limit);canvas.width=l.width;canvas.height=l.height;
 const ctx=canvas.getContext("2d");if(!ctx)throw Error("Image processing unavailable.");
 ctx.translate(l.width/2,l.height/2);ctx.rotate(l.rad);ctx.scale(s.flipX?-1:1,s.flipY?-1:1);
 ctx.filter=`brightness(${s.brightness}%) contrast(${s.contrast}%) saturate(${s.saturation}%)`;
 const dw=l.sw*l.scale,dh=l.sh*l.scale;
 ctx.drawImage(img,l.x,l.y,l.sw,l.sh,-dw/2,-dh/2,dw,dh);
}
