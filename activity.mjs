import {checkLogin} from './index.mjs';
import {timeZone} from './calendar.mjs';

const valid=n=>Number.isSafeInteger(n)&&n>=0;
const verify=ok=>{if(!ok)throw new Error('Incomplete activity search')};

// A token can lose access while still being valid. A local, reviewed build
// sets a new baseline after a legitimate deletion or a rewritten history.
export function guardCoverage(old,login,stats){
  if(!['afterplay','profile'].some(marker=>old.includes('<!--'+marker+' '+login+' desktop-->')))return;
  const match=old.match(/REPOS (\d+)\. COMMITS (\d+)\./);
  if(!match)return;
  if(stats.repos<Number(match[1]))throw new Error('Repository coverage decreased');
  if(stats.commits<Number(match[2]))throw new Error('Commit coverage decreased');
}

// Compare only against the already published aggregates. This diagnostic runs
// after a rejected refresh. It cannot promote a partial sample to a valid one.
export async function describeDecline(old,login,stats,request=fetch){
  checkLogin(login);
  const previous=old.match(/<desc id="desc">([^<]*)<\/desc>/)?.[1]??'';
  const totals=previous.match(/REPOS (\d+)\. COMMITS (\d+)\./);
  if(!totals)return 'No previous totals available.';
  const shares=stats.languages.map(([name,value])=>name+' '+value.toFixed(1)+'%').join(', ')
    .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const summary=[
    stats.repos===Number(totals[1])?'Repository count matches.':'Repository count differs.',
    previous.endsWith('Language shares by code size: '+shares)?'Language shares match.':'Language shares differ.'
  ];
  if(stats.commits<Number(totals[2])){
    summary.push('Commit count decreased.');
    try{
      // Use the public endpoint with no authorization header for a second reading.
      const query=new URLSearchParams({q:'author:'+login+' is:public',per_page:'1'});
      const res=await request('https://api.github.com/search/commits?'+query,{
        headers:{Accept:'application/vnd.github+json','User-Agent':'afterplay-profile'},
        redirect:'error',signal:AbortSignal.timeout(15000)
      });
      if(!res.ok)throw new Error();
      const data=await res.json();
      verify(data.incomplete_results===false&&valid(data.total_count));
      summary.push(stats.commits===data.total_count?'Commit search matches public-only coverage.':
        'Commit search differs from public-only coverage.');
    }catch{summary.push('Public comparison unavailable.')}
  }
  return summary.join(' ');
}

// GitHub Readme Stats' thresholds and all-commits medians. We count distinct
// reviewed PRs rather than review submissions. This is a display grade.
export function rank({commits,prs,issues,reviews,stars,followers}) {
  verify([commits,prs,issues,reviews,stars,followers].every(valid));
  const decay=(n,median)=>2**(-n/median);
  const remaining=2*decay(commits,1000)+3*decay(prs,50)+decay(issues,25)+
    decay(reviews,2)+200/(50+stars)+10/(10+followers);
  const i=[1,12.5,25,37.5,50,62.5,75,87.5,100].findIndex(n=>remaining*100/12<=n);
  return ['S','A+','A','A-','B+','B','B-','C+','C'][i];
}

// Compare calendar days instead of elapsed hours across midnight and DST.
export function streak(times,now=new Date(),zone=timeZone) {
  const format=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
  const day=value=>Date.parse(format.format(new Date(value))+'T00:00:00Z')/86400000;
  const today=day(now),days=new Set();
  for(const t of times){
    verify(typeof t==='string' && /(Z|[+-]\d{2}:\d{2})$/.test(t) && Number.isFinite(Date.parse(t)));
    const d=day(t);
    if(d<=today)days.add(d);
  }
  let last=-Infinity,run=0,longest=0,bestEnd;
  for(const d of [...days].sort((a,b)=>a-b)){
    run=d===last+1?run+1:1;
    last=d;
    // Ascending traversal makes the newest interval win a tie.
    if(run>=longest){longest=run;bestEnd=d}
  }
  const current=today-last<=1?run:0;
  const iso=d=>new Date(d*86400000).toISOString().slice(0,10);
  const range=(end,n)=>n?{start:iso(end-n+1),end:iso(end)}:null;
  return {current,longest,currentRange:range(last,current),longestRange:range(bestEnd,longest)};
}

