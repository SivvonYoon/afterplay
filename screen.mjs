import { readFileSync } from 'node:fs';
import { profileEvent } from './calendar.mjs';
import { palace } from './palace.mjs';
import { runs } from './grid.mjs';
import { medal } from './medal.mjs';
import { hangulGlyph, cleanText, supportedText } from './hangul.mjs';
import { inventoryNames, skillCaption } from './skills.mjs';
export { inventoryNames };

const art = file => JSON.parse(readFileSync(new URL('./art/' + file, import.meta.url), 'utf8'));
const fonts = art('type.json');
const icons = {...art('icons.json'),...art('skill-marks.json')};
const ink='#101321', panel='#191e32', edge='#343b5b', white='#fff6e7', dim='#a6afce';
const mint='#72f7cd', pink='#ff7799', blue='#90acff', gold='#ffcc77', purple='#baa5ff';
const xml = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const unit = (ch, f) => {
  if(fonts[f][ch])return fonts[f][ch];
  const glyph=hangulGlyph(ch,f===3);
  if(glyph&&f===0)glyph[2]-=3;
  return glyph||fonts[f]['?']||fonts[0]['?'];
};
const width = (text, f=0) => [...text].reduce((sum,c) => sum + unit(c,f)[0],0);
const num = n => n < 10000 ? String(n) : Intl.NumberFormat('en', {
  notation:'compact', maximumFractionDigits:1
}).format(n);

function fit(s,room,face=0) {
  if(width(s,face)<=room)return s;
  while(s&&width(s+'..',face)>room)s=s.slice(0,-1);
  return s.trimEnd()+'..';
}

export function canvas(w, h) {
  const lines = [];
  const path = (fill,d) => lines.push(runs(fill,d));
  function box(x,y,a,b,fill,cut=0) {
    const i = cut;
    if (!i) { path(fill, 'M'+x+' '+y+'h'+a+'v'+b+'H'+x+'Z'); return; }
    box(x+i,y,a-2*i,i,fill);
    box(x,y+i,a,b-2*i,fill);
    box(x+i,y+b-i,a-2*i,i,fill);
  }
  function text(str,x,y,color=white,size=1,face=0,align='left') {
    const length = width(str,face)*size;
    if (align === 'center') x -= Math.floor(length/2);
    if (align === 'right') x -= length;
    if (x < 0 || x+length > w) throw new RangeError('Text outside card: ' + str);
    let d='';
    for (const ch of str) {
      const [advance,ox,oy,bits,rows]=unit(ch,face);
      rows.forEach((row,j)=>{
        for(let i=0;i<bits;) {
          if (!(row & (1 << (bits-1-i)))) { i++; continue; }
          const start=i++;
          while(i<bits && row & (1 << (bits-1-i))) i++;
          const left=x+(start+ox)*size;
          d+='M'+left+' '+(y+(j+oy)*size)+'h'+(i-start)*size+'v'+size+'H'+left+'Z';
        }
      });
      x+=advance*size;
    }
    if (d) path(color,d);
  }
  function icon(id,x,y,color=white,size=1) {
    lines.push('<g transform="translate('+x+' '+y+') scale('+size+')">');
    for (const [fill,d] of Object.entries(icons[id])) path(fill==='*'?color:'#'+fill,d);
    lines.push('</g>');
  }
  function svg(title, description) {
    return '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="title desc" '+
      'width="'+w*3+'" height="'+h*3+'" viewBox="0 0 '+w+' '+h+'" shape-rendering="crispEdges">\n'+
      '<title id="title">'+xml(title)+'</title><desc id="desc">'+xml(description)+'</desc>\n'+
      lines.join('')+'\n</svg>\n';
  }
  const seasonal=(...args)=>lines.push(sceneBlock(...args));
  const scene=(term,x,y,first)=>lines.push(palace(term,true,x,y,1,{gallery:true,first}));
  return {box,text,icon,seasonal,scene,svg};
}

