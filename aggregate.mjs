import {checkLogin, publicStats} from './index.mjs';

// No repository paths, commit messages or raw counts per language enter a card.
const query = `query AfterplayTotals($after: String) {
  viewer {
    login createdAt followers { totalCount }
    repositories(ownerAffiliations: [OWNER], first: 50, after: $after) {
      totalCount pageInfo { hasNextPage endCursor }
      nodes {
        id isPrivate isFork
        languages(first: 100, orderBy: {field: SIZE, direction: DESC}) {
          totalCount edges { size node { name } }
        }
      }
    }
  }
}`;

function count(n) {
  if (!Number.isSafeInteger(n) || n < 0) throw new Error('Invalid statistics');
  return n;
}

export function percentages(totals) {
  const sorted = [...totals].filter(([,n]) => n>0).sort(([a,x],[b,y])=>y-x || a.localeCompare(b,'en'));
  const sum = sorted.reduce((s,[,n])=>s+n,0);
  if (!sum) return [];
  const top = sorted.slice(0,3);
  if (sorted.length>3) top.push(['Other',sorted.slice(3).reduce((s,[,n])=>s+n,0)]);
  // Allocate tenths by largest remainder, so displayed shares add up to 100%.
  const raw=top.map(([,n])=>1000*n/sum);
  const shares=raw.map(Math.floor);
  const order=raw.map((n,i)=>[i,n-shares[i]]).sort((a,b)=>b[1]-a[1]);
  const missing=1000-shares.reduce((a,b)=>a+b,0);
  for(let i=0;i<missing;i++) shares[order[i][0]]++;
  return top.map(([name],i)=>[name,shares[i]/10]);
}

export async function collectStats(login, {includePrivate=false, token, request=fetch}={}) {
  checkLogin(login);
  if (typeof includePrivate !== 'boolean') throw new TypeError('Invalid visibility option');
  if (!includePrivate) {
    const stats=await publicStats(login,request,{bytes:true});
    return {...stats,languages:percentages(stats.languages),coverage:'public',languageUnit:'percent'};
  }
  if (!token?.trim()) throw new Error('Set the AFTERPLAY_TOKEN Actions secret before enabling private totals');
  async function read(path, options={}) {
    const res=await request('https://api.github.com'+path, {
      ...options, redirect:'error', signal:AbortSignal.timeout(30000),
      headers:{Accept:'application/vnd.github+json', 'User-Agent':'afterplay-profile',
        'Content-Type':'application/json', Authorization:'Bearer '+token}
    });
    if (!res.ok) throw new Error('Authenticated statistics request failed');
    const value=await res.json();
    if (value.errors?.length) throw new Error('GitHub returned incomplete statistics');
    return value;
  }

  const seen=new Set(), sizes=new Map(), cursors=new Set();
  let after=null, repos, followers, since, sawPrivate=false;
  do {
    const {data}=await read('/graphql',{method:'POST',body:JSON.stringify({query,variables:{after}})});
    const viewer=data?.viewer;
    if (viewer?.login?.toLowerCase() !== login.toLowerCase()) throw new Error('Profile and token owner must match');
    const page=viewer.repositories;
    if (repos!==undefined && page.totalCount!==repos) throw new Error('Repository list changed');
    repos=count(page.totalCount);
    followers=count(viewer.followers.totalCount);
    since=count(new Date(viewer.createdAt).getUTCFullYear());
    for(const repo of page.nodes) {
      if (!repo.id || seen.has(repo.id)) throw new Error('Repository list changed');
      seen.add(repo.id);
      sawPrivate ||= repo.isPrivate===true;
      if(repo.isFork) continue;
      const set=repo.languages;
      if(!set || set.totalCount!==set.edges.length) throw new Error('Language list unavailable or truncated');
      for(const {size,node} of set.edges) {
        if(typeof node?.name!=='string' || !node.name) throw new Error('Invalid language');
        sizes.set(node.name,(sizes.get(node.name)||0)+count(size));
      }
    }
    after=page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
    if (page.pageInfo.hasNextPage && (!after || cursors.has(after))) throw new Error('Pagination stalled');
    cursors.add(after);
  } while(after);
  if (seen.size!==repos || !sawPrivate) throw new Error('Check access to all owned repositories');
  const commits=await read('/search/commits?q=author%3A'+login+'&per_page=1');
  if(commits.incomplete_results!==false) throw new Error('Incomplete commit search');
  return {repos,followers,since,commits:count(commits.total_count),languages:percentages(sizes),
    coverage:'combined',languageUnit:'percent'};
}
