import { readFileSync } from 'node:fs';

export { renderCard, inventoryNames } from './screen.mjs';

const loginPattern = /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i;

export function checkLogin(login) {
  if (typeof login !== 'string' || !loginPattern.test(login) || login.includes('--'))
    throw new Error('Expected a GitHub username');
  return login;
}

export function readProfile(file = new URL('./profile.json', import.meta.url)) {
  const profile = JSON.parse(readFileSync(file, 'utf8'));
  checkLogin(profile.login);
  return profile;
}

// Fetch only the account owner's public identifier. A viewer is never tracked.
export async function playerNumber({login,player='01'},request=fetch) {
  checkLogin(login);
  if(typeof player==='string' && /^[0-9]{1,10}$/.test(player)) return player;
  if (!['github','compact'].includes(player)) throw new Error('Invalid player number option');
  const res=await request('https://api.github.com/users/'+login,{
    redirect:'error', signal:AbortSignal.timeout(20000),
    headers:{Accept:'application/vnd.github+json','User-Agent':'afterplay-profile'}
  });
  if (!res.ok) throw new Error('Could not verify the public player ID');
  const user=await res.json();
  if (user.login?.toLowerCase()!==login.toLowerCase() || !Number.isSafeInteger(user.id) || user.id<1)
    throw new Error('Invalid public player ID');
  return user.id.toString(player==='compact'?36:10).toUpperCase();
}

// This client sends no credentials. Only aggregate counts reach the renderer.
export async function publicStats(login, request = fetch, {bytes = false} = {}) {
  checkLogin(login);
  async function get(path) {
    const res = await request('https://api.github.com' + path, {
      headers: {Accept: 'application/vnd.github+json', 'User-Agent': 'afterplay-profile'},
      redirect: 'error', signal: AbortSignal.timeout(20000)
    });
    if (!res.ok) throw new Error('GitHub public API returned ' + res.status);
    return res.json();
  }
  const count = value => {
    if (!Number.isSafeInteger(value) || value < 0) throw new Error('Invalid count');
    return value;
  };
  const user = await get('/users/' + login);
  if (user.login?.toLowerCase() !== login.toLowerCase()) throw new Error('Incorrect login');
  const repos = count(user.public_repos);
  const since = new Date(user.created_at).getUTCFullYear();
  if (!Number.isInteger(since)) throw new Error('Invalid account date');
  const commits = await get('/search/commits?q=author%3A' + login + '+is%3Apublic&per_page=1');
  if (commits.incomplete_results !== false) throw new Error('Incomplete public commit search');
  const ids = new Set(), byLanguage = new Map();
  for (let page = 1; page <= Math.ceil(repos / 100); page++) {
    const list = await get('/users/' + login + '/repos?type=owner&sort=full_name&per_page=100&page=' + page);
    if (!Array.isArray(list)) throw new Error('Invalid repository list');
    for (const item of list) {
      if (item.private !== false || item.visibility !== 'public' ||
          item.owner?.login?.toLowerCase() !== login.toLowerCase())
        throw new Error('Unexpected repository visibility or owner');
      if (ids.has(item.id)) throw new Error('Duplicate repository');
      ids.add(item.id);
      if (item.fork) continue;
      if (bytes) {
        if (!/^[\w.-]+$/.test(item.name || '') || ['.', '..'].includes(item.name))
          throw new Error('Invalid repository identifier');
        const sizes=await get('/repos/'+login+'/'+encodeURIComponent(item.name)+'/languages');
        for (const [language,n] of Object.entries(sizes))
          byLanguage.set(language,(byLanguage.get(language) || 0) + count(n));
      } else if (item.language)
        byLanguage.set(item.language, (byLanguage.get(item.language) || 0) + 1);
    }
  }
  if (ids.size !== repos) throw new Error('Repository list changed during collection');
  const languages = [...byLanguage].sort(([a,n], [b,m]) => m - n || a.localeCompare(b,'en'));
  return {repos, commits:count(commits.total_count), followers:count(user.followers), since, languages};
}
