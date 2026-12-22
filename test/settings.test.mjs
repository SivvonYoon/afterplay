import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {settingsFor,readProfile} from '../index.mjs';
import {collectActivity} from '../activity.mjs';
import {embed} from '../personalize.mjs';
import {preview} from '../scripts/preview.mjs';

test('the display variable belongs to this fork and never overrides an identity or secret',()=>{
  const owner='new-fork';
  const cfg=settingsFor({profiles:{author:{name:'Upstream'},'new-fork':{motion:false,inventory:['rust']}}},owner,
    {name:'나래',skills:['vscode'],showStreak:false});
  assert.equal(cfg.login,owner);
  assert.equal(cfg.name,'나래');
  assert.equal(cfg.motion,false);
  assert.deepEqual(cfg.inventory,['vscode']);
  assert.equal(cfg.showStreak,false);
  for(const field of ['__proto__','login','token','includePrivate','profiles']){
    assert.throws(()=>settingsFor({},owner,{[field]:'hidden'}),/display options/);
  }
  for(const entry of [{showStats:'false'},{showRank:0},{hearts:1.3},{player:101},{motion:null},
    {skills:['unknown-id']},{focus:['']},{addSkills:null},{name:'example'.repeat(80)}]){
    assert.throws(()=>settingsFor({},owner,entry),e=>!e.message.includes('unknown-id'));
  }
  assert.throws(()=>readProfile(undefined,owner,'{"hidden"'),e=>e.message.includes('AFTERPLAY_PROFILE')&&!e.message.includes('hidden'));
});

test('offline preview resolves a civil date and removes hidden panels from SVG descriptions too',()=>{
  const args=['guest','--date','2026-08-19'];
  for(const [layout,full] of preview(args,'{}')){
    const draw=overrides=>preview(args,JSON.stringify(overrides)).find(a=>a[0]===layout)[1];
    assert.match(full,/data-symbol="bridge"/);
    assert.match(full,/RANK B\. Commit streak/);
    assert.doesNotMatch(draw({showStreakDates:false}),/Current dates|Best dates|2025-03-01/);
    assert.doesNotMatch(draw({showRank:false}),/RANK/);
    assert.doesNotMatch(draw({showStreak:false}),/streak|Current dates|Best dates/);
    const plain=draw({showStats:false,skills:[],focus:[],name:'샘플',motion:false});
    assert.match(plain,/샘플 on GitHub/);
    assert.doesNotMatch(plain,/animation|REPOS|COMMITS|RANK|Inventory|streak|Language shares|2025-/);
    assert.ok(plain.length<full.length);
  }
  assert.throws(()=>preview(['--date','2026-02-29'],'{}'));
  assert.throws(()=>preview(['--date','2026-02-20','--zone','Asia/Seoul'],'{}'));
  assert.throws(()=>preview(['--zone','Bogus/Place'],'{}'));
  assert.ok(preview(['--zone','UTC','--still'],'{}').every(([,s])=>!s.includes('animation')));
});

test('disabled panels make no search calls for their inputs in either scope',async()=>{
  for(const combined of [true,false])for(const showRank of [true,false])for(const showStreak of [true,false]){
    const calls=[];
    const request=async url=>{
      const path=new URL(url).pathname;
      calls.push(path);
      return {ok:true,json:()=>path.startsWith('/search/')?
        {total_count:0,incomplete_results:false,items:[]}:
        [{owner:{login:'demo'},id:1,stargazers_count:1,private:combined,fork:false}]};
    };
    const stats={coverage:combined?'combined':'public',repos:1,commits:0,followers:1};
    const result=await collectActivity('demo',stats,{request,token:combined?'fixture':undefined,showRank,showStreak});
    assert.equal(calls.includes('/search/issues'),showRank);
    if(!showRank&&!showStreak)assert.deepEqual(calls,[]);
    if(!showStreak)assert.ok(!calls.includes('/search/commits'));
    assert.equal('rank' in result,showRank);
    assert.equal('streak' in result,showStreak);
  }
});

test('README snippets run on a fresh fork and the embed carries a reusable attribution link',()=>{
  const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
  const doc=read('README.md');
  const [variable,file]=[...doc.matchAll(/\x60{3}json\n([\s\S]*?)\n\x60{3}/g)].map(m=>JSON.parse(m[1]));
  assert.deepEqual(settingsFor({},'your-login',variable),settingsFor(file,'your-login'));
  assert.ok(doc.includes(embed('YOUR-LOGIN','YOUR-LOGIN/YOUR-REPO','main')));
  assert.match(read('LICENSE'),/MIT License[\s\S]+SivvonYoon/);
  assert.match(read('ARTWORK.md'),/CC BY 4\.0/);
  assert.match(read('ARTWORK.md'),/CC BY-SA 4\.0/);
  assert.match(read('.github/workflows/refresh.yml'),/AFTERPLAY_PROFILE: .*vars\.AFTERPLAY_PROFILE/);
});
