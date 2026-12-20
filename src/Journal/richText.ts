import {refKey,type Reference} from "./knowledge";
export const escapeHtml=(s:string)=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
export function safeImage(v:string){return v.length<=190000&&/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(v);}
export function safeUrl(v:string){return /^https?:\/\/[^\s<>"']+$/i.test(v)&&v.length<2048;}
function inline(s:string,refs:Reference[],editing:boolean):string{
 const labels=new Map(refs.map(r=>[refKey(r),r.label]));
 const re=/(\[\[(?:note|map|mission|world|session|character|npc|monster):[^\]\n]{1,160}\]\]|!\[[^\]\n]*\]\(data:image\/[^)\n]+\)|\[[^\]\n]+\]\(https?:\/\/[^)\n]+\)|\*\*[^*\n]+\*\*|~~[^~\n]+~~|__[^_\n]+__|_[^_\n]+_|\x60[^\x60\n]+\x60)/g;
 return s.split(re).map(x=>{
  if(x.startsWith("[[")&&x.endsWith("]]")){const key=x.slice(2,-2),label=labels.get(key);return label?'<span class="jn-reference" data-ref="'+escapeHtml(key)+'" role="link" tabindex="0" contenteditable="false">'+escapeHtml(label)+'</span>':editing?'<span class="jn-reference" data-ref="'+escapeHtml(key)+'" contenteditable="false">Unavailable reference</span>':"Unavailable reference";}
  const image=/^!\[([^\]]*)\]\((.+)\)$/.exec(x);if(image&&safeImage(image[2]))return '<img src="'+image[2]+'" alt="'+escapeHtml(image[1])+'">';
  const link=/^\[([^\]]+)\]\((.+)\)$/.exec(x);if(link&&safeUrl(link[2]))return '<a href="'+escapeHtml(link[2])+'" target="_blank" rel="noopener noreferrer">'+escapeHtml(link[1])+'</a>';
  for(const [mark,tag] of [["**","strong"],["~~","s"],["__","u"],["_","em"],["`","code"]])if(x.startsWith(mark)&&x.endsWith(mark)&&x.length>mark.length*2)return '<'+tag+'>'+escapeHtml(x.slice(mark.length,-mark.length))+'</'+tag+'>';
  return escapeHtml(x);
 }).join("");
}
export function richHtml(body:string,refs:Reference[]=[],editing=false):string{
 const lines=body.split("\n"),out:string[]=[];
 for(let i=0;i<lines.length;i++){const l=lines[i],h=/^(#{1,3})\s+(.*)$/.exec(l),task=/^\s*[-*] \[([ xX])\]\s(.*)$/.exec(l),list=/^\s*([-*]|\d+\.)\s+(.*)$/.exec(l);
  if(h){const tag="h"+h[1].length;out.push('<'+tag+' id="jn-heading-'+i+'">'+inline(h[2],refs,editing)+'</'+tag+'>');}
  else if(task)out.push('<div class="jn-task" data-task="'+i+'" data-checked="'+(task[1]!==" ")+'"><span contenteditable="false" class="jn-check" role="checkbox" aria-checked="'+(task[1]!==" ")+'" tabindex="0">'+(task[1]!==" "?"☑":"☐")+'</span> '+inline(task[2],refs,editing)+'</div>');
  else if(list){const tag=/\d/.test(list[1])?"ol":"ul",items=[list[2]];while(i+1<lines.length){const n=/^\s*([-*]|\d+\.)\s+(.*)$/.exec(lines[i+1]);if(!n||/^\s*[-*] \[[ xX]\]/.test(lines[i+1])||(/\d/.test(n[1])?"ol":"ul")!==tag)break;items.push(n[2]);i++;}out.push('<'+tag+'>'+items.map(x=>'<li>'+inline(x,refs,editing)+'</li>').join("")+'</'+tag+'>');}
  else if(l.startsWith("|")&&i+1<lines.length&&/^\|[\s:|-]+\|$/.test(lines[i+1])){const cells=(s:string)=>s.slice(1,-1).split("|").map(x=>x.trim());const head=cells(l);i++;const rows:string[][]=[];while(i+1<lines.length&&lines[i+1].startsWith("|")&&lines[i+1].endsWith("|"))rows.push(cells(lines[++i]));out.push("<table><thead><tr>"+head.map(c=>"<th>"+inline(c,refs,editing)+"</th>").join("")+"</tr></thead><tbody>"+rows.map(row=>"<tr>"+row.map(c=>"<td>"+inline(c,refs,editing)+"</td>").join("")+"</tr>").join("")+"</tbody></table>");}
  else if(/^>\s?/.test(l))out.push("<blockquote>"+inline(l.replace(/^>\s?/,""),refs,editing)+"</blockquote>");
  else if(/^---+$/.test(l))out.push("<hr>");
  else out.push("<p>"+(l?inline(l,refs,editing):"<br>")+"</p>");
 }return out.join("");
}
export function domToMarkdown(root:HTMLElement):string{
 function children(el:Node){return Array.from(el.childNodes).map(convert).join("");}
 function convert(n:Node):string{
 if(n.nodeType===3)return n.textContent??"";if(!(n instanceof HTMLElement))return "";const tag=n.tagName.toLowerCase(),ref=n.dataset.ref;
 if(ref&&/^(note|map|mission|world|session|character|npc|monster):[^\]\n]{1,160}$/.test(ref))return "[["+ref+"]]";
 if(n.classList.contains("jn-check"))return "";
 if(n.classList.contains("jn-task"))return "- ["+(n.dataset.checked==="true"?"x":" ")+"] "+children(n).trimStart()+"\n";
 if(tag==="img"){const src=n.getAttribute("src")??"";return safeImage(src)?"!["+(n.getAttribute("alt")??"Image").replace(/[\]<>\n]/g,"")+"]("+src+")":"";}
 if(tag==="table"){const rows=Array.from(n.querySelectorAll("tr")).map(r=>Array.from(r.querySelectorAll("th,td")).map(c=>children(c).replace(/\n/g," ").replace(/\|/g,"/")));return rows.length?"| "+rows[0].join(" | ")+" |\n| "+rows[0].map(()=> "---").join(" | ")+" |\n"+rows.slice(1).map(r=>"| "+r.join(" | ")+" |\n").join(""):"";}
 const s=children(n);
 if(tag==="strong"||tag==="b")return "**"+s+"**";if(tag==="i"||tag==="em")return "_"+s+"_";if(tag==="u")return "__"+s+"__";if(tag==="s"||tag==="strike")return "~~"+s+"~~";if(tag==="code")return "`"+s+"`";
 if(tag==="a"){const url=n.getAttribute("href")??"";return safeUrl(url)?"["+s+"]("+url+")":s;}
 if(/^h[1-6]$/.test(tag))return "#".repeat(Math.min(3,Number(tag[1])))+" "+s.trim()+"\n";
 if(tag==="ul"||tag==="ol")return Array.from(n.children).map((li,i)=>(tag==="ol"?i+1+". ":"- ")+children(li).trim()+"\n").join("");
 if(tag==="blockquote")return "> "+s.trim()+"\n";if(tag==="hr")return "---\n";if(tag==="br")return "\n";
 if(tag==="p"||tag==="div")return s.replace(/\n$/,"")+"\n";
 if(n.style.fontWeight==="bold"||Number(n.style.fontWeight)>=600)return "**"+s+"**";if(n.style.fontStyle==="italic")return "_"+s+"_";
 return s;
 }return children(root).replace(/\n$/,"");
}
