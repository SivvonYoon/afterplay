export function cloudSmoke(dot, phase) {
  const palette = [
    "#242642", "#30314e", "#3e3e5c", "#50506e",
    "#65637f", "#7c7992", "#9490a5", "#aca7b7",
    "#c3bdca", "#d8d1d4", "#e9e1dc", "#f6eedc", "#fff5df"
  ];
  const t = (phase + 16) & 31;
  const theta = t * Math.PI / 16;
  const pixels = new Uint8Array(14 * 25);

  const ease = v => {
    v = Math.max(0, Math.min(1, v));
    return v * v * (3 - 2 * v);
  };

  const ink = (x, y, light) => {
    if (y < 6 || y > 30) return;
    if (y >= 25 ? x < -2 || x > 4 : x < -8 || x > 5) return;
    if (x === 5 && (y === 9 || y >= 23)) return;
    if (y === 28 && x >= 2) return;
    const k = (y - 6) * 14 + x + 8;
    const level = Math.round(light * Math.min(1, (y - 5) / 5));
    if (level > pixels[k]) pixels[k] = Math.min(12, level);
  };

  // 곰방대에서 올라오는 가느다란 연기
  const root = 24 - (t >> 2);
  const oldRoot = root - 8;
  let previous = 3;

  for (let y = 30; y >= (t < 8 ? oldRoot : root); y--) {
    const d = 30 - y;
    const angle = theta + (y - 24) * Math.PI / 4 - 0.3;
    const center = [3, 2, 1, 0, -0.5, -0.9][d] ?? -1;
    const width = [0, 0, 0, 0.65, 1, 1.15][d] ?? 1.5;
    const x = Math.round(center + width * Math.sin(angle));
    const release = y < root
      ? ease(1 - t / 8 - (y - oldRoot) * t / 48)
      : 1;
    const light = (10.8 + 1.2 * Math.cos(angle * 2 + 0.6)) * release;

    if (Math.abs(x - previous) > 1) {
      ink(x + Math.sign(previous - x), y, light * 0.82);
    }
    ink(x, y, light);

    if (y <= 27) {
      const swell = Math.cos(angle * 2 - 0.8);
      const side = Math.sin(angle) > 0 ? -1 : 1;
      ink(x + side, y, light * Math.max(0, swell - 0.24) * 0.78);
    }
    previous = x;
  }

  // 각 점은 구름 밑동을 기준으로 한 가로 좌표와 상승 칸 수다.
  const left = [
    [-1,0],[-2,0],[-3,1],[-4,1],[-5,1],[-6,2],[-7,3],
    [-8,4],[-8,5],[-8,6],[-8,7],[-7,8],[-6,9],[-5,9],
    [-4,9],[-3,8],[-2,7],[-2,6],[-2,5],[-3,4],[-4,3],
    [-5,3],[-6,4],[-6,5],[-5,6],[-4,6],[-4,5]
  ];
  const right = [
    [-1,0],[0,0],[1,1],[2,1],[3,1],[4,2],[5,3],
    [5,4],[5,5],[5,6],[4,7],[3,8],[2,8],[1,8],
    [0,7],[-1,6],[-1,5],[0,4],[1,3],[2,3],[3,4],
    [3,5],[2,6],[1,6],[1,5]
  ];
  const crown = [
    [-5,9],[-4,10],[-3,11],[-2,11],
    [-1,11],[0,10],[1,9],[1,8]
  ];

  // 앞 구름이 흩어지는 동안 다음 구름의 양쪽 고사리가 펼쳐진다.
  for (let age = t; age < 40; age += 32) {
    const base = 24 - (age >> 2);

    for (let branch = 0; branch < 2; branch++) {
      const path = branch ? right : left;
      for (let i = 0; i < path.length; i++) {
        const [x, h] = path[i];
        const u = i / (path.length - 1);
        const grow = ease((age + 2 - 11 * u - branch * 0.7) / 3);
        const fade = ease((40 - age - 7 * u) / 11);
        const flow = age * Math.PI / 8 - i * 0.46 + branch * 0.7;
        const light = grow * fade *
          (10.7 - 2.3 * u + 1.25 * Math.cos(flow));
        const y = base - h;

        ink(x, y, light);

        if (i >= 2 && i <= 5) {
          ink(x, y + 1, light * (0.25 + 0.25 * Math.cos(flow)));
        }
        if (i >= 10 && i <= 14) {
          ink(x, y - 1, light * (0.22 + 0.2 * Math.sin(flow)));
        }
        if (i === 7 || i === 8) {
          ink(x + (branch ? -1 : 1), y,
            light * Math.max(0, 0.5 * Math.cos(flow)));
        }
      }
    }

    for (let i = 0; i < crown.length; i++) {
      const [x, h] = crown[i];
      const grow = ease((age - 5 - Math.min(i, 7 - i) * 0.8) / 4);
      const fade = ease((36 - age - Math.min(i, 7 - i)) / 12);
      const light = (8.5 + Math.cos(age * Math.PI / 8 - i * 0.6))
        * grow * fade;
      ink(x, base - h, light);
      if (i >= 2 && i <= 4) ink(x, base - h - 1, light * 0.32);
    }
  }

  for (let k = 0; k < pixels.length; k++) {
    if (pixels[k]) {
      dot(k % 14 - 8, Math.floor(k / 14) + 6, palette[pixels[k]]);
    }
  }
}