function headline(name,layout) {
  const small=layout==='mobile',tx=small?13:20,ts=small?2:4;
  const pair=name.trim().match(/^([가-힣]+(?: +[가-힣]+)*) +([a-zA-Z][ -~]*)$/u);
  const localName=pair?.[1];
  const bilingual=!pair && /[가-힣ㄱ-ㅣ]/u.test(name);
  const face=bilingual?2:1;
  const room = small?132:252;
  const title=fit(bilingual?name:(pair?.[2]??name).toUpperCase(),room,face);
  const zoom=Math.min(bilingual?(small?2:3):ts,Math.floor(room/width(title,face)));
  const titleY=bilingual?(small?25:29):(small?30:34);
  let x=tx-zoom+1;
  const edges=[];
  for(const c of title) {
    const [advance,ox,oy,bits,rows]=unit(c,face);
    if(rows.length) {
      const j=Math.floor(rows.length/2);
      if(rows[j])edges.push({x:x+(ox+bits-1-Math.floor(Math.log2(rows[j])))*zoom,y:titleY+(oy+j)*zoom,unit:zoom});
    }
    x+=advance*zoom;
  }
  const n=Math.min(edges.length,small?2:3);
  const anchors=Array.from({length:n},(_,i)=>edges[Math.floor(edges.length*(i+.5)/n)]);
  return {title,zoom,face,titleY,localName,anchors};
}

function sceneBlock(profile,layout,term) {
  const {login,motion,name}=profile;
  const {anchors}=headline(name,layout);
  if (!/^[a-z0-9-]+$/i.test(login)) throw new Error('Invalid profile identifier');
  const scene=layout==='mobile' ? palace(term,motion,153,12,1,{layout,anchors}) : palace(term,motion,312,-1,2,{layout,anchors});
  return '<!--afterplay '+login+' '+layout+'-->'+scene+'<!--/afterplay-->';
}

// A missing secret can never downgrade the published totals to public-only.
// Restrict a calendar-only run to its existing slot in this owner's two cards.
export function refreshSeason(svg,profile,layout,term) {
  if (profile.theme!=='palace') {
    if(!svg.includes('<!--profile '+profile.login+' '+layout+'-->'))throw Error('A matching card is required for a calendar-only update');
    return svg;
  }
  const start='<!--afterplay '+profile.login+' '+layout+'-->', end='<!--/afterplay-->';
  const from=svg.indexOf(start), stop=svg.indexOf(end,from);
  if (from<0 || stop<from || from!==svg.lastIndexOf(start) || stop!==svg.lastIndexOf(end))
    throw new Error('A matching card is required for a calendar-only update');
  return svg.slice(0,from)+sceneBlock(profile,layout,term)+svg.slice(stop+end.length);
}

function wrap(lines, limit) {
  const result=[];
  for(const entry of lines) {
    let line='';
    for (const word of entry.split(' / ')) {
      if (line && width(line+' / '+word)>limit) { result.push(line); line=''; }
      let rest=word;
      while(width(rest)>limit){
        let k=1;
        while(k<rest.length&&width(rest.slice(0,k+1))<=limit)k++;
        const gap=rest.lastIndexOf(' ',k);
        if(gap>0)k=gap;
        result.push(rest.slice(0,k));
        rest=rest.slice(k).trimStart();
      }
      line = line ? line+' / '+rest : rest;
    }
    result.push(line);
  }
  return result;
}

// Validate inclusive civil dates without interpreting them in the host's time zone.
function formatRange(range,n) {
  if(!n && range==null)return '';
  const day=s=>{
    if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))throw new Error('Invalid streak date');
    const t=Date.parse(s+'T00:00:00Z');
    if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==s)throw new Error('Invalid streak date');
    return t/86400000;
  };
  if(!n||!range||day(range.end)-day(range.start)+1!==n)throw new Error('Invalid streak interval');
  return n===1?range.start:range.start+' - '+range.end;
}

