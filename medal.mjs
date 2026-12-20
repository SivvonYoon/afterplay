const INK = "#101321";
const CARD = "#191e32";
const WHITE = "#fff6e7";
const GOLD = "#ffcc77";
const MINT = "#72f7cd";
const LILAC = "#baa5ff";

const GEM = {
  S: [CARD, "#913c27", "#c96927", "#f49a38",
      GOLD, "#ffe9a6", WHITE],
  A: [CARD, "#402775", "#6543ad", "#906be5",
      LILAC, "#e3d7ff", WHITE],
  B: [CARD, "#124354", "#176e76", "#29b69e",
      MINT, "#c1ffe8", WHITE],
  C: [CARD, "#303b5d", "#4e608a", "#7289b1",
      "#abc3e1", "#dce8f5", WHITE]
};

const GOLD_METAL = [
  "#694037", "#aa6738", "#df9950", GOLD, "#ffe5ab"
];

const METAL = {
  S: GOLD_METAL,
  A: GOLD_METAL,
  B: ["#39445f", "#6b7999", "#9dacc8", "#cbd8e9", "#eaf0f5"],
  C: ["#333951", "#565f80", "#7e89aa", "#a4afc9", "#d1d9e9"]
};

// | 왼쪽은 좌우 대칭 금속과 날개깃, 오른쪽은 비대칭 보석 면
// 금속은 d → m → g → h → w 순으로 밝아진다.
// o는 보석 안쪽 테두리, t는 매듭에 박힌 작은 보석이다.
const BODY = {
  S: [
    "w.....gh.hg",
    "hw....dhgoo",
    "ghhw..wgo|5554",
    "mgghdho|55554432",
    "dmggo|4655443322",
    "h..dgo|5664443321",
    "ghmwo|345544443211",
    "mgdho|235544433211",
    "mdgo|223444433122",
    "h..go|112333333244",
    "ghmmo|123333322343",
    "mgdho|233233332332",
    "mgdgo|3221332142",
    "dmho|2322112432",
    "hmgmo|12221432",
    "gmdmgo|2232",
    "dmmhgoo",
    "dmg"
  ],

  A: [
    "w.......hg",
    "hh....hgoo",
    "ghhw.mgo|5543",
    "mggmdho|565432",
    "dmggo|46644322",
    "h..go|3555443321",
    "ghwo|245544433211",
    "mggo|134444433112",
    "dmo|123344333243",
    "h.go|212333332343",
    "ggdho|3212332242",
    "mgdgo|23213242",
    "dmgmo|122242",
    "mdmgo|1232",
    "dmgoo",
    "mg"
  ],

  B: [
    "whg",
    "h....hgooo",
    "gh..wgo|555443",
    "mghwho|46554332",
    "mdgo|3565443321",
    "dgo|2454443321",
    "h..wo|2344433312",
    "ghmgo|1233433224",
    "mgdmo|1233332243",
    "mdgo|2123322442",
    "dmho|22132242",
    "dmgo|122232",
    "dmgooo",
    "dmg"
  ],

  C: [
    "hg",
    "hgoo",
    "h...hgo|5543",
    "gh.mgo|465432",
    "mghho|35443321",
    "dmgo|24443312",
    "h.mo|13333224",
    "gmgo|21233242",
    "mdgo|221242",
    "dmgo|1232",
    "dmgoo",
    "mg"
  ]
};

// 위쪽 매듭과 아래쪽 드리개
const ORNAMENT = [
  [[], []],
  [
    ["h", "go"],
    ["mg", "g"]
  ],
  [
    ["w", "h..ht", "mghgg"],
    ["dmh", "gt", "h"]
  ],
  [
    ["w", "h..ht"],
    ["ht", "g"]
  ]
];

function buildMedal(family, level) {
  const pixels = new Array(24 * 24).fill(null);
  const body = BODY[family];
  const gem = GEM[family];
  const [d, m, b, g, h] = METAL[family];
  const [top, bottom] = ORNAMENT[level];
  const accent = family === "S" ? MINT : gem[4];

  const light = {
    d, m, g, h,
    w: WHITE,
    o: CARD,
    t: accent
  };

  const shadow = {
    d,
    m: d,
    g: b,
    h: g,
    w: h,
    o: CARD,
    t: accent
  };

  function put(u, v, color) {
    if (u < 1 || u > 22 || v < 1 || v > 22) {
      throw new RangeError("배지 원본 좌표 범위 초과");
    }

    const i = v * 24 + u;

    pixels[i] = color;

    // 상하좌우 한 도트 외곽선
    pixels[i - 1] ??= INK;
    pixels[i + 1] ??= INK;
    pixels[i - 24] ??= INK;
    pixels[i + 24] ??= INK;
  }

  function drawRow(pattern, v) {
    const [edge, stone = ""] = pattern.split("|");
    const start = 12 - stone.length / 2;

    // 좌상단 입사광과 하단 금속 반사광
    const left = v < 14 ? light : shadow;
    const right = v < 14 ? shadow : light;

    for (let i = 0; i < edge.length; i++) {
      const symbol = edge[i];

      if (symbol === ".") continue;

      const u = start - edge.length + i;

      put(u, v, left[symbol]);
      put(23 - u, v, right[symbol]);
    }

    for (let i = 0; i < stone.length; i++) {
      put(start + i, v, gem[Number(stone[i])]);
    }
  }

  const y0 = (24 - body.length) / 2;

  top.forEach((row, i) => {
    drawRow(row, y0 - top.length + i);
  });

  body.forEach((row, i) => {
    drawRow(row, y0 + i);
  });

  bottom.forEach((row, i) => {
    drawRow(row, y0 + body.length + i);
  });

  // 같은 색의 가로 도트를 합쳐 box 호출 횟수를 줄인다.
  const runs = [];

  for (let v = 0; v < 24; v++) {
    let u = 0;

    while (u < 24) {
      const color = pixels[v * 24 + u];

      if (color === null) {
        u++;
        continue;
      }

      const start = u++;

      while (u < 24 && pixels[v * 24 + u] === color) {
        u++;
      }

      runs.push([start, v, u - start, color]);
    }
  }

  return runs;
}

const MEDALS = new Map([
  ["S",  buildMedal("S", 3)],
  ["A+", buildMedal("A", 2)],
  ["A",  buildMedal("A", 1)],
  ["A-", buildMedal("A", 0)],
  ["B+", buildMedal("B", 2)],
  ["B",  buildMedal("B", 1)],
  ["B-", buildMedal("B", 0)],
  ["C+", buildMedal("C", 1)],
  ["C",  buildMedal("C", 0)]
]);

export function medal(box, x, y, tier) {
  if (!Number.isInteger(x) || !Number.isInteger(y)) {
    throw new TypeError("배지 위치는 정수 좌표여야 합니다.");
  }

  const runs = MEDALS.get(tier);
  if (!runs) return;

  for (const [u, v, width, color] of runs) {
    box(x + u, y + v, width, 1, color);
  }
}
