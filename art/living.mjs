import {blank,copy,pen,tau,ease,exposures} from './pixels.mjs';
import {labor,lotus,lovers,pound} from './stories.mjs';

const banks={
  autumn:[[2,8,'c','d'],[35,12,'g','i',true]],
  dawn:[[4,13,'c','d'],[33,19,'f','h',true]],founding:[[4,13,'c','d']],
  daeboreum:[[35,16,'d','e',true],[2,25,'f','g']],
  hansik:[[27,13,'b','c',true]],children:[[34,9,'b','d'],[2,24,'i','d']],
  harvest:[[35,10,'c','d',true],[1,14,'e','d']],
  bridge:[[34,32,'k','l',true],[2,33,'f','l']]
};
banks.harvestFounding=banks.harvest;
const cloud=['.....aaa....','..aaaddaaa..','.adddaaddda.','aaaddaaaadda','...aaaaaaaaa','.......ddddd'];
const behind={
  autumn:[32,10,6,'b'],hansik:[31,11,5,'a'],dawn:[24,16,9,'a'],founding:[24,16,9,'a'],
  harvest:[23.5,19,15.5,'a'],harvestFounding:[23.5,19,15.5,'a'],daeboreum:[24,19,15,'a']
};
// Put the sky behind moving subjects. Clouds share a 64-cell strip,
// one whole dot per step. Waves and actors run on their own clocks.
function scenery(id,source,colors,motion) {
  const sky=blank(),front=copy(source),strip=blank();
  const [cx,cy,r,fill]=behind[id]||[0,0,-1,''];
  const moon=id.startsWith('harvest');
  for(const [x,y,a,b,flip] of banks[id]){
    const [light,dark]=[colors[a],colors[b]];
    pen(strip).stamp(x,y,cloud,{a:light,d:dark},flip);
    if(id==='bridge')continue;
    for(let v=y;v<y+6;v++)for(let u=x;u<x+12;u++){
      const c=front[v][u];
      if(c===light||c===dark)front[v][u]=Math.hypot(u-cx,v-cy)<=r?colors[fill]:'';
    }
  }
  if(r>0)for(let y=0;y<48;y++)for(let x=0;x<48;x++){
    const c=front[y][x];
    if(Math.hypot(x-cx,y-cy)>r+1)continue;
    if(c===colors[fill]||c===colors.b){
      sky[y][x]=c;front[y][x]='';
    }else if(moon&&y>=15&&y<=33&&c)sky[y][x]=colors.a;
  }
  const clouds=exposures(()=>strip,false);
  const weather='<svg width="48" height="46" overflow="hidden"><g'+(motion?' class="apDrift"':'')+'>'+
    (motion?'<g transform="translate(-64 0)">'+clouds+'</g>':'')+clouds+'</g></svg>';
  return {front,back:exposures(()=>sky,false)+weather};
}

function tide(cells,source,colors,id,t){
  const [blue,dark,deep,foam,amber,gold,light]=[...(id==='dawn'?'klmngeo':'rstukgv')].map(c=>colors[c]);
  const sea=new Set([blue,dark,deep,foam,amber,gold,light]);
  for(let y=31;y<=40;y++){
    const j=y-31,phase=t*tau,shift=j*.93;
    const center=24+Math.round(Math.sin(shift+phase*2)+Math.sin(shift*2-phase));
    const width=1+Math.round(1.3*(1+Math.cos(shift*2.4-2*phase)));
    for(let x=0;x<48;x++){
      if(!sea.has(source[y][x]))continue;
      const swell=Math.sin(x*.32+shift-phase)+.7*Math.sin(x*.8-shift*2+phase*2);
      const dx=Math.abs(x-center);
      cells[y][x]=dx<=width?(swell>.62?light:dx===width||swell<-.7?amber:gold):
        swell>1.36?foam:swell>.4?blue:swell>-.61?dark:deep;
    }
  }
}

