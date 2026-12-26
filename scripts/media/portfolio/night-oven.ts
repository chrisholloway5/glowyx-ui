/** A book about bread that is baked at night, in which a loaf goes through the phases of the moon. */
import {
  archivo,
  at,
  daylight,
  dice,
  drawing,
  fraunces,
  ground,
  line,
  range,
  round,
  type Scene,
  scene,
  skin,
} from "./kit.ts";

const NIGHT = "#171b30";
const FLOUR = "#f4e8d2";

/** What a loaf needs once in each drawing. */
const crust = `<defs><radialGradient id="crust" cx="42%" cy="36%" r="66%"><stop offset="0" stop-color="#f1cd8f"/><stop offset=".45" stop-color="#d99a50"/><stop offset=".8" stop-color="#a9642e"/><stop offset="1" stop-color="#6d3a1d"/></radialGradient></defs>`;

let moons = 0;
/**
 * A round loaf from above, at 0 0 and 100 far to its edge. `light` says how much of it one sees, from 0 to 1,
 * and what is dark comes from the right while it grows, as with the moon.
 */
function loaf(light = 1, grows = true): string {
  const id = `loaf-${moons++}`;
  const next = dice("flour");
  const bend = round(100 * Math.abs(1 - 2 * light));
  // The edge of the shadow is half an ellipse, which bulges to one side and then to the other.
  const shape =
    light >= 1
      ? "M0 -100 A100 100 0 1 1 0 100 A100 100 0 1 1 0 -100Z"
      : `M0 -100 A100 100 0 0 ${grows ? 1 : 0} 0 100 A${bend} 100 0 0 ${(light > 0.5) === grows ? 1 : 0} 0 -100Z`;
  const flour = range(9)
    .map(
      (i) =>
        `<circle r="${22 + i * 8.6}" stroke-width="${round(1.6 + next() * 2.4)}" opacity="${round((0.22 + next() * 0.3) * 10) / 10}"/>`,
    )
    .join("");
  const cuts =
    "M-34 -62 Q-26 0 -34 62 M34 -62 Q26 0 34 62 M-62 -34 Q0 -26 62 -34 M-62 34 Q0 26 62 34";
  return `<clipPath id="${id}"><path d="${shape}"/></clipPath><g clip-path="url(#${id})"><circle r="100" fill="url(#crust)"/><g fill="none" stroke="#fff3dc">${flour}</g>
<g fill="none" stroke-linecap="round"><path d="${cuts}" stroke="#7a431f" stroke-width="11"/><path d="${cuts}" stroke="#f9e3b8" stroke-width="7"/></g></g>`;
}
const moonAt = (x: number, y: number, radius: number, light = 1, grows = true): string =>
  `<g transform="translate(${x} ${y}) scale(${radius / 100})">${loaf(light, grows)}</g>`;

/** From the thinnest one to the whole loaf and back. */
const phases = [
  [0.12, true],
  [0.32, true],
  [0.5, true],
  [0.74, true],
  [1, true],
  [0.74, false],
  [0.5, false],
  [0.32, false],
  [0.12, false],
] as const;

const stars = (count: number, width: number, height: number): string => {
  const next = dice("stars");
  return range(count)
    .map(
      () =>
        `<circle cx="${round(next() * width)}" cy="${round(next() * height)}" r="${round(0.7 + next() * 1.9)}" fill="${FLOUR}" opacity="${round(3 + next() * 6) / 10}"/>`,
    )
    .join("");
};

const cover = (): string =>
  drawing(
    900,
    1160,
    `${crust}<rect width="900" height="1160" fill="${NIGHT}"/>${stars(120, 900, 1160)}
${moonAt(450, 470, 268, 0.74)}
${line(450, 900, fraunces(118, 420, "font-variation-settings:'SOFT' 60,'WONK' 1;letter-spacing:-.02em"), FLOUR, "The Night Oven", 'text-anchor="middle"')}
${line(450, 966, archivo(26, 480), "#d8b98a", "Forty loaves, from dusk to breakfast", 'text-anchor="middle"')}
${phases.map(([light, grows], i) => moonAt(210 + i * 60, 1064, 17, light, grows)).join("")}`,
  );

