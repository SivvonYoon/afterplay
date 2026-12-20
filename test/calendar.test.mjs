import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {solarTerm,timeZone} from '../calendar.mjs';
import {palace} from '../palace.mjs';
import {renderCard} from '../index.mjs';
import {offlineProfile} from '../test-support/profile.mjs';
import {refreshSeason} from '../screen.mjs';
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const stats={repos:5,commits:42,followers:3,since:2019,languages:[['C++',75],['Other',25]],languageUnit:'percent'};
const settings=read('.github/workflows/refresh.yml');
const config={...await offlineProfile(),theme:'palace',motion:true};

test('calendar-only runs cannot change statistics, layouts or owners',()=>{
  for(const layout of ['desktop','mobile']){
    const old=renderCard(config,stats,layout,22);
    assert.equal(refreshSeason(old,config,layout,22),old);
    assert.equal(refreshSeason(old,config,layout,23),renderCard(config,stats,layout,23));
    assert.throws(()=>refreshSeason(old,{...config,login:'someoneelse'},layout,23),/matching/);
    assert.throws(()=>refreshSeason(old,config,layout==='desktop'?'mobile':'desktop',23),/matching/);
  }
});

test('the schedule and calendar share one IANA zone',()=>{
  assert.match(settings,/cron:\s*['"]17 8,20 \* \* \*['"]/);
  assert.equal((settings.match(/^\s*timezone:/gm)||[]).length,1);
  assert.ok(new Intl.DateTimeFormat('en',{timeZone}).format(new Date()));
  assert.equal(solarTerm(new Date()),solarTerm(new Date(),timeZone));
});

test('Korean date boundaries, year rollover, leap year and local-day changes',()=>{
  const term=(s,tz='Asia/Seoul')=>solarTerm(new Date(s),tz);
  assert.equal(term('2026-12-21T14:59:59Z'),22);
  assert.equal(term('2026-12-21T15:00:00Z'),23);
  assert.equal(term('2026-12-21T13:00:00Z','America/Los_Angeles'),23);
  assert.equal(term('2026-12-21T13:00:00Z'),22);
  assert.equal(term('2027-01-01T00:00:00Z'),23);
  assert.equal(term('2027-01-05T00:00:00Z'),0);
  assert.equal(term('2028-01-05T00:00:00Z'),23);
  assert.equal(term('2028-02-29T00:00:00Z'),3);
  assert.equal(term('2026-02-03T15:00:00Z'),2);
  assert.throws(()=>term('2101-03-01T01:00Z'),/calendar/);
});

test('the full precomputed table has 24 ordered crossings per year',()=>{
  const table=JSON.parse(read('art/solar-terms.json'));
  for(let y=2024;y<=2100;y++) {
    assert.equal(table[y].length,24);
    for(const [i,t] of table[y].entries()) {
      assert.ok(Number.isInteger(t));
      if(i)assert.ok(t>table[y][i-1]);
      if(y>2024)assert.equal(solarTerm(new Date(t*60000),'Asia/Seoul'),i);
    }
  }
});

test('all 24 scenes have unique, discrete frames and a static reduced-motion fallback',()=>{
  const variants=new Set();
  for(let n=0;n<24;n++){
    const svg=palace(n,true,0,0,1);
    variants.add(svg);
    assert.equal((svg.match(/class="apFrame"/g)||[]).length,16);
    assert.equal((svg.match(/visibility="visible"/g)||[]).length,1);
    assert.match(svg,/prefers-reduced-motion:no-preference/);
    assert.match(svg,/steps\(1,end\)/);
    assert.doesNotMatch(svg,/opacity|<script|url\(|@import|<image/);
    assert.doesNotMatch(palace(n,false,0,0,1),/<style|animation/);
  }
  assert.equal(variants.size,24);
});

test('both layouts constrain every path and transform to the integral pixel grid',()=>{
  for (const layout of ['desktop','mobile']){
    for(let n=0;n<24;n++){
      const svg=renderCard(config,stats,layout,n);
      const paths=[...svg.matchAll(/ d="([^"]+)"/g)];
      assert.ok(paths.length>200);
      for (const [,path] of paths)assert.match(path,/^M(\d+) \d+h[1-9]\d*v[1-9]\d*H\1Z$/);
      for (const [,tr] of svg.matchAll(/transform="([^"]+)"/g))
        assert.match(tr,/^translate\(-?\d+ -?\d+\)( scale\([1-9]\d*\))?$/);
    }
    const planet=renderCard({...config,theme:'planet'},stats,layout);
    assert.doesNotMatch(planet,/id="palace"|animation/);
    assert.match(renderCard({...config,name:'김하늘'},stats,layout),/김하늘 on GitHub/);
    assert.throws(()=>renderCard({...config,name:'🌚'},stats,layout),/Hangul/);
  }
});
