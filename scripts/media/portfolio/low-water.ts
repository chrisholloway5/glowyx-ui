/** Twelve posters for a pool that the tide fills, and the board at its gate. */
import {
  archivo,
  at,
  daylight,
  drawing,
  ground,
  line,
  point,
  range,
  round,
  type Scene,
  scene,
  sheet,
  skin,
} from "./kit.ts";

const [W, H] = [700, 1000];

interface Month {
  word: string;
  /** Above the water: the sky, the sun and the letters. Below it: the sea and the letters. */
  sky: string;
  sun: string;
  dry: string;
  sea: string;
  wet: string;
  high: string;
}
const month = (
  word: string,
  sky: string,
  sea: string,
  sun: string,
  dry: string,
  wet: string,
  high: string,
): Month => ({ word, sky, sea, sun, dry, wet, high });

const year = [
  month("JAN", "#d5dbda", "#20384a", "#f8f3e6", "#20384a", "#7d9dae", "05:48 and 18:11"),
  month("FEB", "#cbd7d8", "#27506a", "#f6dcc4", "#1a3546", "#86b6ca", "06:35 and 18:58"),
  month("MAR", "#e6decb", "#2d6a78", "#eba53e", "#1d4650", "#8fc6c7", "06:02 and 18:24"),
  month("APR", "#f0e4c8", "#2a7c84", "#ee8450", "#1b5058", "#9dd8d0", "06:51 and 19:10"),
  month("MAY", "#f7e0ba", "#1d8789", "#e8543a", "#134a50", "#a0e2d6", "07:20 and 19:43"),
  month("JUN", "#ffdba4", "#0f8d99", "#e4452e", "#0e4852", "#a9e9e0", "07:44 and 20:06"),
  month("JUL", "#ffd08c", "#0b82a0", "#de3322", "#0b3c50", "#a2e1ea", "08:05 and 20:29"),
  month("AUG", "#ffc791", "#11709f", "#d92f2a", "#0c3350", "#97d1ea", "07:31 and 19:52"),
  month("SEP", "#f4c9a3", "#1d5b8a", "#d6452c", "#122e4a", "#90bbdd", "06:48 and 19:07"),
  month("OCT", "#e4c7b1", "#264a76", "#ca5930", "#14263f", "#8aa8d1", "06:14 and 18:32"),
  month("NOV", "#cfc6c0", "#273b5c", "#e3b48e", "#141f33", "#8096bb", "05:39 and 17:55"),
  month("DEC", "#c1c7ce", "#1c2a44", "#f3ead6", "#121b2d", "#7488a8", "05:21 and 17:40"),
];

/** The water over the year, from the upper edge of a sheet: side by side, all twelve make one wave. */
const waterAt = (at: number): number =>
  H * (0.47 - 0.15 * Math.sin((at / 6) * 2 * Math.PI + 0.5) + 0.018 * Math.sin(at * 4.2));

/** The water in one sheet, as a line from edge to edge. */
const surface = (index: number): string =>
  range(29)
    .map((i) => point((i * W) / 28, waterAt(index + i / 28)))
    .join(" L");

/** One poster. What is below the water is shifted from strip to strip, as things in water are. */
function poster(index: number): string {
  const { word, sky, sea, sun, dry, wet, high } = year[index] as Month;
  const name = `m${index}`;
  const edge = surface(index);
  const middle = waterAt(index + 0.5);
  const letters = (fill: string) =>
    `<g data-fit="604" data-tall="1.32" data-at="48 ${round(middle + 190)}"><text style="${archivo(400, 900, 62)}" fill="${fill}">${word}</text></g>`;
  const disc = `<circle cx="478" cy="${round(middle - 96)}" r="168"/>`;
  const strips = range(34).map((i) => {
    const [y, high] = [H * 0.2 + i * 24, 25.5];
    const by = Math.sin(i * 1.9) * (3 + Math.max(0, y - middle) * 0.055);
    const id = `${name}s${i}`;
    // The sun breaks up on its way down, the letters stay whole.
    const gap =
      i % 2 === 0 && y > middle ? `<g transform="translate(${round(by * 3)} 0)">${disc}</g>` : "";
    return `<clipPath id="${id}"><rect x="-60" y="${y}" width="${W + 120}" height="${high}"/></clipPath>
<g clip-path="url(#${id})"><g fill="${sun}">${gap}</g><g transform="translate(${round(by)} 0)">${letters(wet)}</g></g>`;
  });
  return drawing(
    W,
    H,
    `<rect width="${W}" height="${H}" fill="${sky}"/>
<g fill="${sun}">${disc}</g>${letters(dry)}
<clipPath id="${name}"><path d="M${edge} L${W} ${H} L0 ${H}Z"/></clipPath>
<g clip-path="url(#${name})"><rect width="${W}" height="${H}" fill="${sea}"/>${strips.join("")}</g>
${line(48, 76, archivo(30, 700), dry, "Skerrow")}${line(48, 110, archivo(30, 700), dry, "Sea Pool")}
${line(652, 76, archivo(30, 700), dry, String(index + 1), 'text-anchor="end"')}
${line(48, 948, archivo(21, 600), wet, `High water on the first: ${high}`)}`,
  );
}

