import {readFileSync} from 'node:fs';
import {occasionOn} from './occasions.mjs';

const calendar=JSON.parse(readFileSync(new URL('./art/solar-terms.json',import.meta.url),'utf8'));
const settings=readFileSync(new URL('./.github/workflows/refresh.yml',import.meta.url),'utf8');
export const timeZone=settings.match(/^\s*timezone:\s*['"]?([A-Za-z0-9._+\/-]+)/m)?.[1];
if (!timeZone) throw new Error('Specify an IANA time zone in the refresh workflow');

// Index zero is Sohan (285°). The scene changes on the local calendar day,
// including when the astronomical crossing is later than the morning build.
export function solarTerm(date=new Date(), zone=timeZone) {
  const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
  const today=fmt.format(date);
  const year=Number(today.slice(0,4));
  if(!calendar[year] || !calendar[year-1]) throw new RangeError('Solar calendar covers 2025–2100');
  for(const y of [year,year-1]) {
    for(let k=23;k>=0;k--) {
      if(fmt.format(calendar[y][k]*60000)<=today) return k;
    }
  }
  throw new Error('Incomplete solar calendar');
}

export function profileEvent(date=new Date(),zone=timeZone) {
  const term=solarTerm(date,zone);
  const day=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
  return occasionOn(day) ?? term;
}