// Split large results before GitHub's 1,000-result search window. A missing
// page, duplicate, time limit or changing search count invalidates the sample.
export async function commitTimes(read,author,expected) {
  verify(valid(expected));
  const times=[],seen=new Set();
  const iso=t=>new Date(t*1000).toISOString().slice(0,19)+'Z';
  async function range(lo,hi,expectedCount){
    const q=author+(lo==null?'':' author-date:'+iso(lo)+'..'+iso(hi));
    const page=n=>read('/search/commits?'+new URLSearchParams({q,sort:'author-date',order:'desc',per_page:'100',page:String(n)}));
    let result=await page(1);
    const total=result.total_count;
    verify(valid(total) && result.incomplete_results===false && (expectedCount==null||expectedCount===total));
    if(total>1000){
      lo??=Date.UTC(1970,0,1)/1000;
      hi??=Math.floor(Date.now()/1000)+86400;
      verify(hi>lo);
      const mid=Math.floor((lo+hi)/2);
      const right=await range(mid+1,hi);
      const left=await range(lo,mid,total-right);
      return left+right;
    }
    for(let n=1;n<=Math.max(1,Math.ceil(total/100));n++){
      if(n>1)result=await page(n);
      verify(result.incomplete_results===false && result.total_count===total && Array.isArray(result.items)
        && result.items.length===Math.min(100,total-(n-1)*100));
      for(const item of result.items){
        const id=item.repository?.id,sha=item.sha;
        verify(valid(id)&&id>0&&typeof sha==='string'&&sha.length>0);
        const key=id+':'+sha;
        verify(!seen.has(key));
        seen.add(key);
        times.push(item.commit?.author?.date);
      }
    }
    return total;
  }
  await range(null,null,expected);
  verify(times.length===expected);
  return times;
}

export async function collectActivity(login,stats,{token,request=fetch,now=new Date(),zone=timeZone,showRank=true,showStreak=true}={}) {
  checkLogin(login);
  const combined=stats.coverage==='combined';
  verify(combined||stats.coverage==='public');
  if(!showRank&&!showStreak)return {};
  const headers={Accept:'application/vnd.github+json','User-Agent':'afterplay-profile'};
  if(combined){
    verify(!!token?.trim());
    headers.Authorization='Bearer '+token.trim();
  }
  const visibility=combined?'':' is:public';
  async function read(path) {
    const response=await request('https://api.github.com'+path,{headers,redirect:'error',signal:AbortSignal.timeout(30000)});
    verify(response.ok);
    return response.json();
  }
  const seen=new Set();
  let stars=0,sawPrivate=false;
  const list=combined?'/user/repos?affiliation=owner&visibility=all':'/users/'+login+'/repos?type=owner';
  for(let p=1;p<=Math.ceil(stats.repos/100);p++){
    const data=await read(list+'&sort=full_name&per_page=100&page='+p);
    verify(Array.isArray(data));
    for(const repo of data){
      verify(repo.owner?.login?.toLowerCase()===login.toLowerCase() && valid(repo.id) && !seen.has(repo.id)
        && typeof repo.private==='boolean' && (combined||!repo.private) && valid(repo.stargazers_count));
      sawPrivate||=repo.private;
      seen.add(repo.id);
      if(!repo.fork)stars+=repo.stargazers_count;
    }
  }
  verify(seen.size===stats.repos && (!combined||sawPrivate));
  async function count(filter){
    const value=await read('/search/issues?'+new URLSearchParams({q:filter+visibility,per_page:'1'}));
    verify(value.incomplete_results===false && valid(value.total_count));
    return value.total_count;
  }
  const result={};
  if(showStreak){
    const commits=await commitTimes(read,'author:'+login+visibility,stats.commits);
    result.streak=streak(commits,now,zone);
  }
  if(showRank){
    const prs=await count('is:pr author:'+login);
    const issues=await count('is:issue author:'+login);
    const reviews=await count('is:pr reviewed-by:'+login);
    result.rank=rank({...stats,prs,issues,reviews,stars});
  }
  return result;
}
