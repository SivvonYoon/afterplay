import {readFileSync} from 'node:fs';
import {runs} from './grid.mjs';

// The roof, pillars and three arched doors are the Motive CC0 Gyeongbokgung
// icon sampled onto a 48 × 48 grid. Keep its mask independent of the palette.
const gate=JSON.parse(readFileSync(new URL('./art/gate.json',import.meta.url),'utf8'));
const palettes=[
  ['#ff99b2','#ffe4e0','#c879a2','#374372','#6978aa'], // petals
  ['#a6f479','#fff590','#469788','#213e57','#436f88'], // fireflies
  ['#fa8957','#ffd16b','#c95c55','#424468','#766289'], // leaves
  ['#b3dfff','#fff9ee','#829dd9','#414f82','#99bee4']  // snow
];
function rowsToPaths(rows) {
  const byColor=new Map();
  for (const [y,row] of rows.entries()) {
    for(let x=0;x<row.length;) {
      let end=x+1;
      while(end<row.length && row[end]===row[x]) end++;
      if(row[x]) byColor.set(row[x],(byColor.get(row[x])||'')+'M'+x+' '+y+'h'+(end-x)+'v1H'+x+'Z');
      x=end;
    }
  }
  return Array.from(byColor,([fill,d])=>runs(fill,d)).join('');
}

function paintGate(season,phase) {
  const [accent,light,,roof,tile]=palettes[season];
  const snow=season===3 && [1,2,4,5].includes(phase);
  const rows=gate.map((line,y)=>[...line].map((mark,x)=>{
    const dx=Math.min(x,47-x);
    const offset=y>=19?10:0, r=y-offset;
    switch(mark) {
      case ' ': return '';
      case 'T': case 't':
        if(r===15) return dx%3===1 ? '#b9f1d1' : '#4dc0aa';
        if(r===16) return dx%4===1 ? '#ffc66c' : '#a44b4c';
        if(mark==='T' && (r===7 || r===9 && offset || gate[y-1][x]===' '))
          return snow ? '#eaf4ff' : '#98afca';
        if(r===14) return snow ? '#c1e1ff' : '#7387ab';
        return (dx+Math.floor((r-8)*(24-dx)/10))%3===0 ? tile : roof;
      case 'P': return y===17?'#ffac67':'#e16852';
      case 'p': return dx%4===1 ? '#ab4149' : y%2 ? '#724445' : '#ffda86';
      case 'w': case 'W':
        if(y===27) return dx%4===2?'#efac6c':'#7d474d';
        if(y<30) return y===28?'#91545b':'#bd8267';
        if(y>=39) return y===39?'#8691b5':'#535679';
        if(mark==='W') return dx===7?'#827589':'#e2ba98';
        return (x+(y%2)*3)%7===0 ? '#c3a6a0' : ['#f4dfbc','#e7cca9','#eecfb0'][y%3];
      case 'G': return y>=39 ? '#7e7890' : '#99615b';
      case 'g': return y===38 ? '#563043' : (dx===23 && y<34 ? light : '#30213a');
      case 'E': return snow?'#d7edff':'#9a84a0';
      default: throw new Error('Unknown palace tile');
    }
  }));
  // Use the same cell grid for the trim and the lintels.
  for (let x=15;x<33;x++) rows[17][x]=x%2 ? '#227580' : '#52ac90';
  for (let x=10;x<38;x++) rows[27][x]=x%3===0?'#ffcf82':'#207e7b';
  for (const x of [9,16,31,38]) {
    rows[28][x]=accent;
    rows[29][x]='#feaf5d';
  }
  return rowsToPaths(rows);
}

const dots=[[3,2],[44,7],[9,0],[38,12],[15,3],[47,1],[0,10],[42,15],[7,8],[32,1],[22,6],[13,15],[36,8],[4,13],[27,2],[40,5]];
function weather(season,phase,frame) {
  const [accent,light,shadow]=palettes[season];
  const pixels=Array.from({length:48},()=>Array(56).fill(''));
  const count=[7,10,13,16,12,9][phase];
  const sway=[0,0,1,1,1,1,0,0,0,0,-1,-1,-1,-1,0,0];
  for(const [i,[base,shift]] of dots.slice(0,count).entries()) {
    const f=(frame+shift)%16;
    const x=base+4+sway[f]+sway[(f+i)%16];
    const y0=base<8 || base>39 ? (i*7+phase*3)%23+3 : 3+i%3;
    const y=y0+(season===1 ? 4+2*(i%4)+sway[(f+5)%16] : f);
    if(season===1) {
      if(f>12) continue;
      pixels[y][x]=f<3 || f>9 ? shadow : light;
      if (f>=4 && f<8) pixels[y+1][x]=accent;
    } else {
      // Dim the endpoints to keep the loop from popping across the scene.
      pixels[y][x]=f===0 || f===15 ? shadow : (i%2 ? light : accent);
      if(season!==3 && f>1 && f<14) pixels[y+1][x+sway[f]]=accent;
      if(season===3 && i%4===0 && f>4 && f<11) pixels[y][x+1]=light;
    }
  }
  return rowsToPaths(pixels);
}

export function palace(term,motion,x,y,scale) {
  if (!Number.isInteger(term) || term<0 || term>23) throw new RangeError('Invalid solar term');
  const season=Math.floor(((term+22)%24)/6), phase=(term+22)%6;
  let svg='<g id="palace" transform="translate('+x+' '+y+') scale('+scale+')">'+paintGate(season,phase);
  if(motion) svg+='<style>@media (prefers-reduced-motion:no-preference){@keyframes apStep{0%{visibility:visible}6.25%,100%{visibility:hidden}}.apFrame{animation:apStep 4s steps(1,end) infinite}}</style>';
  svg+='<g transform="translate(-4 0)">';
  for(let i=0;i<(motion?16:1);i++) {
    // Each frame contains integer geometry. Visibility changes in a single
    // step, so no interpolation or fractional transforms are possible.
    const timing=motion?' class="apFrame" style="animation-delay:-'+((16-i)%16*250)+'ms"':'';
    svg+='<g visibility="'+(i?'hidden':'visible')+'"'+timing+'>'+weather(season,phase,i)+'</g>';
  }
  return svg+'</g></g>';
}
