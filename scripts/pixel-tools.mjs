// Small original pictograms for tools without a mark in the two icon sets.
// The canvas is a 22 × 22 grid. Each cell has one opaque palette color.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const colors={w:'f6f5ff',s:'8996c6',d:'12182e',g:'63e8bf',t:'27b3b8',b:'5eb3fc',p:'b3a0ff',o:'ffb36f',y:'ffe063',v:'727be2',k:'98e364'};
export function glyph(name,draw){
  const a=Array.from({length:22},()=>Array(22).fill(''));
  const rect=(x,y,w,h,c)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)a[j][i]=c};
  const dot=(x,y,c)=>{rect(x-1,y-1,3,3,c);rect(x,y,1,1,'w')};
  const line=(x,y,x1,y1,c)=>{
    const n=Math.max(Math.abs(x-x1),Math.abs(y-y1));
    for(let i=0;i<=n;i++)rect(Math.round(x+(x1-x)*i/n),Math.round(y+(y1-y)*i/n),1,1,c);
  };
  draw(rect,line,dot);
  const paths={};
  for(let y=0;y<22;y++)for(let x=0;x<22;){
    const id=a[y][x];let end=x+1;
    while(end<22&&a[y][end]===id)end++;
    if(id){const c=colors[id];paths[c]=(paths[c]||'')+'M'+x+' '+y+'h'+(end-x)+'v1H'+x+'Z'}
    x=end;
  }
  return {name,paths};
}
export const tools={
  mediapipe:glyph('MediaPipe',(r,l,d)=>{
    for(const [x,y] of [[6,7],[15,7],[8,13],[13,13]])l(x,y,10,10,'t');
    l(6,7,15,7,'g');l(6,7,8,13,'g');l(15,7,13,13,'g');l(8,13,13,13,'g');
    l(6,7,2,11,'g');l(15,7,19,3,'g');l(8,13,5,19,'g');l(13,13,17,19,'g');
    for(const [x,y] of [[6,7],[15,7],[8,13],[13,13],[2,11],[19,3],[5,19],[17,19]])d(x,y,'b');
    r(9,1,4,4,'g');r(10,1,2,2,'w');
  }),
  pillow:glyph('Pillow',(r,l)=>{
    r(5,1,16,14,'v');r(3,3,16,14,'p');r(1,5,16,15,'w');r(2,6,14,13,'b');
    r(4,8,3,3,'y');for(let i=0;i<6;i++)r(11-i,12+i,Math.min(2*i+1,5+i),1,'t');
    for(let i=0;i<5;i++)r(6-i,14+i,2*i+1,1,'g');
  }),
  sharp:glyph('sharp',(r,l)=>{
    r(1,5,14,2,'p');r(15,5,2,16,'p');r(5,1,2,16,'w');r(7,15,14,2,'w');
    r(9,9,4,4,'g');r(17,1,3,3,'g');r(2,18,2,2,'b');
  }),
  canvas:glyph('Canvas 2D',(r,l)=>{
    r(1,3,18,16,'s');r(2,4,16,14,'d');r(2,4,16,2,'p');
    for(let j=0;j<3;j++)for(let i=0;i<5;i++)if((j+i)%2===0)r(3+i*3,8+j*3,2,2,'v');
    for(let i=0;i<10;i++)r(10+i,12-i,3,3,i>7?'o':'y');
    r(8,15,3,2,'w');r(9,14,2,1,'w');
  }),
  shell:glyph('Shell',(r,l)=>{
    r(1,3,20,16,'s');r(2,4,18,14,'d');r(2,4,18,2,'v');
    for(let i=0;i<4;i++){r(4+i,8+i,2,1,'g');r(4+i,14-i,2,1,'g')}
    r(10,14,6,2,'w');
  }),
  sql:glyph('SQL',(r,l)=>{
    for(const y of [13,8,3]){
      r(3,y,16,5,'v');r(5,y+4,12,2,'v');r(3,y,16,2,'b');r(5,y+1,12,2,'b');r(5,y-1,12,2,'b');r(5,y+3,2,1,'w');
    }
  }),
  ffmpeg:glyph('FFmpeg',(r,l)=>{
    for(const x of [1,10])for(let j=0;j<8;j++)r(x,4+j,j+1,15-j*2,x===1?'k':'g');
  }),
  scipy:glyph('SciPy',(r,l,d)=>{
    for(let i=0;i<48;i++){
      const x=Math.round(10+9*Math.cos(i*Math.PI/24)),y=Math.round(10+9*Math.sin(i*Math.PI/24));r(x,y,2,2,'b')
    }
    for(let i=0;i<=16;i++)r(i+2,Math.round(10-4*Math.sin((i-8)*.4)),2,2,'w');
    d(10,10,'p');
  }),
  cuda:glyph('CUDA',(r,l)=>{
    r(4,4,14,14,'k');r(6,6,10,10,'d');
    for(let i=0;i<4;i++){r(6+i*3,2,1,18,'k');r(2,6+i*3,18,1,'k')}
    r(8,8,6,6,'d');r(10,10,2,2,'w');
  }),
  onnx:glyph('ONNX',(r,l,d)=>{
    for(const y of [3,10,17])for(const j of [6,15]){l(3,y,10,j,'v');l(10,j,18,y,'b')}
    for(const y of [3,10,17]){d(3,y,'p');d(18,y,'b')}
    d(10,6,'g');d(10,15,'g');
  })
};
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  for(const [file,key] of [['skills','name'],['skill-marks','paths']]){
    const url=new URL('../art/'+file+'.json',import.meta.url);
    const data=JSON.parse(readFileSync(url));
    for(const [id,value] of Object.entries(tools))data[id]=value[key];
    const sorted=Object.fromEntries(Object.keys(data).sort().map(id=>[id,data[id]]));
    const text=file==='skills'?JSON.stringify(sorted,null,2):'{\n'+Object.entries(sorted).map(([id,v])=>
      '  '+JSON.stringify(id)+':'+JSON.stringify(v)).join(',\n')+'\n}';
    writeFileSync(url,text+'\n');
  }
}
