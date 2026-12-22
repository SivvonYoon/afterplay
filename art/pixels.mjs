import {runs} from '../grid.mjs';

export const blank=()=>Array.from({length:48},()=>Array(48).fill(''));
export const copy=grid=>grid.map(row=>row.slice());
export const tau=Math.PI*2;
export const ease=t=>(1-Math.cos(Math.PI*Math.min(1,Math.max(0,t))))/2;

export function pen(cells) {
  const put=(x,y,c)=>{
    x=Math.round(x); y=Math.round(y);
    if(x>=0&&x<48&&y>=0&&y<46)cells[y][x]=c;
  };
  function line(x,y,u,v,c) {
    const n=Math.ceil(Math.max(1,Math.abs(u-x),Math.abs(v-y)));
    for(let i=0;i<=n;i++)put(x+(u-x)*i/n,y+(v-y)*i/n,c);
  }
  function box(x,y,w,h,c){
    for(let i=0;i<h;i++)line(x,y+i,x+w-1,y+i,c);
  }
  function oval(x,y,rx,ry,c){
    for(let j=Math.ceil(y-ry);j<=y+ry;j++){
      const dx=Math.sqrt(Math.max(0,1-((j-y)/ry)**2))*rx;
      const a=Math.ceil(x-dx),b=Math.floor(x+dx);
      if(a<=b)line(a,j,b,j,c);
    }
  }
  function stamp(x,y,pattern,colors,flip=false){
    for(const [j,row] of pattern.entries())for(const [i,k] of [...row].entries())
      if(colors[k])put(x+(flip?row.length-1-i:i),y+j,colors[k]);
  }
  return {put,line,box,oval,stamp};
}

// Compress a stack of native pixel frames into held exposures. A color
// which stays put for N frames is drawn once, including across the loop.
// Only visibility changes. Every rectangle stays on the same integer grid.
const count=32;
export const motionCSS='@keyframes apWind{from{transform:translateX(0)}to{transform:translateX(64px)}}'+
  '.apDrift{animation:apWind 32s steps(64,end) infinite}'+Array.from({length:count-1},(_,i)=>
  '@keyframes apHold'+(i+1)+'{0%{visibility:visible}'+((i+1)*100/count)+'%,100%{visibility:hidden}}'
).join('')+'.apExposure{animation:var(--ap) steps(1,end) infinite}';

function rectangles(rows){
  const paths=new Map(),active=new Map();
  function emit({color,x,y,w,h}){
    paths.set(color,(paths.get(color)||'')+'M'+x+' '+y+'h'+w+'v'+h+'H'+x+'Z');
  }
  for(let y=0;y<48;y++){
    const row=rows[y];
    if(!row)continue;
    for(let x=0;x<48;){
      const c=row[x];
      if(!c){x++;continue;}
      let end=x+1;
      while(row[end]===c)end++;
      const key=x+','+end+c,last=active.get(key);
      if(last && last.y+last.h===y)last.h++;
      else {
        if(last)emit(last);
        active.set(key,{color:c,x,y,w:end-x,h:1});
      }
      x=end;
    }
  }
  for(const rect of active.values())emit(rect);
  return [...paths].map(([color,d])=>runs(color,d)).join('');
}

export function exposures(draw,motion,stepMs) {
  if(!motion)return rectangles(draw(0));
  const frames=Array.from({length:count},(_,i)=>draw(i/count));
  const groups=new Map();
  function mark(start,length,x,y,color){
    const key=length*count+start;
    if(!groups.has(key))groups.set(key,[]);
    const rows=groups.get(key);
    (rows[y]??=[])[x]=color;
  }
  for(let y=0;y<48;y++)for(let x=0;x<48;x++){
    let start=0;
    while(start<count && frames[start][y][x]===frames[(start+count-1)%count][y][x])start++;
    if(start===count){if(frames[0][y][x])mark(0,count,x,y,frames[0][y][x]);continue;}
    const end=start+count;
    while(start<end){
      const color=frames[start%count][y][x];
      let next=start+1;
      while(next<end && frames[next%count][y][x]===color)next++;
      if(color)mark(start%count,next-start,x,y,color);
      start=next;
    }
  }
  return [...groups].map(([key,rows])=>{
    const start=key%count,length=Math.floor(key/count),art=rectangles(rows);
    if(length===count)return art;
    const offset=(count-start)%count;
    const hidden=offset<length?'':' visibility="hidden"';
    return '<g class="apExposure"'+hidden+' style="--ap:apHold'+length+' '+(stepMs*count)+
      'ms -'+offset*stepMs+'ms">'+art+'</g>';
  }).join('');
}