const sign = (): string => {
  const rows = [
    ["In at", "07:20"],
    ["Out at", "11:05"],
    ["In at", "19:43"],
    ["Out at", "23:20"],
  ];
  const plate = drawing(
    760,
    1060,
    `<rect width="760" height="1060" rx="26" fill="#134a50"/><rect x="16" y="16" width="728" height="1028" rx="14" fill="none" stroke="#f7e0ba" stroke-width="5"/>
${line(64, 132, archivo(74, 800, 90), "#f7e0ba", "Today the sea")}${line(64, 212, archivo(74, 800, 90), "#f7e0ba", "fills the pool")}
<path d="M16 ${H * 0.3} q91 -34 182 0 t182 0 t182 0 t182 0 V1030 q0 14 -14 14 H30 q-14 0 -14 -14Z" fill="#1d8789"/>
${rows
  .map(([what, when], i) => {
    const y = 420 + i * 158;
    const digits = [...(when as string)]
      .map((digit, n) => {
        const x = 318 + n * 80 - (n > 2 ? 34 : 0);
        if (digit === ":") return line(x + 14, y + 46, archivo(92, 800, 80), "#f7e0ba", ":");
        return `<rect x="${x}" y="${y - 42}" width="72" height="112" rx="6" fill="#0e3a40"/><rect x="${x}" y="${y + 13}" width="72" height="2" fill="#000" opacity=".5"/>${line(x + 36, y + 47, archivo(92, 800, 80), "#fff7e6", digit, 'text-anchor="middle"')}`;
      })
      .join("");
    return `${line(64, y + 40, archivo(56, 600, 90), i % 2 ? "#a0e2d6" : "#fff7e6", what as string)}${digits}`;
  })
  .join("")}
<g fill="#cfd8d6"><circle cx="46" cy="46" r="10"/><circle cx="714" cy="46" r="10"/><circle cx="46" cy="1014" r="10"/><circle cx="714" cy="1014" r="10"/></g>`,
  );
  const post = (x: number) =>
    at(
      x,
      1240,
      46,
      900,
      "background:linear-gradient(90deg,#7e8a8c,#d7dedd 35%,#8f9b9c 80%,#66706f)",
    );
  return ground(
    "linear-gradient(#f9e6c8,#f3cfa4 46%,#5fa3a7 46.2%,#2a7c84 72%,#cdb391 72.3%,#b99c78)",
    `${skin(0.006, 0.18, { depth: 1 })}
${range(16)
  .map((i) =>
    at(
      (i * 397) % 1500,
      982 + ((i * 53) % 480),
      260 + ((i * 71) % 300),
      5,
      "background:#e8f3ec;opacity:.3;border-radius:9px;filter:blur(2px)",
    ),
  )
  .join("")}
${post(560)}${post(1074)}
${at(420, 250, 840, 1172, "border-radius:28px;box-shadow:6px 10px 18px rgba(10,20,30,.35),26px 40px 70px rgba(10,20,30,.35);overflow:hidden", `${plate}<div style="position:absolute;inset:0;background:linear-gradient(118deg,rgba(255,255,255,.28),transparent 30%,transparent 62%,rgba(255,255,255,.1) 70%,transparent 78%)"></div>`)}
${daylight(0.3, 0.3)}`,
  );
};

export const lowWater: Record<string, () => Scene> = {
  "low-water/wall": () =>
    scene(
      1120,
      ground(
        "#c9c0b2",
        `${skin(0.012, 0.55, { depth: 5 })}
${sheet(118, 160, 420, 600, poster(3), { turn: -0.7 })}
${sheet(596, 190, 490, 700, poster(6), { turn: 0.3 })}
${sheet(1146, 140, 420, 600, poster(9), { turn: 0.8 })}
${at(0, 1010, 1680, 110, "background:linear-gradient(#8b8378,#a49b8d 12%,#958c7e)")}${at(0, 1004, 1680, 8, "background:rgba(20,16,30,.35);filter:blur(3px)")}
${daylight(0.55, 0.42)}`,
      ),
    ),
  "low-water/may": () =>
    scene(
      2100,
      ground(
        "#1d8789",
        `${skin(0.8, 0.12, { depth: 1 })}${sheet(270, 236, 1140, 1628, poster(4), { lift: 2 })}${daylight(0.25, 0.25)}`,
      ),
    ),
  "low-water/year": () =>
    scene(
      980,
      ground(
        "#efe9de",
        `${skin(0.8, 0.1, { depth: 1 })}${range(12)
          .map((i) =>
            sheet(75 + (i % 6) * 255, 90 + Math.floor(i / 6) * 414, 255, 364.3, poster(i), {
              lift: 0.6,
            }),
          )
          .join("")}${daylight(0.3, 0.16)}`,
      ),
    ),
  "low-water/detail": () =>
    scene(
      1680,
      ground(
        "#0b82a0",
        `${at(-1240, -1130, 3290, 4700, "", poster(6))}${skin(0.9, 0.2, { depth: 1.2 })}${daylight(0.2, 0.25)}`,
      ),
    ),
  "low-water/board": () => scene(2100, sign()),
};
