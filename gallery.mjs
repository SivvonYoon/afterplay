import {mkdir, writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {canvas,renderCard} from './screen.mjs';
import {occasions,categories} from './occasions.mjs';
import {skyAccent} from './palace.mjs';

// The calendar starts with January. The gallery starts with the arrival of spring.
export const seasons=[
  {id:'spring',color:'#ffb6ca',sky:['#201e40','#31234a','#462955','#64355b'],entries:[
    ['입춘','Early spring'],['우수','Rain water'],['경칩','First stirrings'],
    ['춘분','Spring equinox'],['청명','Clear skies'],['곡우','Grain rain']]},
  {id:'summer',color:'#93f5c5',sky:['#171f3b','#1a3045','#1b414e','#225456'],entries:[
    ['입하','Early summer'],['소만','Grain fills'],['망종','Grain in ear'],
    ['하지','June solstice'],['소서','Lesser heat'],['대서','Greater heat']]},
  {id:'autumn',color:'#ffc180',sky:['#211e3f','#342441','#512e4b','#753e4f'],entries:[
    ['입추','Early autumn'],['처서','Heat recedes'],['백로','White dew'],
    ['추분','Autumn equinox'],['한로','Cold dew'],['상강','First frost']]},
  {id:'winter',color:'#b9dcff',sky:['#181f3a','#252d50','#333f63','#435881'],entries:[
    ['입동','Early winter'],['소설','Light snow'],['대설','Heavy snow'],
    ['동지','Dec. solstice'],['소한','Lesser cold'],['대한','Greater cold']]}
];

export function renderSeason(index,layout) {
  const pair=layout==='pair'&&index===3;
  if(!seasons[index] || (!pair && !['desktop','mobile'].includes(layout))) throw new RangeError('Unknown gallery panel');
  const {id,color,sky}=seasons[index];
  const entries=seasons[index].entries.slice(pair?4:0);
  const cols=pair?2:layout==='mobile'?3:6;
  const w=pair?152:layout==='mobile'?216:432, h=entries.length/cols*78+12;
  const {box,text,scene,svg}=canvas(w,h);
  box(0,0,w,h,'#101321',4);
  for(const [i,[name,caption]] of entries.entries()) {
    const x=(w-cols*70)/2+1+(i%cols)*70, y=7+Math.floor(i/cols)*78;
    const term=pair?i:(index*6+i+2)%24;
    box(x,y,68,76,'#191e32',3);
    for(const [row,fill] of sky.entries())
      box(x+1,y+1+row*11,66,11,fill,row?0:2);
    for (const [a,b] of [[7,6],[53,4],[60,11],[14,20],[47,9],[24,5]])
      box(x+a,y+b,1,1,'#b4a2cd');
    scene(term,x+10,y,i===0);
    box(x+28,y+45,12,1,skyAccent(index,pair?i+4:i));
    text(name,x+34,y+50,'#fff6e7',1,4,'center');
    text(caption,x+34,y+65,color,1,0,'center');
  }
  return svg('Afterplay · '+id,pair?'소한과 대한 · A flying crane and a blinking tiger with a tiny gat and a cloud of pipe smoke':entries.map(([ko,en])=>ko+' / '+en).join(', '));
}

export function renderFestivals(layout,group='holidays') {
  if(!['desktop','mobile'].includes(layout))throw new RangeError('Unknown layout');
  const small=layout==='mobile',w=small?216:432;
  const entries=Object.entries(occasions).filter(([id])=>categories[id]===group);
  if(!entries.length)throw new RangeError('Unknown occasion panel');
  // Leave space for the full Korean and English names in both layouts.
  const rows=group==='holidays'?(small?[3,2,2,3,3]:[5,4,4]):small?[3,3]:[6];
  if(rows.reduce((n,v)=>n+v,0)!==entries.length)throw Error('Update the occasion layout');
  const h=rows.length*78+12;
  const {box,text,scene,svg}=canvas(w,h);
  box(0,0,w,h,'#101321',4);
  for(const [i,[id,[ko,en,term]]] of entries.entries()) {
    let row=0,col=i;
    while(col>=rows[row])col-=rows[row++];
    const count=rows[row],pitch=2*Math.floor((w-4)/count/2);
    const center=w/2+(col-(count-1)/2)*pitch,y=7+row*78;
    const {sky,color}=seasons[Math.floor(((term+22)%24)/6)];
    box(center-pitch/2+1,y,pitch-2,76,'#191e32',3);
    for(const [j,fill] of sky.entries())box(center-pitch/2+2,y+1+j*11,pitch-4,11,fill,j?0:2);
    scene(id,center-24,y,i===0);
    box(center-6,y+45,12,1,color);
    text(ko,center,y+50,'#fff6e7',1,4,'center');
    text(en,center,y+65,color,1,0,'center');
  }
  return svg('Afterplay · '+group,entries.map(([,a])=>a.slice(0,2).join(' / ')).join(', '));
}

export function summerPreview(layout) {
  // A constant fixture, with no account or activity lookup on forks.
  const sample={name:'한여름 Han Yeoreum',login:'afterplay',hearts:2.5,theme:'palace',
    player:'000',motion:true,inventory:[],focus:['Demo']};
  return renderCard(sample,{},layout,11,{bannerOnly:true});
}

export async function writeGallery() {
  const dir=new URL('./cards/seasons/',import.meta.url);
  await mkdir(dir,{recursive:true});
  await writeFile(new URL('winter-pair.svg',dir),renderSeason(3,'pair'));
  for(const layout of ['desktop','mobile']) {
    for(const group of ['holidays','customs'])await writeFile(new URL(group+'-'+layout+'.svg',dir),renderFestivals(layout,group));
    await writeFile(new URL('fireflies-'+layout+'.svg',dir),summerPreview(layout));
  }
  for(const [i,{id}] of seasons.entries()) for(const layout of ['desktop','mobile'])
    await writeFile(new URL(id+'-'+layout+'.svg',dir),renderSeason(i,layout));
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await writeGallery();
