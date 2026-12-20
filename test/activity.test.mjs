import test from 'node:test';
import assert from 'node:assert/strict';
import {collectActivity,commitTimes,guardCoverage,describeDecline,rank,streak} from '../activity.mjs';
import {medal} from '../medal.mjs';
import {renderCard} from '../screen.mjs';

test('count author days by local date, including DST, gaps and an unfinished today',()=>{
  const dates=['2026-03-07T15:10:00Z','2026-03-08T15:00:00Z','2026-03-08T18:00:00Z',
    '2026-03-09T17:00:00Z','2026-03-12T01:00:00Z','2026-04-01T00:00:00Z'];
  const check=(now,zone)=>streak(dates,new Date(now),zone);
  const longestRange={start:'2026-03-07',end:'2026-03-09'};
  const seoul={start:'2026-03-08',end:'2026-03-10'};
  assert.deepEqual(check('2026-03-12T18:00:00Z','America/New_York'),
    {current:1,longest:3,currentRange:{start:'2026-03-11',end:'2026-03-11'},longestRange});
  assert.deepEqual(check('2026-03-13T18:00:00Z','America/New_York'),
    {current:0,longest:3,currentRange:null,longestRange});
  assert.deepEqual(check('2026-03-10T02:00:00Z','Asia/Seoul'),
    {current:3,longest:3,currentRange:seoul,longestRange:seoul});
  assert.deepEqual(streak([],new Date(),'UTC'),{current:0,longest:0,currentRange:null,longestRange:null});
  assert.throws(()=>streak(['2026-01-12']));
});

test('inclusive streaks across New Year, leap day, local midnight and a tie',()=>{
  const d=(m,i,h=0)=>new Date(Date.UTC(2024,m-1,i,h)).toISOString();
  const sample=(today,dates,zone='Asia/Seoul')=>streak(dates,new Date(today),zone);
  const yr=sample(d(1,2),[d(1,1),d(1,0),d(1,2,15)]);
  assert.equal(yr.current,2);
  assert.deepEqual(yr.currentRange,{start:'2023-12-31',end:'2024-01-01'});
  const leap=sample(d(3,1),[d(2,28),d(2,29),d(3,1)]);
  assert.equal(leap.longest,3);
  assert.deepEqual(leap.longestRange,{start:'2024-02-28',end:'2024-03-01'});
  const dst=sample(d(3,11,5),[d(3,10,4),d(3,10,5),d(3,11,4)],'America/New_York');
  assert.deepEqual(dst.currentRange,{start:'2024-03-09',end:'2024-03-11'});
  const tie=sample(d(4,8),[6,2,1,5,5].map(i=>d(4,i)));
  assert.deepEqual(tie,{current:0,longest:2,currentRange:null,longestRange:{start:'2024-04-05',end:'2024-04-06'}});
});

test('range display is opt-in, compact and limited to two verified intervals',()=>{
  const profile={name:'Example',login:'example',focus:['Music'],inventory:[]};
  const stats={repos:2,commits:3,since:2022,languages:[],rank:'C+',
    streak:streak(['2024-02-28T00:01Z','2024-02-29T00:02Z','2024-03-11T02:00Z'],new Date('2024-03-11T04:00Z'),'UTC')};
  for(const layout of ['desktop','mobile']){
    const card=(showStreakDates,data=stats)=>renderCard({...profile,showStreakDates},data,layout,0);
    const visible=card(true);
    assert.match(visible,/Current dates 2024-03-11\. Best dates 2024-02-28 - 2024-02-29/);
    assert.doesNotMatch(visible,/T00:01|T00:02|T02:00/);
    for(const off of [false,undefined,'true'])assert.doesNotMatch(card(off),/2024-/);
    const empty={...stats,streak:streak([],new Date(),'UTC')};
    assert.match(card(true,empty),/Current dates none\. Best dates none/);
    const invalid=structuredClone(stats);
    invalid.streak.longestRange.end='2024-02-30';
    assert.throws(()=>card(true,invalid),/Invalid streak/);
    invalid.streak.longestRange.end='2024-03-01';
    assert.throws(()=>card(true,invalid),/interval/);
  }
});

