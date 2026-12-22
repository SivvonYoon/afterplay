import {checkLogin,playerNumber} from './index.mjs';
import {aliases,inventoryNames,pickSkills,skillId} from './skills.mjs';
import {cleanText,supportedText} from './hangul.mjs';

// Only these labels and known skills can leave the inference step. No free-form
// bio, topic, repository name, description or contact detail is rendered.
const interests=[
  ['Robotics',['robotics','robot vision','ros','ros2','slam','autonomous driving','robotics software','로봇','자율주행']],
  ['Computer Vision',['computer vision','opencv','image processing','object detection','컴퓨터 비전']],
  ['Machine Learning',['machine learning','deep learning','neural networks','ai','ml','pytorch','tensorflow','sklearn','keras','huggingface','llm','nlp','인공지능','딥러닝','머신러닝']],
  ['Data Science',['data science','analytics','data visualization','pandas','numpy','jupyter','matplotlib','kaggle','데이터 분석']],
  ['Game Development',['games','game dev','gamedev','game development','game engine','unity','godot','unreal','bevy','gdscript','게임']],
  ['Graphics & Animation',['graphics','rendering','animation','blender','threejs','opengl','webgl','shaders','그래픽']],
  ['Web Development',['web development','webdev','frontend','front end','react','nextjs','vue','svelte','angular','tailwind','css','html','프론트엔드','웹 개발']],
  ['Backend & APIs',['backend','back end','rest api','graphql','nodejs','django','express','fastapi','flask','rails','spring','laravel','nestjs','백엔드']],
  ['Mobile Apps',['mobile','ios','android','swift','flutter','reactnative','모바일','안드로이드']],
  ['Cloud & DevOps',['cloud','devops','containers','kubernetes','ansible','terraform','docker','aws','azure','gcp','클라우드']],
  ['Systems Programming',['systems programming','compilers','compiler','operating system','kernel','systems','시스템 프로그래밍']],
  ['Hardware & IoT',['embedded','iot','arduino','raspberrypi','fpga','verilog','임베디드']],
  ['Databases',['database','databases','sql','postgresql','mysql','mongodb','redis','sqlite','데이터베이스']],
  ['Design',['design','ux','ui design','figma','illustrator','디자인']],
  ['Audio & Music',['music','audio','synthesis','ableton','음악']],
  ['Security',['security','cybersecurity','보안']],
  ['Tooling',['developer tools','cli','tooling','automation','자동화']],
  ['Open Source',['open source','opensource','오픈소스']],
  ['Research',['research','researcher','연구']],
  ['Education',['education','teaching','tutorials','교육']]
];
const ambiguous=new Set('apple atom astro bun crystal eclipse electron emotion express forth git github gmail go gulp idea instagram less linkedin lit mint next notion obsidian processing rocket rust shell sketchup slack solid spring swift twitter unity v vim windows yarn'.split(' '));
const escape=re=>re.replace(/[.*+?^$()|[\]\\]/g,'\\$&');
const terms=new Map();
for(const [id,name] of Object.entries(inventoryNames)) {
  for(const term of [id,name.toLowerCase()])
    if(term.length>=3&&!ambiguous.has(term)&&term!=='ros / ros 2')terms.set(term,id);
}
for(const [alias,id] of Object.entries(aliases))
  if(alias.length>=3&&!ambiguous.has(alias))terms.set(alias,id);
for(const word of ['c++','c#','f#','.net'])terms.set(word,skillId(word));
const pattern=label=>new RegExp('(?:^|[^a-z0-9+#])(?:'+label.split(/[- ]/).map(escape).join('[- ]')+')(?=$|[^a-z0-9+#])','iu');
const words=[...terms].map(([label,id])=>[pattern(label),id]);
const labels=interests.map(([label,hints])=>[label,hints.map(pattern)]);
const order=map=>[...map].sort(([a,x],[b,y])=>y-x||a.localeCompare(b,'en')).map(([id])=>id);
const add=(map,id,n)=>map.set(id,(map.get(id)??0)+n);

