import type {JournalIcon as Icon} from "./journalState";
export function JournalGlyph({icon,size=20}:{icon:Icon;size?:number}){
 const paths:Record<Icon,string>={note:"M5 3h10l4 4v14H5zM15 3v5h4M8 12h8M8 16h6",log:"M5 3h15v18H5zM8 3v18M2 7h5M2 12h5M2 17h5M12 8h5M12 12h5",clue:"M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14M15 15l6 6M8 8h4",handout:"M4 3h16v18H4zM7 7h10M7 11h10M7 15h7",task:"M5 4h14v17H5zM9 3h6v4H9zM8 10l2 2 4-4M8 16h8",person:"M12 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8M4 21c0-5 3-8 8-8s8 3 8 8z",location:"M12 22S4 14 4 10a8 8 0 1 1 16 0c0 4-8 12-8 12zM12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6",medical:"M8 3h8v5h5v8h-5v5H8v-5H3V8h5z",danger:"M12 3l10 18H2zM12 9v5M12 17v1",terminal:"M3 4h18v16H3zM6 9l4 3-4 3M12 15h6",star:"M12 2l3 7 7 .5-5.5 5 1.8 7L12 17l-6.3 4.5 1.8-7L2 9.5 9 9z"};
 return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[icon]}/></svg>;
}
