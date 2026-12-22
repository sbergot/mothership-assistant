import {inspectImage} from "./artwork";
import {newMap} from "Maps/mapState";
import {blankDimensions} from "Maps/mapDimensions";
import {newElement} from "Maps/studioState";
import {newMission,updateCampaign} from "Campaign/campaignState";
import {uuidv4} from "Services/storageServices";
import type {Game} from "Rules/types";
import type {PublicEntry} from "./pack";
/** Copies content into editable campaign records. Nothing is published automatically. */
export function addToCampaign(game:Game,x:PublicEntry):Game{
 const e=x.entry,contentSource={packId:x.packId,version:x.version,entryId:e.id};
 const base={id:uuidv4(),name:e.name,description:e.description,visibleToAll:false,excluded:false,contentSource};
 if(e.kind==="npc"||e.kind==="creature"){
  const npc={...base,...(e.images?.portrait?{thumbnailPath:e.images.portrait}:{}),combat:e.combat,instinct:e.instinct,wounds:0,maxWounds:e.wounds};
  if(e.kind==="npc")return {...game,npcs:[...game.npcs,npc]};
  return {...game,monsters:[...game.monsters,{...npc,health:e.health,maxHealth:e.health,attacks:[{id:uuidv4(),name:"Attack",description:"",critical:{woundType:e.critical==="Gunshot"?"gunshot":e.critical==="Bleeding"?"bleeding":e.critical==="Gore"?"gore":e.critical==="Fire/Explosives"?"fire":"blunt",rollMode:"normal"},damage:{damageType:e.damageType,amount:e.damageDice,rollMode:e.damageMode,antiArmor:e.antiArmor}}]}]};
 }
 if(e.kind==="adventure")return updateCampaign(game,c=>({...c,missions:[...c.missions,{...newMission(e.name),briefing:e.description}]}));
 if(e.kind==="map")return updateCampaign(game,c=>({...c,maps:[...c.maps,{...newMap(e.name),...blankDimensions(e.cols,e.rows),...(e.images?.background?(()=>{const {width,height}=inspectImage(e.images.background,"background");return {width,height};})():{}),notes:e.description,image:e.images?.background??"",fog:!!e.images?.background,shared:false,elements:(e.rooms.length?e.rooms.flatMap(r=>[
     newElement("room",[{x:r.x/e.cols,y:r.y/e.rows},{x:(r.x+r.width)/e.cols,y:(r.y+r.height)/e.rows}]),
     newElement("text",[{x:(r.x+r.width/2)/e.cols,y:(r.y+r.height/2)/e.rows}],"notes","#ffffff",5,r.name)
   ]):e.images?.background?[]:[newElement("room",[{x:.1,y:.1},{x:.9,y:.9}])]).map(a=>({...a,shared:false}))}]}));
 return game;
}
