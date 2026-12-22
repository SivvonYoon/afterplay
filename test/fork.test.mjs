import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {settingsFor,ownerLogin,renderCard} from '../index.mjs';
import {personalize,inferPublic,publicReader,embed} from '../personalize.mjs';
import {skillId,pickSkills,inventoryNames,aliases,skillCaption} from '../skills.mjs';
import {hangulGlyph} from '../hangul.mjs';
import {catalog} from '../scripts/skill-gallery.mjs';
import {accountKey,sourceId} from '../players.mjs';
import {collectStats} from '../aggregate.mjs';
import {collectActivity} from '../activity.mjs';

const login='maple-test',owner={login};
const account={login,id:1087,name:'김나래 Narae Kim',bio:'Robotics, ROS2 & computer vision',
  type:'User',public_repos:2,followers:6,created_at:'2023-05-12T00:00:00Z'};
const repo={owner,private:false,visibility:'public',fork:false,stargazers_count:12,id:5,
  name:'not-displayed',topics:['opencv','ros2','robotics'],language:'Python'};
const inherited={profiles:{author:{login:'other',name:'Inherited Name',focus:['Inherited interests'],
  skills:['jetson'],hearts:0,player:'99',theme:'planet'}}};
const fork={GITHUB_ACTIONS:'true',GITHUB_REPOSITORY_OWNER:login,GITHUB_REPOSITORY:login+'/my-cards',
  GITHUB_ACTOR:'another-actor',AFTERPLAY_LOGIN:'author'};

test('owner is bound to the fork. A collaborator or a second-generation fork cannot inherit the previous owner',()=>{
  assert.equal(ownerLogin(fork),login);
  assert.throws(()=>ownerLogin({...fork,GITHUB_REPOSITORY:'author/upstream'}),/disagree/);
  assert.throws(()=>ownerLogin({...fork,GITHUB_REPOSITORY_OWNER:undefined}));
  for(const url of ['https://github.com/maple-test/tool.git','git@github.com:maple-test/project.git','ssh://git@github.com/maple-test/afterplay'])
    assert.equal(ownerLogin({},()=>url),login);
  assert.throws(()=>ownerLogin({},()=>'https://example.org/author/afterplay'));
  assert.equal(ownerLogin({AFTERPLAY_LOGIN:login}),login);
  for(const config of [inherited,{login:'author',name:'Old'}, {profiles:{[login]:{login:'wrong'}}}]){
    const options=settingsFor(config,login);
    assert.equal(options.login,login);assert.equal(options.player,'sequence');
    assert.equal(options.inventory,undefined);assert.equal(options.name,undefined);
    assert.equal(options.focus,undefined);assert.equal(options.theme,'palace');assert.equal(options.hearts,2.5);
  }
  const html=embed(login,fork.GITHUB_REPOSITORY,'release/v1');
  assert.ok(html.includes('maple-test/my-cards/release/v1/cards/mobile.svg'));
  assert.ok(html.includes('maple-test/my-cards/release/v1/cards/desktop.svg'));
  assert.throws(()=>embed(login,'author/my-cards','main'));
});

function fixture({user=account,repos=[repo,{...repo,id:6,fork:true,topics:['aws'],language:'Lua'}]}={}){
  const urls=[];
  const request=async (url,options)=>{
    assert.equal(options.redirect,'error');
    assert.equal(options.headers.get('Authorization'),null);
    const u=new URL(url),q=u.searchParams.get('q');
    assert.equal(u.origin,'https://api.github.com');
    urls.push(u.pathname);
    if(u.pathname==='/repositories/'+sourceId+'/contents/players.json'){
      const keys=[accountKey(1),accountKey(1087)];
      return Response.json({type:'file',encoding:'base64',content:Buffer.from(JSON.stringify(keys)).toString('base64')});
    }
    if(u.pathname==='/users/'+login)return Response.json(user);
    if(u.pathname==='/users/'+login+'/repos'){
      const i=+u.searchParams.get('page')-1;
      return Response.json(repos.slice(i*100,i*100+100));
    }
    if(u.pathname==='/repos/'+login+'/'+repo.name+'/languages')return Response.json({Python:90,Go:10});
    if(u.pathname==='/search/commits'){
      assert.equal(q,'author:'+login+' is:public');
      return Response.json({total_count:1,incomplete_results:false,items:[{repository:{id:5},sha:'example',commit:{author:{date:'2026-12-20T00:05:00Z'}}}]});
    }
    assert.equal(u.pathname,'/search/issues');
    assert.ok(q.endsWith(':'+login+' is:public'));
    return Response.json({total_count:3,incomplete_results:false});
  };
  return {request:publicReader(login,{request}),urls};
}

