import { appendFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { playerNumber, readProfile, renderCard } from './index.mjs';
import { collectStats, reportFailure, checkPrivateCommitAccess } from './aggregate.mjs';
import { collectActivity, guardCoverage, describeDecline } from './activity.mjs';
import { profileEvent } from './calendar.mjs';
import { refreshSeason } from './screen.mjs';

const profile = readProfile();
const mode=(process.env.AFTERPLAY_INCLUDE_PRIVATE || 'false').toLowerCase();
if (!['true','false'].includes(mode)) throw new Error('Set AFTERPLAY_INCLUDE_PRIVATE to true or false');
const term=profileEvent();
const layouts=['desktop','mobile'];
const token=process.env.AFTERPLAY_TOKEN;
const combined=mode==='true';
const actions=process.env.GITHUB_ACTIONS==='true';
const previous=layout=>readFile('cards/'+layout+'.svg','utf8');
let output;
try {
  profile.player=await playerNumber(profile);
  const stats=await collectStats(profile.login,{includePrivate:combined,token});
  if(combined && actions) {
    const old=await previous('desktop').catch(error=>{if(error.code!=='ENOENT')throw error;return ''});
    try { guardCoverage(old,profile.login,stats); }
    catch (error) {
      console.warn('::warning::Scope check. '+await describeDecline(old,profile.login,stats));
      if(process.env.GITHUB_EVENT_NAME==='workflow_dispatch' && error.message==='Commit coverage decreased')
        console.warn('::warning::Access check. '+await checkPrivateCommitAccess(profile.login,token));
      throw error;
    }
  }
  Object.assign(stats,await collectActivity(profile.login,stats,{token}));
  output=layouts.map(layout=>[layout,renderCard(profile,stats,layout,term)]);
  console.log('Statistics refreshed with '+stats.coverage+' coverage.');
} catch(error) {
  const reason=reportFailure(error);
  if(!actions||!combined) {
    console.error('Refresh stopped. '+reason+' Existing cards were kept.');
    process.exit(1);
  }
  console.warn('::warning::Calendar only. '+reason+' Existing statistics were kept.');
  output=await Promise.all(layouts.map(async layout=>
    [layout,refreshSeason(await previous(layout),profile,layout,term)]));
  // Preserve the seasonal schedule, but never mark a failed token check green.
  if(token?.trim() && process.env.GITHUB_OUTPUT)
    await appendFile(process.env.GITHUB_OUTPUT,'incomplete=true\n');
}
await mkdir('cards', {recursive:true});
for (const [name, svg] of output) {
  await writeFile('cards/' + name + '.tmp', svg);
  await rename('cards/' + name + '.tmp', 'cards/' + name + '.svg');
}
console.log('Built desktop and mobile for @' + profile.login);
