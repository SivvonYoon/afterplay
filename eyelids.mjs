export function eyelids(dot,closed) {
  const palette = {
    d:"#191c32", f:"#eeb35f", g:"#c07a40",
    k:"#733b3f", l:"#a43542", m:"#f29149",
    n:"#fff5d9", o:"#ecd18e"
  };

  // 화면 기준 왼눈. 각 행은 시작 x, 반개, 감은 눈 순서.
  const left = [
    [16,"fffff",          "fffff"],
    [13,"fffgggfff",      "fffffffff"],
    [12,"ffggkkkkggf",    "fffgggggfff"],
    [11,"fgkddddddddkg",  "ffgmmkkkmmggf"],
    [11,"kddofdndddold",  "fgkddddddddkg"],
    [10,"ddloffdddddfld", "dddddlgggglddd"],
    [11,"dllfffdddfol",   "kllggffffggk"],
    [10,"fgddloffffoldg", "ffgmmffffffggg"],
    [11,"fgklddddddkf",   "ffffggmmmggf"],
    [12,"ffggmmmmgf",     "ffffggggff"],
    [14,"fgggf",          "fffff"]
  ];

  // 화면 기준 오른눈. 높은 눈꼬리와 콧등 쪽의 짧은 윤곽을 유지.
  const right = [
    [31,"fff",            "fff"],
    [28,"fffggggffff",    "fffffffffff"],
    [27,"ffggkkkkggf",    "fffgggggfff"],
    [26,"gkdddddddddkd",  "fggmmkkkmmggd"],
    [26,"dlddndddffoldd", "ggkdddddddkldd"],
    [26,"dlodddddffold",  "kdddlgggglddd"],
    [26,"dllfdddfffold",  "dlkgfffffgglg"],
    [29,"loffffoldg",     "gfffffmmgf"],
    [30,"ldddddkg",       "ggmmmggf"],
    [30,"ggmmmgf",        "fggggff"],
    [31,"ggg",            "fff"]
  ];

  for (const [top,rows] of [[19,left],[16,right]]) {
    for (let i=0;i<rows.length;i++) {
      const [x,half,shut] = rows[i];
      const row = closed ? shut : half;
      for (let j=0;j<row.length;j++) {
        const ink = row[j];
        if (ink!==".") dot(x+j,top+i,palette[ink]);
      }
    }
  }
}