test('automatic fork discovery and public statistics share metadata and render both owner-specific cards',async()=>{
  const {request,urls}=fixture();
  const profile=await personalize(settingsFor(inherited,ownerLogin(fork)),request);
  assert.equal(profile.name,account.name);assert.equal(profile.player,'002');
  assert.ok(profile.inventory.includes('python')&&profile.inventory.includes('ros')&&profile.inventory.includes('opencv'));
  assert.ok(profile.focus.includes('Robotics')&&profile.focus.includes('Computer Vision'));
  const stats=await collectStats(login,{request,token:'ignored-private-value'});
  Object.assign(stats,await collectActivity(login,stats,{request,zone:'UTC',now:new Date('2026-12-20T10:30:00Z')}));
  assert.equal(urls.filter(s=>s==='/users/'+login).length,1);
  assert.equal(urls.filter(s=>s==='/users/'+login+'/repos').length,1);
  for(const layout of ['desktop','mobile']){
    const svg=renderCard(profile,stats,layout,0);
    assert.ok(svg.includes('<!--afterplay '+login+' '+layout+'-->'));
    assert.ok(svg.includes(account.name));
    assert.match(svg,/REPOS 2\. COMMITS 1\. RANK/);
    assert.match(svg,/current 1, best 1/);
    assert.match(svg,/Python 90.0%, Go 10.0%/);
    assert.doesNotMatch(svg,/Inherited|NVIDIA|Lua|AWS|SivvonYoon|Siwon|not-displayed|ignored-private-value/);
  }
});

test('inference emits only recognized vocabulary and ignores unrelated evidence',()=>{
  for(const extra of [{private:true},{visibility:'internal'},{fork:true},{owner:{login:'other'}},{disabled:true},{archived:true},{mirror_url:'unused'}]){
    const evidence={...repo,...extra,language:'Rust',topics:['robotics']};
    assert.deepEqual(inferPublic(login,{login},[evidence]),{focus:[],inventory:[]});
  }
  const result=inferPublic(login,{login,bio:'<script> injection @private.com https://x.test/angular ai@foo.dev Rust TypeScript C++ C#'},[]);
  assert.ok(result.inventory.includes('rust')&&result.inventory.includes('typescript'));
  assert.ok(result.inventory.includes('cpp')&&result.inventory.includes('csharp'));
  assert.doesNotMatch(JSON.stringify(result),/injection|angular|private|Machine Learning|script>/);
  assert.ok(!result.inventory.includes('c'));
  const prose=inferPublic(login,{login,bio:"Go to my blog, I don't use Spring. Python"},
    Array.from({length:11},(_,id)=>({...repo,id,language:null,topics:[],description:'written in rust'})));
  assert.deepEqual(prose.inventory,['python','rust']);
  assert.ok(!prose.focus.includes('Backend & APIs'));
  assert.throws(()=>inferPublic(login,{login:'author'},[]));
  assert.throws(()=>inferPublic(login,{login,type:'Organization'},[]));
});

test('manual fields win independently. Empty arrays hide sections. Explicit false and zero survive',async()=>{
  const custom=async entry=>personalize(settingsFor({profiles:{'MAPLE-TEST':entry}},login),fixture().request);
  const name=await custom({name:'한봄',addSkills:['JS','TS','py'],excludeSkills:['ros','js'],skillLimit:3});
  assert.equal(name.name,'한봄');assert.ok(name.focus.includes('Robotics'));
  assert.deepEqual(name.inventory,['typescript','python','opencv']);
  const pinned=await custom({focus:['픽셀 게임','Web'],skills:['C#','React Native','JS','javascript','Go'],motion:false,hearts:0,player:'07'});
  assert.deepEqual(pinned.inventory,['csharp','reactnative','javascript','go']);
  assert.equal(pinned.name,account.name);assert.deepEqual(pinned.focus,['픽셀 게임','Web']);
  assert.equal(pinned.motion,false);assert.equal(pinned.hearts,0);assert.equal(pinned.player,'07');
  const empty=await custom({name:'사용자',focus:[],skills:[]});
  assert.deepEqual(empty.inventory,[]);assert.deepEqual(empty.focus,[]);
  assert.ok(renderCard(empty,{repos:0,commits:0,since:2017,languages:[]},'mobile'));
  assert.throws(()=>pickSkills({inventory:['typo']},[]),/Unknown/);
  assert.throws(()=>pickSkills({inventory:Object.keys(inventoryNames).slice(0,41)},[]),/40/);
  assert.throws(()=>settingsFor({profiles:{[login]:{skills:[],inventory:[]}}},login));
});