// The SVG contains no scripts, remote resources or font dependencies.
export function renderCard(profile,stats,layout='desktop',term=profileEvent(),{bannerOnly=false}={}) {
  if (!['desktop','mobile'].includes(layout)) throw new Error('Unknown layout');
  const {login,inventory,hearts=0,theme='planet',motion=false} = profile;
  if(typeof profile.name!=='string'||!Array.isArray(profile.focus)||profile.focus.some(s=>typeof s!=='string'))
    throw Error('Invalid name or focus');
  const name=cleanText(profile.name), focus=profile.focus.map(cleanText);
  profile={...profile,name,focus};
  if (!['planet','palace'].includes(theme) || typeof motion!=='boolean')
    throw new Error('Invalid theme or motion setting');
  if (!Number.isInteger(hearts*2) || typeof hearts!=='number' || hearts<0 || hearts>3)
    throw new RangeError('Hearts must be between 0 and 3 in half-heart steps');
  if (!Array.isArray(inventory) || inventory.length>40 ||
      inventory.some(id=>!Object.hasOwn(inventoryNames,id))) throw new Error('Invalid inventory');
  if(name.length>80)throw new RangeError('Display name too long');
  if(!supportedText(name)||focus.length>6||focus.some(s=>!supportedText(s)||s.length>120))
    throw Error('Use Hangul or printable ASCII for names and focus');
  if(!/^[a-z0-9-]{1,39}$/i.test(login)||login.includes('--'))throw Error('Invalid profile identifier');
  const small=layout==='mobile', w=small?216:432, cols=small?5:10;
  const rows=Math.ceil(inventory.length/cols);
  const details=wrap(focus,small?w-40:176);
  const top=small?72:94;
  const focusY=top+10, inventoryY=focusY+Math.ceil(details.length/(small?1:2))*14+9;
  const statsY=inventoryY+(rows?rows*47+35:0);
  const showStats=profile.showStats!==false;
  const showStreak=!bannerOnly && showStats && profile.showStreak!==false && !!stats.streak;
  const showDates=showStreak && profile.showStreakDates===true &&
    ('currentRange' in stats.streak||'longestRange' in stats.streak);
  const rangeLabels=showDates?['current','longest'].map(key=>
    formatRange(stats.streak[key+'Range'],stats.streak[key])):[];
  const extra=showDates?14:0;
  const h=bannerOnly?top:!showStats?statsY+16:statsY+(small?148:88)+(showStreak?(small?52:40)+extra:0);
  const {box,text,icon,seasonal,svg}=canvas(w,h);
  function sparkle(x,y,c) {
    box(x-2,y,5,1,c); box(x,y-2,1,5,c);
  }
  function label(id,str,x,y,c) {
    icon(id,x,y-3,c);
    text(str,x+17,y,c,1,1);
  }
  box(0,0,w,h,ink,5);
  box(2,2,w-4,top-2,'#191c39',4);
  // A stepped star field keeps the display name clear on both screen sizes.
  for(let j=0;j<6;j++) {
    const stripe=small?8:11;
    const y=top-(6-j)*stripe;
    box(3,y,w-6,stripe-1,['#1c1f40','#202144','#25234a','#2a254f','#322854','#392b58'][j]);
  }
  const stars=[[.09,.25],[.72,.14],[.26,.73],[.92,.38],[.34,.21],[.84,.77],[.55,.89],[.16,.6],[.82,.18],[.96,.58],[.38,.79],[.15,.4],[.42,.35],[.27,.11],[.05,.9],[.69,.74]];
  const sky=small?78:173;
  for(const [i,[a,b]] of stars.entries()) {
    const x=w-sky+Math.floor(a*(sky-5)), y=4+Math.floor(b*(top-6));
    if (theme==='palace' && i===4) continue;
    if (i%4===0) sparkle(x,y,[mint,gold,purple][i%3]);
    else box(x,y,1,1,i%3===0?white:'#8577ae');
  }
  // Weather goes behind the HUD, including every glyph and all three hearts.
  if (theme==='palace') seasonal(profile,layout,term);
  else icon('planet',w-(small?61:116),small?14:4,white,small?1:2);
  const tx=small?13:20;
  const player=profile.player ?? '000';
  if (!/^[0-9A-Z]{1,10}$/.test(player)) throw new Error('Resolve playerNumber before rendering');
  const banner='PLAYER '+player;
  const heartsX=tx+Math.max(77,17+width(banner,1)+6);
  label('gamepad',banner,tx,small?13:17,mint);
  const {title,zoom,face,titleY,localName}=headline(name,layout);
  text(title,tx-zoom+1,titleY+(small?1:2),'#6e549b',zoom,face);
  text(title,tx-zoom+1,titleY,white,zoom,face);
  const handle='@'+login, subY=small?52:69;
  const maxLine=small?142:278;
  const separate=localName&&width(localName,3)+10+width(handle)>maxLine;
  const gap=localName&&!separate ? width(localName,3)+10 : 0;
  const lineWidth=maxLine-gap;
  if (localName) {
    text(fit(localName,maxLine,3),tx,subY-(separate?(small?6:9):1),white,1,3);
    if(!separate)box(tx+gap-6,subY,1,9,'#8676ab');
  }
  const handleY=separate?subY+(small?7:5):subY;
  if(width(handle)>lineWidth) {
    let cut=1;
    while(cut<handle.length&&width(handle.slice(0,cut+1))<=lineWidth)cut++;
    text(handle.slice(0,cut),tx,handleY,mint);
    text(handle.slice(cut),tx,handleY+6,mint);
  }else text(handle,tx+gap,handleY,mint,!separate&&width(handle)*2<=lineWidth?2:1,0);
  // Interior of the left lobe on the 12-pixel grid. Mirror it for full hearts.
  const lobe = [[3,2,1],[2,3,3],[2,4,4],[2,5,4],[3,6,3],[4,7,2],[5,8,1]];
  for(let i=0;i<3;i++) {
    const x=heartsX+14*i, y=small?9:13;
    icon('heart',x,y,pink);
    if(hearts<=i) continue;
    for(const [left,row,length] of lobe) {
      box(x+left,y+row,length,1,pink);
      if(hearts>=i+1) box(x+12-left-length,y+row,length,1,pink);
    }
    box(x+2,y+3,2,1,'#ffe3e5');
  }
  if(bannerOnly)return svg(name,'Summer fireflies crossing behind the player name');
  for(let i=0;i<details.length;i++) {
    const x=tx+(small?0:(i%2)*200);
    const y=focusY+(small?i:Math.floor(i/2))*14+1;
    icon('chevron-right',x-2,y-3,[mint,purple,gold,pink][i%4]);
    text(details[i],x+13,y,'#d8dcf4');
  }
  if(rows){
    box(tx,inventoryY-2,w-2*tx,1,edge);
    label('grid','INVENTORY',tx,inventoryY+11,mint);
    text(inventory.length+(inventory.length===1?' SLOT':' SLOTS'),w-tx,inventoryY+11,dim,1,1,'right');
  }
  const step=small?38:39, start=Math.floor((w-(cols-1)*step-32)/2);
  inventory.forEach((id,k)=>{
    const x=start+(k%cols)*step, y=inventoryY+26+Math.floor(k/cols)*47;
    box(x,y,32,32,edge,2); box(x+1,y+1,30,29,'#23283e',2);
    box(x+3,y+1,26,1,'#3c4463');
    icon(id,x+5,y+5);
    const caption=fit(skillCaption(id),36);
    text(caption,x+16,y+35,dim,1,0,'center');
  });
  const summary=[banner,...focus,...(inventory.length?['Inventory: '+inventory.map(id=>inventoryNames[id]).join(', ')]:[])];
  const finish=details=>{
    text('AFTERPLAY',w-tx,h-13,mint,1,1,'right');
    const result=svg(name+' on GitHub',details.join('. '));
    return theme==='palace'?result:result.replace('</desc>','</desc><!--profile '+login+' '+layout+'-->');
  };
  if(!showStats)return finish(summary);
  const mx=small?7:14, sw=small?w-2*mx:198;
  function tile(x,y,b) { box(x,y,sw,b,panel,3); }
  tile(mx,statsY,small?56:64);
  label('trophy',stats.coverage==='combined'?'GITHUB STATS':'PUBLIC STATS',mx+10,statsY+10,gold);
  const values=[['REPOS',stats.repos],['COMMITS',stats.commits]];
  if(profile.showRank!==false){
    const grade=stats.rank??'--';
    if(!/^(?:S|[AB][+-]?|C\+?|--)$/.test(grade))throw new Error('Invalid rank');
    values.push(['RANK',grade]);
  }
  for(const [k,[tag,value]] of values.entries()) {
    const x=mx+Math.floor(sw*(k+.5)/values.length);
    if(tag==='RANK'){
      if(value!=='--')medal(box,x-26,statsY+20,value);
      text(value,value==='--'?x:x+13,statsY+25,gold,2,1,'center');
    }else text(num(value),x,statsY+25,white,2,1,'center');
    text(tag,x,statsY+44,dim,1,0,'center');
    if(k) box(mx+Math.floor(sw*k/values.length),statsY+24,1,26,edge);
  }
  const lx=small?mx:w-mx-sw, ly=small?statsY+61:statsY;
  tile(lx,ly,64);
  label('code','LANGUAGES',lx+10,ly+10,purple);
  const shares=stats.languageUnit==='percent';
  const lang=stats.languages.slice(0,shares?4:3);
  const total=stats.languages.reduce((s,[,v])=>s+v,0);
  if (!lang.length) text('No language data yet',lx+10,ly+30,dim);
  lang.forEach(([lang,n],i)=>{
    const yy=ly+(lang.length===4?22+i*10:23+i*11), color=[mint,purple,gold,blue][i];
    let tag=lang;
    if(width(tag)>62) {
      while(width(tag+'..')>62) tag=tag.slice(0,-1);
      tag+='..';
    }
    text(tag,lx+11,yy,white);
    const active=total ? Math.round(n/total*17) : 0;
    for(let j=0;j<17;j++) box(lx+75+5*j,yy,4,5,j<active?color:edge);
    text(shares?n.toFixed(1)+'%':String(n),lx+sw-10,yy,dim,1,0,'right');
  });
  if(showStreak){
    const {current,longest}=stats.streak;
    if(![current,longest].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=99999)||current>longest)
      throw new Error('Invalid streak');
    const y=ly+64+(small?5:8);
    box(mx,y,w-mx*2,(small?46:32)+extra,panel,3);
    const fire=['.....p....','....pp....','....pop...','..p.poop..','..ppooop.p','.pooyoopp.','.poyyyopp.','.poywyyoop','.ooywwyyo.','..oyywyyo.','...oyyyo..','....ooo...'];
    const colors={p:pink,o:'#ff985f',y:gold,w:white};
    fire.forEach((row,j)=>[...row].forEach((c,i)=>{
      if(colors[c])box(mx+11+i,y+(small?4:9+extra/2)+j,1,1,colors[c]);
    }));
    text('COMMIT STREAK',mx+27,y+(small?7:13+extra/2),gold,1,1);
    for(const [i,[key,n]] of [['CURRENT',current],['BEST',longest]].entries()){
      const x=small?mx+10+i*96:mx+148+i*128;
      const row=y+(small?24:9);
      text(key,x,row+4,dim);
      const unit=n===1?'DAY':'DAYS',color=i?purple:mint;
      const end=x+(small?86:117),digits=String(n);
      const size=width(digits,1)*2+width(unit)+3>(small?48:77)?1:2;
      text(digits,end-width(unit)-3,row+(size===1?4:0),color,size,1,'right');
      text(unit,end,row+4,color,1,0,'right');
      if(showDates){
        const date=rangeLabels[i].split(' - ').map(d=>d.replaceAll('-','.')).join(' - ')||'--';
        text(date,Math.floor((x+end)/2),row+20,dim,1,0,'center');
      }
      if(i)box(x-(small?5:6),row,1,15+extra,edge);
    }
  }
  text('SINCE '+stats.since,tx,h-13,dim,1,1);
  return finish([
    ...summary,
    ...values.map(([k,v])=>k+' '+v),
    ...(showStreak?['Commit streak in days, current '+stats.streak.current+', best '+stats.streak.longest]:[]),
    ...(showDates?['Current dates '+(rangeLabels[0]||'none'),'Best dates '+(rangeLabels[1]||'none')]:[]),
    (shares?'Language shares by code size: ':'Primary languages of original public repositories: ')+
      lang.map(([l,n])=>l+' '+(shares?n.toFixed(1)+'%':n)).join(', ')
  ]);
}
