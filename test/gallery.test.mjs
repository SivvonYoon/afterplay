import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderSeason,seasons,renderFestivals,summerPreview} from '../gallery.mjs';
import {renderCard,refreshSeason} from '../screen.mjs';
import {palace} from '../palace.mjs';
import {offlineProfile} from '../test-support/profile.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const profile={...await offlineProfile(),theme:'palace',motion:true};
const stats={repos:12,commits:123,followers:5,languages:[['C++',100]],languageUnit:'percent',since:2024};
const layouts=['desktop','mobile'];

test('the README shows both gallery sizes and explains all 24 terms exactly once',()=>{
  const doc=read('README.md');
  const terms=new Set();
  for(const [season,{id,entries}] of seasons.entries()){
    for(const [name] of entries) {
      assert.equal(doc.split('| **'+name+'** |').length,2,name);
      terms.add(name);
    }
    for(const layout of layouts) {
      const path='cards/seasons/'+id+'-'+layout+'.svg';
      assert.ok(doc.includes('./'+path));
      const file=read(path);
      assert.ok(file.includes(layout==='desktop'?'viewBox="0 0 432 90"':'viewBox="0 0 216 168"'));
      assert.equal(file===renderSeason(season,layout),true,'Rebuild with node gallery.mjs: '+path);
      const ids=[...file.matchAll(/id="term-(\d+)"/g)].map(m=>Number(m[1]));
      assert.deepEqual(ids,entries.map((_,i)=>(season*6+i+2)%24));
      assert.equal(file.match(/<style>/g).length,1);
      assert.equal(file.match(/class="apFrame"/g).length,6*16);
      assert.equal(file.match(/visibility="visible"/g).length,6);
      assert.doesNotMatch(file,/<script|foreignObject|<image|href=|url\(|@import|undefined|NaN|Infinity/i);
      for(const [,path] of file.matchAll(/ d="([^"]+)"/g))
        assert.match(path,/^M(\d+) \d+h[1-9]\d*v[1-9]\d*H\1Z$/);
    }
  }
  assert.equal(terms.size,24);
});

test('each preview contains the same motif and sixteen local weather frames as the full header',()=>{
  for(let term=0;term<24;term++){
    const standalone=palace(term,true,0,0,1,{gallery:true,first:false});
    const frames=standalone.slice(0,-4).split(/<g visibility="(?:visible|hidden)" class="apFrame" [^>]+>/).slice(1)
      .map(s=>s.slice(0,-4));
    assert.equal(frames.length,16);
    for(const layout of layouts){
      const full=palace(term,true,0,0,1,{layout});
      const motif=standalone.slice(standalone.indexOf('>')+1,standalone.indexOf('<g visibility="visible" class="apFrame"'));
      assert.ok(full.replace(/<style>.*?<\/style>/,'').includes(motif));
      for(const frame of frames) assert.ok(full.includes(frame));
    }
  }
});

test('the holiday gallery, winter close-up and fireflies are the exact local renders',()=>{
  const doc=read('README.md');
  function checked(name,result) {
    const path='cards/seasons/'+name+'.svg';
    assert.ok(doc.includes('./'+path));
    assert.ok(read(path)===result,'Rebuild with node gallery.mjs: '+path);
    assert.ok(!/<script|foreignObject|<image|href=|url\(|@import|undefined|NaN|Infinity/i.test(result));
    for(const [,d] of result.matchAll(/ d="([^"]+)"/g))assert.match(d,/^M(\d+) \d+h[1-9]\d*v[1-9]\d*H\1Z$/);
  }
  checked('winter-pair',renderSeason(3,'pair'));
  for(const layout of layouts){
    const summer=summerPreview(layout),holidays=renderFestivals(layout);
    checked('fireflies-'+layout,summer);
    checked('holidays-'+layout,holidays);
    const customs=renderFestivals(layout,'customs');
    checked('customs-'+layout,customs);
    assert.equal((customs.match(/data-symbol=/g)||[]).length,6);
    assert.equal((summer.match(/data-flight=/g)||[]).length,(layout==='mobile'?2:3)*16);
    assert.equal((holidays.match(/data-symbol=/g)||[]).length,13);
    assert.equal((holidays.match(/class="apFrame"/g)||[]).length,12*16);
  }
});

test('bilingual names restore the original arcade headline and keep the Korean name in the account row',()=>{
  const p={...profile,player:'01',name:'윤 시 원 Yoon Siwon',login:'SivvonYoon'};
  for(const layout of layouts){
    const card=renderCard(p,stats,layout,22);
    const plain=renderCard({...p,name:'Yoon Siwon'},stats,layout,22);
    const title=svg=>svg.match(/<g fill="#6e549b">.*?<\/g><g fill="#fff6e7">.*?<\/g>/)?.[0];
    assert.ok(title(card));
    assert.equal(title(card),title(plain));
    assert.ok(card.includes('윤 시 원 Yoon Siwon on GitHub'));
    assert.ok(card.includes('fill="#8676ab"'));
    const account=card.slice(card.indexOf('fill="#8676ab"')).match(/<g fill="#72f7cd">(.*?)<\/g>/)[1];
    assert.ok([...account.matchAll(/v(\d+)H/g)].every(m=>m[1]==='2'));
    assert.ok(card.indexOf('<!--/afterplay-->')<card.indexOf('fill="#6e549b"'));
    for (let i=0;i<24;i++)
      assert.equal(refreshSeason(card,p,layout,i)===renderCard(p,stats,layout,i),true);
  }
});
