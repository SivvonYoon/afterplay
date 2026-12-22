import {readFileSync} from 'node:fs';
export const inventoryNames=Object.freeze(JSON.parse(readFileSync(new URL('./art/skills.json',import.meta.url),'utf8')));
const short={
  ros:'ROS/2',jetson:'Jetson',tensorflow:'TF',anaconda:'Conda',activitypub:'APub',
  aftereffects:'AE',airflow:'Airflow',androidstudio:'Android S',arch:'Arch',azuredevops:'AzDO',
  coffeescript:'Coffee',confluence:'Confl.',discordbots:'Bots',dynamodb:'Dynamo',
  elasticsearch:'Elastic',embeddedc:'Emb C',gamemaker:'GM',githubactions:'Actions',
  huggingface:'HF',idea:'IDEA',javascript:'JS',kubernetes:'K8s',mssql:'MSSQL',mui:'MUI',
  objectivec:'Obj-C',openstack:'OStack',planetscale:'PScale',playwright:'PW',postgresql:'Postgres',
  powershell:'pwsh',processing:'Proc.',prometheus:'Prom.',raspberrypi:'RPi',reactnative:'RN',
  robloxstudio:'Roblox',sklearn:'sklearn',spark:'Spark',sqlalchemy:'SQLA',stackoverflow:'SO',
  styledcomponents:'styled',tailwind:'Tailwind',typescript:'TS',unreal:'Unreal',visualstudio:'VS',
  webassembly:'WASM',github:'GitHub',wordpress:'WP',canvas:'Canvas'
};
export function skillCaption(id){return short[id]||inventoryNames[id]}

export const aliases=Object.freeze({
  js:'javascript',ts:'typescript',py:'python',cs:'csharp','c++':'cpp','c#':'csharp','f#':'fsharp',
  rb:'ruby',rs:'rust',golang:'go',sh:'shell',zsh:'bash',pwsh:'powershell',
  'objective-c':'objectivec','jupyter notebook':'jupyter',ipynb:'jupyter',scss:'sass',
  'node.js':'nodejs',node:'nodejs','react.js':'react',reactjs:'react',jsx:'react',tsx:'typescript',
  'react-native':'reactnative',vuejs:'vue','vue.js':'vue',nuxtjs:'nuxt','nuxt.js':'nuxt',
  next:'nextjs','next.js':'nextjs',nest:'nestjs','nest.js':'nestjs',expressjs:'express',
  'express.js':'express','three.js':'threejs','pixi.js':'pixijs',tailwindcss:'tailwind',
  solidjs:'solid',materialui:'mui',postgres:'postgresql',mongo:'mongodb',sqlite3:'sqlite',
  'asp.net':'dotnet','asp.net core':'dotnet','.net':'dotnet','dotnet core':'dotnet',
  k8s:'kubernetes',gcloud:'gcp','google cloud':'gcp','amazon web services':'aws',
  'github-actions':'githubactions','github actions':'githubactions','vs code':'vscode',
  scikitlearn:'sklearn','scikit-learn':'sklearn',tf:'tensorflow',torch:'pytorch',
  'hugging face':'huggingface',cv2:'opencv',ros2:'ros',ros1:'ros',roscpp:'ros',
  'raspberry pi':'raspberrypi','raspberry-pi':'raspberrypi',gdscript:'godot',
  unrealengine:'unreal','unreal engine':'unreal',ue5:'unreal',unity3d:'unity',
  wasm:'webassembly',html5:'html',css3:'css',md:'markdown',tex:'latex',
  'ruby on rails':'rails',rubyonrails:'rails',springboot:'spring','spring-boot':'spring',
  'vue-js':'vue',denojs:'deno',npmjs:'npm',androidstudio:'androidstudio','android studio':'androidstudio'
});
const key=s=>s.toLowerCase().replace(/[\s._-]/g,'');
const lookup=new Map();
for(const [id,name] of Object.entries(inventoryNames)){
  for(const word of [id,name])lookup.set(key(word),id);
}
for(const [alias,id] of Object.entries(aliases))lookup.set(key(alias),id);
export function skillId(text) {
  return typeof text==='string'?lookup.get(key(text.trim())):undefined;
}

export function pickSkills(config,detected) {
  const parse=(values,field)=>{
    if(!Array.isArray(values))throw Error('Skills must be an array or auto');
    return values.map((value,index)=>{
      const id=skillId(value);
      if(!id)throw Error('Unknown skill ID at '+field+'['+index+']. See SKILLS.md');
      return id;
    });
  };
  const limit=config.skillLimit??20;
  if(!Number.isInteger(limit)||limit<0||limit>40)throw Error('skillLimit must be 0 to 40');
  const exclude=new Set(parse(config.excludeSkills??[],'excludeSkills'));
  const manual=config.inventory??config.skills;
  const auto=manual===undefined||manual==='auto';
  const pins=parse(config.addSkills??[],'addSkills');
  const unique=values=>[...new Set(values)].filter(id=>!exclude.has(id));
  const selected=unique([...pins,...(auto?detected:parse(manual,'skills'))]);
  if(unique(pins).length>40||(!auto&&selected.length>40))throw Error('At most 40 skills fit on one card');
  return auto?selected.slice(0,Math.max(limit,unique(pins).length)):selected;
}
