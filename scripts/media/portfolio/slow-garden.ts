/** Signs and a map for a garden, all made of the outlines of the leaves that grow there. */
import {
  archivo,
  at,
  blob,
  daylight,
  dice,
  drawing,
  ground,
  leafShadow,
  line,
  point,
  range,
  round,
  type Scene,
  scene,
  sheet,
  skin,
  WIDTH,
} from "./kit.ts";

const GREEN = "#1f4d3a";
const CREAM = "#f3ecd9";

/** A leaf that stands on its stalk at 0 0 and is `long` high. `half` is how wide it is at each height, from 0 to 1. */
function blade(long: number, half: (t: number) => number, x = 0, y = 0, turn = 0): string {
  const steps = 60;
  const side = (sign: number, order: readonly number[]) =>
    order.map((i) => point(sign * half(i / steps) * long, (-i / steps) * long)).join(" L");
  const up = range(steps + 1);
  return `<g transform="translate(${point(x, y)}) rotate(${turn})"><path d="M${side(-1, up)} L${side(1, [...up].reverse())}Z"/></g>`;
}
const bulge = (wide: number, top: number) => (t: number) =>
  wide * Math.sin(Math.PI * t ** top) ** 0.9;

/** The leaves, in a box 200 wide and high, with the veins cut out in the colour of the ground. */
const leaves: Readonly<Record<string, (vein: string) => string>> = {
  Beech: (vein) =>
    `${blade(168, bulge(0.3, 0.86), 100, 184)}<g stroke="${vein}" stroke-width="4" fill="none"><path d="M100 196V44"/>${range(
      6,
    )
      .map((i) => `<path d="M100 ${160 - i * 20} l-40 -24 M100 ${160 - i * 20} l40 -24"/>`)
      .join("")}</g>`,
  Oak: (vein) =>
    `${blade(176, (t) => bulge(0.27, 0.72)(t) * (1 + 0.3 * Math.sin(t * Math.PI * 8.2 - 0.6)), 100, 188)}<path d="M100 198V50" stroke="${vein}" stroke-width="4.5"/>`,
  Ginkgo: (vein) =>
    `<path d="M100 192 C96 150 60 128 12 104 C20 48 58 18 94 22 L100 62 L106 22 C142 18 180 48 188 104 C140 128 104 150 100 192Z"/><g stroke="${vein}" stroke-width="3" fill="none">${range(
      7,
    )
      .map(
        (i) =>
          `<path d="M100 168 Q${100 + (i - 3) * 12} 120 ${100 + (i - 3) * 26} ${50 + Math.abs(i - 3) * 9}"/>`,
      )
      .join("")}</g>`,
  Fern: () =>
    `<path d="M97 198 L100 14 L103 198Z"/>${range(13)
      .flatMap((i) => {
        const [y, long] = [178 - i * 12.6, 74 * Math.sin(((i + 2.2) / 16) * Math.PI) ** 0.8];
        return [-62, 62].map((turn) => blade(long, bulge(0.13, 0.8), 100, y, turn));
      })
      .join("")}`,
  Willow: (vein) =>
    `${blade(184, bulge(0.1, 0.75), 70, 192, -8)}${blade(150, bulge(0.11, 0.75), 126, 194, 14)}<path d="M70 190 L46 24 M126 192 L160 56" stroke="${vein}" stroke-width="3"/>`,
  Linden: (vein) =>
    `<path d="M100 172 C70 196 16 160 20 110 C24 62 72 50 100 12 C128 50 176 62 180 110 C184 160 130 196 100 172Z"/><path d="M100 198V52 M100 156 L46 110 M100 156 L154 110 M100 122 L62 84 M100 122 L138 84" stroke="${vein}" stroke-width="4" fill="none"/>`,
  Maple: (vein) =>
    `${[-74, -37, 0, 37, 74]
      .map((turn, i) =>
        blade(
          [96, 128, 150, 128, 96][i] ?? 0,
          (t) => bulge(0.2, 0.7)(t) * (1 + 0.24 * Math.sin(t * 15)),
          100,
          168,
          turn,
        ),
      )
      .join(
        "",
      )}<g stroke="${vein}" stroke-width="4"><path d="M100 198V52 M100 166 L46 92 M100 166 L154 92"/></g>`,
  Pine: () =>
    range(19)
      .map(
        (i) =>
          `<path d="M100 190 L${100 + (i - 9) * 10} ${22 + Math.abs(i - 9) ** 2 * 1.1}" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`,
      )
      .join(""),
  Clover: (vein) =>
    `${[0, 120, 240]
      .map(
        (turn) =>
          `<path transform="rotate(${turn} 100 104)" d="M100 104 C60 84 48 40 76 26 C90 20 98 30 100 38 C102 30 110 20 124 26 C152 40 140 84 100 104Z"/>`,
      )
      .join(
        "",
      )}<path d="M100 104 Q104 150 92 196" stroke="currentColor" stroke-width="6" fill="none"/><circle cx="100" cy="104" r="5" fill="${vein}"/>`,
  Water: (vein) =>
    `<circle cx="100" cy="104" r="84"/><path d="M100 104 L74 200 L126 200Z" fill="${vein}"/><g stroke="${vein}" stroke-width="3">${range(
      9,
    )
      .map((i) => {
        const turn = -0.42 - (i / 8) * 5.45 + 1.57;
        return `<path d="M100 104 L${point(100 + Math.cos(turn) * 70, 104 + Math.sin(turn) * 70)}"/>`;
      })
      .join("")}</g>`,
  Rowan: () =>
    `<path d="M98 198 L100 40 L102 198Z"/>${blade(48, bulge(0.24, 0.8), 100, 54)}${range(5)
      .flatMap((i) => [-66, 66].map((turn) => blade(66, bulge(0.2, 0.8), 100, 172 - i * 27, turn)))
      .join("")}`,
  Hosta: (vein) =>
    `${blade(180, bulge(0.36, 0.62), 100, 190)}<g fill="none" stroke="${vein}" stroke-width="3.5">${[
      -3, -2, -1, 0, 1, 2, 3,
    ]
      .map((i) => `<path d="M100 186 Q${100 + i * 24} 110 100 22"/>`)
      .join("")}</g>`,
};
const names = Object.keys(leaves);
const leaf = (name: string, color: string, vein: string): string =>
  `<g fill="${color}" color="${color}">${leaves[name]?.(vein) ?? ""}</g>`;

