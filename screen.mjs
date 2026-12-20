import { readFileSync } from 'node:fs';

const art = file => JSON.parse(readFileSync(new URL('./art/' + file, import.meta.url), 'utf8'));
const fonts = art('type.json');
const icons = art('icons.json');
export const inventoryNames = Object.freeze({
  ros:'ROS / ROS 2', jetson:'NVIDIA Jetson Orin', cpp:'C++', python:'Python', matlab:'MATLAB',
  numpy:'NumPy', pytorch:'PyTorch', tensorflow:'TensorFlow', anaconda:'Anaconda', jupyter:'Jupyter',
  c:'C', java:'Java', kotlin:'Kotlin', mysql:'MySQL', linux:'Linux', git:'Git',
  github:'GitHub', slack:'Slack', notion:'Notion', discord:'Discord'
});
const ink='#101321', panel='#191e32', edge='#343b5b', white='#fff6e7', dim='#a6afce';
const mint='#72f7cd', pink='#ff7799', blue='#90acff', gold='#ffcc77', purple='#baa5ff';
const xml = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const unit = (ch, f) => fonts[f][ch] || fonts[f]['?'];
const width = (text, f=0) => [...text].reduce((sum,c) => sum + unit(c,f)[0],0);
const num = n => n < 10000 ? String(n) : Intl.NumberFormat('en', {
  notation:'compact', maximumFractionDigits:1
}).format(n);

