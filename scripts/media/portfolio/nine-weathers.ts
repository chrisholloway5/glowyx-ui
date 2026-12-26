/** Nine thin books, one for each weather, whose covers are drawn with one kind of line. */
import {
  archivo,
  at,
  daylight,
  dice,
  drawing,
  fraunces,
  ground,
  leafShadow,
  line,
  point,
  range,
  round,
  type Scene,
  scene,
  skin,
} from "./kit.ts";

const [W, H] = [500, 780];

interface Weather {
  title: string;
  paper: string;
  ink: string;
  draw: (next: () => number) => string;
}

const stroke = (path: string, width: number): string =>
  `<path d="${path}" stroke-width="${width}"/>`;
/** A long wave from the left edge to the right one. */
const wave = (y: number, high: number, long: number, from: number): string =>
  `M${range(51)
    .map((i) => point(i * 10, y + Math.sin((i * 10) / long + from) * high))
    .join(" L")}`;

/** Each is drawn below the title, from 210 to the lower edge. */
const weathers: readonly Weather[] = [
  {
    title: "Rain",
    paper: "#c9d6da",
    ink: "#1d3b58",
    draw: () =>
      stroke(
        range(46)
          .map((i) => `M${i * 18 - 60} 210 l-170 640`)
          .join(""),
        5,
      ),
  },
  {
    title: "Fog",
    paper: "#e9e6df",
    ink: "#8d9596",
    draw: () =>
      range(19)
        .map((i) => stroke(`M0 ${218 + i * 31} H${W}`, 1.5 + i * 1.35))
        .join(""),
  },
  {
    title: "Heat",
    paper: "#f3b13c",
    ink: "#c5341f",
    draw: () =>
      range(15)
        .map(
          (i) => `<circle cx="250" cy="780" r="${50 + i * 37}" stroke-width="${19 - i * 1.05}"/>`,
        )
        .join(""),
  },
  {
    title: "Wind",
    paper: "#dfe3cf",
    ink: "#2f6153",
    draw: () =>
      range(22)
        .map((i) => stroke(wave(236 + i * 25, 6 + i * 2.1, 74 + i * 1.5, i * 0.3), 4.5))
        .join(""),
  },
  {
    title: "Hail",
    paper: "#2b2f3d",
    ink: "#e9ecf2",
    draw: (next) =>
      range(10)
        .flatMap((row) =>
          range(8).map((column) => {
            const [x, y] = [column * 64 + (row % 2) * 32 + 8, 236 + row * 58];
            return `<circle cx="${round(x + next() * 9)}" cy="${round(y + next() * 9)}" r="${round(6 + row * 1.5)}" fill="#e9ecf2" stroke="none"/>`;
          }),
        )
        .join(""),
  },
  {
    title: "Thunder",
    paper: "#44355b",
    ink: "#f1c84b",
    draw: () =>
      range(11)
        .map((i) =>
          i === 5
            ? stroke("M176 196 L232 372 188 372 254 566 208 566 276 800", 20)
            : stroke(`M${i * 62 - 134} 210 l186 590`, 4),
        )
        .join(""),
  },
  {
    title: "Drizzle",
    paper: "#b7c9c2",
    ink: "#2d5560",
    draw: (next) =>
      stroke(
        range(230)
          .map(() => `M${point(next() * 520, 214 + next() * 570)} l-7 26`)
          .join(""),
        3.5,
      ),
  },
  {
    title: "Frost",
    paper: "#dbe6ef",
    ink: "#3e6ea8",
    draw: () => {
      const branch = (x: number, y: number, long: number, turn: number, depth: number): string => {
        const [a, b] = [x + Math.cos(turn) * long, y + Math.sin(turn) * long];
        const more =
          depth === 0
            ? ""
            : [0.42, 0.72]
                .flatMap((share) =>
                  [-1.05, 1.05].map((by) =>
                    branch(
                      x + (a - x) * share,
                      y + (b - y) * share,
                      long * 0.36,
                      turn + by,
                      depth - 1,
                    ),
                  ),
                )
                .join("");
        return `M${point(x, y)} L${point(a, b)}${more}`;
      };
      return stroke(
        [
          [0, 780, 560, -1.02],
          [500, 780, 520, -2.2],
          [250, 790, 470, -1.55],
          [0, 480, 250, -0.5],
          [500, 470, 240, -2.65],
        ]
          .map(([x = 0, y = 0, long = 0, turn = 0]) => branch(x, y, long, turn, 2))
          .join(""),
        3.5,
      );
    },
  },
  {
    title: "Snow",
    paper: "#f4f1ea",
    ink: "#b9c4d0",
    draw: (next) =>
      range(9)
        .map((i) => {
          const y = 330 + i * 52;
          return `<path d="${wave(y, 16, 60 + i * 6, i * 2.1)} L500 800 L0 800Z" fill="hsl(${212 - i * 2} ${18 + i}% ${93 - i * 3.6}%)" stroke="none"/>`;
        })
        .join("") +
      range(60)
        .map(
          () =>
            `<circle cx="${round(next() * 500)}" cy="${round(200 + next() * 240)}" r="${round(1.6 + next() * 3)}" fill="#9fb0c2" stroke="none"/>`,
        )
        .join(""),
  },
];

