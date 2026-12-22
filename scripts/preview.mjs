// An offline fixture. Never contact GitHub, look up the owner or write to cards/.
import {mkdir,writeFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {pathToFileURL} from 'node:url';
import {readProfile,renderCard} from '../index.mjs';
import {pickSkills} from '../skills.mjs';
import {profileEvent,timeZone} from '../calendar.mjs';

export function preview(args,variable){
  const {values,positionals}=parseArgs({args,allowPositionals:true,options:{
    date:{type:'string'},zone:{type:'string'},still:{type:'boolean'},help:{type:'boolean'}
  }});
  if(values.help)return null;
  if(positionals.length>1)throw Error('Supply one profile key');
  const login=positionals[0]??'example';
  const cfg=readProfile(undefined,login,variable);
  const date=values.date;
  let scene;
  if(date!==undefined){
    const noon=new Date(date+'T12:00:00Z');
    if(!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(+noon)||noon.toISOString().slice(0,10)!==date)
      throw Error('Use a valid YYYY-MM-DD calendar date');
    if(values.zone!==undefined)throw Error('Use --date for a civil day or --zone for the current instant');
    scene=profileEvent(noon,'UTC');
  }else scene=profileEvent(new Date(),values.zone??timeZone);
  const demo=(v,fallback)=>v===undefined||v==='auto'?fallback:v;
  const profile={...cfg,name:demo(cfg.name,'김나래 Narae Kim'),focus:demo(cfg.focus,['Pixel art','Game development']),
    inventory:pickSkills(cfg,['javascript','python','rust','git','blender','vscode']),
    player:/^\d+$/.test(cfg.player)?cfg.player:'000',motion:cfg.motion&&!values.still};
  const stats={repos:12,commits:345,since:2024,rank:'B',languageUnit:'percent',
    languages:[['JavaScript',52],['Python',30],['Rust',18]],
    streak:{current:3,longest:7,currentRange:{start:'2025-03-01',end:'2025-03-03'},
      longestRange:{start:'2025-01-01',end:'2025-01-07'}}};
  return ['desktop','mobile'].map(layout=>[layout,renderCard(profile,stats,layout,scene)]);
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const cards=preview(process.argv.slice(2),process.env.AFTERPLAY_PROFILE);
  if(!cards)console.log('node scripts/preview.mjs [login] [--date YYYY-MM-DD | --zone IANA] [--still]');
  else {
    const dir=new URL('../.preview/',import.meta.url);
    await mkdir(dir,{recursive:true});
    for(const [layout,svg] of cards)await writeFile(new URL(layout+'.svg',dir),svg);
    const html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
      '<title>afterplay · 미리보기 · Offline preview</title><style>body{color:#aebdd5;background:#0e1020;font:16px system-ui;margin:4vw auto;max-width:864px}img{display:block;max-width:100%;margin:18px auto}a{color:#81f5cd}</style>'+
      '<p>예시 데이터 · Sample data</p>'+cards.map(([layout])=>'<a href="'+layout+'.svg">'+layout+
        '<img width="'+(layout==='desktop'?864:432)+'" src="'+layout+'.svg" alt="'+layout+'"></a>').join('');
    await writeFile(new URL('index.html',dir),html);
    console.log('Offline preview · .preview/index.html');
  }
}
