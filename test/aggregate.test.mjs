import test from 'node:test';
import assert from 'node:assert/strict';
import {collectStats,percentages,reportFailure,checkPrivateCommitAccess} from '../aggregate.mjs';
import {readProfile,renderCard,playerNumber} from '../index.mjs';
import {offlineProfile} from '../test-support/profile.mjs';
test('manual permission diagnosis discards commit bodies and masks URLs, headers and errors',async()=>{
  let cancelled=0;
  const probe=async(url,opts)=>{
    const u=new URL(url);
    assert.equal(u.origin,'https://api.github.com');
    assert.equal(opts.redirect,'error');
    assert.equal(opts.headers.Authorization,'Bearer fixture');
    if(u.pathname==='/search/commits'){
      assert.equal(u.searchParams.get('q'),'author:example is:private');
      return {ok:true,json:()=>({total_count:0,incomplete_results:false})};
    }
    if(u.pathname==='/user/repos')return {ok:true,json:()=>[
      {owner:{login:'example'},name:'../escape',size:1,private:true,fork:false},
      {owner:{login:'other'},name:'foreign',size:1,private:true,fork:false},
      {owner:{login:'example'},name:'unpublished',size:1,private:true,fork:false}]};
    assert.equal(u.pathname,'/repos/example/unpublished/commits');
    return {ok:false,status:403,headers:new Headers({'x-accepted-github-permissions':'contents=read'}),
      body:{cancel:async()=>{cancelled++}},json:()=>assert.fail()};
  };
  const result=await checkPrivateCommitAccess('example','fixture',probe);
  assert.equal(cancelled,1);
  assert.equal(result,'Private search found no matches. Private commit list denied (HTTP 403). GitHub requires Contents read for this endpoint.');
  const failed=await checkPrivateCommitAccess('example','fixture',async()=>{throw new Error('unpublished')});
  assert.doesNotMatch(result+failed,/unpublished|example|fixture|foreign/);
  assert.equal(failed,'Private search inconclusive. Commit list check inconclusive.');
});

const owner={login:'octocat'};
const json=data=>({ok:true,json:async()=>data});
const sensitive='must-never-appear';
const node=(id,hidden,bytes,fork=false)=>({
  id:'internal-'+id,isPrivate:hidden,isFork:fork,name:sensitive,
  languages:{totalCount:Object.keys(bytes).length,edges:Object.entries(bytes).map(([name,size])=>({size,node:{name}}))}
});
const records=[node(1,false,{Python:9090,Java:1010}),node(2,true,{HTML:5050,C:3333,Python:1717}),node(3,true,{Assembly:65200},true)];
const token='fixture-value';
function combined({login=owner.login,rows=records,total=rows.length,incomplete=false}={}) {
  return async(url,options)=>{
    const path=new URL(url);
    assert.equal(path.origin,'https://api.github.com');
    assert.equal(options.redirect,'error');
    assert.equal(options.headers.Authorization,'Bearer '+token);
    if(path.pathname==='/search/commits'){
      assert.equal(path.searchParams.get('q'),'author:octocat');
      return json({total_count:4242,incomplete_results:incomplete,items:[{message:sensitive}]});
    }
    assert.equal(path.pathname,'/graphql');
    const {query,variables}=JSON.parse(options.body);
    assert.doesNotMatch(query,/nameWithOwner|url|description|history|message/);
    const index=Number(variables.after);
    const last=index+1===rows.length;
    const repositories={totalCount:total,nodes:[rows[index]],pageInfo:{hasNextPage:!last,endCursor:last?null:String(index+1)}};
    return json({data:{viewer:{login,createdAt:'2020-03-01T00:00Z',followers:{totalCount:12},repositories}}});
  };
}
const getAll=(spec={})=>collectStats(owner.login,{includePrivate:true,token,request:combined(spec)});

test('Actions diagnostics expose only fixed failure categories',async()=>{
  for (const [request,expected] of [
    [async()=>({ok:false,status:401}),/HTTP 401/],
    [async()=>{throw new Error(sensitive)},/reach GitHub/],
    [async()=>json({errors:[{path:['viewer',sensitive,'languages'],type:'FORBIDDEN',message:sensitive}]}),/languages .*access denied/]
  ]) {
    await assert.rejects(collectStats(owner.login,{includePrivate:true,token,request}),e=>{
      const message=reportFailure(e);
      return expected.test(message)&&!message.includes(sensitive)&&!message.includes(token);
    });
  }
  assert.ok(!reportFailure(new Error(sensitive)).includes(sensitive));
});

test('combined card includes only the totals and rounded shares, including paginated private languages',async()=>{
  const stats=await getAll();
  assert.deepEqual(stats,{repos:3,commits:4242,followers:12,since:2020,languages:[
    ['Python',53.5],['HTML',25],['C',16.5],['Other',5]
  ],coverage:'combined',languageUnit:'percent'});
  for(const layout of ['desktop','mobile']){
    const svg=renderCard(await offlineProfile(),stats,layout);
    assert.match(svg,/Python 53\.5%, HTML 25\.0%, C 16\.5%, Other 5\.0%/);
    assert.doesNotMatch(svg,/must-never-appear|internal-|fixture-value|Assembly|nameWithOwner/);
  }
});