function canvas(w, h) {
  const lines = [];
  const path = (fill,d) => lines.push('<path fill="' + fill + '" d="' + d + '"/>');
  function box(x,y,a,b,fill,cut=0) {
    const i = cut;
    if (!i) { path(fill, 'M'+x+' '+y+'h'+a+'v'+b+'H'+x+'Z'); return; }
    path(fill, 'M'+(x+i)+' '+y+'h'+(a-2*i)+'v'+i+'h'+i+'v'+(b-2*i)+'h-'+i+'v'+i+
      'H'+(x+i)+'v-'+i+'h-'+i+'V'+(y+i)+'h'+i+'Z');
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
  return {box,text,icon,svg};
}

function wrap(lines, limit) {
  const result=[];
  for(const entry of lines) {
    let line='';
    for (const word of entry.split(' / ')) {
      if (width(word)>limit) throw new RangeError('Focus word too long');
      if (line && width(line+' / '+word)>limit) { result.push(line); line=''; }
      line = line ? line+' / '+word : word;
    }
    result.push(line);
  }
  return result;
}

// A complete screen is a static SVG. It contains no scripts, remote resources or fonts.
export function renderCard(profile,stats,layout='desktop') {
  if (!['desktop','mobile'].includes(layout)) throw new Error('Unknown layout');
  const {name,login,focus,inventory} = profile;
  if (!Array.isArray(inventory) || inventory.length>40 ||
      inventory.some(id=>!Object.hasOwn(inventoryNames,id))) throw new Error('Invalid inventory');
  if (!Array.isArray(focus) || !focus.length || focus.length>6 ||
      [name,login,...focus].some(s=>typeof s!=='string'||!s.trim()||!/^[ -~]+$/.test(s)||s.length>120))
    throw new Error('Use short, printable ASCII labels');
  const small=layout==='mobile', w=small?216:432, cols=small?5:10;
  const rows=Math.ceil(inventory.length/cols);
  const details=wrap(focus,small?w-40:176);
  const top=small?72:94;
  const focusY=top+10, inventoryY=focusY+Math.ceil(details.length/(small?1:2))*14+9;
  const statsY=inventoryY+rows*47+35;
  const h=statsY+(small?139:86);
  const {box,text,icon,svg}=canvas(w,h);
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
    if (i%4===0) sparkle(x,y,[mint,gold,purple][i%3]);
    else box(x,y,1,1,i%3===0?white:'#8577ae');
  }
  const tx=small?13:20, ts=small?2:4;
  label('gamepad','PLAYER 01',tx,small?13:17,mint);
  const title = name.toUpperCase();
  const room = small?132:252;
  const zoom = Math.min(ts,Math.floor(room / width(title,1)));
  if (zoom<1) throw new RangeError('Display name too long');
  const titleY=small?30:34;
  text(title,tx-zoom+1,titleY+2,'#6e549b',zoom,1);
  text(title,tx-zoom+1,titleY,white,zoom,1);
  const handle='@'+login;
  text(handle,tx,small?52:69,mint,width(handle)*2<room?2:1,0);
  icon('planet',w-(small?61:116),small?14:4,white,small?1:2);
  for(let i=0;i<3;i++)icon('heart',tx+77+14*i,small?9:13,pink);
  for(let i=0;i<details.length;i++) {
    const x=tx+(small?0:(i%2)*200);
    const y=focusY+(small?i:Math.floor(i/2))*14+1;
    icon('chevron-right',x-2,y-3,[mint,purple,gold,pink][i%4]);
    text(details[i],x+13,y,'#d8dcf4');
  }
  box(tx,inventoryY-2,w-2*tx,1,edge);
  label('grid','INVENTORY',tx,inventoryY+11,mint);
  text(inventory.length+' SLOTS',w-tx,inventoryY+11,dim,1,1,'right');
  const step=small?38:39, start=Math.floor((w-(cols-1)*step-32)/2);
  inventory.forEach((id,k)=>{
    const x=start+(k%cols)*step, y=inventoryY+26+Math.floor(k/cols)*47;
    box(x,y,32,32,edge,2); box(x+1,y+1,30,29,'#23283e',2);
    box(x+3,y+1,26,1,'#3c4463');
    icon(id,x+5,y+5);
    const caption=({ros:'ROS/2',jetson:'Jetson',tensorflow:'TF',anaconda:'Conda'})[id] || inventoryNames[id];
    text(caption,x+16,y+35,dim,1,0,'center');
  });
  const mx=small?7:14, sw=small?w-2*mx:198;
  function tile(x,y,b) { box(x,y,sw,b,panel,3); }
  tile(mx,statsY,small?56:61);
  label('trophy','PUBLIC STATS',mx+10,statsY+10,gold);
  const values=[['REPOS',stats.repos],['COMMITS',stats.commits],['FOLLOWERS',stats.followers]];
  for(const [k,[tag,value]] of values.entries()) {
    const x=mx+Math.floor(sw*(k+.5)/3);
    text(num(value),x,statsY+25,white,2,1,'center');
    text(tag,x,statsY+44,dim,1,0,'center');
    if(k) box(mx+Math.floor(sw*k/3),statsY+24,1,26,edge);
  }
  const lx=small?mx:w-mx-sw, ly=small?statsY+61:statsY;
  tile(lx,ly,small?56:61);
  label('code','LANGUAGES',lx+10,ly+10,purple);
  const lang=stats.languages.slice(0,3);
  const total=stats.languages.reduce((s,[,v])=>s+v,0);
  if (!lang.length) text('No primary language yet',lx+10,ly+30,dim);
  lang.forEach(([lang,n],i)=>{
    const yy=ly+23+i*11, color=[mint,purple,gold][i];
    let tag=lang;
    if(width(tag)>63) tag=tag.slice(0,10)+'..';
    text(tag,lx+11,yy,white);
    const active=Math.round(n/total*19);
    for(let j=0;j<19;j++) box(lx+80+5*j,yy,4,5,j<active?color:edge);
    text(String(n),lx+sw-10,yy,dim,1,0,'right');
  });
  text('SINCE '+stats.since,tx,h-13,dim,1,1);
  text('AFTERPLAY',w-tx,h-13,mint,1,1,'right');
  return svg(name+' on GitHub',[
    ...focus, 'Inventory: '+inventory.map(id=>inventoryNames[id]).join(', '),
    ...values.map(([k,v])=>k+' '+v), 'Primary languages of original public repositories: '+
      lang.map(([l,n])=>l+' '+n).join(', ')
  ].join('. '));
}