// The hoist never moves. Vertical displacements are integral and shared
// within each printed emblem. The mugunghwa below the cloth stay planted.
function flag(source,t){
  if(!t)return source;
  const cells=blank(),wind=Math.min(1,Math.sin(t*Math.PI)*3);
  const offset=(u,v)=>{
    const angle=tau*(t-u/56-.075*v/32);
    return wind*(u/47)*(2.05*Math.sin(angle)+.52*Math.sin(2*angle));
  };
  // The edges ripple continuously. The five symbols never shear across a
  // printed stroke. Shift each one by the wave at its own centre instead.
  for(let x=0;x<48;x++){
    const top=6+Math.round(offset(x,0)),bottom=37+Math.round(offset(x,31));
    for(let y=top;y<=bottom;y++){
      const angle=tau*(t-x/56-.16*(y-6)/32);
      const valley=wind*Math.min(1,x/10)*(.85*Math.cos(angle)+.15*Math.cos(2*angle));
      cells[y][x]=valley<-.61?'#e1e6f4':valley<-.36?'#eaf0fa':valley<-.09?'#f5f8ff':'#ffffff';
    }
    for(let y=6;y<38;y++){
      const c=source[y][x];
      if(c==='#ffffff')continue;
      const dy=c==='#000000'?offset(x<24?11:36,y<22?7:24):offset(23.5,15.5);
      cells[y+Math.round(dy)][x]=c;
    }
  }
  for(let y=38;y<48;y++)for(let x=0;x<48;x++)if(source[y][x])cells[y][x]=source[y][x];
  return cells;
}

// Sample the painted paper between ribs in polar coordinates, so the
// guard sticks meet at the pin. After opening the ribs stay locked.
function fold(source,t){
  const spread=1-.94*(ease((t-.04)/.18)-ease((t-.27)/.17));
  const beat=Math.sin(tau*2*Math.max(0,(t-.5)*2));
  const tilt=.22*beat,depth=1-.31*Math.abs(beat);
  if(spread===1 && !beat)return source;
  const cells=blank();
  for(let y=0;y<48;y++)for(let x=0;x<48;x++){
    if(y>=36||y<=15 && (x<11||x>36)){cells[y][x]=source[y][x];continue;}
    const dy=(36-y)/depth,dx=x-23.5-tilt*dy;
    const theta=Math.atan2(dx,dy)/spread;
    if(Math.abs(theta)>1.49)continue;
    const r=Math.hypot(dx,dy),u=Math.round(23.5+r*Math.sin(theta)),v=Math.round(36-r*Math.cos(theta));
    if(u<0||u>47||v<13||v<=15&&(u<11||u>36))continue;
    cells[y][x]=source[v][u];
  }
  const p=pen(cells);
  if(spread<.46){
    const w=Math.max(1,Math.round(19*spread));
    for(const s of [-1,1]){
      const a=23.5+s*.5,b=23.5+s*(w-.5);
      p.line(a,35,b,14+Math.floor(w*.1),s>0?'#986050':'#efae56');
      if(w<4)p.line(a,35,a,14,s>0?'#be7944':'#ffe0a6');
    }
  }
  return cells;
}

