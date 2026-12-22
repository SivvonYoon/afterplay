import { appendFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { readProfile, renderCard } from './index.mjs';
import { personalize, publicReader, embed } from './personalize.mjs';
import { collectStats, reportFailure, checkPrivateCommitAccess } from './aggregate.mjs';
import { collectActivity, guardCoverage, describeDecline } from './activity.mjs';
import { profileEvent } from './calendar.mjs';
import { refreshSeason } from './screen.mjs';

let profile = readProfile();
const mode=(process.env.AFTERPLAY_INCLUDE_PRIVATE || 'false').toLowerCase();
if (!['true','false'].includes(mode)) throw new Error('Set AFTERPLAY_INCLUDE_PRIVATE to true or false');
const term=profileEvent();
const layouts=['desktop','mobile'];
const token=process.env.AFTERPLAY_TOKEN;
const combined=profile.showStats && mode==='true';
const actions=process.env.GITHUB_ACTIONS==='true';
const previous=layout=>readFile('cards/'+layout+'.svg','utf8');
let output;
try {
  const read=publicReader(profile.login,{publicToken:actions?process.env.AFTERPLAY_PUBLIC_TOKEN:undefined});
  profile=await personalize(profile,read);
  const request=combined?fetch:read;
  const stats=profile.showStats?await collectStats(profile.login,{includePrivate:combined,token,request}):{};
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
  if(profile.showStats)Object.assign(stats,await collectActivity(profile.login,stats,{
    token,request,showRank:profile.showRank,showStreak:profile.showStreak
  }));
  output=layouts.map(layout=>[layout,renderCard(profile,stats,layout,term)]);
  console.log(profile.showStats?'Statistics refreshed with '+stats.coverage+' coverage.':'Profile only. Statistics skipped.');
} catch(error) {
  const reason=reportFailure(error);
  if(!actions||!combined||!profile.name||!Array.isArray(profile.focus)||
     !profile.showRank||!profile.showStreak||!profile.showStreakDates) {
    console.error('Refresh stopped. '+reason+' Existing cards were kept.');
    process.exit(1);
  }
  console.warn('::warning::Calendar only. '+reason+' Existing statistics were kept.');
  output=await Promise.all(layouts.map(async layout=>
    [layout,refreshSeason(await previous(layout),profile,layout,term)]));
  // Preserve the seasonal schedule, but never mark a failed token check green.
  if(process.env.GITHUB_OUTPUT)
    await appendFile(process.env.GITHUB_OUTPUT,'incomplete=true\n');
}
await mkdir('cards', {recursive:true});
for (const [name, svg] of output) {
  await writeFile('cards/' + name + '.tmp', svg);
  await rename('cards/' + name + '.tmp', 'cards/' + name + '.svg');
}
console.log('Built desktop and mobile for @' + profile.login);
if(actions && process.env.GITHUB_STEP_SUMMARY) {
  const snippet=embed(profile.login,process.env.GITHUB_REPOSITORY,process.env.GITHUB_REF_NAME);
  await appendFile(process.env.GITHUB_STEP_SUMMARY,
    '### 프로필 README에 넣기 · Embed in your profile README\n\n```html\n'+snippet+'\n```\n');
}
