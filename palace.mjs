import {motionCSS} from './art/pixels.mjs';
import {living} from './art/living.mjs';
import {winterCSS,winterLayers} from './winter.mjs';
import {readFileSync} from 'node:fs';
import {runs} from './grid.mjs';
import {symbols,occasions} from './occasions.mjs';

// The roof, pillars and three arched doors are the Motive CC0 Gyeongbokgung
// icon sampled onto a 48 × 48 grid. Keep its mask independent of the palette.
const gate=JSON.parse(readFileSync(new URL('./art/gate.json',import.meta.url),'utf8'));
const palettes=[
  ['#ff99b2','#ffe4e0','#c879a2','#374372','#6978aa'], // petals
  ['#a6f479','#fff590','#469788','#213e57','#436f88'], // fireflies
  ['#fa8957','#ffd16b','#c95c55','#424468','#766289'], // leaves
  ['#b3dfff','#fff9ee','#829dd9','#414f82','#99bee4']  // snow
];
// Six phases per season, beginning with Ipchun. Each column follows the
// same term in the profile and the gallery.
const kinds=[
  ['petal','rain','rise','petal','spark','shower'],
  ['glow','rise','wind','glow','rise','glow'],
  ['leaf','wind','dew','leaf','dew','frost'],
  ['wind','snow','snow','spark','frost','flurry']
];
const colors=[
  ['#ffafd6','#8fbfff','#cbe798','#ff90ab','#b3f5ec','#70dcd5'],
  ['#a6f479','#d2ed82','#fbc065','#f8fca0','#ffbb6e','#ff9559'],
  ['#ffbd67','#eca761','#dbf5fc','#ff8153','#8fccff','#d6e0ff'],
  ['#c3d7ff','#9ccfff','#b3dfff','#fff5bf','#81c1fc','#d9eaff']
];
export function skyAccent(season,phase) {
  return colors[season][phase];
}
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
  const accent=skyAccent(season,phase),kind=kinds[season][phase];
  const [,light,,roof,tile]=palettes[season];
  const rim=kind==='frost'?'#d4eaff':(kind==='dew'?'#a9cedc':'#98afca');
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
          return snow ? '#eaf4ff' : rim;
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
const sway=[0,0,1,1,1,1,0,0,0,0,-1,-1,-1,-1,0,0];
function offset(kind,f,i) {
  if(kind==='rain') return [2-Math.floor(f/4),f];
  if(kind==='shower') return [0,2*f];
  if(kind==='wind' || kind==='flurry') return [Math.floor(f/2)-4,kind==='wind'?Math.floor(f/3):f];
  if(kind==='rise') return [sway[f],15-f];
  if(kind==='dew' || kind==='spark' || kind==='frost') return [0,5+i%9];
  if(kind==='glow') return [sway[f],4+2*(i%4)+sway[(f+5)%16]];
  return [sway[f]+sway[(f+i)%16],f];
}
function particle(season,phase,f,i,draw) {
  const kind=kinds[season][phase],base=skyAccent(season,phase);
  const [,light,shadow]=palettes[season];
  const peak=f>=5 && f<=9;
  if(kind==='spark'||kind==='frost'||kind==='dew'){
    if(f>11) return;
    draw(0,0,peak?light:(f<3||f>9?shadow:base));
    if(f===7 || f===8) {
      if(kind!=='dew') { draw(-1,0,base); draw(1,0,base); }
      if(kind!=='frost') { draw(0,-1,base); draw(0,1,base); }
    }
  } else if(kind==='rain' || kind==='shower'){
    draw(0,0,base); draw(0,-1,shadow);
    if(kind==='shower') draw(0,-2,shadow);
  } else if(kind==='glow' || kind==='rise'){
    if(f>12) return;
    draw(0,0,f<3 || f>9 ? shadow : light);
    if(peak) draw(0,1,base);
  } else {
    draw(0,0,f<2 || f>13?shadow:(i%2?light:base));
    if(kind==='snow' || kind==='flurry') {
      if(i%4===0 && peak)draw(1,0,light);
    } else if(f>1 && f<14)draw(kind==='wind'?-1:sway[f],kind==='wind'?0:1,base);
  }
}

function weather(season,phase,frame,icon) {
  const pixels=Array.from({length:48},()=>Array(56).fill(''));
  // Leave the pole, cloth and kite line clear of particles.
  const banner=icon==='independence'||icon==='liberation';
  if(banner){
    const f=(frame+7)%16,y=4+2*f;
    pixels[y][53]=palettes[season][f<2||f>13?2:0];
    if(f>2 && f<13)pixels[y+1][53+sway[f]]=palettes[season][1];
  }
  const count=[7,10,13,16,12,9][phase];
  for(const [i,[base,shift]] of dots.slice(0,count).entries()) {
    const f=(frame+shift)%16;
    const [dx,dy]=offset(kinds[season][phase],f,i);
    const x=base+4+dx;
    const y=(base<8 || base>39 ? (i*7+phase*3)%23+3 : 3+i%3)+dy;
    particle(season,phase,f,i,(a,b,color)=>{
      if(icon==='tiger' && x+a<48 && y+b>=6 && y+b<34)return;
      if(icon==='crane' && x+a<23 && y+b>=12 && y+b<22)return;
      if(banner && x+a<52 && y+b>=1 && y+b<45)return;
      if(icon==='children' && x+a>=8 && x+a<45)return;
      if(icon==='childrenLotus' && x+a<22 && y+b<31)return;
      if(y+b>0 && y+b<45 && x+a>=0 && x+a<56) pixels[y+b][x+a]=color;
    });
  }
  return rowsToPaths(pixels);
}

