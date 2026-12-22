import {blank,pen,tau,ease} from './pixels.mjs';

const ink='#171b36',plum='#703254',ivory='#fff4d8',gold='#ffc668',peach='#f9b185';
const mint='#97ead0',jade='#308789',deep='#244f67',sky='#80badb',rose='#e75971';

// The figures walk on the backs of the birds. Solve the height at each
// plant, rather than translating a row of fixed feet above the arch.
const deck=x=>25+Math.round(7*((x-23.5)/22)**2);
const figures=[
  ['...nn....','...bb....','..nnnn...','.nnnnnn..','.bnssns..','..nssss..','..nsps...','..www....','.twwttt..','tttwmtww.','mttttt.ss','..dddd...','..tttt...','.ttwttt..','.tdwttd..'],
  ['.........','..nnn....','.nnnnn...','nnnrrnn..','nngnsns..','.nnssss..','.nnsps...','n.rwww...','n.wwrrw..','n.rrwrrw.','g..rrrwss','..dddr...','..rrrr...','.rrrprr..','rrrpprrr.']
];
function walker(p,right,x,step,together,returning){
  const y=deck(x),leftward=right!==returning,sign=leftward?-1:1;
  const palette={n:ink,b:deep,s:'#ffdab0',p:peach,w:ivory,g:gold,
    t:'#55bdba',m:mint,r:'#ef7486',d:right?'#ab3f67':deep};
  const stride=[0,1,2,1,0,-1,-2,-1][step%8];
  for(const leg of [-1,1]){
    const toe=x+leg*(1+stride),ground=deck(toe)-1;
    const heel=ground-Number(Math.abs(stride)===1 && Math.sign(stride)===leg);
    p.line(x+leg,y-4,toe,heel-1,right?plum:'#829fca');
    p.line(toe,heel,toe+sign,heel,ink);
  }
  const bob=Number(Math.abs(stride)===2);
  p.stamp(x-4,y-18+bob,figures[+right],palette,leftward);
  if(right){
    p.line(x-3*sign,y-5,x-sign*(5+(stride>0?1:0)),y-2,'#bf4565');
    p.line(x+3,y-4,x-3,y-4,'#ef7486');
  }
  if(together){
    p.line(x+2*sign,y-9,x+4*sign,y-9,ivory);
    p.put(x+4*sign,y-9,'#ffdab0');
  }
}
function bird(p,x,y,flip,beat,crow){
  const s=flip?-1:1;
  const shade=crow?'#5873a6':'#83cadb',light=crow?'#8497c8':ivory;
  p.line(x-s,y+3,x-5*s,y+7,shade);
  p.line(x-s,y+4,x-5*s,y+8,deep);
  p.oval(x,y+2,4.2,2.1,ink);
  p.line(x-2*s,y+1,x+s,y+1,light);
  p.line(x-s,y+2,x+s,y+2,light);
  p.box(x+2*s-1,y,3,3,ink);p.put(x+2*s,y+1,ivory);
  p.put(x+4*s,y+2,gold);
  const edge=y+6+beat;
  p.line(x+2*s,y+3,x-s,edge,shade);
  p.line(x+s,y+3,x-2*s,edge,deep);
  p.line(x,y+3,x-3*s,edge-1,light);
  p.line(x-s,y+3,x-3*s,edge-2,shade);
}
export function lovers(t) {
  const cells=blank(),p=pen(cells);
  for(let k=0;k<36;k++){
    const x=(13*k)%48, y=1+Math.round(.29*(46-x))+((k*7)%9-4);
    if(y>0)p.put(x,y,['#6f779e','#897ab7','#d6cdec'][k%3]);
  }
  const f=Math.round(t*32);
  for(const [x,y] of [[8,9],[39,5]]){
    p.line(x,y-2,x,y+2,gold);p.line(x-2,y,x+2,y,gold);p.put(x,y,ivory);
  }
  // Pause hand in hand. Turn at each end of the walk so the pair stays
  // present even when an image viewer freezes on an arbitrary frame.
  for(let j=0;j<5;j++){
    const x=5+9*j;
    bird(p,x,deck(x),j>2,Math.round(1.7*Math.cos(2*tau*t-j)),j===1||j===3);
  }
  for(let x=0;x<48;x++)p.put(x,deck(x)-1,'#95bada');
  const returning=f>=6&&f<17;
  const apart=returning?Math.min(14,Math.round((f-6)*1.55)):f<6?0:Math.max(0,31-f);
  const walking=apart>0&&apart<14;
  for(const right of [false,true]){
    const x=right?28+apart:19-apart;
    walker(p,right,x,walking?f:0,!apart&&!returning,returning);
  }
  if(f<=5||f===31)p.stamp(22,4-Math.floor(f%30/2),['r.r','rrr','.r.'],{r:'#ff91a8'});
  return cells;
}

