export function wings(dot,phase,side) {
  const near = side === 1;
  const p = ((phase % 32) + 32) % 32;
  const colors = ["","#fff5d9","#e7d6b6","#7485a2"];
  const pixels = new Uint8Array(48 * 48);
  const shoulder = near ? [21,24] : [18,26];
  const sign = near ? 1 : -1;

  // 4프레임 간격의 관절 세 점과 바깥쪽부터 이어지는 날깃 끝.
  const poses = near ? [
    [26,16,30,20,31,25, 29,8,32,9,36,10,39,11,42,13,44,16,43,19,40,22],
    [29,18,33,21,33,26, 35,10,38,11,41,12,44,14,45,16,46,19,45,22,42,24],
    [32,23,34,26,32,30, 43,18,45,20,46,22,46,24,45,27,44,29,42,31,39,32],
    [33,26,32,30,28,33, 45,26,45,28,45,30,44,33,42,35,40,37,37,38,34,39],
    [32,26,30,30,26,32, 44,30,44,32,43,34,42,36,40,39,37,41,34,42,31,43],
    [30,22,30,26,27,30, 41,27,42,29,42,31,41,34,39,36,36,38,33,39,30,40],
    [27,18,30,21,29,26, 36,18,38,19,40,21,41,23,41,26,40,28,38,30,35,32],
    [25,16,29,18,30,24, 30,11,33,12,36,13,39,14,41,17,42,20,41,23,38,25]
  ] : [
    [12,22,10,24,11,27, 5,19,3,21,3,23,5,25,5,27,7,28],
    [11,23,9,25,10,28, 4,20,3,22,2,24,3,26,5,28,7,29],
    [9,27,9,29,11,31, 2,27,2,29,3,31,4,33,6,34,8,35],
    [10,31,11,33,13,34, 3,35,4,37,5,39,7,41,9,42,12,43],
    [11,32,13,34,16,35, 4,39,6,41,8,43,10,45,13,46,15,46],
    [12,29,13,31,15,33, 5,36,6,38,8,40,10,42,12,43,15,43],
    [12,24,11,27,13,30, 5,28,4,30,5,32,7,34,9,36,12,37],
    [12,21,10,24,11,27, 5,21,3,23,3,25,4,27,6,29,8,30]
  ];

  const count = near ? 8 : 6;
  const tau = Math.PI / 16;
  const beat = Math.sin(p * tau);
  const flex = Math.sin((p - 0.8) * tau);
  const lag = beat * beat;

  // 순환 3차 보간으로 위아래 전환점의 속도를 이어 준다.
  function point(index,time) {
    const f = ((time % 32) + 32) % 32 / 4;
    const k = Math.floor(f);
    const t = f - k;
    const a = poses[(k + 7) % 8];
    const b = poses[k];
    const c = poses[(k + 1) % 8];
    const d = poses[(k + 2) % 8];
    function axis(j) {
      return Math.round(b[j] + 0.5 * t * (
        c[j] - a[j] + t * (
          2*a[j] - 5*b[j] + 4*c[j] - d[j] +
          t * (3*(b[j] - c[j]) + d[j] - a[j])
        )
      ));
    }
    return [axis(index*2),axis(index*2+1)];
  }

  function mix(a,b,t) {
    return [
      Math.round(a[0] + (b[0]-a[0])*t),
      Math.round(a[1] + (b[1]-a[1])*t)
    ];
  }

  const front = point(0,p + 0.65*lag);
  const wrist = point(1,p + 0.25*lag);
  const back = point(2,p - 0.2*lag);

  function joint(u) {
    return u <= 0.5
      ? mix(front,wrist,u*2)
      : mix(wrist,back,u*2-1);
  }

  function base(u) {
    return [
      shoulder[0] + sign*Math.round(1.5*u),
      shoulder[1] + Math.round((near ? 3 : 1)*u)
    ];
  }

  // 깃축에 수직인 거리로 자수의 크림색 면과 두 가지 가장자리 띠를 찍는다.
  function feather(a,b,r,bend,layer) {
    const dx = b[0]-a[0], dy = b[1]-a[1];
    const len = Math.hypot(dx,dy) || 1;
    const nx = dx/len, ny = dy/len;
    const pad = Math.ceil(r + Math.abs(bend) + 1);
    const x0 = Math.max(0,Math.min(a[0],b[0])-pad);
    const x1 = Math.min(47,Math.max(a[0],b[0])+pad);
    const y0 = Math.max(0,Math.min(a[1],b[1])-pad);
    const y1 = Math.min(47,Math.max(a[1],b[1])+pad);

    for (let y=y0;y<=y1;y++) {
      for (let x=x0;x<=x1;x++) {
        const xx = x-a[0], yy = y-a[1];
        const along = xx*nx + yy*ny;
        const t = Math.max(0,Math.min(1,along/len));
        const curve = 4*t*(1-t);
        const v = sign*(yy*nx-xx*ny) - bend*curve;
        const end = along-t*len;
        const w = layer === 0
          ? r
          : r*(0.88 + 0.17*curve - 0.61*t**4);
        if (v*v + end*end > w*w) continue;

        const edge = v/w;
        let ink = 1;
        if (layer === 1) {
          if (edge > (near ? 0.53 : 0.36)) ink = 3;
          else if (edge > (near ? -0.04 : -0.27)) ink = 2;
          if (t > 0.16 && t < 0.77 && Math.abs(v+0.36) < 0.23)
            ink = 1;
          if (t > 0.94 && edge <= 0.3) ink = 1;
        } else if (layer === 2) {
          if (edge > 0.67 && t > 0.22) ink = 3;
          else if (edge > 0.12 && t > 0.14) ink = 2;
        } else if (layer === 3) {
          if (edge > 0.52 && t > 0.32) ink = 2;
          if (!near && edge > 0.79 && t > 0.48) ink = 3;
        }
        pixels[y*48+x] = ink;
      }
    }
  }

  // 어깨에서 손목까지 이어지는 속깃.
  for (let i=12;i>=0;i--) {
    const u = i/12;
    feather(base(u),joint(u),near ? 1.8 : 1.35,0,0);
  }

  const roots = [];
  const tips = [];
  for (let i=0;i<count;i++) {
    const u = i/(count-1);
    roots.push(joint(u));
    tips.push(point(i+3,p-(0.18+0.95*u)*lag));
  }

  // 내리칠 때 끝깃이 뒤따르고, 접어 올릴 때 깃축이 반대로 휜다.
  for (let i=count-1;i>=0;i--) {
    const u = i/(count-1);
    const bend = (near ? 0.83 : 0.56)*flex*(0.76+0.42*u)
      + 0.19*Math.sin(2*p*tau-u*1.2);
    const width = (near ? 1.92 : 1.57)
      + 0.12*Math.sin(Math.PI*u);
    feather(roots[i],tips[i],width,bend,1);
  }

  // 손목을 덮는 짧은 깃은 긴 날깃과 다른 박자로 겹친다.
  const coverts = near ? 6 : 5;
  for (let i=coverts-1;i>=0;i--) {
    const u = i/(coverts-1);
    const j = u*(count-1);
    const k = Math.floor(j);
    const tip = mix(tips[k],tips[Math.min(k+1,count-1)],j-k);
    const reach = 0.31 + 0.055*(i%2) + 0.035*beat;
    const end = mix(joint(u),tip,reach);
    feather(base(u),end,near ? 2.08 : 1.65,0.38*flex,2);
  }

  // 어깨의 부드러운 크림색 덧깃과 모래색 결.
  for (let i=3;i>=0;i--) {
    const u = i/3;
    const end = mix(base(u),joint(u),0.79+0.08*(i%2));
    feather(base(u),end,near ? 1.92 : 1.48,0.18*flex,3);
  }

  for (let y=0;y<48;y++) {
    for (let x=0;x<48;x++) {
      const ink = pixels[y*48+x];
      if (ink) dot(x,y,colors[ink]);
    }
  }
}
