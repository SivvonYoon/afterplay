import test from 'node:test';
import assert from 'node:assert/strict';
import {originals,palace} from '../palace.mjs';
import {framesFor} from '../art/living.mjs';
import {blank,exposures} from '../art/pixels.mjs';
import {strike} from '../art/stories.mjs';
import {categories,hansik,occasionOn,occasions} from '../occasions.mjs';

const frames=id=>Array.from({length:32},(_,i)=>framesFor(id,originals)[0](i/32));
const area=grid=>grid.flat().filter(Boolean).length;
const rect=/^M(\d+) (\d+)h(\d+)v(\d+)H(\d+)Z$/;

// Reconstruct the actual serialized exposures, including hidden defaults,
// without relying on a screenshot, current date, or the host's CSS engine.
test('every held rectangle decodes to the original pixel for all 32 frames and the still fallback',()=>{
  for(const id of [...Object.keys(occasions),'fan','autumn']){
    const plan=framesFor(id,originals);
    if(!plan||!plan[1])continue;
    const [draw,ms]=plan;
    const actual=Array.from({length:33},blank),stack=[{indices:actual.map((_,i)=>i)}];
    for(const [tag] of exposures(draw,true,ms).matchAll(/<[^>]+>/g)){
      const parent=stack.at(-1);
      if(tag==='</g>'){stack.pop();continue;}
      const color=tag.match(/fill="(#[a-f0-9]{6})"/i)?.[1]??parent.color;
      if(tag.startsWith('<g')){
        let indices=parent.indices;
        if(tag.includes('apExposure')){
          const [,duration,cycle,delay]=tag.match(/apHold(\d+) (\d+)ms -(\d+(?:\.\d+)?)ms/);
          assert.equal(+cycle,32*ms);
          assert.ok(Number.isInteger(delay/ms));
          indices=indices.filter(i=>i===32?!tag.includes('visibility="hidden"'):(i+delay/ms)%32<+duration);
        }
        stack.push({indices,color});
        continue;
      }
      const [,x,y,w,h,end]=rect.exec(tag.match(/ d="(.*?)"/)[1]).map(Number);
      assert.ok(color && w>0 && h>0 && x===end && x+w<=48 && y+h<=48);
      for(const i of parent.indices)for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++){
        assert.equal(actual[i][v][u],'',id+' overlapping exposures');
        actual[i][v][u]=color;
      }
    }
    assert.equal(stack.length,1);
    for(let i=0;i<33;i++)assert.deepEqual(actual[i],draw((i%32)/32),id+' frame '+i);
  }
});

// A rigid grid translation may be lateral as the fabric turns in depth.
// Normalising each group independently catches any lost or altered stroke.
function symbol(img,color,quarter){
  const points=[];
  for(const [y,row] of img.entries())for(const [x,c] of row.entries()){
    if(c!==color)continue;
    if(color==='#000000'&&Number(x>=24)+2*Number(y>=22)!==quarter)continue;
    points.push([x,y]);
  }
  const [firstX,firstY]=points[0];
  return points.map(([x,y])=>[x-firstX,y-firstY]);
}

test('each trigram and the taegeuk keep their complete pixel pattern as the flag folds',()=>{
  for(const id of ['independence','liberation']){
    const src=originals.get(id);
    const keys=[0,1,2,3].map(q=>['#000000',q]).concat([['#cd2e3a'],['#0047a0']]);
    assert.deepEqual(framesFor(id,originals,false)[0](0),src);
    for(const frame of frames(id)){
      for(let y=38;y<48;y++)for(let x=0;x<48;x++)if(src[y][x])assert.equal(frame[y][x],src[y][x]);
      assert.deepEqual(frame.map(row=>row[0]),src.map(row=>row[0]));
      for(const [color,q] of keys)assert.deepEqual(symbol(frame,color,q),symbol(src,color,q));
      const combined=grid=>symbol(grid.map(r=>r.map(c=>c==='#0047a0'?'#cd2e3a':c)),'#cd2e3a');
      assert.deepEqual(combined(frame),combined(src));
    }
  }
});

test('a travelling fold changes the fly width and corner lag, without gaps or a reset frame',()=>{
  const all=frames('independence');
  const edge=(g,y)=>g[y].findLastIndex(Boolean);
  const widths=all.map(g=>edge(g,21));
  assert.ok(Math.max(...widths)-Math.min(...widths)>=3);
  assert.ok(all.some(g=>edge(g,9)-edge(g,34)>0));
  assert.ok(all.some(g=>edge(g,9)-edge(g,34)<0));
  const crest=x=>all.map(g=>g.findIndex(row=>row[x]));
  const lowest=x=>crest(x).indexOf(Math.max(...crest(x)));
  assert.ok(lowest(23)<lowest(32)&&lowest(32)<lowest(38));
  for(const [i,frame] of all.entries()){
    for(let y=9;y<=33;y++){
      assert.ok(frame[y].slice(0,edge(frame,y)+1).every(Boolean),'gap inside the cloth');
      assert.ok(Math.abs(edge(frame,y)-edge(all[(i+1)%32],y))<=1,'fly jumps at '+i);
    }
  }
});