/** A light ink on dark paper, a dark one on light paper. */
const lettersOn = ({ paper, ink, title }: Weather): string =>
  title === "Fog" || title === "Snow" ? "#5b6670" : paper === "#f3b13c" ? "#a32616" : ink;

function cover(index: number): string {
  const weather = weathers[index] as Weather;
  const { title, paper, ink, draw } = weather;
  const letters = lettersOn(weather);
  return drawing(
    W,
    H,
    `<rect width="${W}" height="${H}" fill="${paper}"/><g fill="none" stroke="${ink}" stroke-linecap="butt">${draw(dice(title))}</g>
${line(36, 104, fraunces(82, 420, "font-variation-settings:'SOFT' 0,'WONK' 1;letter-spacing:-.02em"), letters, title)}
${line(39, 146, archivo(17, 560), letters, "Nine Weathers")}${line(464, 146, archivo(17, 560), letters, String(index + 1), 'text-anchor="end"')}`,
  );
}

/** A book from the front, a little from one side: its cover, its back and the light on both. */
function book(
  index: number,
  x: number,
  y: number,
  width: number,
  { turn = 24, thick = 0.09 } = {},
): string {
  const height = (width * H) / W;
  const deep = width * thick;
  const { paper } = weathers[index] as Weather;
  return `<div style="position:absolute;left:${x}px;top:${y}px;width:${width}px;height:${height}px;transform-style:preserve-3d;transform:rotateY(${turn}deg)">
<div style="position:absolute;inset:0;overflow:hidden;border-radius:1px 3px 3px 1px">${cover(index)}<div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.22),rgba(255,255,255,.25) 2.4%,rgba(0,0,0,.14) 4.6%,transparent 8%,transparent 70%,rgba(0,0,0,.08))"></div></div>
<div style="position:absolute;left:0;top:0;width:${deep}px;height:100%;transform-origin:0 50%;transform:rotateY(90deg);background:${paper};filter:brightness(.72)"></div></div>`;
}

/** The back of a book that lies in a pile. */
function back(index: number, y: number, high: number, x: number, width: number): string {
  const weather = weathers[index] as Weather;
  const letters = lettersOn(weather);
  return at(
    x,
    y,
    width,
    high,
    `background:${weather.paper};border-radius:3px;box-shadow:0 3px 5px rgba(20,16,30,.35);overflow:hidden`,
    `${drawing(
      width,
      high,
      `${line(44, high / 2 + 13, fraunces(40, 430, "font-variation-settings:'WONK' 1"), letters, weather.title)}
${line(width - 44, high / 2 + 8, archivo(20, 560), letters, "Pellam &amp; Rook", 'text-anchor="end"')}
<g fill="none" stroke="${weather.ink}"><path d="M${width * 0.36} ${high / 2} H${width * 0.7}" stroke-width="${3 + index}" stroke-dasharray="${index === 1 || index === 8 ? "none" : `${40 - index * 4} ${8 + index * 2}`}"/></g>`,
    )}<div style="position:absolute;inset:0;background:linear-gradient(rgba(255,255,255,.35),transparent 26%,transparent 60%,rgba(20,16,30,.3))"></div>`,
  );
}

const words = [
  "It did not begin. One noticed that it had been going on for some time, as one notices a clock. The gutters spoke first, then the leaves of the lime tree, and only then the street.",
  "My aunt set out the bowls. There were eleven places in that house where the roof let the sky in, and each had its own bowl and its own note.",
  "“Listen,” she said. “The blue one is full.”",
];

