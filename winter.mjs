// Native pixel layers for the winter embroidery and the folk tiger.
// An eight-cell margin to the left of the pipe lets the cloud open out.
import {eyelids} from './eyelids.mjs';
import {cloudSmoke} from './smoke.mjs';
import {wings} from './wings.mjs';

const cream='#fff5d9', sand='#e7d6b6', slate='#7485a2', gold='#eeb35f', ochre='#c07a40';
const ink='#191c32', blue='#303853', red='#d65047';
const cloud=['          bbb      ','       bbb   bbb   ','   bbbb  aaab   bbb','aaa       bbbbb   a','             aaaaa '];

function sky(dot,phase) {
  for(let y=6;y<=18;y++)for(let x=27;x<=39;x++) {
    if((x-33)**2+(y-12)**2<=42)dot(x,y,y>14?'#a43542':red);
  }
  // A low bank of silk-thread clouds leaves the red crown clear at all times.
  for(const [j,line] of cloud.entries())for(const [i,c] of [...line].entries()){
    const x=(i+phase)%32;
    if(c!==' ')for(const u of [x,x+32])if(u>0&&u<47)dot(u,38+j,c==='b'?'#8199b8':'#54668d');
  }
  for(const [x,y] of [[4,31],[18,8],[41,7],[22,35]])dot(x,y,cream);
}

export function crane(dot,phase) {
  const angle=phase*Math.PI/16;
  // Travel is shared by every joint. The feet lag the breast slightly.
  const x0=-Math.round(Math.sin(angle)), y0=Math.round(1.25*Math.cos(angle-.65));
  const foot=Math.round(1.5*Math.sin(angle-.75));
  const cell=(x,y,c)=>dot(Math.round(x)+x0,Math.round(y)+y0,c);
  function line(c,...p) {
    for(let i=2;i<p.length;i+=2) {
      const [x,y,a,b]=p.slice(i-2,i+2),n=Math.max(1,Math.abs(a-x),Math.abs(b-y));
      for(let j=0;j<=n;j++)cell(x+(a-x)*j/n,y+(b-y)*j/n,c);
    }
  }
  // Legs and tail stream behind the dark secondary feathers.
  line(ochre,24,29,28,34,36,38+foot,40,38+foot);
  line(gold,22,28,26,34,33,40+foot,37,40+foot);
  for(let j=0;j<4;j++)line(blue,23,27+j,31-j,28+j,36-j*2,31+j);
  line(slate,25,28,34,31);
  wings((x,y,c)=>cell(x+1+Math.round(Math.max(0,15-x)/5), y>28?28+Math.round((y-28)*0.72):y+Math.round(Math.max(0,26-y)*.4), c),phase,0);
  for(const [j,row] of [
    '     wwwwww    ','   wwwwwwwwwb  ','  wwwwwwbwwwbb ',' wwwwwwwwwbbbbb',
    ' wwwwwwwbwbbbs ','  wwwwwwwbbs   ','   bbbbbbs     ','    ssss       '
  ].entries())for(const [i,c] of [...row].entries())if(c!==' ')cell(13+i,22+j,c==='w'?cream:c==='s'?slate:sand);
  wings(cell,phase,1);
  // The crown, beak and neck stay on top of the receding wing.
  line('#b3cfda',20,28,15,23,14,18,11,16,7,18);
  line(cream,19,28,14,23,13,19,10,17,6,18);
  line(ink,17,24,15,22,14,18,11,15,7,16);
  line(red,7,15,10,15);
  cell(8,16,cream);
  line(gold,7,17,2,20);
}

export const winterCSS='@keyframes apWing{0%{visibility:visible}3.125%,100%{visibility:hidden}}'+
  '.apWing{animation:apWing 2s steps(1,end) infinite}.apCloud{animation:apWing 4s steps(1,end) infinite}[data-symbol=crane] .apCloud{animation-duration:16s}'+
  // Binary fractions of the cycle keep the two eyelid layers in sync after a full day.
  '@keyframes apLid{0%,57.03125%,60.9375%,100%{visibility:hidden}55.46875%,59.375%{visibility:visible}}'+
  '@keyframes apShut{0%,59.375%,100%{visibility:hidden}57.03125%{visibility:visible}}'+
  '.apHalf{animation:apLid 4s steps(1,end) infinite}.apClosed{animation:apShut 4s steps(1,end) infinite}';

export function winterLayers(icon,motion,encode) {
  const bird=icon==='crane';
  if(!bird && icon!=='tiger')return '';
  const duration=bird?2000:4000, name=bird?'apWing':'apCloud';
  let svg='';
  if(bird)for(let i=0;i<(motion?32:1);i++){
    const attrs=motion?' class="apCloud" style="animation-delay:-'+((32-i)%32*500)+'ms"':'';
    svg+='<g'+(i?' visibility="hidden"':'')+attrs+'>'+encode(sky,i)+'</g>';
  }
  for(let i=0;i<(motion?32:1);i++){
    const attrs=motion?' class="'+name+'" style="animation-delay:-'+((32-i)%32*duration/32)+'ms"':'';
    svg+='<g'+(i?' visibility="hidden"':'')+attrs+'>'+encode(bird?crane:cloudSmoke,i)+'</g>';
  }
  if(!bird && motion)for(const state of [false,true])
    svg+='<g visibility="hidden" class="'+(state?'apClosed':'apHalf')+'">'+encode(eyelids,state)+'</g>';
  return svg;
}
