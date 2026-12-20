import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { playerNumber, readProfile, renderCard } from './index.mjs';
import { collectStats } from './aggregate.mjs';
import { profileEvent } from './calendar.mjs';
import { refreshSeason } from './screen.mjs';

const profile = readProfile();
const mode=(process.env.AFTERPLAY_INCLUDE_PRIVATE || 'false').toLowerCase();
if (!['true','false'].includes(mode)) throw new Error('Set AFTERPLAY_INCLUDE_PRIVATE to true or false');
const term=profileEvent();
const layouts=['desktop','mobile'];
const token=process.env.AFTERPLAY_TOKEN;
let output;
if (mode==='true' && !token?.trim() && process.env.GITHUB_ACTIONS==='true') {
  console.warn('::warning::Calendar only. Set AFTERPLAY_TOKEN in repository Actions secrets to refresh the selected statistics.');
  output=await Promise.all(layouts.map(async layout=>{
    const old=await readFile('cards/'+layout+'.svg','utf8');
    return [layout,refreshSeason(old,profile,layout,term)];
  }));
} else {
  let stats;
  try {
    profile.player=await playerNumber(profile);
    stats=await collectStats(profile.login,{includePrivate:mode==='true',token});
  } catch {
    console.error('Refresh stopped. Check the login, Actions settings and API availability. Existing cards were kept.');
    process.exit(1);
  }
  output=layouts.map(layout=>[layout,renderCard(profile,stats,layout,term)]);
  console.log('Statistics refreshed with '+stats.coverage+' coverage.');
}
await mkdir('cards', {recursive:true});
for (const [name, svg] of output) {
  await writeFile('cards/' + name + '.tmp', svg);
  await rename('cards/' + name + '.tmp', 'cards/' + name + '.svg');
}
console.log('Built desktop and mobile for @' + profile.login);
