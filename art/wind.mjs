import {blank,pen,tau} from './pixels.mjs';

// Integrate the tangent along a strip of cloth. The length between
// adjacent samples is fixed. Folds that turn towards the viewer shorten
// the projection, with the lower corner following slightly later.
function strip(t,row){
  let x=0,y=row+6;
  const points=[{x:0,y,shade:0}];
  for(let i=1;i<48;i++){
    const u=i/47,v=row/31-.5;
    const phase=tau*(1.18*u-t-.10*u*v);
    const breeze=.98+.14*Math.sin(tau*(t-.36*u));
    const turn=(.16+.45*u)*breeze*Math.sin(phase)+u*u*(.30*Math.sin(2*phase-.8)+.32);
    const lift=Math.pow(u,1.4)*(1.95*Math.sin(phase-.6)+1.03*u*Math.sin(2*phase-1.9));
    const nextY=row+6-.62*u+lift;
    x+=Math.sqrt(Math.max(0,1-(nextY-y)**2))*Math.cos(turn);
    y=nextY;
    points.push({x:Math.round(x),y:Math.round(y),shade:turn});
  }
  return points;
}

export function flyFlag(source,t){
  const cells=blank();
  const surface=Array.from({length:32},(_,row)=>strip(t,row));
  // Sample between projected hems rather than pushing individual dots
  // forward. This covers every cell even where a fold opens up.
  const hem=row=>{
    const edge=[];
    for(const {x,y} of surface[row])edge[x]=y;
    return edge;
  };
  const top=hem(0),bottom=hem(31);
  let v=0;
  for(let y=0;y<46;y++){
    while(v<31&&surface[v+1].at(-1).y<=y)v++;
    const row=surface[v];
    let u=0;
    for(let x=0;x<=row.at(-1).x;x++){
      if(y<(top[x]??top.at(-1))||y>(bottom[x]??bottom.at(-1)))continue;
      while(u<47&&row[u].x<x)u++;
      const shade=row[u].shade;
      cells[y][x]=x===0?'#ffffff':shade<-.29?'#d6dff0':shade<-.14?'#ebeff9':'#ffffff';
    }
  }
  // Sample one local displacement for each tiny mark. Re-sampling the
  // individual bars would erase the single-dot gaps in the trigrams.
  for(let v=0;v<32;v++)for(let u=0;u<48;u++){
    const ink=source[6+v][u];
    if(ink==='#ffffff')continue;
    const black=ink==='#000000',cx=black?(u<24?11:36):24,cy=black?(v<16?7:24):16;
    const {x,y}=surface[cy][cx];
    cells[y+v-cy][x+u-cx]=ink;
  }
  for(let y=38;y<48;y++)for(let x=0;x<48;x++)if(source[y][x])cells[y][x]=source[y][x];
  return cells;
}

// The string is tied to one spot below the picture. The kite moves along
// an arc. Roll leads the turn, slack and the two streamers trail behind.
export function kitePose(t,small=false){
  const a=t*tau;
  const anchor=small?[3,29]:[36,43];
  const sweep=Math.sin(a)+.16*Math.sin(2*a-.3);
  const x=(small?7.8:22)+(small?1.55:6.7)*sweep;
  const length=(small?20.6:31.5)+(small ? .75 : 1.15)*Math.sin(2*a+.5);
  const y=anchor[1]-Math.sqrt(length**2-(anchor[0]-x)**2);
  const tilt=(small ? .09 : -.1)+.22*Math.cos(a+.25)+.13*Math.sin(a)+.04*Math.cos(2*a);
  const width=small?4:8,height=small?5:10;
  const s=Math.sin(tilt),c=Math.cos(tilt);
  const point=(u,v)=>[Math.round(x+u*c-v*s),Math.round(y+u*s+v*c)];
  const knot=point(0,height);
  return {a,x,y,anchor,knot,point,width,height};
}

export function kite(cells,t,small=false){
  const {a,anchor,knot,point,width:w,height:h}=kitePose(t,small);
  const p=pen(cells),red='#d65047',light='#fff5d9',rim='#e7d6b6',cane='#ae8d83',gold='#eeb35f';
  function path(points,color){
    for(let j=1;j<points.length;j++)p.line(...points[j-1],...points[j],color);
  }
  const bow=(small?1.6:3.2)*(1.1+.65*Math.cos(a-.6));
  const string=Array.from({length:17},(_,i)=>{
    const f=i/16;
    return [0,1].map(k=>Math.round(knot[k]+(anchor[k]-knot[k])*f+(k===0?-1:.4)*bow*Math.sin(Math.PI*f)));
  });
  path(string,rim);
  for(const side of [-1,1]){
    let [x,y]=point(side*w,h);
    const ribbon=[[x,y]],length=small?6:12;
    for(let i=1;i<=length;i++){
      const lag=a-.14*i;
      const bend=(small ? .36 : .22)-.59*Math.cos(lag)+.54*Math.sin(3*lag+side*1.4-.32*i);
      x+=Math.sin(bend);y+=Math.cos(bend);
      ribbon.push([Math.round(x),Math.round(y)]);
    }
    path(ribbon,red);
    p.put(...ribbon.at(-1),gold);
  }
  // Build the paper between the spars. Draw the rim, braces and round
  // centre at their native resolution so a narrow diagonal never splits.
  const upper=small?2:4;
  const corners=[point(-w,-h),point(w,-h),point(w,h),point(-w,h)];
  function panel(quad,color){
    const lo=Math.min(...quad.map(q=>q[1])),hi=Math.max(...quad.map(q=>q[1]));
    for(let y=lo;y<=hi;y++){
      const intersections=[];
      for(const [i,[x0,y0]] of quad.entries()){
        const [x1,y1]=quad[(i+1)%4];
        if(y>=Math.min(y0,y1)&&y<=Math.max(y0,y1)){
          if(y0===y1)intersections.push(x0,x1);
          else intersections.push(x0+(x1-x0)*(y-y0)/(y1-y0));
        }
      }
      if(intersections.length)p.line(Math.round(Math.min(...intersections)),y,Math.round(Math.max(...intersections)),y,color);
    }
  }
  panel(corners,light);
  path([...corners,corners[0]],rim);
  for(const s of [-1,1])path([point(s*w,upper-h),point(-s*w,h)],cane);
  panel([corners[0],corners[1],point(w,upper-h-1),point(-w,upper-h-1)],red);
  path([point(0,2-h),knot],'#eab687');
  const [cx,cy]=point(0,0);
  p.oval(cx,cy,small?1.6:3.35,small?1.6:3.35,'#303853');
  p.put(...knot,gold);
}