test('the folding guard stays on its pin, water moves behind trees, and both books settle on their original text',()=>{
  for(const id of ['fan','dano']){
    const f=frames(id);
    assert.ok(area(f[7])<area(f[0])/4);
    assert.deepEqual(f[15],f[0]);
    assert.notDeepEqual(f[18],f[22]);
    for(const img of f)assert.deepEqual(img.slice(36),f[0].slice(36));
  }
  for(const id of ['dawn','founding']){
    const f=frames(id);
    assert.notDeepEqual(f[0].slice(31),f[8].slice(31));
    assert.deepEqual(f[0].slice(0,31),f[8].slice(0,31));
    if(id==='founding')for(const img of f)assert.equal(img[35][6],originals.get(id)[35][6]);
  }
  for(const id of ['hangul','constitution']){
    const f=frames(id);
    assert.ok(area(f[6])<area(f[0])*.6);
    assert.notDeepEqual(f[18],f[0]);
    for(const img of f.slice(23))assert.deepEqual(img,originals.get(id));
  }
});

test('the rabbit paw and the head of each pestle share a lift on both Chuseok variants',()=>{
  for(const id of ['harvest','harvestFounding']){
    const all=frames(id);
    for(const right of [false,true]){
      const tips=new Set();
      for(const [i,img] of all.entries()){
        const {wrist:[x,y],tip:[a,b]}=strike(i/16,right);
        assert.equal(img[y][x],right?'#504f77':'#ffeae1');
        assert.equal(img[b][a],'#743841');
        assert.equal(b-y,4);
        tips.add(b);
        if(b===27)assert.ok(strike(i/16,!right).tip[1]<24);
      }
      assert.equal(Math.max(...tips),27);
      assert.equal(Math.min(...tips),18);
    }
  }
});

test('the couple approaches from opposite banks, then meets on the arch',()=>{
  const f=frames('bridge');
  const xs=(img,c)=>img.flatMap(row=>row.flatMap((a,x)=>a===c?[x]:[]));
  for(const [color,sign] of [['#55bdba',1],['#ef7486',-1]]){
    const midpoint=img=>{
      const x=xs(img,color);
      return (Math.min(...x)+Math.max(...x))/2;
    };
    for(const img of f)assert.ok(xs(img,color).length>=8);
    assert.ok(sign*(midpoint(f[0])-midpoint(f[17]))>=13);
  }
  assert.equal(f[0][16][23],'#ffdab0');
  assert.equal(f[0][16][24],'#ffdab0');
  assert.notDeepEqual(f[14].slice(26),f[19].slice(26));
});

test('clouds are independent of the action and still mode disables all motion',()=>{
  for(const id of ['autumn','dawn','founding','hansik','bridge','daeboreum','harvest','harvestFounding','children']){
    const key=id==='autumn'?18:id;
    assert.match(palace(key,true,0,0,1),/class="apDrift"/);
    assert.match(palace(key,true,0,0,1),/apWind 32s steps\(64,end\)/);
  }
  for(const id of Object.keys(occasions))assert.doesNotMatch(palace(id,false,0,0,1),/animation|<style|class="apDrift"/);
  for(const id of ['lotusLight','childrenLotus']){
    const f=frames(id);
    assert.notDeepEqual(f[0],f[8]);
    assert.equal(f[0][1][24],'#ffc668');
  }
});

test('recurring holidays are separate from traditions and the calendar has no election overrides',()=>{
  assert.equal(Object.values(categories).filter(x=>x==='holidays').length,13);
  assert.equal(categories.hansik,'customs');
  assert.equal(occasions.carnation[0],'어버이날');
  assert.equal(occasions.teachers[0],'스승의 날');
  assert.notDeepEqual(frames('teachers')[0],originals.get('carnation'));
  for(const date of ['2025-06-03','2026-06-03','2028-04-12'])assert.equal(occasionOn(date),null);
  assert.equal(hansik(2029),'2029-04-05');
  for(let year=2025;year<=2100;year++){
    const day=hansik(year);
    assert.match(day,/^\d{4}-04-0[456]$/);
    assert.equal(occasionOn(day),'hansik');
  }
});
