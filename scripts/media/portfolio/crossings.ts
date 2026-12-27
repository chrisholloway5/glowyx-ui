/** The map of nine islands and the boats between them, its board on the pier and its tickets. */
import {
  archivo,
  at,
  blob,
  daylight,
  drawing,
  ground,
  line,
  mono,
  range,
  type Scene,
  scene,
  sheet,
  skin,
} from "./kit.ts";

const SEA = "#143247";
const DEEP = "#0e2637";
const LAND = "#e9dfc6";
const [MIDDLE, END] = ['text-anchor="middle"', 'text-anchor="end"'];
const [RED, YELLOW, SKY, WHITE] = ["#e2502f", "#f2b632", "#7fc3d8", "#fbf7ec"];

interface Isle {
  name: string;
  x: number;
  y: number;
  size: number;
  /** Where its name stands: to the right of the pier, or to the left of it. */
  side?: "left";
}
const isles: readonly Isle[] = [
  { name: "Ardrask", x: 760, y: 500, size: 150 },
  { name: "Little Skua", x: 1180, y: 500, size: 66 },
  { name: "Holm Vane", x: 1360, y: 260, size: 92, side: "left" },
  { name: "Osk", x: 1360, y: 760, size: 74, side: "left" },
  { name: "Merrit", x: 520, y: 220, size: 88, side: "left" },
  { name: "Tarn Head", x: 960, y: 180, size: 80 },
  { name: "Inner Loom", x: 300, y: 500, size: 104 },
  { name: "Outer Loom", x: 300, y: 800, size: 70 },
  { name: "Wick Stack", x: 760, y: 880, size: 62 },
];

/** Lines go straight, or at half a right angle, with round bends. */
const lines = [
  [RED, "M300 500 H1180"],
  [YELLOW, "M520 220 L640 340 Q760 460 760 500 V880"],
  [SKY, "M960 180 V250 Q960 292 930 322 L780 480"],
  [
    WHITE,
    "M1180 500 Q1240 500 1270 464 L1336 386 Q1360 356 1360 320 V260 M1180 500 Q1240 500 1270 536 L1336 636 Q1360 672 1360 700 V760",
  ],
  [SKY, "M300 500 V800"],
] as const;