function book(source,t,red){
  // The first frame and the long reading pause reproduce the actual page.
  if(!t || t>=.69)return source;
  const cells=copy(source),p=pen(cells);
  const cover=red?'#a43542':'#345279',edge=red?'#702a44':'#243257';
  const paper='#fff5d9',gold='#eeb35f',shade='#e7d6b6',ink='#986050';
  const opening=t<.16?1-ease(t/.16):ease((t-.22)/.18);
  const leaf=ease((t-.41)/.27);
  if(opening<1){
    for(let y=6;y<41;y++)for(let x=0;x<24;x++)cells[y][x]='';
    if(t>.16){
      p.box(25,10,16,25,paper);
      for(let j=0;j<5;j++)p.line(28,14+4*j,36+j%3,14+4*j,'#c08d6a');
    }
    const span=Math.cos(opening*Math.PI),w=Math.round(19*Math.abs(span)),s=Math.sign(span);
    const lift=Math.round(4*Math.sin(opening*Math.PI));
    p.box(23,9,2,29,edge);
    p.box(23,37,21,2,edge);
    p.line(25,37,41,37,shade);
    if(t>.16){p.box(24,9,1,28,shade);p.box(25,9,16,2,paper);}
    for(let i=0;i<=w;i++){
      const a=24+s*i,up=Math.round(lift*i/(w||1));
      for(let j=0;j<=28;j++){
        const u=Math.round(19*i/(w||1));
        let c=span<0?source[9+j][Math.max(4,23-u)]||shade:cover;
        if(span<0&&t>.16&&u>1&&u<18&&j<26)c=j%4===0&&j>1&&u>4&&u<16?ink:paper;
        if(span>=0){
          if(u<=1||u===19||j===28)c=edge;
          else if(u===3||u===17||j===2||j===25)c=gold;
          else if(u>=12&&u<16&&j>=4&&j<18)c=u===14&&j%3===0?ink:paper;
          else if(u<4&&j%5===0)c=paper;
        }
        p.put(a,9+j-up,c);
      }
    }
  }else if(leaf<1){
    p.box(6,11,15,24,paper);
    for(let j=0;j<6;j++)p.line(8,13+4*j,18-j%3,13+4*j,ink);
    if(leaf<.5){p.box(25,10,16,25,paper);for(let j=0;j<5;j++)p.line(28,14+4*j,36+j%3,14+4*j,ink);}
    const width=Math.round(18*Math.cos(leaf*Math.PI)),bend=Math.sin(leaf*Math.PI);
    if(width<0){for(let x=6;x<24+width;x++)for(let j=0;j<25;j++)cells[10+j][x]=source[10+j][x];}
    for(let i=0;i<=Math.abs(width);i++){
      const f=i/Math.max(1,Math.abs(width)),x=width<0?23-i:24+i;
      const y=10-Math.round(6*bend*Math.sin(f*2));
      p.box(x,y,1,26,Math.abs(width)===i?gold:i<2?shade:paper);
      if(width>=0 && f>.15 && f<.85)for(let j=0;j<5;j++)p.put(x,y+4+4*j,'#b18e80');
      if(width<0 && f<.94)for(let j=0;j<25;j++)p.put(x,y+j,source[10+j][23-Math.round(f*17)]||paper);
    }
  }
  return cells;
}

const cache=new Map();
export function framesFor(id,sprites,motion=true){
  const source=sprites.get(id==='teachers'?'carnation':id);
  if(id==='work')return [labor,200];
  if(id==='lotusLight'||id==='childrenLotus')return [t=>lotus(t,id==='childrenLotus'),175];
  if(id==='teachers')return [()=>{
    const cells=copy(source),p=pen(cells);
    p.box(6,35,13,5,'#547fa4');p.box(20,35,13,5,'#547fa4');
    for(let i=0;i<13;i++)for(const x of [7+i,31-i])p.box(x,33+Math.floor(i/6),1,5,'#fff5d9');
    p.line(19,35,19,39,'#b48c79');
    p.line(26,37,38,28,'#cb7957');p.line(27,37,39,28,'#ffd587');
    return cells;
  },0];
  if(id==='independence'||id==='liberation')return [t=>flag(source,t),175];
  if(id==='fan'||id==='dano')return [t=>fold(source,t),170];
  if(id==='constitution'||id==='hangul')return [t=>book(source,t,id==='constitution'),195];
  if(!banks[id])return null;
  const colors=sprites.colors[id];
  const moon=id.startsWith('harvest'),sea=id==='dawn'||id==='founding',bridge=id==='bridge';
  const {front,back}=scenery(id,source,colors,motion);
  return [t=>{
    const cells=bridge?lovers(t):copy(front);
    if(moon)pound(cells,front,t*2);
    if(sea)tide(cells,source,colors,id,t);
    return cells;
  },moon?140:sea?200:bridge?200:0,back];
}

export function living(id,motion,sprites){
  const key=id+motion;
  if(cache.has(key))return cache.get(key);
  const plan=framesFor(id,sprites,motion);
  if(!plan)return null;
  const [draw,step,back='']=plan;
  const svg=back+exposures(draw,motion&&step>0,step);
  cache.set(key,svg);
  return svg;
}
