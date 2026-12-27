/**
 * A made-up guesthouse by a lake, drawn here so that nothing has to be loaded. Once your photographs
 * stand in the data, nobody needs this file.
 */

const draw = (width: number, height: number, shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${shapes}</svg>`,
  )}`;

/** Colours from the top to the bottom of a shape that is filled with `url(#id)`. */
const fade = (id: string, ...colours: readonly string[]) =>
  `<linearGradient id="${id}" x2="0" y2="1">${colours
    .map((colour, at) => `<stop offset="${at / (colours.length - 1)}" stop-color="${colour}"/>`)
    .join("")}</linearGradient>`;

const path = (fill: string, d: string, more = "") => `<path fill="${fill}" d="${d}"${more}/>`;
const line = (stroke: string, width: number, d: string, more = "") =>
  `<path fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" d="${d}"${more}/>`;
const dot = (fill: string, x: number, y: number, r: number, more = "") =>
  `<circle fill="${fill}" cx="${x}" cy="${y}" r="${r}"${more}/>`;

/** A line with square ends, for a frame. */
const bar = (stroke: string, width: number, d: string, more = "") =>
  `<path fill="none" stroke="${stroke}" stroke-width="${width}" d="${d}"${more}/>`;

/** A wood that stands along a shore. */
const wood = (from: number, to: number, foot: number, height: number) => {
  let d = "";
  for (let x = from, at = 0; x < to; x += height * 0.27, at++) {
    const h = height * (0.72 + ((at * 37) % 29) / 100);
    d += `M${Math.round(x)} ${Math.round(foot - h)}l${Math.round(h * 0.2)} ${Math.round(h)}h-${Math.round(h * 0.4)}z`;
  }
  return d;
};

const stars = (places: readonly (readonly [number, number])[]) =>
  places.map(([x, y], at) => dot("#fff", x, y, at % 3 ? 2.5 : 4, ' opacity=".8"')).join("");

const house = `${path("#a63d33", "M650 520V360l130-104 130 104v160z")}${path("#8f3129", "M910 520V360h210v160z")}${path("#33424f", "M628 372L780 246l152 126-16 16-136-110-136 110zM780 246h212l150 126H932z")}${path("#33424f", "M1010 196h44v70h-44z")}${path("#ffd98a", "M700 400h56v62h-56zM804 400h56v62h-56zM752 316h56v44h-56zM958 410h50v52h-50zM1034 410h50v52h-50z")}${bar("#f8efe2", 7, "M728 400v62M832 400v62M700 400h56v62h-56zM804 400h56v62h-56zM752 316h56v44h-56zM958 410h50v52h-50zM1034 410h50v52h-50zM983 410v52M1059 410v52M650 520V366M910 520V366M1120 520V372")}`;

export const houseAtDusk = draw(
  1200,
  800,
  `<defs>${fade("a", "#6f98c0", "#c9c6cf", "#ffd9b0")}${fade("b", "#f3c7a2", "#7f9fba", "#39617f")}</defs>${path("url(#a)", "M0 0h1200v520H0z")}${dot("#fff1cf", 330, 430, 46)}${path("#93a9c0", "M0 470c160-90 300-110 470-40s250-60 420-50 210 40 310 20v120H0z")}${path("#4c6b70", wood(-20, 640, 522, 120))}${path("#3d5a60", wood(860, 1240, 522, 190))}${path("#6f8a5c", "M560 520c40-26 120-30 200-30h440v40H540z")}${house}${path("url(#b)", "M0 520h1200v280H0z")}<g transform="matrix(1 0 0 -.9 0 990)" opacity=".34">${house}</g>${line("#fff1cf", 9, "M286 552h92M262 582h146M296 614h76M276 650h108", ' opacity=".7"')}${line("#dfe9ef", 5, "M520 566h150M760 640h210M940 590h130M430 700h170M850 720h190", ' opacity=".45"')}${path("#8a6245", "M0 716l420-66 60 22-480 96z")}${path("#5d412f", "M0 768l480-96v18L0 800zM120 740h22v60h-22zM300 710h20v80h-20zM436 686h18v74h-18z")}`,
);

export const breakfast = draw(
  1000,
  1000,
  `${path("#dfe8ea", "M0 0h1000v1000H0z")}${line("#a8c0c9", 14, "M60 0v1000M100 0v1000M900 0v1000M940 0v1000M0 90h1000M0 130h1000M0 880h1000M0 920h1000", ' opacity=".7"')}${dot("#9fb3bb", 470, 560, 306, ' opacity=".45"')}${dot("#fffdf8", 460, 540, 300)}${dot("#eef0ea", 460, 540, 220)}<g transform="rotate(-14 430 470)"><rect x="290" y="380" width="290" height="190" rx="60" fill="#b9793f"/><rect x="304" y="394" width="262" height="162" rx="48" fill="#eac58f"/><path fill="#c4413f" d="M330 440c40-40 90-10 120-24s80 0 90 40-60 70-110 60-130-10-100-76z"/></g><g transform="rotate(18 520 660)"><ellipse cx="450" cy="670" rx="76" ry="62" fill="#fff" stroke="#e3e4dc" stroke-width="6"/><circle cx="452" cy="672" r="32" fill="#f5b52e"/><ellipse cx="600" cy="660" rx="76" ry="62" fill="#fff" stroke="#e3e4dc" stroke-width="6"/><circle cx="598" cy="660" r="32" fill="#f5b52e"/></g>${line("#5f7f56", 9, "M250 640c30 40 60 60 110 70M276 672l-34 6M306 698l-26 24M296 684l6-34M330 704l4-34")}${dot("#9fb3bb", 812, 262, 136, ' opacity=".45"')}${dot("#3f6c8f", 800, 246, 132)}${dot("#fffdf8", 800, 246, 104)}${dot("#6b4630", 800, 246, 88)}${dot("#a9805e", 778, 226, 30, ' opacity=".7"')}${line("#3f6c8f", 30, "M892 336c40 26 74 26 84-14")}${dot("#c4413f", 846, 776, 78)}${dot("#e8a49a", 846, 776, 78, ' fill-opacity="0" stroke="#fffdf8" stroke-width="14"')}${dot("#dd6a5e", 822, 752, 18)}${line("#8c9aa3", 16, "M150 300v420")}${line("#a9713f", 24, "M150 560v190")}${dot("#c4413f", 240, 190, 26)}${dot("#c4413f", 296, 222, 24)}${dot("#a93434", 270, 164, 22)}${line("#5f7f56", 8, "M170 130c40 6 70 20 100 34M190 134l-4 40M222 144l22-32")}`,
);

export const lakeRoom = draw(
  800,
  1100,
  `<defs>${fade("a", "#9cc0d9", "#fbe4c8")}${fade("b", "#7fa5bd", "#4a7896")}${fade("c", "#ffe9b088", "#ffe9b000")}</defs>${path("#d8e1dc", "M0 0h800v1100H0z")}${path("#c3a283", "M0 940h800v160H0z")}${line("#ab8a6b", 5, "M0 990h800M0 1044h800M210 940v50M560 990v54M330 1044v56")}${path("#fbf8f1", "M150 130h500v560H150z")}${path("url(#a)", "M176 156h448v330H176z")}${path("#8aa5b8", "M176 430c90-70 170-60 250-20s130-20 198-30v110H176z")}${path("#4c6b70", wood(180, 630, 490, 70))}${path("url(#b)", "M176 488h448v176H176z")}${line("#e6eff2", 5, "M240 530h120M420 560h140M280 606h160", ' opacity=".7"')}${path("#fff", "M470 520l40-92v92zM462 520v-70l-34 70z")}${path("#a63d33", "M424 526h96l-14 20h-66z")}${bar("#fbf8f1", 16, "M400 150v520M170 486h460")}${path("#ece3d3", "M120 90h110c10 220-10 440-60 640h-60zM680 90H570c-10 220 10 440 60 640h60z")}${line("#d8ccb7", 7, "M156 110c6 220-4 420-24 600M194 110c4 200-8 380-34 560M644 110c-6 220 4 420 24 600M606 110c-4 200 8 380 34 560")}${line("#33424f", 12, "M90 90h620")}${line("#33424f", 5, "M690 0v250")}${path("#e2a93f", "M690 240c60 0 90 40 96 90H594c6-50 36-90 96-90z")}${path("url(#c)", "M598 330h184l90 300H508z")}${path("#fbf8f1", "M0 760h560c60 0 90 40 90 90v150H0z")}${path("#e7ddcc", "M0 720c0-40 30-60 80-60h110c50 0 70 30 70 70v60H0z")}${path("#a63d33", "M0 850h650v170H0z")}${bar("#c86f61", 12, "M0 890h650M0 940h650M0 990h650M90 850v170M210 850v170M330 850v170M450 850v170M570 850v170", ' opacity=".75"')}${path("#7d573b", "M0 1010h660v36H0zM620 1040h26v50h-26z")}`,
);

export const boat = draw(
  1600,
  800,
  `<defs>${fade("a", "#cfe0e6", "#f6ead8")}${fade("b", "#d9dfd8", "#7fa9b5", "#33637c")}${fade("c", "#f6ead800", "#f6ead8bb")}</defs>${path("url(#a)", "M0 0h1600v330H0z")}${path("#a9bfc9", "M0 260c240-110 420-70 640-40s420-90 640-50 220 40 320 20v150H0z")}${path("#54777b", wood(-20, 1640, 332, 110))}${path("url(#c)", "M0 210h1600v122H0z")}${path("url(#b)", "M0 330h1600v470H0z")}<g transform="matrix(1 0 0 -1 0 664)" opacity=".28">${path("#54777b", wood(-20, 1640, 332, 110))}</g>${line("#f4f8f8", 6, "M120 430h220M560 470h160M1240 440h230M340 620h190M1180 650h260M700 740h240", ' opacity=".5"')}${path("#24485c", "M640 596c160 40 420 40 560 0 10 40-60 66-280 66s-300-26-280-66z", ' opacity=".45"')}${path("#f8f2e6", "M600 470c190 50 460 50 660-10-20 80-80 140-170 152H760c-90-10-140-70-160-142z")}${path("#a63d33", "M600 470c190 50 460 50 660-10l-10 34c-200 56-450 58-640 12z")}${path("#7d573b", "M700 500c130 22 330 22 470-4l-22 34H728z")}${path("#a9713f", "M760 496h96v20h-96zM1010 496h96v20h-96z")}${line("#a9713f", 14, "M980 516L1330 410")}${path("#a9713f", "M1318 398l98-44 14 28-94 48z")}${line("#a9713f", 14, "M900 520L560 600")}${path("#a9713f", "M572 584l-100 32 8 24 100-28z")}${line("#7d573b", 6, "M604 474c-90 60-190 40-300 24")}${path("#8a6245", "M0 470h330v34H0z")}${path("#5d412f", "M0 504h330v14H0zM60 440h30v250H60zM270 440h30v220h-30z")}${path("#8a6245", "M54 424h42v20H54zM264 424h42v20h-42z")}`,
);

const chair = (cloth: string) =>
  `${line("#8a6245", 14, "M20 250L190 20M30 60L200 250M0 250h210")}${path(cloth, "M176 14l28 22C150 110 120 170 40 196l-14-30C100 140 130 90 176 14z")}${line("#fbf8f1", 7, "M190 24C140 100 110 156 34 182", ' opacity=".85"')}`;

export const garden = draw(
  1200,
  800,
  `<defs>${fade("a", "#a9d0e6", "#eef3e6")}</defs>${path("url(#a)", "M0 0h1200v440H0z")}${path("#93aebb", "M0 330c200-80 340-50 520-10s400-70 680-20v120H0z")}${path("#6f9fb8", "M0 392h1200v70H0z")}${line("#e6eff2", 5, "M80 420h160M420 430h190M860 416h180", ' opacity=".8"')}${path("#8fae6b", "M0 450c300-30 800-30 1200 0v350H0z")}${path("#7a9c5a", "M0 620c300-60 800-40 1200 10v170H0z")}${path("#5d412f", "M300 690c30-120 20-220-20-310l50 60 20-90 22 100 60-70c-46 90-60 190-30 310z")}${dot("#5f8a4e", 220, 270, 130)}${dot("#6b9857", 360, 200, 160)}${dot("#547d47", 480, 300, 120)}${dot("#6b9857", 330, 330, 110)}${[
    [180, 250],
    [250, 330],
    [300, 170],
    [380, 270],
    [430, 150],
    [470, 350],
    [530, 280],
    [350, 380],
    [240, 200],
    [250, 706],
    [452, 720],
  ]
    .map(([x = 0, y = 0]) => dot("#c4413f", x, y, 17))
    .join(
      "",
    )}${path("#547d47", "M620 742c60-16 480-16 540 0 10 26-550 26-540 0z", ' opacity=".6"')}<g transform="translate(650 490)">${chair("#c4413f")}</g><g transform="translate(1130 490) scale(-1 1)">${chair("#3f6c8f")}</g>${path("#fbf8f1", "M846 620h96v12h-96zM888 632h12v100h-12zM866 732h56v8h-56z")}${path("#e2a93f", "M872 584h34v36h-34z")}${line("#e2a93f", 7, "M906 592c18-2 18 20 0 20")}${[
    [60, 700],
    [140, 750],
    [560, 640],
    [600, 700],
    [1160, 660],
    [820, 770],
    [90, 610],
  ]
    .map(([x = 0, y = 0]) => dot("#fbf8f1", x, y, 9))
    .join("")}`,
);

const cabin = `${path("#6e4a33", "M480 500V350h330v150z")}${line("#54371f", 6, "M480 386h330M480 424h330M480 462h330")}${path("#22303f", "M446 362l70-96h260l68 96z")}${path("#ffcf73", "M524 392h92v70h-92z")}${bar("#54371f", 9, "M570 392v70M524 427h92")}${path("#ffb84d", "M690 386h70v114h-70z")}${path("#22303f", "M610 206h34v70h-34z")}`;

export const sauna = draw(
  1200,
  800,
  `<defs>${fade("a", "#101c3a", "#2f4b78", "#6f7fa3")}${fade("b", "#46618a", "#14233f")}</defs>${path("url(#a)", "M0 0h1200v500H0z")}${stars(
    [
      [90, 90],
      [210, 210],
      [330, 70],
      [420, 180],
      [520, 60],
      [760, 90],
      [840, 210],
      [900, 60],
      [1120, 240],
      [1150, 80],
      [60, 300],
      [280, 320],
    ],
  )}${path("#f7efd8", "M1026 94a58 58 0 1 1-68 78 50 50 0 0 0 68-78z")}${path("#1b2f4e", wood(-20, 520, 502, 200))}${path("#16263f", wood(780, 1240, 502, 240))}${line("#dfe6f2", 26, "M628 190c-30-40 30-60 4-104s24-50 10-86", ' opacity=".28"')}${cabin}${path("url(#b)", "M0 500h1200v300H0z")}<g transform="matrix(1 0 0 -1 0 1004)" opacity=".3">${cabin}</g>${path("#ffcf73", "M534 520h72l20 150H512zM694 520h62l30 210H664z", ' opacity=".35"')}${line("#cfd9ea", 5, "M120 580h170M880 560h220M300 690h150M900 700h200", ' opacity=".3"')}${path("#54371f", "M664 500h122l24 80H640z")}${line("#33424f", 8, "M660 590v60M790 590v60M660 620h130")}`,
);

const birch = (x: number, width: number, marks: readonly number[]) =>
  `${path("#f6f3ea", `M${x} 0h${width}l${width * 0.2} 800h-${width * 1.4}z`)}${path("#d9d5c8", `M${x + width * 0.7} 0h${width * 0.3}l${width * 0.2} 800h-${width * 0.45}z`)}${marks.map((y, at) => path("#33383b", at % 2 ? `M${x} ${y}h${width * 0.5}l-${width * 0.2} 12H${x}z` : `M${x + width} ${y}h-${width * 0.6}l${width * 0.3} 14h${width * 0.3}z`)).join("")}`;

export const birches = draw(
  1200,
  800,
  `<defs>${fade("a", "#fbe9c4", "#f2cf86")}</defs>${path("url(#a)", "M0 0h1200v800H0z")}${path("#e3b257", "M0 0h1200v210c-90 60-150-10-240 40s-170-30-260 20-190-20-280 20-170-40-250 0-120-10-170-10z", ' opacity=".8"')}${path("#d99a3c", "M0 0h1200v90c-120 60-210 0-330 50s-240-30-380 10S120 100 0 140z", ' opacity=".75"')}${path("#9db7bd", "M0 470h1200v80H0z")}${path("#c4a052", "M0 530c300-40 860-40 1200 0v270H0z")}${path("#a8873f", "M0 660c220-60 420-20 540 30L420 800H0zM1200 640c-200-40-360 0-420 50l170 110h250z")}${path("#f1dfb8", "M610 540c-90 40 130 70 60 130S430 740 400 800h460c-10-60-50-90 0-140s-160-70-190-120z")}${line("#f6f3ea", 14, "M470 250v300M720 230v310M840 280v270M330 290v250", ' opacity=".7"')}${birch(150, 58, [90, 170, 300, 410, 560, 640])}${birch(980, 70, [60, 210, 330, 480, 590, 700])}${birch(300, 32, [140, 260, 350, 470])}${birch(1130, 36, [120, 290, 440, 520])}${[
    [420, 690],
    [560, 760],
    [520, 640],
    [700, 730],
    [840, 770],
    [90, 740],
    [250, 700],
    [1090, 760],
    [640, 470],
    [780, 420],
  ]
    .map(([x = 0, y = 0], at) => dot(at % 2 ? "#c9762f" : "#e0a33a", x, y, 10))
    .join("")}`,
);

export const stove = draw(
  1200,
  800,
  `<defs><radialGradient id="a" cx=".3" cy=".6"><stop stop-color="#ffcf73" stop-opacity=".75"/><stop offset="1" stop-color="#ffcf73" stop-opacity="0"/></radialGradient></defs>${path("#4b5f66", "M0 0h1200v640H0z")}${path("#8a6245", "M0 640h1200v160H0z")}${line("#74502f", 5, "M0 690h1200M0 744h1200M300 640v50M720 690v54M480 744v56M980 640v50")}${path("#fbf8f1", "M760 90h300v330H760z")}${path("#1d2f4c", "M780 110h260v290H780z")}${path("#eef2f5", "M780 350c60-30 130-20 260-6v56H780z")}${path("#2f4b5a", wood(790, 1040, 358, 90))}${stars(
    [
      [820, 160],
      [880, 210],
      [940, 150],
      [1000, 220],
      [850, 270],
      [970, 280],
      [910, 300],
    ],
  )}${bar("#fbf8f1", 14, "M910 100v310M770 256h280")}${path("#22292e", "M310 0h52v210h-52zM210 210h252v380H210zM232 590h30v60h-30zM410 590h30v60h-30z")}${path("#ff9d3d", "M246 300h180v170H246z")}${path("#ffd36b", "M286 470c-20-60 30-70 30-120 40 30 30 60 50 60 10-10 10-20 8-30 40 40 30 70 12 90z")}${line("#454f55", 12, "M246 300h180v170H246zM246 520h180")}${path("#a9713f", "M60 560h120v80H60z")}${[
    [84, 540],
    [122, 540],
    [160, 540],
    [84, 580],
    [122, 580],
    [160, 580],
    [84, 618],
    [122, 618],
    [160, 618],
    [104, 504],
    [142, 504],
  ]
    .map(([x = 0, y = 0]) => dot("#d9ab72", x, y, 18, ' stroke="#74502f" stroke-width="5"'))
    .join(
      "",
    )}${path("#2f3d42", "M640 716c100-22 380-22 460 0 0 30-460 30-460 0z", ' opacity=".5"')}${path("#a63d33", "M700 360c0-50 40-80 90-80h140c60 0 90 40 90 90v200H700z")}${path("#8f3129", "M640 480c0-40 70-40 70 6v84h300v-84c0-46 72-46 72-6v190H640z")}${path("#c86f61", "M712 540h296c20 0 24 50 0 50H712c-24 0-20-50 0-50z")}${path("#5d412f", "M664 670h26v50h-26zM1034 670h26v50h-26z")}${path("#e8dcc4", "M760 400c40-20 150-20 190 0v130H760z")}${line("#c9b896", 6, "M760 440h190M760 480h190M806 392v138M856 388v142M906 392v138")}${path("url(#a)", "M0 60h900v740H0z")}`,
);