test('tiers and their 24-pixel badges are bounded and distinct',()=>{
  const all=n=>rank({commits:n,prs:n,issues:n,reviews:n,stars:n,followers:n});
  assert.equal(all(0),'C');assert.equal(all(1e6),'S');
  assert.equal(rank({commits:1000,prs:50,issues:25,reviews:2,stars:50,followers:10}),'B+');
  assert.throws(()=>all(-1));
  const badges=new Set();
  for(const tier of ['S','A+','A','A-','B+','B','B-','C+','C']){
    const dots=new Map();
    medal((x,y,w,h,color)=>{
      assert.equal(h,1);assert.match(color,/^#[\da-f]{6}$/i);
      assert.ok([x,y,w].every(Number.isInteger)&&x>=0&&y>=0&&x+w<=24&&y<24);
      for(let i=0;i<w;i++)dots.set((x+i)+24*y,color);
    },0,0,tier);
    assert.ok(dots.size>20);
    badges.add(JSON.stringify([...dots]));
  }
  assert.equal(badges.size,9);
});

const commit=n=>({sha:'hash'+n,repository:{id:1},commit:{author:{date:'2026-01-01T03:00:00Z'},message:'hidden'}});
const result=items=>({total_count:items.length,incomplete_results:false,items});
test('split a search window without paging above 1,000, reject missing or duplicate pages',async()=>{
  const items=Array.from({length:1001},(_,i)=>commit(i));
  const read=async path=>{
    const args=new URL(path,'https://example.test').searchParams;
    const start=(Number(args.get('page'))-1)*100;
    const match=args.get('q').match(/author-date:(.*)\.\.(.*)/);
    const part=!match?items:match[1].startsWith('1970')?items.slice(0,501):items.slice(501);
    assert.ok(start<1000);
    return {...result(part),items:part.slice(start,start+100)};
  };
  assert.equal((await commitTimes(read,'author:a',1001)).length,1001);
  await assert.rejects(commitTimes(()=>result([commit(1),commit(1)]),'author:a',2));
  await assert.rejects(commitTimes(()=>({...result([]),incomplete_results:true}),'author:a',0));
  await assert.rejects(commitTimes(()=>result([commit(1)]),'author:a',2));
});

test('both modes return only the grade and streak, never commit or repository data',async()=>{
  for(const combined of [false,true]){
    const stats={coverage:combined?'combined':'public',commits:1,repos:1,followers:15,languages:[],since:2019};
    const request=async(url,opts)=>{
      const u=new URL(url);
      assert.equal(u.origin,'https://api.github.com');
      assert.equal(opts.redirect,'error');
      assert.equal(opts.headers.Authorization,combined?'Bearer fixture':undefined);
      if(u.pathname.startsWith('/search/')){
        assert.equal(u.searchParams.get('q').includes('is:public'),!combined);
        return {ok:true,json:()=>result(u.pathname==='/search/commits'?[commit(1)]:[])};
      }
      return {ok:true,json:()=>[{private:combined,owner:{login:'example'},id:1,stargazers_count:2,name:'hidden'}]};
    };
    const data=await collectActivity('example',stats,{request,token:'fixture',zone:'UTC',now:new Date('2026-01-01T18:00Z')});
    assert.deepEqual(Object.keys(data).sort(),['rank','streak']);
    const date={start:'2026-01-01',end:'2026-01-01'};
    assert.deepEqual(data.streak,{current:1,longest:1,currentRange:date,longestRange:date});
    for(const layout of ['desktop','mobile']){
      const svg=renderCard({name:'Example',login:'example',focus:['Music'],inventory:[]},{...stats,...data},layout,0);
      assert.match(svg,/RANK [ABC][+-]?\. Commit streak in days, current 1, best 1/);
      assert.doesNotMatch(svg,/FOLLOWERS|fixture|hash1|\bhidden\b/);
    }
  }
});

test('a smaller combined scope cannot silently replace the same profile',()=>{
  const old='<!--afterplay example desktop-->REPOS 6. COMMITS 10. RANK C.';
  assert.throws(()=>guardCoverage(old,'example',{repos:5,commits:10}),/Repository coverage decreased/);
  assert.throws(()=>guardCoverage(old,'example',{repos:6,commits:9}),/Commit coverage decreased/);
  guardCoverage(old,'example',{repos:6,commits:11});
  guardCoverage(old,'another',{repos:1,commits:2});
});

test('decline reports separate only aggregate matches, never counts, names or errors',async()=>{
  const old='<desc id="desc">REPOS 13. COMMITS 500. RANK B. Language shares by code size: A&amp;B 100.0%</desc>';
  const stats={repos:13,commits:150,languages:[['A&B',100]]};
  const read=async(url,opts)=>{
    assert.equal(opts.headers.Authorization,undefined);
    assert.equal(opts.redirect,'error');
    assert.equal(new URL(url).searchParams.get('q'),'author:example is:public');
    return {ok:true,json:()=>({total_count:150,incomplete_results:false})};
  };
  const match=await describeDecline(old,'example',stats,read);
  assert.equal(match,'Repository count matches. Language shares match. Commit count decreased. Commit search matches public-only coverage.');
  const partial=await describeDecline(old,'example',{...stats,repos:12,languages:[['sensitive',100]]},
    async()=>{throw new Error('sensitive')});
  assert.equal(partial,'Repository count differs. Language shares differ. Commit count decreased. Public comparison unavailable.');
  assert.doesNotMatch(match+partial,/\d|sensitive|example|A&B/);
  assert.equal(await describeDecline(old,'example',{...stats,repos:12,commits:501},()=>assert.fail()),
    'Repository count differs. Language shares match.');
});