const map = (): string =>
  drawing(
    1500,
    1000,
    `<rect width="1500" height="1000" fill="${SEA}"/>
<g fill="${DEEP}">${isles.map(({ name, x, y, size }) => `<path d="${blob(name, x, y, size * 1.42)}"/>`).join("")}</g>
<g fill="${LAND}">${isles.map(({ name, x, y, size }) => `<path d="${blob(name, x, y, size)}"/>`).join("")}</g>
<g fill="none" stroke-width="17" stroke-linecap="round" stroke-linejoin="round">${lines.map(([color, path]) => `<path d="${path}" stroke="${SEA}" stroke-width="27"/><path d="${path}" stroke="${color === WHITE ? "#fff" : color}"/>`).join("")}</g>
${isles
  .map(({ name, x, y, size, side }) => {
    const isMain = name === "Ardrask";
    const far = size * 1.1 + 18;
    const pin = `<circle cx="${x}" cy="${y}" r="${isMain ? 25 : 17}" fill="${WHITE}" stroke="${DEEP}" stroke-width="8"/>`;
    const letters = archivo(isMain ? 52 : 31, isMain ? 780 : 620, 92);
    if (isMain) return pin + line(x + 128, y + 176, letters, WHITE, name);
    // Lines leave it to all sides, so its name stands above it.
    if (name === "Little Skua") return pin + line(x, y - 92, letters, WHITE, name, MIDDLE);
    if (name === "Inner Loom") return pin + line(x, y - 134, letters, WHITE, name, MIDDLE);
    return pin + line(x + (side ? -far : far), y + 12, letters, WHITE, name, side ? END : "");
  })
  .join("")}
${line(64, 92, archivo(58, 800, 92), WHITE, "Ardrask Crossings")}
${line(1436, 944, archivo(23, 520), "#b9cdd6", "Weather may keep us at the pier.", END)}`,
  );

const pier = (): string => {
  const board = drawing(
    1130,
    1240,
    `<rect width="1130" height="1240" rx="20" fill="${SEA}"/>
<text x="64" y="452" style="${archivo(520, 850, 70)}" fill="${WHITE}">3</text>
${line(470, 176, archivo(92, 780, 88), WHITE, "Little Skua")}${line(470, 282, archivo(92, 780, 88), WHITE, "Holm Vane")}${line(470, 388, archivo(92, 780, 88), WHITE, "Osk")}
<path d="M0 520 H1130" stroke="${RED}" stroke-width="26"/>
${[
  ["08:10", "Holm Vane", "on time"],
  ["09:25", "Osk", "on time"],
  ["11:40", "Holm Vane", "waits for wind"],
  ["14:05", "Osk", "on time"],
  ["17:30", "Little Skua", "on time"],
]
  .map(
    ([when = "", where = "", how = ""], i) =>
      `${line(64, 652 + i * 124, archivo(66, 740, 90), YELLOW, when)}${line(330, 652 + i * 124, archivo(58, 560, 92), WHITE, where)}${line(1066, 652 + i * 124, archivo(40, 500, 94), i === 2 ? YELLOW : "#b9cdd6", how, END)}<path d="M64 ${686 + i * 124} H1066" stroke="#ffffff" opacity=".18" stroke-width="3"/>`,
  )
  .join("")}`,
  );
  const leg = (x: number) =>
    at(
      x,
      1500,
      58,
      700,
      "background:linear-gradient(90deg,#4f5a60,#b5c0c4 36%,#6b777c 78%,#424c51)",
    );
  return ground(
    "linear-gradient(#e9e4d6,#dfe3dc 40%,#b9cdd2 57%,#6d95a3 57.2%,#3f6f82 78%,#7d6a58 78.2%,#a08c74)",
    `${at(980, 1070, 520, 130, "", drawing(520, 130, '<path d="M10 128 Q80 34 190 52 T360 20 Q440 40 512 128Z" fill="#8fa9ac"/>'))}
${range(18)
  .map((i) =>
    at(
      (i * 331) % 1500,
      1216 + ((i * 67) % 400),
      160 + ((i * 97) % 320),
      5,
      "background:#eef4f2;opacity:.28;border-radius:9px;filter:blur(2px)",
    ),
  )
  .join("")}
${range(9)
  .map((i) =>
    at(
      i * 210 - 60,
      1642,
      200,
      460,
      "background:linear-gradient(90deg,rgba(20,16,30,.3),transparent 6%,transparent 94%,rgba(20,16,30,.24))",
    ),
  )
  .join("")}
${leg(470)}${leg(1150)}
${at(275, 320, 1130, 1240, "border-radius:20px;box-shadow:6px 10px 16px rgba(10,20,30,.35),30px 50px 80px rgba(10,20,30,.38);overflow:hidden", `${board}<div style="position:absolute;inset:0;background:linear-gradient(118deg,rgba(255,255,255,.2),transparent 28%,transparent 60%,rgba(255,255,255,.08) 70%,transparent 78%)"></div>`)}
${skin(0.7, 0.12, { depth: 1 })}${daylight(0.35, 0.3)}`,
  );
};

function ticket(x: number, y: number, turn: number, index: number): string {
  const isle = isles[index] as Isle;
  const color = [RED, WHITE, YELLOW, SKY][index % 4] as string;
  const ink = color === RED ? WHITE : DEEP;
  return `<div style="position:absolute;left:${x}px;top:${y}px;width:760px;height:330px;transform:rotate(${turn}deg);filter:drop-shadow(2px 3px 2px rgba(10,16,30,.35)) drop-shadow(10px 16px 14px rgba(10,16,30,.35))"><div style="position:absolute;inset:0;-webkit-mask:radial-gradient(circle 15px at 210px 0,transparent 98%,#000) top/100% 51% no-repeat,radial-gradient(circle 15px at 210px 100%,transparent 98%,#000) bottom/100% 51% no-repeat">${drawing(
    760,
    330,
    `<rect width="760" height="330" fill="${color}"/>
<g transform="translate(634 196) scale(${94 / isle.size})"><path d="${blob(isle.name, 0, 0, isle.size)}" fill="${ink}" opacity=".94"/></g>
<path d="M210 26 V304" stroke="${ink}" stroke-width="3" stroke-dasharray="3 11" stroke-linecap="round"/>
<g transform="rotate(-90 96 166)">${line(96, 146, archivo(42, 780, 92), ink, "There", MIDDLE)}${line(96, 196, archivo(42, 420, 92), ink, "and back", MIDDLE)}</g>
${line(248, 86, archivo(52, 780, 90), ink, isle.name)}${line(250, 128, archivo(25, 500), ink, "Ardrask Crossings")}
${line(250, 288, mono(24), ink, `No. ${String(4170 + index * 13).padStart(6, "0")}`)}`,
  )}</div></div>`;
}

export const crossings: Record<string, () => Scene> = {
  "crossings/map": () =>
    scene(
      1210,
      ground(
        "#d9d3c5",
        `${skin(0.011, 0.45, { depth: 4 })}${sheet(140, 138, 1400, 933.3, map(), { turn: 0.4, lift: 1.3 })}${[
          [160, 156],
          [1504, 164],
          [152, 1040],
          [1498, 1050],
        ]
          .map(([x = 0, y = 0]) =>
            at(
              x,
              y,
              20,
              20,
              "border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#c9b27a 45%,#7d6a3c);box-shadow:3px 5px 5px rgba(0,0,0,.4)",
            ),
          )
          .join("")}${daylight(0.4, 0.35)}`,
      ),
    ),
  "crossings/pier": () => scene(2100, pier()),
  "crossings/tickets": () =>
    scene(
      1120,
      ground(
        "#24566f",
        `${skin(0.8, 0.2, { depth: 1.3 })}${[
          [90, 110, -9, 0],
          [860, 70, 6, 1],
          [500, 400, -3, 2],
          [40, 700, 7, 7],
          [890, 690, -7, 4],
        ]
          .map(([x = 0, y = 0, turn = 0, i = 0]) => ticket(x, y, turn, i))
          .join("")}${daylight(0.25, 0.4)}`,
      ),
    ),
};