// Lotus petals have a pointed tip, a lit central fold and a darker edge.
// The loop, brass rings, paired green sepals and paper tag share one cord.
export function lotus(t,kite) {
  const cells=blank(),p=pen(cells);
  const cx=24+Math.round(Math.sin(t*tau)),warm=Math.cos(t*tau*2);
  const light=warm>.3?'#fff9cf':warm<-.5?'#ffd887':'#ffe9ab';
  p.line(24,1,cx,7,gold);
  p.oval(cx,7,3,3,'#cd7851');p.oval(cx,7,2,2,'');p.put(cx-2,6,ivory);
  p.box(cx-3,9,7,2,gold);
  const petals={e:'#b33458',r:'#e2506b',c:'#ff8089',p:'#ffafb0',s:'#ffe0bc',l:light};
  const outer=['p........','sc.......','pspc.....','cpspc....','rcpspc...','rcpsspc..','ercpspcc.','.ercppccr','..errccrr','....errre'];
  const petal=['....s....','...plp...','..cplpc..','.rcslscr.','.rcslscr.','ecpsllpce','ercpspcre','.ercpcre.','..errre..','...eee...'];
  for(const s of [-1,1]){
    p.stamp(cx+(s<0?-13:5),9,outer,petals,s===1);
    p.stamp(cx+(s<0?-19:11),15,outer,petals,s===1);
  }
  p.oval(cx,21,15,11,'#bf345a');p.oval(cx,19,13,10,'#ff995f');
  p.oval(cx,18,11,8,light);p.oval(cx,17,7,6,ivory);
  for(const s of [-1,1]){
    p.stamp(cx+(s<0?-16:8),20,outer,petals,s===1);
    p.stamp(cx-4+s*8,16,petal,petals);
    p.stamp(cx-4+s*5,21,petal,petals);
    p.line(cx+s*2,33,cx+s*13,29,jade);
    p.line(cx+s*2,32,cx+s*12,28,mint);
    p.line(cx+s*2,31,cx+s*8,31,'#38b494');
  }
  p.stamp(cx-4,12,petal,petals);
  p.stamp(cx-4,22,petal,petals);
  p.box(cx-3,32,7,2,'#cb6a38');p.line(cx-2,32,cx+2,32,gold);
  p.put(cx,34,gold);
  const tail=cx+Math.round(Math.sin(t*tau-.6));
  p.box(tail-2,35,5,9,'#fbbd79');p.box(tail-2,35,4,8,ivory);
  for(const j of [36,37,39,41])p.put(tail,j,'#b8394e');
  if(kite){
    p.stamp(1,4,['rrrrrrrrrr','rrrrrrrrrr','wppwwwwppw','wwpwwwwpww','wwwpbbpwww','wwwwbbwwww','wwwpwwpwww','wwpwwwwpww','wppwwwwppw','wwwwwwwwww'],{r:rose,p:peach,w:ivory,b:ink});
    p.line(4,14,2,21,rose);p.line(7,14,6,19,gold);
  }
  return cells;
}

// A worker's yellow hard hat, a spanner and a gloved hand, with a
// denim cuff red edging on the glove.
export function labor(t) {
  const cells=blank(),p=pen(cells);
  p.oval(24,39,18,2,'#242442');
  p.oval(20,19,14,13,'#d77b36');p.oval(19,18,13,12,gold);
  p.oval(17,16,10,9,'#ffdb7e');
  p.box(17,5,6,15,'#d98332');p.box(17,5,4,14,'#ffd66f');p.box(17,6,1,11,ivory);
  p.line(10,12,8,17,ivory);p.line(11,10,13,9,ivory);
  p.box(6,20,28,5,'#b96430');p.box(6,20,28,3,'#f09c3c');
  p.box(3,23,35,3,'#ffdd7e');p.box(4,26,32,2,'#a94a3b');
  p.line(4,23,28,23,ivory);
  p.box(9,21,8,2,'#ffefbf');
  p.box(4,32,8,8,deep);p.box(5,31,7,6,jade);p.box(10,30,3,10,mint);
  p.box(13,29,10,10,'#bd4451');p.box(13,29,11,7,ivory);
  p.box(14,28,7,2,peach);
  for(let i=0;i<4;i++)p.line(20,30+i*2,27-i,30+i*2,peach);
  for(let k=-2;k<=2;k++)p.line(21+k,37,38+k,16,[ink,sky,ivory,sky,deep][k+2]);
  p.stamp(32,7,['..wa.....ab..','.waa.....aab.','wwaa.....aabb','waaa.....aabb','waaa.....aabb','waaaa...aaabb','.waaaaaaaabb.','.waaaaaaaabb.','..wwaaaaabb..','...wwaaabb...','....waabb....'],{w:ivory,a:'#a5c7dc',b:'#5883a3'});
  for(let i=0;i<4;i++){
    p.box(24-i,28+2*i,6,2,'#c35852');p.line(24-i,28+2*i,28-i,28+2*i,ivory);
  }
  p.line(16,30,22,28,ivory);p.box(22,27,5,2,ivory);
  const a=Math.floor(16*t);
  if(a<8)p.put(5+2*a,23,'#ffffff');
  if(a>8&&a<14){p.line(41,4,45,4,ivory);p.line(43,2,43,6,gold);}
  return cells;
}

