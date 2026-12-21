import type {Character} from "Rules/types";
const protectedKeys=new Set(["id","personalNotes","__proto__","constructor","prototype"]);
export function characterDelta(before:Character,after:Character):Partial<Character>{
 const result:Record<string,unknown>={};
 for(const [key,value] of Object.entries(after))if(!protectedKeys.has(key)&&JSON.stringify(value)!==JSON.stringify((before as unknown as Record<string,unknown>)[key]))result[key]=value??null;
 return result as Partial<Character>;
}
/** Accept only known sheet fields and appropriate primitive/array types. No private notes or identity mutation. */
export function applyCharacterDelta(current:Character,changes:unknown):Character{
 if(!changes||typeof changes!=="object"||Array.isArray(changes))return current;
 const next={...current} as unknown as Record<string,unknown>;
 const base=current as unknown as Record<string,unknown>;
 for(const [key,value] of Object.entries(changes)){
  if(protectedKeys.has(key)||(!Object.prototype.hasOwnProperty.call(base,key)&&key!=="thumbnailPath"))continue;
  const previous=base[key];
  if(key==="characterClass"&&!["marine","teamster","android","scientist"].includes(String(value)))continue;
  if(key==="thumbnailPath"){if(value===null||typeof value==="string")next[key]=value??undefined;continue;}
  if(Array.isArray(previous)){if(Array.isArray(value))next[key]=value;}
  else if(previous===null||key==="skillInProgress"){if(value===null||typeof value==="string")next[key]=value;}
  else if(typeof previous===typeof value&&(typeof value!=="number"||Number.isFinite(value)))next[key]=value;
 }
 return next as unknown as Character;
}
export function validSessionCharacter(value:unknown):value is Character {
 if(!value||typeof value!=="object")return false;
 const c=value as Character;
 return typeof c.id==="string"&&c.id.length>0&&c.id.length<=256&&typeof c.name==="string"&&c.name.length<=512&&["marine","teamster","android","scientist"].includes(c.characterClass)&&Number.isFinite(c.health)&&Number.isFinite(c.maxHealth)&&["contractors","skills","equipment","weapons","armor","items","conditions","woundEffects"].every(k=>Array.isArray((c as unknown as Record<string,unknown>)[k]));
}

/** Echo canonical fields, including no-op updates, without disclosing protected data. */
export function applyCharacterDeltaEcho(before:Character,after:Character,requested:unknown):Partial<Character>{
 if(!requested||typeof requested!=="object"||Array.isArray(requested))return {};
 const result:Record<string,unknown>={};
 const current=after as unknown as Record<string,unknown>;
 for(const key of Object.keys(requested))if(!protectedKeys.has(key)&&(Object.prototype.hasOwnProperty.call(before,key)||key==="thumbnailPath"))result[key]=current[key]??null;
 return result as Partial<Character>;
}
