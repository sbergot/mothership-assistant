import {describe,it,expect} from "vitest";
import {newMap,normalizeMaps,projectMaps,parsePublicMaps} from "./mapState";
import {makeProp,propImageBytes,drawingBytes} from "./propState";
import {defaultImageSettings,imageLayout,squareCrop} from "./imageAdjustments";
import {copyObjects,transformObjects} from "./studioEditing";
const asset={name:"Terminal",token:"data:image/png;base64,AAAA"};
describe("image-backed map props",()=>{
 it("uses the furniture layer and defaults to private, preserves old geometry",()=>{
  const m=newMap("Deck");const prop=makeProp(m,{x:.5,y:.5},asset,2,1,90)!;
  expect(prop).toMatchObject({layer:"objects",kind:"stamp",image:asset.token,shared:false,facing:90});
  expect(normalizeMaps([{...m,elements:[prop]}])[0].elements[0]).toEqual(prop);
  expect(copyObjects([prop])[0].image).toBe(asset.token);
  expect(transformObjects([prop],1,90)[0].image).toBe(asset.token);
  expect(propImageBytes([prop])).toBe(asset.token.length);
  expect(drawingBytes([prop])).not.toBe(JSON.stringify([prop]).length);
 });
 it("rejects locked layers, off-map footprints and external artwork",()=>{
  const m=newMap("Deck");expect(makeProp(m,{x:0,y:0},asset,4,4,0)).toBeNull();
  expect(makeProp({...m,layers:{...m.layers,objects:{...m.layers.objects,locked:true}}},{x:.5,y:.5},asset,1,1,0)).toBeNull();
  expect(makeProp(m,{x:.5,y:.5},{...asset,token:"https://example.com/a.png"},1,1,0)).toBeNull();
 });
 it("does not disclose private, hidden-layer or fogged prop artwork",async()=>{
  const m={...newMap("Deck"),shared:true};const prop=makeProp(m,{x:.5,y:.5},asset,1,1,0)!;
  const wire=async(v:typeof m)=>JSON.stringify(await projectMaps([v]));
  expect(await wire({...m,elements:[prop]})).not.toContain(asset.token);
  const shared={...prop,shared:true};
  expect(await wire({...m,elements:[shared],fog:true,revealed:[]})).not.toContain(asset.token);
  expect(await wire({...m,elements:[shared],layers:{...m.layers,objects:{...m.layers.objects,visible:false}}})).not.toContain(asset.token);
  const visible=await projectMaps([{...m,elements:[shared]}]);expect(parsePublicMaps(visible)[0].elements[0].image).toBe(asset.token);
 });
 it("strips malicious or misplaced image fields at normalization",()=>{
  const m=newMap("Deck"),prop=makeProp(m,{x:.5,y:.5},asset,1,1,0)!;
  expect(normalizeMaps([{...m,elements:[{...prop,image:"data:image/svg+xml;base64,AAAA"}]}])[0].elements[0].image).toBeUndefined();
  expect(normalizeMaps([{...m,elements:[{...prop,layer:"notes"}]}])[0].elements[0].image).toBeUndefined();
 });
});
describe("image adjustment geometry",()=>{
 it("center crops without stretching and keeps output bounded",()=>{
  const s={...defaultImageSettings(256),...squareCrop(800,400)};
  expect(imageLayout(800,400,s)).toMatchObject({x:200,y:0,sw:400,sh:400,width:256,height:256});
 });
 it("rotates the entire cropped image and does not upscale",()=>{
  expect(imageLayout(120,60,{...defaultImageSettings(512),rotation:90})).toMatchObject({width:60,height:120});
  const l=imageLayout(100,100,{...defaultImageSettings(),left:90,right:90});expect(l.sw).toBeGreaterThan(0);
 });
});
