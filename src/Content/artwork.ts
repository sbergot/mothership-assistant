// Portable raster images only. No remote URLs, SVG, scripts or executable assets.
export const imageRoles=["artwork","portrait","token","background"] as const;
export type ImageRole=typeof imageRoles[number];
export const imageLimits:Record<ImageRole,{length:number;dimension:number}>={artwork:{length:120000,dimension:1024},portrait:{length:80000,dimension:768},token:{length:32000,dimension:256},background:{length:400000,dimension:3200}};
export const imageLabels:Record<ImageRole,string>={artwork:"Illustration",portrait:"Portrait",token:"Map token",background:"Map background"};
export type Images=Partial<Record<ImageRole,string>>;
export function inspectImage(value:unknown,role:ImageRole):{url:string;width:number;height:number}{
 const limit=imageLimits[role];
 if(typeof value!=="string"||value.length>limit.length)throw Error(imageLabels[role]+" exceeds its storage limit");
 const m=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
 if(!m||m[2].length%4!==0)throw Error("Expected embedded PNG, JPEG or WebP");
 let s:string;try{s=atob(m[2]);if(btoa(s)!==m[2])throw Error();}catch{throw Error("Invalid image encoding");}
 const b=Uint8Array.from(s,c=>c.charCodeAt(0)),v=new DataView(b.buffer),ascii=(i:number,n:number)=>s.slice(i,i+n);
 let w=0,h=0;
 if(m[1]==="png"&&b.length>=45&&ascii(0,8)==="\x89PNG\r\n\x1a\n"&&v.getUint32(8)===13&&ascii(12,4)==="IHDR"&&ascii(b.length-8,4)==="IEND"){
  w=v.getUint32(16);h=v.getUint32(20);
  let at=8,hasData=false;while(at+12<=b.length){const n=v.getUint32(at),tag=ascii(at+4,4);if(n>b.length-at-12||tag==="acTL"||tag==="fcTL"||tag==="fdAT")throw Error("Invalid or animated PNG");if(tag==="IDAT")hasData=true;at+=n+12;if(tag==="IEND")break;}if(at!==b.length||!hasData)throw Error("Incomplete PNG");
 }else if(m[1]==="jpeg"&&b.length>=12&&b[0]===255&&b[1]===216&&b[b.length-2]===255&&b[b.length-1]===217){
  for(let i=2;i+4<b.length;){if(b[i++]!==255)break;while(b[i]===255)i++;const marker=b[i++];if(marker===0xda||marker===0xd9||i+2>b.length)break;const n=v.getUint16(i);if(n<2||i+n>b.length)break;if([0xc0,0xc1,0xc2].includes(marker)&&n>=8){h=v.getUint16(i+3);w=v.getUint16(i+5);break;}i+=n;}
 }else if(m[1]==="webp"&&b.length>=26&&ascii(0,4)==="RIFF"&&ascii(8,4)==="WEBP"&&v.getUint32(4,true)===b.length-8){
  const kind=ascii(12,4),n=v.getUint32(16,true);
  if(n+20<=b.length){
   if(kind==="VP8X"&&n===10&&b.length>=30&&!(b[20]&2)){w=1+b[24]+256*b[25]+65536*b[26];h=1+b[27]+256*b[28]+65536*b[29];}
   else if(kind==="VP8L"&&n>=5&&b[20]===47){const bits=v.getUint32(21,true);w=(bits&16383)+1;h=((bits>>>14)&16383)+1;}
   else if(kind==="VP8 "&&n>=10&&b[23]===157&&b[24]===1&&b[25]===42){w=v.getUint16(26,true)&16383;h=v.getUint16(28,true)&16383;}
  }
 }
 if(!w||!h||w>limit.dimension||h>limit.dimension)throw Error("Invalid image or dimensions exceed "+limit.dimension+" px");
 return {url:value,width:w,height:h};
}
export function parseImages(value:unknown,kind:string):Images{
 if(!value||typeof value!=="object"||Array.isArray(value))throw Error("Invalid artwork fields");
 const out:Images={};for(const [key,url] of Object.entries(value)){if(!imageRoles.includes(key as ImageRole))throw Error("Unknown artwork role: "+key);if(!imageRolesFor(kind).includes(key as ImageRole))throw Error("Artwork role not supported for this entry type");const r=key as ImageRole;out[r]=inspectImage(url,r).url;}
 return out;
}
export function imageRolesFor(kind:string):ImageRole[]{return kind==="map"?["artwork","background"]:kind==="asset"||kind==="npc"||kind==="creature"?["artwork","portrait","token"]:["artwork","token"];}

export function safeIllustration(value:unknown):boolean{try{inspectImage(value,"artwork");return true;}catch{return false;}}