test('opt-in refuses missing or insufficient access, changed pages and incomplete searches',async()=>{
  await assert.rejects(collectStats(owner.login,{includePrivate:true,request:()=>assert.fail()}),/TOKEN/);
  await assert.rejects(collectStats(owner.login,{includePrivate:'false'}),/visibility/);
  await assert.rejects(getAll({login:'somebody'}),/owner/);
  await assert.rejects(getAll({rows:[records[0]]}));
  await assert.rejects(getAll({rows:[records[1],records[1]]}),/changed/);
  await assert.rejects(getAll({total:4}));
  await assert.rejects(getAll({incomplete:true}),/Incomplete/);
  const bad=structuredClone(records);
  bad[0].languages.totalCount=102;
  await assert.rejects(getAll({rows:bad}),/truncated/);
  for(const request of [()=>json({errors:[{message:sensitive}]}),()=>({ok:false,status:403})])
    await assert.rejects(collectStats(owner.login,{includePrivate:true,token,request}),e=>!e.message.includes(sensitive));
});

test('a metadata-only fallback rebuilds totals and rejects incomplete or foreign lists',async()=>{
  const list=[{owner:{id:7},id:1,private:false,name:'a',fork:false},
              {owner:{id:7},id:2,private:true,name:'b',fork:false}];
  const collect=(rows,missing=false)=>collectStats('octocat',{includePrivate:true,token,request:async(url,options)=>{
    const path=new URL(url).pathname;
    assert.equal(options.redirect,'error');
    assert.equal(options.headers.Authorization,'Bearer '+token);
    if(path==='/user')return json({login:'octocat',id:7,public_repos:1,owned_private_repos:1});
    if(path==='/user/repos')return json(rows);
    if(path==='/repos/octocat/a/languages')return json({C:9});
    if(path==='/repos/octocat/b/languages')return missing?{ok:false,status:403}:json({Python:1});
    return combined({rows:[records[0]]})(url,options);
  }});
  const result=await collect(list);
  assert.equal(result.repos,2);
  assert.deepEqual(result.languages,[['C',90],['Python',10]]);
  await assert.rejects(collect(list.slice(0,1)),/private repository access/);
  await assert.rejects(collect(list.slice(1)),/totals disagree/);
  await assert.rejects(collect(list,true),/Language lookup returned HTTP 403/);
  await assert.rejects(collect([{...list[0],owner:{id:8}}]),/changed/);
});

test('public mode sends no token and uses language byte shares without forks',async()=>{
  const request=async(url,options)=>{
    assert.equal(options.headers.Authorization,undefined);
    const path=new URL(url);
    assert.equal(path.origin,'https://api.github.com');
    if(path.pathname==='/users/octocat') return json({...owner,public_repos:2,created_at:'2022-01-01',followers:5});
    if(path.pathname==='/search/commits'){
      assert.equal(path.searchParams.get('q'),'author:octocat is:public');
      return json({total_count:12,incomplete_results:false});
    }
    if(path.pathname==='/users/octocat/repos') return json([1,2].map(id=>({
      id,name:'test'+id,owner,fork:id===2,visibility:'public',private:false
    })));
    assert.equal(path.pathname,'/repos/octocat/test1/languages');
    return json({Python:10,HTML:20});
  };
  const stats=await collectStats(owner.login,{token,request});
  assert.equal(stats.coverage,'public');
  assert.deepEqual(stats.languages,[['HTML',66.7],['Python',33.3]]);
});

test('rounding preserves 100.0 percent including Other, and handles empty languages',()=>{
  assert.deepEqual(percentages(new Map()),[]);
  for(let i=1;i<=100;i++){
    const shares=percentages(Array.from({length:i},(_,index)=>[String(index),index+1]));
    assert.equal(shares.reduce((sum,[,v])=>sum+Math.round(v*10),0),1000);
    assert.ok(shares.length<=4);
  }
});

test('player numbers use the complete public ID and survive a rename without tracking readers',async()=>{
  const request=async(url,o)=>{
    assert.equal(o.headers.Authorization,undefined);
    return json({login:url.split('/').pop(),id:123456789});
  };
  assert.equal(await playerNumber(owner,()=>assert.fail()),'01');
  for(const login of ['octocat','renamed']) {
    assert.equal(await playerNumber({login,player:'github'},request),'123456789');
    assert.equal(Number.parseInt(await playerNumber({login,player:'compact'},request),36),123456789);
  }
  await assert.rejects(playerNumber({...owner,player:'github'},()=>json({login:'foreign',id:1})),/Invalid/);
  await assert.rejects(playerNumber({...owner,player:'invalid'}),/Invalid/);
});

test('all player modes build the two profile layouts offline',async()=>{
  const stats=await getAll();
  for(const player of ['01','github','compact']){
    const profile=await offlineProfile({...readProfile(),player});
    for(const layout of ['desktop','mobile']){
      const svg=renderCard(profile,stats,layout);
      assert.ok(svg.includes('PLAYER '+profile.player+'.'));
      assert.doesNotMatch(svg,/PLAYER (?:github|compact)\./i);
    }
  }
});