test('pagination, blank profiles, unsupported names, and failed lookups never return a demo',async()=>{
  const defaults=settingsFor(inherited,login);
  const repos=Array.from({length:101},(_,id)=>({...repo,id,topics:id===100?['godot']:[]}));
  const paged=await personalize(defaults,fixture({user:{...account,public_repos:101},repos}).request);
  assert.ok(paged.inventory.includes('godot'));
  for(const name of [null,'🦊','hi@other.example','東京']){
    const fresh=await personalize(defaults,fixture({user:{...account,name,bio:null,public_repos:0},repos:[]}).request);
    assert.equal(fresh.name,login);assert.deepEqual(fresh.focus,[]);assert.deepEqual(fresh.inventory,[]);
  }
  await assert.rejects(personalize(defaults,fixture({repos:[repo,repo]}).request));
  await assert.rejects(personalize(defaults,fixture({user:{...account,login:'author'}}).request));
  for(const status of [403,404,429])await assert.rejects(personalize(defaults,async()=>({ok:false,status})));
  const waited=[];let calls=0;
  const reader=publicReader(login,{request:async()=>++calls===1?
    new Response('',{status:429,headers:{'retry-after':'2'}}):Response.json(account),sleep:async n=>waited.push(n)});
  assert.equal((await (await reader('https://api.github.com/users/'+login)).json()).login,login);
  assert.deepEqual(waited,[2000]);
  await assert.rejects(reader('https://example.org/users/author'));
  await assert.rejects(reader('https://api.github.com/user',{headers:{Authorization:'test'}}));
});

test('11,172 modern Hangul syllables and 51 jamo have real pixels in both faces',()=>{
  for(const bold of [false,true])for(const [start,end] of [[0xac00,0xd7a3],[0x3131,0x3163]]){
    const seen=new Set();
    for(let i=start;i<=end;i++){
      const [advance,x,y,w,rows]=hangulGlyph(String.fromCodePoint(i),bold);
      assert.deepEqual([advance,x,y,w,rows.length],[12,0,0,12,11]);
      assert.ok(rows.some(Boolean)&&rows.every(row=>row>=0&&row<4096));
      seen.add(rows.join(','));
    }
    assert.ok(seen.size>(end-start)*.98);
  }
  const stats={repos:0,commits:0,languages:[],since:2024};
  for(const name of ['값힣앉똠','김민아 Mina Kim','박 슬 기','강하늘','ㄱㅎ'])for(const layout of ['mobile','desktop']){
    const draw=name=>renderCard({name,login:'w'.repeat(39),focus:['한글로 작성한 관심사 / 데이터 과학'],inventory:[]},stats,layout);
    assert.equal(draw(name.normalize('NFD')),draw(name));
    assert.doesNotMatch(draw(name),/NaN|undefined/);
  }
});

test('every listed skill has a supported ID, a nonempty pixel mark, a caption and an exact catalog sample',()=>{
  const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
  const icons={...JSON.parse(read('art/icons.json')),...JSON.parse(read('art/skill-marks.json'))};
  const font=JSON.parse(read('art/type.json'))[0];
  const ids=Object.keys(inventoryNames);
  assert.equal(ids.length,310);
  for(const id of ids){
    assert.equal(skillId(id),id);
    assert.ok([...skillCaption(id)].reduce((n,c)=>n+font[c][0],0)<=36,id);
    const entries=Object.entries(icons[id]);assert.ok(entries.length,id);
    let area=0;
    for(const [color,paths] of entries){
      assert.match(color,/^[a-f0-9]{6}$/);
      assert.match(paths,/^(?:M\d+ \d+h\d+v1H\d+Z)+$/);
      for(const [,x,y,w,end] of paths.matchAll(/M(\d+) (\d+)h(\d+)v1H(\d+)Z/g)){
        assert.ok(+x + +w<=22&&+y<22&&+w>0&&x===end,id);
        area+=+w;
      }
    }
    assert.ok(area>15&&!(area>320&&entries.length===1),id);
  }
  for(const [alias,id] of Object.entries(aliases))assert.equal(skillId(alias),id);
  for(const [file,data] of catalog())assert.ok(read(file)===data,'Regenerate '+file);
  for(let i=0;i<ids.length;i+=40)for(const layout of ['desktop','mobile'])
    assert.ok(renderCard({name:'Test',login,focus:[],inventory:ids.slice(i,i+40)},
      {repos:1,commits:1,since:2020,languages:[]},layout).includes('Inventory:'));
});
