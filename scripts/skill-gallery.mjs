import {writeFileSync, mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {canvas} from '../screen.mjs';
import {inventoryNames,skillCaption} from '../skills.mjs';

export const showcase=[
  'typescript','react','vue','nextjs','nodejs','go','rust','swift','flutter','kotlin',
  'python','pandas','pytorch','huggingface','opencv','docker','kubernetes','aws','postgresql','redis',
  'csharp','unity','unreal','godot','blender','figma','ros','arduino','git','vscode'
];

export function sheet(ids) {
  const w=410,h=Math.ceil(ids.length/10)*47+10;
  const {box,icon,text,svg}=canvas(w,h);
  box(0,0,w,h,'#101321',5);
  ids.forEach((id,i)=>{
    const x=9+40*(i%10),y=7+47*Math.floor(i/10);
    box(x,y,32,32,'#343b5b',2);
    box(x+1,y+1,30,29,'#23283e',2);
    box(x+3,y+1,26,1,'#3c4463');
    icon(id,x+5,y+5);
    text(skillCaption(id),x+16,y+35,'#d8dcf4',1,0,'center');
  });
  return svg('afterplay · Skills',ids.map(id=>inventoryNames[id]).join(', '));
}

export function catalog(){
  const ids=Object.keys(inventoryNames).sort(),files=new Map();
  files.set('art/skills/preview.svg',sheet(showcase));
  let doc='# '+ids.length+' 기술 아이콘 · Skill icons\n\n'+
    '[한국어 설정](README.md#한국어) · [English setup](README.md#english) · [Credits](ARTWORK.md)\n\n'+
    '이름이나 ID로 검색하고 [profile.json](profile.json)의 내 계정 아래에 원하는 ID를 넣으세요. 자동 선택에 더하려면 `"addSkills": ["rust", "godot"]`, 제외하려면 `"excludeSkills": ["css"]`, 직접 순서를 정하려면 `"skills": ["godot", "rust"]`를 사용하세요. 한 카드에 최대 40개까지 표시합니다.\n\n'+
    'Search for a name or ID. Under your login in [profile.json](profile.json), use `"addSkills": ["rust", "godot"]` to pin skills ahead of suggestions, `"excludeSkills": ["css"]` to hide them, or `"skills": ["godot", "rust"]` to pick the exact order. The card holds up to 40 icons.\n';
  for(let offset=0;offset<ids.length;offset+=50){
    const page=ids.slice(offset,offset+50),file='art/skills/page-'+(offset/50+1)+'.svg';
    files.set(file,sheet(page));
    const range=page[0]+' – '+page.at(-1);
    doc+='\n## '+range+'\n\n![Inventory · '+range+'](./'+file+')\n\n';
    doc+='| 기술 · Skill | ID | 기술 · Skill | ID |\n| --- | --- | --- | --- |\n';
    const entry=id=>id?inventoryNames[id]+' | `'+id+'`':' | ';
    for(let i=0;i<page.length;i+=2)doc+='| '+entry(page[i])+' | '+entry(page[i+1])+' |\n';
  }
  files.set('SKILLS.md',doc);
  return files;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  mkdirSync(new URL('../art/skills/',import.meta.url),{recursive:true});
  for(const [path,s] of catalog())writeFileSync(new URL('../'+path,import.meta.url),s);
}
