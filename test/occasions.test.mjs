import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {symbols,occasions,occasionOn} from '../occasions.mjs';
import {profileEvent,solarTerm} from '../calendar.mjs';
import {palace,subject} from '../palace.mjs';
import {renderCard,refreshSeason} from '../screen.mjs';
import {offlineProfile} from '../test-support/profile.mjs';

const daily={
  dawn:'0101', independence:'0301', work:'0501', children:'0505', carnation:'0508 0515',
  memorial:'0606', constitution:'0717', liberation:'0815', founding:'1003', hangul:'1009', winterTree:'1225'
};
const additions={
  2025:{pouch:'0127 0128 0129 0130',daeboreum:'0212',independence:'0303',hansik:'0405',
    childrenLotus:'0505',lotusLight:'0506',dano:'0531',vote:'0603',bridge:'0829',harvest:'1005 1006 1007 1008'},
  2026:{pouch:'0216 0217 0218',independence:'0302',daeboreum:'0303',hansik:'0406',lotusLight:'0524 0525',
    vote:'0603',dano:'0619',liberation:'0817',bridge:'0819',harvest:'0924 0925 0926',founding:'1005'},
  2027:{pouch:'0206 0207 0208 0209',daeboreum:'0221',hansik:'0406',work:'0503',lotusLight:'0513',
    dano:'0609',constitution:'0719',bridge:'0808',liberation:'0816',harvest:'0914 0915 0916',
    founding:'1004',hangul:'1011',winterTree:'1227'},
  2028:{pouch:'0126 0127 0128',daeboreum:'0210',hansik:'0405',vote:'0412',lotusLight:'0502',
    dano:'0528',bridge:'0826',harvest:'1002 1004 1005',harvestFounding:'1003'}
};

test('calendar fixtures cover every day of 2025–2028, including overlaps and ordinary dates',()=>{
  let count=0;
  for(const [year,events] of Object.entries(additions)){
    const expect=new Map();
    for(const [key,md] of [...Object.entries(daily),...Object.entries(events)])
      for(const day of md.split(' '))expect.set(day,key);
    for(let t=Date.UTC(+year,0,1);t<Date.UTC(+year+1,0,1);t+=86400000){
      const iso=new Date(t).toISOString().slice(0,10);
      assert.equal(occasionOn(iso),expect.get(iso.slice(5).replace('-',''))??null,iso);
      count++;
    }
  }
  assert.equal(count,1461);
});

test('occasions use the requested civil day, then return to the current term',()=>{
  const t=new Date('2027-02-05T15:00:00Z');
  assert.equal(profileEvent(t,'Asia/Seoul'),'pouch');
  assert.equal(profileEvent(t,'America/Los_Angeles'),solarTerm(t,'America/Los_Angeles'));
  const after=new Date('2027-02-09T15:00:00Z');
  assert.equal(profileEvent(after,'Asia/Seoul'),solarTerm(after,'Asia/Seoul'));
  assert.equal(occasionOn('2026-09-25'),'harvest');
  assert.equal(occasionOn('2025-07-31'),null);
  assert.equal(occasionOn('2030-02-03'),'pouch');
});

test('every registered icon is used and seasonal and special cards share one rendering path',async()=>{
  const icons=JSON.parse(readFileSync(new URL('../art/kr-icons.json',import.meta.url),'utf8'));
  assert.equal(new Set(symbols).size,24);
  assert.equal(symbols[22],'gate');
  assert.deepEqual(new Set([...symbols,...Object.keys(occasions)]),new Set(['gate',...Object.keys(icons)]));
  for(const [key,icon] of Object.entries(icons)){
    assert.ok(icon.top>=0 && icon.rows.length+icon.top<=48,key);
    assert.ok(icon.rows.every(row=>row.length===48),key);
    assert.ok(icon.palette.every(c=>/^[0-9a-f]{6}$/i.test(c)),key);
  }
  const p={...await offlineProfile(),theme:'palace',motion:true};
  const stats={repos:11,commits:999,followers:0,since:2020,languages:[]};
  for(const layout of ['mobile','desktop']){
    const previous=renderCard(p,stats,layout,22);
    for(const id of Object.keys(occasions)){
      const svg=renderCard(p,stats,layout,id);
      assert.ok(svg===refreshSeason(previous,p,layout,id),id);
      assert.ok(svg.includes('data-symbol="'+id+'"'));
      assert.ok(!/undefined|NaN|Infinity/.test(svg));
      assert.equal(svg.includes('animation-delay'),id!=='memorial');
    }
  }
  for(const id of [24,-1,0.5,'0','toString','__proto__',''])assert.throws(()=>subject(id),RangeError);
  assert.ok(!palace('memorial',true,0,0,1).includes('<style>'));
});