export function inferPublic(login,user,repos) {
  checkLogin(login);
  const owner=name=>name?.toLowerCase()===login.toLowerCase();
  if(!owner(user.login)||user.type==='Organization')throw Error('Expected a personal GitHub account');
  const tech=new Map(),focus=new Map(),seen=new Set(),descriptions=new Set();
  function note(input,weight,mode='words'){
    if(typeof input!=='string')return;
    let value=cleanText(input).slice(0,512).replace(/(?:https?:\/\/|www\.)\S+|\S+@\S+/gi,' ');
    if(mode==='words'||mode==='bio'){
      value=value.replace(/\b(?:(?:do not|don't|never|no longer|not)\s+(?:(?:use|using|learning|into|a|an)\s+)?|without\s+)[a-z0-9+#.-]+/gi,' ');
      value=value.replace(/\bgo\s+(?:to|back|ahead|for|out|home|away)\b/gi,' ');
    }
    if(mode==='words'){
      const key=value.toLowerCase();
      if(descriptions.has(key))return;
      descriptions.add(key);
    }
    const matches=new Set();
    if(mode!=='words'){
      const exact=skillId(value);
      if(exact)matches.add(exact);
    }
    if(mode!=='language')for(const [regex,id] of words)if(regex.test(value))matches.add(id);
    if(mode==='bio'||mode==='words'){
      for(const m of value.matchAll(/\b(?:written in|built with|using|learning|made with|powered by)\s+([a-z0-9+#.-]+)/gi)){
        const id=skillId(m[1]);
        if(id)matches.add(id);
      }
      if(mode==='bio')for(const token of value.split(/[,|;:/\s]+/)){
        const id=skillId(token);
        if(id&&token===inventoryNames[id]&&token.length>=2)matches.add(id);
      }
    }
    for(const id of matches)add(tech,id,weight);
    const evidence=[value.replace(/\bspring\b/gi,' '),...matches].join(' ');
    for(const [label,regexes] of labels)if(regexes.some(rx=>rx.test(evidence)))add(focus,label,weight);
  }
  note(user.bio,9,'bio');
  for(const repo of repos){
    if(!owner(repo.owner?.login)||repo.private!==false||repo.visibility!=='public'||
       repo.fork!==false||repo.archived||repo.disabled||repo.mirror_url||seen.has(repo.id))continue;
    seen.add(repo.id);
    note(repo.language,6,'language');
    if(Array.isArray(repo.topics))for(const topic of repo.topics.slice(0,20))note(topic,4,'topic');
    note(repo.description,1);
  }
  return {inventory:order(tech),focus:order(focus).slice(0,4)};
}

// Public calls never use the user's private statistics credential. Cache only
// the owner's public metadata so discovery and aggregation share one snapshot.
export function publicReader(login,{request=fetch,publicToken,sleep=ms=>new Promise(done=>setTimeout(done,ms))}={}){
  checkLogin(login);
  const metadata=new Map();
  return async(url,options={})=>{
    const u=new URL(url);
    if(u.origin!=='https://api.github.com'||u.username||u.password||options.method&&options.method!=='GET')
      throw Error('Expected GitHub public API');
    const headers=new Headers(options.headers);
    if(headers.has('Authorization'))throw Error('Unexpected private credential');
    if(publicToken)headers.set('Authorization','Bearer '+publicToken);
    async function load(){
      const send=()=>request(u.href,{...options,headers,redirect:'error',signal:AbortSignal.timeout(30000)});
      const result=await send();
      if(![403,429].includes(result.status)||!result.headers?.get)return result;
      const after=result.headers.get('retry-after');
      const reset=result.headers.get('x-ratelimit-remaining')==='0'&&result.headers.get('x-ratelimit-reset');
      const delay=after?Number(after)*1000:reset?Number(reset)*1000-Date.now()+1000:0;
      if(!(delay>0&&delay<=65000))return result;
      await result.body?.cancel();
      await sleep(delay);
      return send();
    }
    if(!['/users/'+login,'/users/'+login+'/repos'].includes(u.pathname))return load();
    if(!metadata.has(u.href))metadata.set(u.href,load().then(async res=>{
      if(!res.ok)throw Error('Public profile lookup failed');
      return res.json();
    }));
    const data=await metadata.get(u.href);
    return {ok:true,json:async()=>data};
  };
}

export async function personalize(config,request=fetch) {
  const {login}=config;
  checkLogin(login);
  const get=async path=>{
    const res=await request('https://api.github.com'+path,{redirect:'error',signal:AbortSignal.timeout(25000),
      headers:{Accept:'application/vnd.github+json','User-Agent':'afterplay-profile'}});
    if(!res.ok)throw Error('Public profile lookup failed');
    return res.json();
  };
  const user=await get('/users/'+login);
  if(user.login?.toLowerCase()!==login.toLowerCase()||user.type==='Organization')throw Error('Expected a personal GitHub account');
  const automatic=value=>value===undefined||value==='auto';
  const repos=[];
  if(automatic(config.inventory)||automatic(config.focus)) {
    if(!Number.isSafeInteger(user.public_repos)||user.public_repos<0)throw Error('Invalid repository count');
    for(let page=1;page<=Math.ceil(user.public_repos/100);page++){
      const rows=await get('/users/'+login+'/repos?type=owner&sort=full_name&per_page=100&page='+page);
      if(!Array.isArray(rows)||rows.some(r=>!Number.isSafeInteger(r.id)||r.private!==false||
        r.visibility!=='public'||r.owner?.login?.toLowerCase()!==login.toLowerCase()))throw Error('Invalid public repository list');
      repos.push(...rows);
    }
    if(repos.length!==user.public_repos||new Set(repos.map(r=>r.id)).size!==repos.length)throw Error('Repository list changed');
  }
  const detected=inferPublic(login,user,repos);
  const display=typeof user.name==='string'?cleanText(user.name.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,'')):'';
  const name=automatic(config.name)?(display&&supportedText(display)&&display.length<=80&&!display.includes('@')&&!/https?:|[<>]/i.test(display)?display:login):config.name;
  const focus=automatic(config.focus)?detected.focus:config.focus;
  const inventory=pickSkills(config,detected.inventory);
  const player=await playerNumber(config,request,user);
  return {...config,name,focus,inventory,player};
}

export function embed(login,repository,branch){
  const [owner,repo,extra]=repository.split('/');
  if(extra!==undefined||owner.toLowerCase()!==checkLogin(login).toLowerCase()||
     !repo||!/^[\w.-]+$/.test(repo)||!branch)throw Error('Invalid embed location');
  const ref=branch.split('/').map(encodeURIComponent).join('/');
  const base='https://raw.githubusercontent.com/'+owner+'/'+repo+'/'+ref+'/cards/';
  return '<picture>\n  <source media="(max-width: 620px)" srcset="'+base+'mobile.svg">\n'+
    '  <img alt="Pixel profile for '+login+'" src="'+base+'desktop.svg" width="100%">\n</picture>\n'+
    '<sub><a href="https://github.com/SivvonYoon/afterplay/blob/main/ARTWORK.md">afterplay · Art credits &amp; licenses</a></sub>';
}
