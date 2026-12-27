/** Posters for five concerts: on each evening there is one string more, and all of them sound. */
import {
  archivo,
  at,
  daylight,
  drawing,
  fraunces,
  ground,
  line,
  point,
  range,
  type Scene,
  scene,
  sheet,
  skin,
} from "./kit.ts";

const [W, H] = [700, 1000];
const CREAM = "#f7ead2";

const evenings = [
  { color: "#c8452c", word: "One", players: "A cello, alone", day: "Tuesday 3 October" },
  { color: "#c98a1b", word: "Two", players: "Violin and viola", day: "Wednesday 4 October" },
  {
    color: "#2f6650",
    word: "Three",
    players: "A trio with a double bass",
    day: "Thursday 5 October",
  },
  {
    color: "#27508a",
    word: "Four",
    players: "The quartet they are known for",
    day: "Friday 6 October",
  },
  { color: "#5a2f63", word: "Five", players: "And a guest", day: "Saturday 7 October" },
];

/** A string that sounds: all places through which it swings, with `waves` waves in it. */
function string(x: number, far: number, waves: number, top: number, bottom: number): string {
  const steps = 72;
  return range(15)
    .map((turn) => {
      const swing = Math.cos((turn / 14) * Math.PI) * far;
      const path = range(steps + 1)
        .map((i) => {
          const at = i / steps;
          return point(x + swing * Math.sin(at * Math.PI * waves), top + at * (bottom - top));
        })
        .join(" L");
      return `<path d="M${path}"/>`;
    })
    .join("");
}

function poster(index: number): string {
  const { color, word, players, day } = evenings[index] as (typeof evenings)[number];
  const count = index + 1;
  const room = (W - 96) / count;
  const strings = range(count).map((i) =>
    string(48 + room * (i + 0.5), Math.min(room * 0.47, 210), 1 + ((i * 2 + index) % 5), 0, 700),
  );
  return drawing(
    W,
    H,
    `<rect width="${W}" height="${H}" fill="${color}"/><g fill="none" stroke="${CREAM}" stroke-width="2">${strings.join("")}</g>
<path d="M48 700 H652" stroke="${CREAM}" stroke-width="8"/>
${line(42, 856, fraunces(172, 400, "font-variation-settings:'WONK' 1;letter-spacing:-.04em"), CREAM, word)}
${line(48, 910, archivo(27, 600), CREAM, players)}${line(48, 946, archivo(27, 460), CREAM, day)}
${line(652, 946, archivo(27, 600), CREAM, "Five Evenings", 'text-anchor="end"')}`,
  );
}

/** A strip of paper that is folded four times and stands on a table. */
const programme = (): string => {
  const [wide, high] = [330, 640];
  const panels = range(5)
    .map((i) => {
      const { color, word, players, day } = evenings[i] as (typeof evenings)[number];
      const isAway = i % 2 === 1;
      const strings = string(165, 92, i + 1, 0, 400);
      return `<div style="position:absolute;left:${i * wide * 0.79}px;top:0;width:${wide}px;height:${high}px;transform-origin:0 50%;transform:translateZ(${isAway ? 0 : 0}px) skewY(${isAway ? 9 : -9}deg) scaleX(.79);margin-top:${isAway ? 0 : 41}px">${drawing(
        wide,
        high,
        `<rect width="${wide}" height="${high}" fill="${color}"/><g fill="none" stroke="${CREAM}" stroke-width="1.6">${strings}</g><path d="M28 400 H302" stroke="${CREAM}" stroke-width="5"/>
${line(26, 498, fraunces(88, 400, "font-variation-settings:'WONK' 1;letter-spacing:-.03em"), CREAM, word)}${line(28, 552, archivo(18.5, 600), CREAM, players)}${line(28, 580, archivo(18.5, 460), CREAM, day)}`,
      )}<div style="position:absolute;inset:0;background:linear-gradient(90deg,${isAway ? "rgba(10,8,20,.34),rgba(10,8,20,.16)" : "rgba(255,255,255,.12),rgba(255,255,255,.02)"})"></div></div>`;
    })
    .join("");
  return ground(
    "linear-gradient(#e6dccb 58%,#cbb999 58.3%,#dccdb0)",
    `${skin(0.8, 0.12, { depth: 1 })}
${at(180, 838, 1350, 120, "background:rgba(40,26,30,.5);filter:blur(24px);transform:skewX(-30deg)")}
<div style="position:absolute;left:188px;top:216px">${panels}</div>${daylight(0.4, 0.34)}`,
  );
};

export const fiveEvenings: Record<string, () => Scene> = {
  "five-evenings/wall": () =>
    scene(
      840,
      ground(
        "#6d6470",
        `${skin(0.012, 0.6, { depth: 5, seed: 8 })}${range(5)
          .map((i) =>
            at(
              22 + i * 328,
              -80,
              324,
              1000,
              "background:radial-gradient(60% 62% at 50% 34%,rgba(255,236,200,.62),rgba(255,236,200,.18) 58%,transparent 78%);mix-blend-mode:soft-light",
            ),
          )
          .join("")}${range(5)
          .map((i) => sheet(36 + i * 328, 200, 296, 422.9, poster(i), { lift: 0.8 }))
          .join("")}
${at(0, 0, 1680, 840, "background:radial-gradient(90% 90% at 50% 42%,transparent 50%,rgba(10,8,20,.45))")}`,
      ),
    ),
  "five-evenings/three": () =>
    scene(
      2100,
      ground(
        "#e8dfce",
        `${skin(0.8, 0.12, { depth: 1 })}${sheet(270, 236, 1140, 1628.6, poster(2), { lift: 2 })}${daylight(0.35, 0.28)}`,
      ),
    ),
  "five-evenings/string": () =>
    scene(
      1120,
      ground(
        "#27508a",
        `${drawing(
          1680,
          1120,
          `<g fill="none" stroke="${CREAM}" stroke-width="3.2" transform="rotate(90 840 560)">${range(
            4,
          )
            .map((i) => string(420 + i * 280, 128, [3, 2, 5, 4][i] ?? 1, -280, 1400))
            .join("")}</g>`,
        )}${skin(0.9, 0.16, { depth: 1.1 })}${daylight(0.16, 0.3)}`,
      ),
    ),
  "five-evenings/programme": () => scene(1080, programme()),
};