/** A hedge, out of some thousand leaves, the dark ones behind. */
function hedge(height: number): string {
  const next = dice("hedge");
  const layers = [
    ["#12291f", 700, 62],
    ["#1d4230", 800, 52],
    ["#2c5b3e", 700, 46],
    ["#417a4d", 420, 40],
    ["#6a9c5c", 130, 34],
  ] as const;
  return `<svg viewBox="0 0 ${WIDTH} ${height}" style="position:absolute;inset:0;width:100%;height:100%;background:#0e2119;filter:blur(1.6px)">${layers
    .map(
      ([color, count, long]) =>
        `<g fill="${color}">${range(count)
          .map(() => {
            const [x, y, turn] = [next() * WIDTH, next() * height, next() * 360];
            return `<ellipse rx="${long}" ry="${round(long * 0.42)}" transform="translate(${point(x, y)}) rotate(${round(turn)})"/>`;
          })
          .join("")}</g>`,
    )
    .join("")}</svg>`;
}

const sheen =
  '<div style="position:absolute;inset:0;background:linear-gradient(112deg,rgba(255,255,255,.3),transparent 26%,transparent 58%,rgba(255,255,255,.13) 68%,transparent 77%)"></div>';

function arm(y: number, name: string, words: string, minutes: number, isLeft: boolean): string {
  const [width, high] = [900, 236];
  const x = isLeft ? 300 : 560;
  const outline = isLeft
    ? `M96 0 H${width - 22} q22 0 22 22 V${high - 22} q0 22 -22 22 H96 L0 ${high / 2}Z`
    : `M22 0 H${width - 96} L${width} ${high / 2} L${width - 96} ${high} H22 q-22 0 -22 -22 V22 q0 -22 22 -22Z`;
  const from = isLeft ? 128 : 44;
  return `<div style="position:absolute;left:${x}px;top:${y}px;width:${width}px;height:${high}px;filter:drop-shadow(4px 7px 5px rgba(0,0,0,.45)) drop-shadow(16px 26px 26px rgba(0,0,0,.35))">
<div style="position:absolute;inset:0;clip-path:path('${outline}')">${drawing(
    width,
    high,
    `<path d="${outline}" fill="${CREAM}"/>
<svg x="${from}" y="22" width="192" height="192" viewBox="0 0 200 200">${leaf(name, GREEN, CREAM)}</svg>
${line(from + 232, 116, archivo(74, 720, 92), GREEN, words)}${line(from + 234, 176, archivo(38, 480, 96), GREEN, `${minutes} slow minutes`)}`,
  )}${sheen}</div></div>`;
}

