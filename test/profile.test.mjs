import test from 'node:test';
import assert from 'node:assert/strict';
import { publicStats, renderCard } from '../index.mjs';
import {offlineProfile} from '../test-support/profile.mjs';

const profile = await offlineProfile();
const owner = {login:'octocat'};
const repo = (id,language,fork=false) => ({id,language,owner,private:false,visibility:'public',fork});
const fixtures = [repo(1,'C++'),repo(2,'Python'),repo(3,'Python'),repo(4,'Rust',true),repo(5,null)];
const stats = {repos:5,commits:1234,followers:76,since:2017,languages:[['Python',2],['C++',1]]};

function api(list=fixtures, incomplete=false, expected=list.length) {
  return async (url,config) => {
    const link=new URL(url);
    assert.equal(link.origin,'https://api.github.com');
    assert.equal(config.redirect,'error');
    assert.equal(Object.keys(config.headers).some(k=>k.toLowerCase()==='authorization'),false);
    let data;
    if (link.pathname==='/users/octocat') {
      data={...owner,public_repos:expected,followers:stats.followers,created_at:'2017-10-20T18:00:00Z'};
    } else if(link.pathname==='/search/commits') {
      assert.equal(link.searchParams.get('q'),'author:octocat is:public');
      data={total_count:stats.commits,incomplete_results:incomplete,items:[{message:'redacted'}]};
    } else {
      assert.equal(link.pathname,'/users/octocat/repos');
      const page=Number(link.searchParams.get('page'));
      data=list.slice((page-1)*100,page*100);
    }
    return {ok:true,json:async()=>data};
  };
}

test('only public aggregates leave the collector',async()=>{
  assert.deepEqual(await publicStats(owner.login,api()),stats);
  const many=Array.from({length:101},(_,i)=>repo(i,'C'));
  assert.deepEqual((await publicStats(owner.login,api(many))).languages,[['C',101]]);
});

test('private, foreign, partial or repeated results fail closed',async()=>{
  for(const change of [{private:true},{visibility:'internal'},{owner:{login:'other'}}]) {
    await assert.rejects(publicStats(owner.login,api([{...repo(1,'C'),...change}])),/visibility/);
  }
  await assert.rejects(publicStats(owner.login,api(fixtures,true)),/Incomplete/);
  await assert.rejects(publicStats(owner.login,api(fixtures,false,6)),/changed/);
  await assert.rejects(publicStats(owner.login,api([fixtures[0],fixtures[0]])),/Duplicate/);
  await assert.rejects(publicStats(owner.login,async()=>({ok:false,status:403})),/403/);
});

test('username validation runs before network access',async()=>{
  for (const id of ['a/b','user?query','-x','a--b','','x'.repeat(40)])
    await assert.rejects(publicStats(id,()=>assert.fail('network access')),/username/);
});

test('both cards are deterministic, self-contained and expose the same description',()=>{
  const result=['desktop','mobile'].map(mode=>{
    const svg=renderCard(profile,stats,mode);
    assert.equal(svg,renderCard(profile,stats,mode));
    assert.match(svg,/shape-rendering="crispEdges"/);
    assert.doesNotMatch(svg,/<script|foreignObject|href=|<image|url\(|@import|NaN|undefined|Infinity|redacted/i);
    assert.match(svg,/COMMITS 1234/);
    return svg.match(/<desc id="desc">(.+?)<\/desc>/)[1];
  });
  assert.equal(result[0],result[1]);
});

test('the demo handles empty data, clip limits and XML metacharacters',()=>{
  const svg=renderCard({...profile,name:'A & B',focus:['<xml> & "data"']},
    {repos:0,commits:0,followers:0,since:2025,languages:[]},'mobile');
  assert.match(svg,/A &amp; B/);
  assert.match(svg,/&lt;xml&gt;/);
  assert.throws(()=>renderCard({...profile,inventory:['__proto__']},stats),/inventory/);
  assert.throws(()=>renderCard({...profile,name:'W'.repeat(120)},stats),/too long/);
  assert.throws(()=>renderCard(profile,stats,'phone'),/layout/);
});

test('small and large accounts render with consistent alignment',()=>{
  for(const layout of ['desktop','mobile']) {
    for(const count of [0,1,123,9999,10001,145678,200000000]) {
      const svg=renderCard(profile,{...stats,commits:count,repos:count,
        followers:count,languages:[['C++',count || 1]]},layout);
      assert.ok(svg.endsWith('</svg>\n'));
    }
  }
});

test('hearts use half steps and keep their fill across statistics updates',()=>{
  for(const layout of ['desktop','mobile']) {
    const card = (hearts,counts=stats) => renderCard({...profile,hearts},counts,layout);
    for(const invalid of [-.5,.25,3.5,'2.5',null,NaN]) assert.throws(()=>card(invalid),/Hearts/);
    const variants = Array.from({length:7},(_,i)=>card(i/2));
    assert.equal(new Set(variants).size,7);
    const fills = svg => (svg.match(/fill="#ff7799"/g)||[]).length;
    const half = fills(variants[5]);
    assert.equal(half,fills(card(2.5,{...stats,commits:12345})));
    assert.equal(half-fills(variants[4]),fills(variants[6])-half);
  }
});
