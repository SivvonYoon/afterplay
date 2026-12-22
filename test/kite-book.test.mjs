import test from 'node:test';
import assert from 'node:assert/strict';
import {originals} from '../palace.mjs';
import {blank} from '../art/pixels.mjs';
import {framesFor} from '../art/living.mjs';
import {kite,kitePose} from '../art/wind.mjs';

test('wind, lantern and book exposures share exact 1/32-second clock ticks',()=>{
  for(const id of ['children','childrenLotus','lotusLight','independence','liberation','hangul','constitution']){
    const [,step]=framesFor(id,originals);
    assert.ok(Number.isInteger(step*32/1000)&&step>0);
  }
});

test('the final pages spell ᄒᆞᆫ and 글 with a distinct arae-a above the final consonant',()=>{
  const [draw]=framesFor('hangul',originals);
  const rows=(cells,x)=>cells.slice(13,29).map(row=>row.slice(x,x+12)
    .map(c=>c==='#303853'?'#':'.').join(''));
  for(const i of [0,23,28,31]){
    const frame=draw(i/32);
    const left=rows(frame,8),right=rows(frame,28);
    assert.equal(left[0],'....####....');
    assert.equal(left[2],'.##########.');
    assert.deepEqual(left.slice(4,8),['....####....','...#....#...','...#....#...','....####....']);
    assert.deepEqual(left.slice(8,12),['............','.....##.....','.....##.....','............']);
    assert.deepEqual(left.slice(12),['..#.........','..#.........','..#.........','..#########.']);
    assert.deepEqual(right.slice(0,5),['..########..',...Array(4).fill('.........#..')]);
    assert.equal(right[6],'############');
    assert.deepEqual(right.slice(9),['..########..','.........#..','.........#..','..########..',
      '..#.........','..#.........','..########..']);
  }
});

function checkConnected(g,start){
  const dots=new Set();
  for(const [y,row] of g.entries())for(const [x,c] of row.entries())if(c){
    assert.ok(x>0&&x<47&&y>0&&y<45,'clipped streamer or paper');
    dots.add(x+48*y);
  }
  const todo=[start[0]+48*start[1]];
  while(todo.length){
    const i=todo.pop();
    if(dots.delete(i))for(const dir of [-49,-48,-47,-1,1,47,48,49])todo.push(i+dir);
  }
  assert.equal(dots.size,0,'floating dots or a disconnected tether');
}

test('both kites bank and climb on a fixed tether with two attached, trailing ribbons',()=>{
  for(const small of [false,true]){
    const [draw]=framesFor(small?'childrenLotus':'children',originals);
    const {anchor}=kitePose(0,small);
    const tilts=[],heights=[],positions=[],tips=new Set();
    for(let i=0;i<32;i++){
      const t=i/32,pose=kitePose(t,small),g=blank();
      const {x,y,width:w,height:h,point,knot:[kx,ky]}=pose;
      assert.deepEqual(pose.anchor,anchor);
      kite(g,t,small);
      checkConnected(g,anchor);
      const scene=draw(t);
      assert.equal(scene[Math.round(y)][Math.round(x)],'#303853');
      assert.equal(scene[anchor[1]][anchor[0]],'#e7d6b6');
      assert.equal(scene[ky][kx],'#eeb35f');
      const ends=g.flatMap((row,v)=>row.flatMap((c,u)=>c==='#eeb35f'&&v>ky?[u-kx]:[]));
      assert.equal(ends.length,2);
      tips.add(ends.join(','));
      tilts.push(point(w,-h)[1]-point(-w,-h)[1]);
      heights.push(Math.round(y));
      positions.push(Math.round(x));
    }
    assert.ok(tips.size>5);
    assert.ok(Math.min(...tilts)<0&&Math.max(...tilts)>0);
    for(const motion of [heights,positions]){
      assert.ok(Math.max(...motion)-Math.min(...motion)>=(small?2:8));
      for(let i=0;i<32;i++)assert.ok(Math.abs(motion[i]-motion[(i+1)%32])<=2);
    }
  }
});