const crumbs = (seed: string, count: number): string => {
  const next = dice(seed);
  return `<svg viewBox="0 0 1680 2100" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%">${range(
    count,
  )
    .map(() => {
      const [x, y] = [next() * 1680, next() * 2100];
      return `<ellipse cx="${round(x)}" cy="${round(y)}" rx="${round(2 + next() * 7)}" ry="${round(1.6 + next() * 4)}" transform="rotate(${round(next() * 180)} ${round(x)} ${round(y)})" fill="#fff6e4" opacity="${round(3 + next() * 6) / 10}"/>`;
    })
    .join("")}</svg>`;
};

const recipe = [
  ["20:15", "Stir flour and water. Leave them alone; so should you."],
  ["22:40", "Salt. Fold the dough four times, like a letter to nobody."],
  ["03:40", "Shape it. The street is as quiet as it gets."],
  ["05:10", "Into the oven, under a lid. Put the kettle on."],
  ["06:00", "Listen. A loaf that is done crackles."],
] as const;

const spread = (): string => {
  const side = "position:absolute;top:0;height:100%;width:50%;overflow:hidden";
  return ground(
    "#c9a06f",
    `${skin(0.004, 0.45, { depth: 6, octaves: 2, seed: 12 })}${crumbs("table", 140)}
${at(
  190,
  130,
  1300,
  860,
  "transform:rotate(1.8deg);box-shadow:3px 5px 7px rgba(20,16,30,.3),24px 34px 54px rgba(20,16,30,.36)",
  `<div style="${side};left:0">${drawing(650, 860, `${crust}<rect width="650" height="860" fill="${NIGHT}"/>${stars(70, 650, 860)}${moonAt(560, 500, 330, 0.5, false)}${line(56, 170, fraunces(150, 380, "font-variation-settings:'WONK' 1;letter-spacing:-.03em"), FLOUR, "3:40")}`)}</div>
<div style="${side};right:0;background:#f8f1e2;color:#2a2433;padding:88px 76px 0 90px"><p style="${fraunces(54, 430, "font-variation-settings:'WONK' 1;letter-spacing:-.015em;line-height:1.05")};margin:0 0 50px">Bread for one who is awake</p>${recipe
    .map(
      ([when, what]) =>
        `<div style="display:grid;grid-template-columns:92px 1fr;padding:17px 0;border-top:1.5px solid #cdbf9f"><span style="${archivo(23, 640)};color:#a9642e">${when}</span><span style="${fraunces(23, 380, "font-variation-settings:'opsz' 14;line-height:1.42")}">${what}</span></div>`,
    )
    .join("")}</div>
<div style="position:absolute;inset:0;background:linear-gradient(90deg,transparent 38%,rgba(20,16,30,.12) 46%,rgba(20,16,30,.45) 49.9%,rgba(20,16,30,.3) 50.1%,rgba(20,16,30,.07) 55%,transparent 64%)"></div>`,
)}
${daylight(0.4, 0.38)}`,
  );
};

export const nightOven: Record<string, () => Scene> = {
  "night-oven/cover": () =>
    scene(
      2100,
      ground(
        "#7f4a2a",
        `${skin(0.004, 0.55, { depth: 7, octaves: 2, seed: 21 })}${crumbs("cover", 210)}
${at(306, 316, 1100, 1430, "transform:rotate(-5deg)", `${at(9, 11, 1100, 1430, "background:#e9dcc2;border-radius:3px;box-shadow:6px 8px 10px rgba(10,8,16,.5),34px 50px 70px rgba(10,8,16,.55)")}${at(0, 0, 1100, 1430, "border-radius:2px 4px 4px 2px;overflow:hidden", `${cover()}<div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.35),rgba(255,255,255,.13) 2.2%,rgba(0,0,0,.28) 4.4%,transparent 7%),linear-gradient(125deg,rgba(255,255,255,.14),transparent 40%)"></div>`)}`)}
${daylight(0.35, 0.5)}`,
      ),
    ),
  "night-oven/spread": () => scene(1120, spread()),
  "night-oven/phases": () =>
    scene(
      840,
      ground(
        NIGHT,
        drawing(
          1680,
          840,
          `${crust}${stars(200, 1680, 840)}${phases
            .slice(1, -1)
            .map(([light, grows], i) =>
              moonAt(174 + i * 222, 420, i === 3 ? 136 : 88, light, grows),
            )
            .join("")}`,
        ),
      ),
    ),
};