/** The paths of the garden, its beds as leaves and its pond. */
function plan(): string {
  const beds: readonly (readonly [string, number, number, number, number])[] = [
    ["Fern", 150, 120, 250, -24],
    ["Oak", 470, 90, 210, 12],
    ["Linden", 1010, 110, 230, 8],
    ["Maple", 1240, 330, 240, 24],
    ["Beech", 120, 470, 230, -12],
    ["Ginkgo", 1010, 640, 230, -14],
    ["Willow", 640, 610, 250, 18],
    ["Rowan", 330, 700, 210, -30],
    ["Hosta", 760, 130, 170, -8],
  ];
  const walk =
    "M-20 800 C180 800 260 640 420 560 S 620 380 560 300 S 420 330 330 390 M560 300 C680 210 900 330 960 420 S 1120 560 1240 610 S 1420 700 1520 690 M960 420 C880 520 830 560 700 560 S 520 560 420 560 M960 420 C980 300 960 200 960 -20";
  return drawing(
    1500,
    1000,
    `<rect width="1500" height="1000" fill="${CREAM}"/>
<g fill="none" stroke="#d9cba6"><path d="${walk}" stroke-width="40" stroke-linecap="round"/></g>
<g fill="none" stroke="#fffaf0"><path d="${walk}" stroke-width="28" stroke-linecap="round"/></g>
<path d="${blob("pond", 790, 440, 92, { flat: 0.7 })}" fill="#8fbcc4"/><path d="${blob("pond", 790, 440, 66, { flat: 0.7 })}" fill="none" stroke="#fff" stroke-width="2.5" opacity=".7"/>
${beds
  .map(
    ([name, x, y, size, turn], i) =>
      `<g transform="translate(${x} ${y}) rotate(${turn} ${size / 2} ${size / 2}) scale(${size / 200})">${leaf(name, i % 3 === 1 ? "#4f7f52" : i % 3 === 2 ? "#89a563" : GREEN, CREAM)}</g>`,
  )
  .join("")}
${[
  [150, 760],
  [470, 536],
  [590, 330],
  [950, 398],
  [1230, 606],
]
  .map(
    ([x = 0, y = 0], i) =>
      `<circle cx="${x}" cy="${y}" r="21" fill="#d2482c"/>${line(x, y + 8.5, archivo(24, 760), "#fff", String(i + 1), 'text-anchor="middle"')}`,
  )
  .join("")}
${line(70, 86, archivo(48, 760, 94), GREEN, "Hollinmere")}${line(1430, 86, archivo(24, 560), GREEN, "One dot to the next: four slow minutes", 'text-anchor="end"')}`,
  );
}

const folded = (): string => {
  const panels = range(5)
    .map((i) => {
      const dark = i % 2 ? 0.13 : 0;
      return `<div style="position:absolute;left:${i * 20}%;top:0;width:20%;height:100%;background:linear-gradient(90deg,rgba(20,16,30,${dark + 0.1}),rgba(20,16,30,${dark}) 12%,rgba(20,16,30,${dark * 0.4}) 88%,rgba(255,255,255,.3))"></div>`;
    })
    .join("");
  return ground(
    "#b88a5e",
    `${skin(0.004, 0.5, { depth: 6, octaves: 2, seed: 9 })}
${sheet(130, 130, 1420, 946.7, `${plan()}${panels}<div style="position:absolute;left:0;top:50%;width:100%;height:50%;background:linear-gradient(rgba(20,16,30,.2),rgba(20,16,30,.05) 7%,transparent 40%)"></div>`, { turn: -3, lift: 1.5 })}
${leafShadow("table", 34, 0.24)}${daylight(0.35, 0.35)}`,
  );
};