// A second, finer layer spans the full nameplate. Every particle advances
// through integer cells. It fades by palette steps before its loop resets.
function sky(season,phase,frame,layout) {
  const small=layout==='mobile';
  const w=small?216:432, h=small?72:94;
  const kind=kinds[season][phase];
  const quiet=['#97618c','#778953','#9b6265','#7083ac'][season];
  const count=[22,29,38,40,32,26][phase];
  const batches=new Map();
  function dot(x,y,color,size=1) {
    if(x<4 || y<4 || x+size>w-4 || y+size>h-2) return;
    const path='M'+x+' '+y+'h'+size+'v'+size+'H'+x+'Z';
    batches.set(color,(batches.get(color)||'')+path);
  }
  for(let i=0;i<(small?Math.ceil(count/2):count);i++) {
    const f=(frame+7*i+phase)%16;
    const base=6+(i*97+phase*11)%(w-12);
    // The symbol's own particles cover the same right-hand region in the gallery.
    if (base>=(small?151:304) && base<(small?204:416)) continue;
    const [dx,dy]=offset(kind,f,i);
    const x=base+dx*2;
    const start=(i*31+Math.floor(i/3)*7+phase*13)%(h-10);
    const speed=small?1:1+i%2;
    const y=5+(start+speed*dy)%(h-10);
    const nearText=x<(small?146:260) && (small
      ? y>=9 && y<22 || y>=28 && y<43 || y>=49 && y<64
      : y>=12 && y<26 || y>=31 && y<58 || y>=65 && y<82);
    const size=small || nearText || i%3===0 || kind==='rain' || kind==='shower' ? 1 : 2;
    particle(season,phase,f,i,(a,b,color)=>{
      if(nearText && (a||b)) return;
      dot(x+a*size,y+b*size,nearText?quiet:color,size);
    });
  }
  return Array.from(batches,([color,d])=>runs(color,d)).join('');
}

const glyphs=JSON.parse(readFileSync(new URL('./art/kr-icons.json',import.meta.url),'utf8'));
const keys='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@?';
const credits={
  haetae:'Adapted from Sadopaul, Haetae statue in front of Gwanghwamun in 2026. Pixel adaptation CC BY-SA 4.0. https://commons.wikimedia.org/wiki/File:Haetae_statue_in_front_of_Gwanghwamun_in_2026.jpg · https://creativecommons.org/licenses/by-sa/4.0/',
  smile:'국립경주박물관 경주 얼굴무늬 수막새. 공공누리 제1유형. Pixel adaptation. https://gyeongju.museum.go.kr/kor/html/sub04/0402.html?mng_no=395&amp;mode=V',
  shoes:'국립중앙박물관 운혜. 공공누리 제1유형. Pixel adaptation. https://www.museum.go.kr/MUSEUM/contents/M0502000000.do?relicId=110025&amp;schM=view',
  norigae:'국립중앙박물관 밀화신선도 노리개. 공공누리 제1유형. Pixel adaptation. https://www.museum.go.kr/MUSEUM/contents/M0502000000.do?relicId=211252&amp;schM=view',
  pouch:'국립중앙박물관 두루주머니. 공공누리 제1유형. Pixel adaptation. https://www.museum.go.kr/MUSEUM/contents/M0502000000.do?relicId=35835898&amp;schM=view'
};
function decode(id) {
  const {top,rows,palette}=glyphs[id];
  const decoded=Array.from({length:48},()=>Array(48).fill(''));
  for(const [y,line] of rows.entries()) decoded[top+y]=[...line].map(c=>c==='.'?'':'#'+palette[keys.indexOf(c)]);
  return decoded;
}
export const originals=new Map(Object.keys(glyphs).map(id=>[id,decode(id)]));
originals.colors=Object.fromEntries(Object.entries(glyphs).map(([id,{palette}])=>[id,
  Object.fromEntries(palette.map((hex,i)=>[keys[i],'#'+hex]))]));
const sprites=new Map([...originals].map(([id,r])=>[id,rowsToPaths(r)]));
export function subject(term) {
  if(Number.isInteger(term) && term>=0 && term<24)return symbols[term];
  if(typeof term==='string' && Object.hasOwn(occasions,term))return term;
  throw new RangeError('Invalid solar term or occasion');
}

// A firefly crosses the outer stroke of an actual title glyph, disappears
// behind that stroke and its shadow, then reappears in the next gap.
const orbit=[[-3,-6],[-2,-7],[0,-7],[2,-6],[3,-5],[4,-3],[4,-1],[3,1],
  [2,3],[0,4],[-2,4],[-4,3],[-5,2],[-5,0],[-5,-2],[-4,-4]];