// Track hand and tool together. Contact, recovery, raised pose and
// acceleration into the next stroke are intentionally asymmetric.
export function strike(t,right){
  const u=(t+(right?.5:0))%1;
  const lift=Math.round(9*(1-ease((u-.04)/.23)+ease((u-.32)/.54)));
  const s=right?-1:1, x=right?26:21;
  return {wrist:[x-4*s,23-lift],tip:[x,27-lift],dip:Math.round((9-lift)/4)};
}
const hare=[
  '...sssss....','..swwwwws...','.swwwwwwws..','.swwwwewws..',
  '.swwwwwwwss.','.swwwppwwwpn','..swwwwwss..','...sssss....'
];
export function pound(cells,source,t) {
  const p=pen(cells);
  // Clear the seated silhouettes and both old mallets. Preserve the
  // original moon, mortar and the foreground tree branches on Oct 3.
  const needles=new Set(['#5db599','#7b9970','#349287','#216865','#1d4652','#733b3f','#ff8363','#d65047']);
  for(let y=15;y<34;y++)for(let x=6;x<=41;x++){
    if(y>=27 && x>=18 && x<=28)continue;
    const c=source[y][x];
    if(!c || ['#ffe1a1','#ffcc89'].includes(c)||needles.has(c))continue;
    if(y<=19 && ['#ae8d83','#e7d6b6'].includes(c))continue;
    p.put(x,y,'');
  }
  for(const right of [false,true]){
    const {wrist:[wx,wy],tip:[tx,ty],dip}=strike(t,right);
    const sign=right?-1:1,body=right?37:10,head=body+sign*(dip+1);
    const fur=right?'#292443':'#fff9e5',edge=right?'#465a80':'#986280';
    const ear=right?'#df8092':'#ffa593',paw=right?'#504f77':'#ffeae1';
    const brush=(x,y,u,v,width,c)=>{
      const n=Math.max(1,Math.abs(u-x),Math.abs(v-y));
      for(let i=0;i<=n;i++)p.oval(Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),width,width,c);
    };
    p.oval(body-4*sign,30,2.1,2.1,edge);p.oval(body-4*sign,30,1.5,1.5,fur);
    p.oval(body,28,5.2,5.5,edge);p.oval(body,28,4.1,4.7,fur);
    p.oval(body+sign,29,2.8,3.3,right?'#454769':'#f5c6c6');
    p.oval(body+2*sign,32,4.1,1.8,edge);p.oval(body+2*sign,32,3.1,1.1,fur);
    const lag=strike((t+31/32)%1,right).dip;
    for(const j of [-1,1]){
      const x=head+sign*(j*2-1),top=10+dip+lag+(j<0?1:0),u=x-sign*(1+lag+(j<0?2:0));
      brush(x,18+dip,u,top,1.95,edge);
      brush(x,18+dip,u,top,1.2,fur);
      p.line(x,17+dip,u,top,ear);
    }
    p.stamp(head-6,16+dip,hare,{s:edge,w:fur,e:right?ivory:ink,p:ear,n:plum},right);
    // Draw the tool between the far and near paws. Nothing moves by
    // itself, including the dark outline at the handle's upper end.
    p.line(wx-sign,wy-2,tx,ty,'#713848');
    p.line(wx,wy-2,tx+sign,ty,'#b25f38');
    p.box(tx-1,ty-3,3,4,'#743841');
    p.box(tx-1,ty-3,2,3,'#ca733e');p.put(tx-1,ty-3,gold);
    const shoulder=body+3*sign,elbow=wx-sign*2;
    for(const [w,c] of [[1.85,edge],[1.1,fur]]){
      brush(shoulder,25+dip,elbow,wy+4,w,c);
      brush(elbow,wy+4,wx,wy,w,c);
    }
    for(const [x,y] of [[wx,wy],[wx+2*sign,wy+1]]){
      p.oval(x,y,1.65,1.6,edge);p.oval(x,y,1.1,1.1,paw);
    }
    if(ty===27){p.put(tx-sign*2,24,ivory);p.put(tx+sign*2,25,gold);}
  }
  p.line(19,28,26,28,'#eeb35f');
  for(let y=18;y<34;y++)for(let x=0;x<48;x++)if(needles.has(source[y][x]))p.put(x,y,source[y][x]);
}
