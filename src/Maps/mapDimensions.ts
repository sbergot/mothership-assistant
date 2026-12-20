/** Virtual canvas dimensions are independent of raster import limits. */
export const MAX_GRID_CELLS=96;
export const MAX_CANVAS_SIZE=9600;
export const MAX_RASTER_SIZE=3200;
export const DEFAULT_CELL_PIXELS=100;
export const mapSizes=[
 {value:"12x8",label:"12 × 8",cols:12,rows:8},
 {value:"24x16",label:"24 × 16",cols:24,rows:16},
 {value:"48x32",label:"48 × 32",cols:48,rows:32},
 {value:"64x48",label:"64 × 48",cols:64,rows:48},
 {value:"96x96",label:"96 × 96",cols:96,rows:96},
] as const;
export function blankDimensions(cols:number,rows:number){
 const bound=(n:number)=>Math.max(2,Math.min(MAX_GRID_CELLS,Math.floor(Number.isFinite(n)?n:12)));
 cols=bound(cols);rows=bound(rows);
 return {cols,rows,width:cols*DEFAULT_CELL_PIXELS,height:rows*DEFAULT_CELL_PIXELS};
}
export function presetDimensions(value:string){
 const p=mapSizes.find(p=>p.value===value)??mapSizes[0];
 return blankDimensions(p.cols,p.rows);
}
/** Keep technical linework reasonable once grids exceed the old 40-cell ceiling. */
export function geometryDetailScale(map:{cols:number;rows:number;calibration?:{stepX:number;stepY:number}|null}){
 const count=Math.max(map.cols,map.rows,map.calibration?1/map.calibration.stepX:0,map.calibration?1/map.calibration.stepY:0);
 return Math.min(1,40/count);
}
