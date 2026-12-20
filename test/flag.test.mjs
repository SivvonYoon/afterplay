import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('March 1 and August 15 share a full 3:2 flag and four distinct trigrams',()=>{
  const sprites=JSON.parse(readFileSync(new URL('../art/kr-icons.json',import.meta.url)));
  for(const key of ['independence','liberation']){
    const {palette,top,rows}=sprites[key];
    const color=(x,y)=>palette['abcdefghijklmnopqrstuvwxyz'.indexOf(rows[6+y-top][x])];
    const strokes=[[],[],[],[]],counts=[0,0,0,0],red='cd2e3a',blue='0047a0';
    const gaps=[[],[-1,1],[0],[-1,0,1]];
    for(let y=0;y<32;y++)for(let x=0;x<48;x++){
      const c=color(x,y);
      if((x-23.5)**2+(y-15.5)**2<=64){
        assert.ok([red,blue].includes(c));
        assert.notEqual(c,color(47-x,31-y));
      }else if(c!=='ffffff'){
        assert.equal(c,'000000');
        const q=(x>=24?1:0)+(y>=16?2:0);
        const u=Math.min(x,47-x)-11,v=Math.min(y,31-y)-7;
        const n=3*u+2*v,b=Math.round(n/8);
        assert.ok(Math.abs(n-8*b)<=1 && Math.abs(b)<=1 && Math.abs(v-b)<=3);
        if(v===b)strokes[q].push(b);
        counts[q]++;
      }
    }
    assert.deepEqual(counts,[21,19,20,18]);
    for(let q=0;q<4;q++)assert.deepEqual(strokes[q].sort((a,b)=>a-b),[-1,0,1].filter(b=>!gaps[q].includes(b)));
    assert.deepEqual([[23,9],[20,16],[27,15],[24,22]].map(([x,y])=>color(x,y)),[red,red,blue,blue]);
  }
});