export function fireflies(frame,anchors=[]) {
  return anchors.map(({x,y,unit},i)=>{
    const phase=(frame+[0,5,11][i])%16;
    const [dx,dy]=orbit[phase],size=phase<4&&unit>=3?2:1;
    const px=x+Math.round(dx*unit/2),py=y+Math.round(dy*unit/2);
    const color=phase<3?'#fff598':phase<6||phase>13?'#c0ea87':phase<10?'#7cb67a':'#83cd87';
    const dot=(a,b,w,c)=>runs(c,'M'+a+' '+b+'h'+w+'v'+w+'H'+a+'Z');
    const wings=phase<4?dot(px-1,py,1,'#659777')+dot(px+size,py+size-1,1,'#659777'):'';
    return '<g data-flight="'+i+'">'+wings+dot(px,py,size,color)+'</g>';
  }).join('');
}

function detail(id,i) {
  const pixels=Array.from({length:48},()=>Array(48).fill(''));
  const dot=(x,y,c)=>{if(x>=0&&x<48&&y>=1&&y<46)pixels[y][x]=c};
  if(id==='magpie' && i===10)dot(30,22,'#303853');
  const accents={
    pouch:[24,27],nacre:[19,30],norigae:[24,19],shoes:[21,18],smile:[31,25],
    lantern:[24,25],dancheong:[24,22],lotus:[19,15],peony:[27,24],
    celadon:[16,10],moonjar:[17,22],teacup:[18,7],drum:[12,20],
    winterTree:[14,10]
  };
  if(accents[id] && i>=3 && i<10){
    const [x,y]=accents[id];
    dot(x,y,i<5||i>8?'#ffdc90':'#fff9e3');
    if(i===6||i===7)for(const [dx,dy]of[[0,1],[0,-1],[1,0],[-1,0]])dot(x+dx,y+dy,'#fff3bf');
  }
  return rowsToPaths(pixels);
}

// The hoist has its own two-dot mast in the left margin. It never follows
// the fabric or occupies a column of the 3:2 field.
const mast=runs('#7a7c9b','M1 5h1v39H1Z')+runs('#dedcee','M2 5h1v39H2Z')+
  runs('#de8a42','M1 1h2v4H1ZM0 2h4v2H0Z')+runs('#ffdb76','M1 1h1v3H1ZM2 2h1v1H2Z')+
  runs('#ffdf91','M1 6h2v1H1ZM1 37h2v1H1Z');

export function palace(term,motion,x,y,scale,{layout, gallery=false, first=true, anchors=[]}={}) {
  const icon=subject(term);
  const date=typeof term==='number'?term:occasions[term][2];
  const season=Math.floor(((date+22)%24)/6),phase=(date+22)%6;
  const id=gallery?'term-'+term:'palace';
  const layer=(left,paths)=>'<g transform="translate('+left+' '+y+') scale('+scale+')">'+paths+'</g>';
  const art=icon==='gate'?paintGate(season,phase):icon==='crane'?'':living(icon,motion,originals)??sprites.get(icon);
  const winter=icon==='tiger'||icon==='crane';
  function encode(draw,index){
    const cells=Array.from({length:48},()=>Array(56).fill(''));
    draw((a,b,c)=>{
      if(!Number.isInteger(a)||!Number.isInteger(b)||a< -8||a>47||b<0||b>=46)
        throw new RangeError('Pixel outside winter motif: '+[a,b]);
      cells[b][a+8]=c;
    },index);
    return rowsToPaths(cells);
  }
  const credit=credits[icon]?'<desc>'+credits[icon]+'</desc>':'';
  let svg='<g id="'+id+'" data-symbol="'+icon+'">'+credit+layer(x,art);
  if(icon==='independence'||icon==='liberation')svg+=layer(x-3*scale,mast);
  if(icon==='memorial')return svg+'</g>';
  if(motion && first) svg+='<style>@media (prefers-reduced-motion:no-preference){@keyframes apStep{0%{visibility:visible}6.25%,100%{visibility:hidden}}.apFrame{animation:apStep 4s steps(1,end) infinite}'+(gallery||!winter&&living(icon,motion,originals)?motionCSS:'')+(winter || gallery && term===20?winterCSS:'')+'}</style>';
  if(winter)svg+=layer(x-8*scale,winterLayers(icon,motion,encode));
  for(let i=0;i<(motion?16:1);i++) {
    // Each frame contains integer geometry. Visibility changes in a single
    // step, so no interpolation or fractional transforms are possible.
    const timing=motion?' class="apFrame" style="animation-delay:-'+((16-i)%16*250)+'ms"':'';
    const ambient=layout && season===1 ? fireflies(i,anchors) : '';
    const extra=layout?sky(season,phase,i,layout)+ambient:'';
    const motif=icon==='gate'||winter?'':layer(x,detail(icon,i));
    svg+='<g visibility="'+(i?'hidden':'visible')+'"'+timing+'>'+layer(x-4*scale,weather(season,phase,i,icon))+motif+extra+'</g>';
  }
  return svg+'</g>';
}
