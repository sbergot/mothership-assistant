import {describe,it,expect} from "vitest";
import manifest from "../../examples/demo.illustrated/manifest.json";
import entries from "../../examples/demo.illustrated/content.json";
import {inspectImage} from "./artwork";
import {parsePack,encodePack,decodePack,publicCatalog,gear,activeEntries,parsePublicCatalog} from "./pack";
import {withIllustratedSchema} from "./studioState";
import {addToCampaign} from "./apply";
import {normalizeCampaign} from "Campaign/campaignState";
import {publicMapMetadata} from "Maps/mapState";
import type {Game} from "Rules/types";
const demo=()=>parsePack({manifest,entries});
describe("illustrated content",()=>{
 it("round-trips every embedded image without losing the original data",()=>{const p=demo();expect(decodePack(encodePack(p))).toEqual(p);});
 it("requires schema 2 and appropriate minimum version",()=>{const p=demo();expect(()=>parsePack({...p,manifest:{...p.manifest,schemaVersion:1}})).toThrow();expect(()=>parsePack({...p,manifest:{...p.manifest,minAppVersion:"0.6.1"}})).toThrow();expect(withIllustratedSchema({...p,manifest:{...p.manifest,schemaVersion:1}}).manifest.schemaVersion).toBe(2);});
 it("rejects remote, SVG, wrong magic and oversized encoded images",()=>{for(const x of ["https://example.com/image.png","data:image/svg+xml;base64,PHN2Zz4=","data:image/png;base64,AAAA","data:image/png;base64,"+"A".repeat(120004)])expect(()=>inspectImage(x,"artwork")).toThrow();});
 it("rejects role mismatch and prevents use of larger images in token slot",()=>{const p=demo();expect(()=>parsePack({...p,entries:[{...p.entries[0],images:{background:p.entries[2].images!.background}}]})).toThrow();expect(()=>inspectImage(p.entries[2].images!.background,"token")).toThrow();});
 it("projects only art of active public gear and preserves in owned gear",()=>{const p=demo(),pub=publicCatalog([p],[p.manifest.id]);expect(pub).toHaveLength(1);expect(pub[0].entry.images).toEqual({artwork:p.entries[0].images!.artwork});expect(parsePublicCatalog(pub)).toEqual(pub);expect(parsePublicCatalog([{...pub[0],entry:{...pub[0].entry,images:{token:p.entries[1].images!.token}}}])).toEqual([]);expect(gear(pub[0])?.artwork).toBe(p.entries[0].images!.artwork);expect(publicCatalog([p],[])).toEqual([]);});
 it("copies portrait and background without publishing any private map or NPC",()=>{const p=demo(),rows=activeEntries([p]);const base:Game={title:"QA",npcs:[],monsters:[],customEntries:[],messages:[],timers:[]};const g=addToCampaign(addToCampaign(base,rows[1]),rows[2]);expect(g.npcs[0].thumbnailPath).toBe(p.entries[1].images!.portrait);expect(g.npcs[0].visibleToAll).toBe(false);const maps=normalizeCampaign(g.campaign).maps;expect(maps[0].image).toBe(p.entries[2].images!.background);expect(maps[0].elements).toHaveLength(0);expect(publicMapMetadata(maps)).toEqual([]);expect(base.npcs).toEqual([]);});
});
