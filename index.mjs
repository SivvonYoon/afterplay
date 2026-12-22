import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { sequenceNumber } from './players.mjs';
import { cleanText, supportedText } from './hangul.mjs';
import { pickSkills } from './skills.mjs';

export { renderCard, inventoryNames } from './screen.mjs';

const loginPattern = /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i;

export function checkLogin(login) {
  if (typeof login !== 'string' || !loginPattern.test(login) || login.includes('--'))
    throw new Error('Expected a GitHub username');
  return login;
}

// The fork's owner is authoritative. Actors, upstream settings, and manual
// dispatch inputs cannot point a workflow at a different person's profile.
export function ownerLogin(env=process.env,remote=()=>{
  try{return execFileSync('git',['remote','get-url','origin'],{
    cwd:new URL('.',import.meta.url),encoding:'utf8',stdio:['ignore','pipe','ignore']
  }).trim()}catch{return ''}
}) {
  if(env.GITHUB_ACTIONS==='true'){
    const owner=checkLogin(env.GITHUB_REPOSITORY_OWNER);
    if(env.GITHUB_REPOSITORY?.split('/')[0]?.toLowerCase()!==owner.toLowerCase())
      throw Error('Repository and owner disagree');
    return owner;
  }
  if(env.AFTERPLAY_LOGIN)return checkLogin(env.AFTERPLAY_LOGIN);
  const match=remote().match(/^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([^/]+)\/[^/]+\/?$/i);
  if(!match)throw Error('Set AFTERPLAY_LOGIN or use a GitHub origin');
  return checkLogin(match[1]);
}

const preferences = new Set([
  'name','focus','inventory','skills','addSkills','excludeSkills','skillLimit',
  'player','theme','motion','hearts','showStats','showRank','showStreak','showStreakDates'
]);
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function parseSettings(json,source){
  try { return JSON.parse(json); }
  catch { throw Error('Invalid JSON in '+source+'. Check quotation marks and trailing commas.'); }
}

export function settingsFor(file,login,overrides={}){
  checkLogin(login);
  if(!file||typeof file!=='object'||Array.isArray(file))throw Error('Expected profile settings');
  // Older single-account files are read only for their original owner.
  const profiles=file.profiles??(file.login?{[file.login]:file}:{});
  if(!profiles||typeof profiles!=='object'||Array.isArray(profiles))throw Error('Invalid profiles map');
  const keys=Object.keys(profiles).filter(k=>k.toLowerCase()===login.toLowerCase());
  if(keys.length>1)throw Error('Duplicate profile owner');
  const local=keys.length?profiles[keys[0]]:{};
  if(!object(local))throw Error('Invalid profile settings');
  // A variable on the fork may change presentation, never the account or the data source.
  if(!object(overrides)||Object.keys(overrides).some(key=>!preferences.has(key)))
    throw Error('Use a single object of display options in AFTERPLAY_PROFILE. See the README.');
  const entry={...local,...overrides};
  if(Object.hasOwn(overrides,'skills')&&!Object.hasOwn(overrides,'inventory')) delete entry.inventory;
  if(Object.hasOwn(overrides,'inventory')&&!Object.hasOwn(overrides,'skills')) delete entry.skills;
  if(entry.skills!==undefined&&entry.inventory!==undefined)throw Error('Use either skills or inventory');
  const {name,focus,inventory,skills,addSkills,excludeSkills,skillLimit,
    player='sequence',theme='palace',motion=true,hearts=2.5,
    showStats=true,showRank=true,showStreak=true,showStreakDates=true}=entry;
  const config={login,name,focus,inventory:skills===undefined?inventory:skills,addSkills,excludeSkills,skillLimit,
    player,theme,motion,hearts,showStats,showRank,showStreak,showStreakDates};
  // Fail before any network access. Never include the user's input in a workflow error.
  for(const field of ['motion','showStats','showRank','showStreak','showStreakDates'])
    if(typeof config[field]!=='boolean')throw Error(field+' must be true or false');
  if(!['palace','planet'].includes(theme))throw Error('theme must be palace or planet');
  if(typeof hearts!=='number'||!Number.isInteger(hearts*2)||hearts<0||hearts>3)
    throw Error('hearts must be 0 to 3 in half-heart steps');
  if(typeof player!=='string'||!(/^[0-9]{1,10}$/.test(player)||['sequence','github','compact'].includes(player)))
    throw Error('player must be sequence, github, compact or a quoted number');
  const fits=(s,n)=>typeof s==='string'&&supportedText(cleanText(s))&&cleanText(s).length<=n;
  if(name!==undefined&&!fits(name,80))throw Error('name must use 1–80 Hangul or printable ASCII characters');
  if(focus!==undefined&&focus!=='auto'&&(!Array.isArray(focus)||focus.length>6||focus.some(s=>!fits(s,120))))
    throw Error('focus must be auto or up to six lines of 1–120 Hangul or printable ASCII characters');
  for(const field of ['skills','inventory','addSkills','excludeSkills','skillLimit'])
    if(entry[field]===null)throw Error(field+' cannot be null');
  pickSkills(config,[]);
  return config;
}

export function readProfile(file=new URL('./profile.json',import.meta.url),login=ownerLogin(),variable=process.env.AFTERPLAY_PROFILE) {
  const settings=parseSettings(readFileSync(file,'utf8').replace(/^\uFEFF/,''),'profile.json');
  return settingsFor(settings,login,variable?.trim()?parseSettings(variable,'AFTERPLAY_PROFILE'):{});
}

// Fetch only the account owner's public identifier. A viewer is never tracked.
export async function playerNumber({login,player='sequence'},request=fetch,account) {
  checkLogin(login);
  if(typeof player==='string' && /^[0-9]{1,10}$/.test(player)) return player;
  if (!['sequence','github','compact'].includes(player)) throw new Error('Invalid player number option');
  let user=account;
  if(!user){
    const res=await request('https://api.github.com/users/'+login,{
      redirect:'error', signal:AbortSignal.timeout(20000),
      headers:{Accept:'application/vnd.github+json','User-Agent':'afterplay-profile'}
    });
    if (!res.ok) throw new Error('Could not verify the public player ID');
    user=await res.json();
  }
  if (user.login?.toLowerCase()!==login.toLowerCase() || !Number.isSafeInteger(user.id) || user.id<1)
    throw new Error('Invalid public player ID');
  if(player==='sequence')return sequenceNumber(user.id,request);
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