const table = (): string =>
  ground(
    CREAM,
    range(12)
      .map((i) => {
        const [column, row] = [i % 4, Math.floor(i / 4)];
        const isDark = (column + row) % 2 === 0;
        const name = names[i] ?? "";
        return at(
          column * 420,
          row * 420,
          420,
          420,
          `background:${isDark ? GREEN : CREAM};padding:86px`,
          drawing(200, 200, leaf(name, isDark ? CREAM : GREEN, isDark ? GREEN : CREAM)),
        );
      })
      .join("") + daylight(0.08, 0.12),
  );

const stake = (): string => {
  const next = dice("soil");
  const soil = range(900)
    .map(() => {
      const [x, y] = [next() * WIDTH, 1156 + next() ** 0.7 * 560];
      const size = 6 + ((y - 1150) / 560) * 34 * (0.4 + next());
      return `<ellipse cx="${round(x)}" cy="${round(y)}" rx="${round(size)}" ry="${round(size * 0.62)}" fill="hsl(${22 + next() * 10} ${26 + next() * 14}% ${12 + next() * 20}%)"/>`;
    })
    .join("");
  return ground(
    "linear-gradient(#9fb98f,#c7d3a8 66%)",
    `<div style="position:absolute;inset:0;filter:blur(26px);opacity:.8">${drawing(
      1680,
      1680,
      range(26)
        .map((i) => {
          const name = names[(i * 5) % 12] ?? "";
          return `<g transform="translate(${next() * 1700 - 160} ${120 + next() * 760}) rotate(${next() * 80 - 40} 200 200) scale(${2 + next() * 1.6})">${leaf(name, ["#3f6f45", "#6d9a56", "#2b5639"][i % 3] ?? "", "transparent")}</g>`;
        })
        .join(""),
    )}</div>
${at(-60, 1150, 1800, 600, "background:linear-gradient(#3b281d,#4a3326 40%,#2a1c14);filter:blur(7px)")}
${at(796, 900, 88, 560, "background:linear-gradient(90deg,#8f9a94,#dfe6e0 40%,#8a958f)")}
${at(
  330,
  420,
  1020,
  640,
  `background:${GREEN};border-radius:30px;box-shadow:5px 8px 10px rgba(0,0,0,.35),24px 40px 60px rgba(0,0,0,.4);overflow:hidden`,
  `${drawing(
    1020,
    640,
    `<rect x="18" y="18" width="984" height="604" rx="17" fill="none" stroke="${CREAM}" stroke-width="5"/>
<svg x="70" y="126" width="370" height="370" viewBox="0 0 200 200">${leaf("Ginkgo", CREAM, GREEN)}</svg>
${line(494, 262, archivo(104, 760, 90), CREAM, "Ginkgo")}${line(498, 336, `${archivo(42, 460)};font-style:italic`, CREAM, "Ginkgo biloba")}
${line(498, 446, archivo(35, 520), CREAM, "Older than flowers.")}${line(498, 494, archivo(35, 520), CREAM, "Turns yellow in one night.")}`,
  )}${sheen}`,
)}
<svg viewBox="0 0 1680 1680" style="position:absolute;inset:0;width:100%;height:100%">${soil}</svg>${daylight(0.35, 0.4)}`,
  );
};

export const slowGarden: Record<string, () => Scene> = {
  "slow-garden/post": () =>
    scene(
      2100,
      ground(
        "#0e2119",
        `${hedge(2100)}${at(806, 210, 76, 1950, "background:linear-gradient(90deg,#39443e,#8d9a92 34%,#59665f 72%,#2c3631);box-shadow:20px 30px 50px rgba(0,0,0,.5)")}${at(796, 188, 96, 30, "background:linear-gradient(90deg,#39443e,#a5b1a9 34%,#59665f 72%,#2c3631);border-radius:8px")}
${arm(330, "Fern", "Fern steps", 4, false)}${arm(630, "Water", "Lily pond", 8, true)}${arm(930, "Oak", "The old oaks", 12, false)}
${daylight(0.4, 0.45)}`,
      ),
    ),
  "slow-garden/leaves": () => scene(1260, table()),
  "slow-garden/map": () => scene(1210, folded()),
  "slow-garden/ginkgo": () => scene(1680, stake()),
};
