import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {crane} from '../winter.mjs';
import {cloudSmoke} from '../smoke.mjs';
import {eyelids} from '../eyelids.mjs';
import {palace} from '../palace.mjs';
import {wings} from '../wings.mjs';

function paint(fn,...args) {
  const cells=new Map();
  fn((x,y,color)=>{
    assert.ok(Number.isInteger(x) && Number.isInteger(y));
    assert.ok(x>=-8 && x<=47 && y>=0 && y<=45);
    assert.match(color,/^#[0-9a-f]{6}$/i);
    cells.set(x+','+y,color);
  },...args);
  return cells;
}

test('a continuous wisp starts at the pipe and the upper curls fade without covering the face',()=>{
  const {tiger}=JSON.parse(readFileSync(new URL('../art/kr-icons.json',import.meta.url),'utf8'));
  const frames=new Set(), low=[],high=[];
  for(let i=0;i<32;i++){
    const dots=paint(cloudSmoke,i);
    assert.ok(dots.has('3,30'));
    assert.notEqual(tiger.rows[31-tiger.top][3],'.');
    for(const [pos,color] of dots) {
      const [x,y]=pos.split(',').map(Number);
      if(x>=0)assert.equal(tiger.rows[y-tiger.top]?.[x]??'.','.',pos);
      if(y<14)high.push(parseInt(color.slice(1,3),16));
      if(y>=28)low.push(parseInt(color.slice(1,3),16));
    }
    frames.add(JSON.stringify([...dots]));
  }
  const mean=a=>a.reduce((s,n)=>s+n,0)/a.length;
  assert.equal(frames.size,32);
  assert.ok(mean(high)<mean(low)*.8);
  assert.ok(new Set(high).size>5);
  assert.deepEqual(paint(cloudSmoke,0),paint(cloudSmoke,32));
});

test('the tiger blinks with asymmetric eye masks and keeps the gat and muzzle fixed',()=>{
  for(const closed of [false,true]){
    const lid=paint(eyelids,closed);
    assert.ok(lid.has('18,22')&&lid.has('32,20'));
    for(const key of lid.keys()){
      const [x,y]=key.split(',').map(Number);
      assert.ok((x>=10 && x<=23 && y>=19 && y<=29)||(x>=26 && x<=39 && y>=16 && y<=26));
    }
    if(closed)assert.ok(![...lid.values()].includes('#ecd18e'));
  }
  assert.notDeepEqual(paint(eyelids,false),paint(eyelids,true));
});

test('both wings turn, the red crown stays clear, and there is one integer-grid loop',()=>{
  const frames=new Set();
  for(let i=0;i<32;i++){
    const dots=paint(crane,i);
    frames.add(JSON.stringify([...dots]));
    const crown=[...dots].filter(([p,c])=>c==='#d65047' && Number(p.split(',')[0])<14);
    assert.equal(crown.length,4);
  }
  assert.equal(frames.size,32);
  assert.deepEqual(paint(crane,0),paint(crane,32));
  for(const side of [0,1]){
    const meanY=phase=>{
      const v=[];wings((x,y)=>v.push(y),phase,side);
      return v.reduce((s,y)=>s+y,0)/v.length;
    };
    assert.ok(meanY(16)-meanY(0)>8);
  }
  for(const term of [0,1]){
    const live=palace(term,true,0,0,1);
    assert.equal((live.match(/class="apCloud"/g)||[]).length,32);
    assert.equal((live.match(/class="apWing"/g)||[]).length,term===0?32:0);
    assert.equal((live.match(/class="ap(?:Half|Closed)"/g)||[]).length,term===1?2:0);
    assert.ok(!/animation|apClosed|apHalf|visibility="hidden"/.test(palace(term,false,0,0,1)));
  }
});