const open = (): string => {
  const page = "background:#f8f4ea;position:absolute;top:0;height:100%;width:50%;overflow:hidden";
  const text = words
    .map((each, i) => `<p style="text-indent:${i ? "1.4em" : 0};margin:0">${each}</p>`)
    .join("");
  return ground(
    "#a9b8b6",
    `${skin(0.7, 0.22, { depth: 1.2 })}
${at(
  212,
  150,
  1256,
  850,
  "transform:rotate(-2.4deg);box-shadow:3px 5px 7px rgba(20,16,30,.28),24px 34px 54px rgba(20,16,30,.32)",
  `<div style="${page};left:0;background:#1d3b58">${drawing(
    628,
    850,
    `<g stroke="#c9d6da" stroke-width="6">${range(60)
      .map((i) => `<path d="M${i * 22 - 80} -10 l-190 900"/>`)
      .join("")}</g>`,
  )}</div>
<div style="${page};right:0;padding:112px 92px 0 104px;color:#26313a"><p style="${fraunces(112, 400, "font-variation-settings:'WONK' 1;line-height:1;letter-spacing:-.02em;color:#1d3b58")};margin:0 0 86px">Rain</p><div style="${fraunces(25, 380, "font-variation-settings:'opsz' 14;line-height:1.56")}">${text}</div><p style="position:absolute;right:92px;bottom:60px;${archivo(17, 520)}">9</p></div>
<div style="position:absolute;inset:0;background:linear-gradient(90deg,transparent 38%,rgba(20,16,30,.1) 46%,rgba(20,16,30,.42) 49.9%,rgba(20,16,30,.3) 50.1%,rgba(20,16,30,.07) 55%,transparent 64%)"></div>`,
)}
${leafShadow("rain", 26, 0.16)}${daylight(0.35, 0.3)}`,
  );
};

export const nineWeathers: Record<string, () => Scene> = {
  "nine-weathers/shelf": () =>
    scene(
      1120,
      ground(
        "#d9cdbb",
        `${skin(0.01, 0.35, { depth: 3 })}${at(0, 880, 1680, 240, "background:linear-gradient(#8a6a4c,#b08a65 9%,#94714f)")}
${at(150, 866, 1420, 40, "background:rgba(30,20,20,.5);filter:blur(13px);border-radius:50%")}
<div style="position:absolute;inset:0;perspective:2600px;perspective-origin:50% 40%">${[
          [2, 250, 214, 420],
          [0, 590, 262, 388],
          [4, 900, 230, 408],
          [3, 1216, 282, 376],
        ]
          .map(([i = 0, x = 0, y = 0, width = 0]) => book(i, x, y, width, { turn: 26 }))
          .join("")}</div>${daylight(0.5, 0.4)}`,
      ),
    ),
  "nine-weathers/covers": () =>
    scene(
      1680,
      ground(
        "#efe9de",
        `${skin(0.8, 0.1, { depth: 1 })}${range(9)
          .map((i) =>
            at(
              282 + (i % 3) * 392,
              104 + Math.floor(i / 3) * 512,
              300,
              468,
              "box-shadow:2px 3px 4px rgba(20,16,30,.25),12px 16px 26px rgba(20,16,30,.24);overflow:hidden",
              `${cover(i)}<div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.18),rgba(255,255,255,.2) 2.4%,rgba(0,0,0,.12) 4.6%,transparent 8%)"></div>`,
            ),
          )
          .join("")}${daylight(0.3, 0.16)}`,
      ),
    ),
  "nine-weathers/rain": () => scene(1150, open()),
  "nine-weathers/pile": () =>
    scene(
      1340,
      ground(
        "#c8553a",
        `${skin(0.012, 0.3, { depth: 3 })}${at(0, 1196, 1680, 144, "background:linear-gradient(#7d2f1e,#a9452d 14%)")}
${at(300, 1170, 1120, 46, "background:rgba(30,10,10,.6);filter:blur(14px);border-radius:50%")}
${range(9)
  .map((i) => {
    const n = 8 - i;
    const by = [0, 22, -14, 30, 6, -24, 16, -6, 28][i] ?? 0;
    return back(n, 1190 - (i + 1) * 108, 104, 290 + by, 1090);
  })
  .join("")}${daylight(0.35, 0.4)}`,
      ),
    ),
};
