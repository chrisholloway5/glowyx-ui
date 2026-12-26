/** The desk, for the page about its owner: nobody has to pose for it. */
import {
  archivo,
  daylight,
  dice,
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
  windowLight,
} from "./kit.ts";

const PENCIL = "#3b3d45";

/** Six small sheets, as one begins: the sun, the water and where the letters could stand. */
const sketches = (): string => {
  const next = dice("sketch");
  const shaky = (x1: number, y1: number, x2: number, y2: number) =>
    `<path d="M${point(x1 + next() * 5, y1 + next() * 5)} Q${point((x1 + x2) / 2 + next() * 9 - 4, (y1 + y2) / 2 + next() * 9 - 4)} ${point(x2 + next() * 5, y2 + next() * 5)}"/>`;
  return drawing(
    820,
    1090,
    `<rect width="820" height="1090" fill="#fbf7ee"/><g fill="none" stroke="${PENCIL}" stroke-width="3" stroke-linecap="round" opacity=".82">${range(
      6,
    )
      .map((i) => {
        const [x, y] = [70 + (i % 3) * 240, 90 + Math.floor(i / 3) * 450];
        const [w, h] = [200, 290];
        const water = y + h * (0.32 + ((i * 7) % 5) * 0.1);
        const frame =
          shaky(x, y, x + w, y) +
          shaky(x + w, y, x + w, y + h) +
          shaky(x + w, y + h, x, y + h) +
          shaky(x, y + h, x, y);
        const waves = range(Math.floor((y + h - water) / 15))
          .map((n) =>
            shaky(x + 6, water + n * 15 + 4, x + w - 8, water + n * 15 + Math.sin(i + n) * 5),
          )
          .join("");
        return `${frame}<circle cx="${x + 130}" cy="${round(water - 26)}" r="${34 + i * 4}"/>${waves}`;
      })
      .join("")}</g>
<g transform="translate(424 652) rotate(-4)"><ellipse rx="146" ry="184" fill="none" stroke="#d8452c" stroke-width="6" stroke-linecap="round" stroke-dasharray="1050 60"/></g>
${line(70, 1016, `${archivo(30, 420)};font-style:italic`, PENCIL, "the water, not the pool")}`,
  );
};

const chips = ["#f7e0ba", "#ffc791", "#e8543a", "#a0e2d6", "#1d8789", "#134a50"]
  .map(
    (color, i) =>
      `<div style="position:absolute;left:0;top:0;width:150px;height:420px;background:#fff;transform-origin:75px 392px;transform:rotate(${-34 + i * 13}deg);box-shadow:3px 4px 7px rgba(20,16,30,.3);border-radius:5px"><div style="height:300px;background:${color};border-radius:5px 5px 0 0"></div><p style="${archivo(17, 560)};color:#444;padding:14px">${color.slice(1).toUpperCase()}</p></div>`,
  )
  .join("");

const ruler = drawing(
  1240,
  86,
  `<rect width="1240" height="86" rx="3" fill="url(#steel)"/><defs><linearGradient id="steel" x2="0" y2="1"><stop stop-color="#e6eaea"/><stop offset=".5" stop-color="#b9c1c3"/><stop offset="1" stop-color="#d7dddd"/></linearGradient></defs>${range(
    121,
  )
    .map(
      (i) =>
        `<path d="M${20 + i * 10} 0 v${i % 10 === 0 ? 34 : i % 5 === 0 ? 25 : 16}" stroke="#30363b" stroke-width="1.8"/>`,
    )
    .join("")}${range(13)
    .map((i) =>
      line(20 + i * 100, 60, archivo(20, 520), "#30363b", String(i), 'text-anchor="middle"'),
    )
    .join("")}`,
);

const pencil = (color: string): string =>
  drawing(
    620,
    30,
    `<rect x="0" y="2" width="26" height="26" rx="4" fill="#d98a86"/><rect x="24" y="1" width="34" height="28" fill="#b9bfc2"/><rect x="58" y="2" width="480" height="26" fill="${color}"/><rect x="58" y="2" width="480" height="8" fill="#fff" opacity=".22"/><rect x="58" y="20" width="480" height="8" fill="#000" opacity=".18"/><path d="M538 2 L604 13 V17 L538 28Z" fill="#e7c79a"/><path d="M592 11 L614 15 L592 19Z" fill="#2c2e34"/>`,
  );

export const desk: Record<string, () => Scene> = {
  "about/desk": () =>
    scene(
      1260,
      ground(
        "#2f5a4c",
        `<svg style="position:absolute;inset:0;width:100%;height:100%"><defs><pattern id="mat" width="70" height="70" patternUnits="userSpaceOnUse"><path d="M70 0H0V70" fill="none" stroke="#cfe3d4" stroke-width="1.6" opacity=".34"/></pattern></defs><rect width="100%" height="100%" fill="url(#mat)"/></svg>
${skin(0.7, 0.3, { depth: 1.4 })}
${sheet(236, 84, 820, 1090, sketches(), { turn: -5, lift: 1.1 })}
<div style="position:absolute;left:1240px;top:560px;width:150px;height:420px">${chips}</div>
<div style="position:absolute;left:560px;top:1010px;width:1240px;height:86px;transform:rotate(-13deg);filter:drop-shadow(3px 6px 5px rgba(10,10,20,.45))">${ruler}</div>
<div style="position:absolute;left:760px;top:420px;width:620px;height:30px;transform:rotate(-38deg);filter:drop-shadow(6px 12px 7px rgba(10,10,20,.4))">${pencil("#e2502f")}</div>
<div style="position:absolute;left:1296px;top:96px;width:300px;height:300px;border-radius:50%;background:radial-gradient(circle at 50% 50%,#8d4a1f 0 52%,#6f3817 57%,#f6f1e6 58% 66%,#ddd5c5 70%,#fbf7ee 71%);box-shadow:12px 22px 34px rgba(10,10,20,.45)"><div style="position:absolute;inset:66px;border-radius:50%;background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.45),transparent 34%)"></div><div style="position:absolute;left:-84px;top:122px;width:100px;height:56px;border:17px solid #f3ede1;border-right:0;border-radius:30px 0 0 30px;box-shadow:6px 14px 18px rgba(10,10,20,.35)"></div></div>
${windowLight(180, -120, 760, 0.5)}${daylight(0.4, 0.4)}`,
      ),
    ),
};
