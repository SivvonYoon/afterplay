import {checkLogin, publicStats} from './index.mjs';

// A public workflow may only print these fixed messages. In particular, never
// print the HTTP body, headers, URL, exception text or GraphQL error path.
const failures=new Map([
  ['Profile and token owner must match','Check that the profile owns this credential.'],
  ['Check access to all owned repositories','Check the selection of owned repositories.'],
  ['Repository list changed','Repository list changed during refresh. Retry.'],
  ['Language list unavailable or truncated','Incomplete language totals.'],
  ['Incomplete commit search','Incomplete commit search. Retry.'],
  ['Incomplete activity search','Activity data incomplete. Check search coverage or retry later.'],
  ['Repository coverage decreased','Owned repository count decreased. Check repository selection.'],
  ['Commit coverage decreased','Author commit count decreased. Check commit search coverage.'],
  ['Invalid statistics','Invalid aggregate count.'],
  ['Set the AFTERPLAY_TOKEN Actions secret before enabling private totals','Check the repository Actions secret.']
]);
class ApiFailure extends Error {}
export function reportFailure(error) {
  if(error instanceof ApiFailure)return error.message;
  return failures.get(error?.message)??'Check profile settings and GitHub availability.';
}

// Manual diagnostics only, after a verified owner and a rejected snapshot.
// Discard commit responses. Only fixed categories reach the Actions log.
export async function checkPrivateCommitAccess(login,token,request=fetch) {
  checkLogin(login);
  if(!token?.trim())return 'Credential unavailable.';
  const options=()=>({redirect:'error',signal:AbortSignal.timeout(15000),
    headers:{Accept:'application/vnd.github+json','User-Agent':'afterplay-profile',
      Authorization:'Bearer '+token.trim()}});
  const get=path=>request('https://api.github.com'+path,options());
  let search='Private search inconclusive.';
  try{
    const q=new URLSearchParams({q:'author:'+login+' is:private',per_page:'1'});
    const response=await get('/search/commits?'+q);
    if(response.ok){
      const data=await response.json();
      if(data.incomplete_results===false && Number.isSafeInteger(data.total_count) && data.total_count>=0)
        search=data.total_count?'Private search found matches.':'Private search found no matches.';
    }
  }catch{}
  let access='Commit list check inconclusive.';
  try{
    const response=await get('/user/repos?affiliation=owner&visibility=private&sort=pushed&per_page=30');
    if(!response.ok)return search+' '+access;
    const rows=await response.json();
    const repo=rows.find(r=>r.private===true && r.fork===false && r.size>0 &&
      r.owner?.login?.toLowerCase()===login.toLowerCase() && typeof r.name==='string' &&
      /^[a-zA-Z0-9_.-]+$/.test(r.name) && !['.','..'].includes(r.name));
    if(!repo)return search+' '+access;
    const res=await get('/repos/'+login+'/'+encodeURIComponent(repo.name)+'/commits?per_page=1');
    const required=res.headers.get('x-accepted-github-permissions')||'';
    await res.body?.cancel();
    if(res.ok)access='Private commit list readable.';
    else if(res.status===403 && /(?:^|[,;])\s*contents=read(?:$|[,;])/.test(required))
      access='Private commit list denied (HTTP 403). GitHub requires Contents read for this endpoint.';
    else if(res.status===403 || res.status===404)access='Private commit list unavailable.';
  }catch{}
  return search+' '+access;
}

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

// Fine-grained credentials can expose a different set of owned repositories
// through GraphQL. Rebuild the entire result from REST in that case, without
// mixing two snapshots or accepting a public-only subset.
async function restTotals(login,read,minimum) {
  const owner=await read('/user');
  if(owner.login?.toLowerCase()!==login.toLowerCase())throw new Error('Profile and token owner must match');
  const ids=new Set(), sizes=new Map();
  let privateCount=0;
  for(let page=1;;page++){
    const rows=await read('/user/repos?affiliation=owner&visibility=all&sort=full_name&per_page=100&page='+page);
    if(!Array.isArray(rows))throw new ApiFailure('Invalid repository list.');
    for(const row of rows){
      if(row.owner?.id!==owner.id || !owner.id || !row.id || ids.has(row.id) || typeof row.private!=='boolean')
        throw new Error('Repository list changed');
      ids.add(row.id);
      if(row.private)privateCount++;
      if(row.fork)continue;
      if(!/^[a-zA-Z0-9_.-]+$/.test(row.name)||['.','..'].includes(row.name))throw new Error('Repository list changed');
      const langs=await read('/repos/'+login+'/'+encodeURIComponent(row.name)+'/languages');
      if(!langs || typeof langs!=='object' || Array.isArray(langs))throw new Error('Language list unavailable or truncated');
      for(const [name,n] of Object.entries(langs))sizes.set(name,(sizes.get(name)||0)+count(n));
    }
    if(rows.length<100)break;
  }
  if(!privateCount)throw new ApiFailure('No private repository access in either API. Check resource owner and repository selection.');
  if(ids.size<minimum || ids.size-privateCount!==owner.public_repos ||
    (Number.isSafeInteger(owner.owned_private_repos)&&privateCount!==owner.owned_private_repos))
    throw new ApiFailure('Owned repository totals disagree. Existing statistics protected.');
  return {repos:ids.size,sizes};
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
    const stage=path==='/graphql'?'Profile query':path.startsWith('/search/')?'Commit search':
      path.startsWith('/repos/')?'Language lookup':path==='/user'?'Account lookup':'Repository lookup';
    let res;
    try {res=await request('https://api.github.com'+path, {
      ...options, redirect:'error', signal:AbortSignal.timeout(30000),
      headers:{Accept:'application/vnd.github+json', 'User-Agent':'afterplay-profile',
        'Content-Type':'application/json', Authorization:'Bearer '+token.trim()}
    });} catch { throw new ApiFailure(stage+' could not reach GitHub.'); }
    if (!res.ok) {
      const code=[400,401,403,404,422,429,500,502,503,504].includes(res.status)?res.status:'error';
      throw new ApiFailure(stage+' returned HTTP '+code+'.');
    }
    const value=await res.json();
    if (value.errors?.length) {
      const fields=['languages','followers','repositories'];
      const field=fields.find(f=>value.errors.some(e=>Array.isArray(e.path)&&e.path.includes(f)))??'profile';
      const reason=value.errors.some(e=>e.type==='FORBIDDEN')?'access denied':'incomplete response';
      throw new ApiFailure(stage+' / '+field+' / '+reason+'.');
    }
    return value;
  }

  const seen=new Set(), cursors=new Set();
  let sizes=new Map(), after=null, repos, followers, since, sawPrivate=false;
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
  if(seen.size!==repos || !sawPrivate)({repos,sizes}=await restTotals(login,read,Math.max(repos,seen.size)));
  const commits=await read('/search/commits?q=author%3A'+login+'&per_page=1');
  if(commits.incomplete_results!==false) throw new Error('Incomplete commit search');
  return {repos,followers,since,commits:count(commits.total_count),languages:percentages(sizes),
    coverage:'combined',languageUnit:'percent'};
}
