import {
  at,
  box,
  curve,
  dice,
  handle,
  inside,
  line,
  mix,
  moved,
  oval,
  type Paint,
  type Point,
  paint,
  painted,
  round,
  shape,
  soft,
  straight,
  tuft,
} from "./kit.ts";
import { beech, type Drawing, solid } from "./sweep.ts";

const steel = paint("#aeb6ba");
const tampico = paint("#d9c08c", 1.1);
/** The blue edge of white enamel. A coloured one has a darker edge of its own. */
const edgeOf = (color: string) =>
  color === "#f2ede1" ? paint("#33507a") : paint(paint(color).deep);

/** The rim of an enamelled thing: a rolled edge around an opening that lies in the shade at the front. */
function opening(
  x: number,
  y: number,
  rx: number,
  ry: number,
  tones: Paint,
  edge: Paint,
  wide = 7,
) {
  return [
    oval(x, y, rx, ry, tones.shade),
    inside(
      `M${at([x - rx, y])}a${rx} ${ry} 0 0 0 ${2 * rx} 0a${rx} ${ry} 0 0 0 ${-2 * rx} 0Z`,
      [
        oval(x + rx * 0.16, y + ry * 0.55, rx * 0.98, ry * 1.04, tones.base),
        oval(x + rx * 0.3, y + ry * 0.95, rx * 0.86, ry * 0.9, tones.light),
      ].join(""),
    ),
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${edge.base}" stroke-width="${wide}"/>`,
    line(
      curve(
        Array.from({ length: 9 }, (_, index): Point => {
          const angle = Math.PI * mix(0.98, 0.62, index / 8);
          return [x + Math.cos(angle) * rx, y + Math.sin(angle) * ry];
        }),
      ),
      edge.bright,
      wide * 0.4,
    ),
  ].join("");
}

const enamelBucket: Drawing = (color) => {
  const tones = paint(color, 0.85);
  const edge = edgeOf(color);
  const body = round(
    155,
    [
      [176, 146],
      [190, 144],
      [408, 103],
      [418, 104],
    ],
    0.13,
  );
  const ear = (x: number) =>
    `${oval(x, 214, 13, 15, edge.base)}${oval(x - 3, 210, 6, 7, edge.light)}`;
  const bail = "M16 206C22 60 88 26 155 26C222 26 288 60 294 206";
  return [
    line(bail, steel.shade, 7),
    line(bail, steel.bright, 2.4, { transform: "translate(-1.4 -1.4)" }),
    solid(
      "M112 10L198 10C206 10 210 16 210 24C210 33 206 39 198 39L112 39C104 39 100 33 100 24C100 16 104 10 112 10Z",
      paint(beech),
      5,
    ),
    painted(body, tones),
    shape(body.band(-1, 1, 408, 418), edge.base),
    opening(155, 176, 146, 20, tones, edge),
    ear(18),
    ear(292),
  ].join("");
};

const enamelBasin: Drawing = (color) => {
  const tones = paint(color, 0.85);
  const edge = edgeOf(color);
  const body = round(
    200,
    soft([
      [32, 194],
      [48, 184],
      [78, 160],
      [100, 132],
      [111, 112],
    ]),
    0.14,
  );
  const foot = round(
    200,
    [
      [108, 112],
      [114, 112],
    ],
    0.1,
  );
  return [
    painted(body, tones),
    shape(foot.band(-1, 1), edge.base),
    opening(200, 32, 193, 27, tones, edge, 8),
  ].join("");
};

const enamelJug: Drawing = (color) => {
  const tones = paint(color, 0.85);
  const edge = edgeOf(color);
  const body = round(
    96,
    soft([
      [34, 58],
      [60, 50],
      [96, 50],
      [150, 74],
      [210, 86],
      [262, 82],
      [290, 70],
      [296, 70],
    ]),
    0.12,
  );
  const grip = "M150 66C196 48 214 80 208 122C203 160 186 186 172 200";
  return [
    line(grip, edge.base, 17),
    line(grip, edge.light, 5, { transform: "translate(-3 -3)" }),
    shape("M44 40L8 16C4 26 14 60 52 84Z", tones.light),
    shape("M44 40L8 16C6 22 8 32 16 42L48 62Z", tones.base),
    painted(body, tones),
    shape(body.band(-1, 1, 288, 296), edge.base),
    opening(96, 34, 57, 9, tones, edge, 6),
    line("M40 32L8 15C5 22 9 36 18 48", edge.base, 6),
  ].join("");
};

const scrubbingBrush: Drawing = () => {
  const wood = paint(beech);
  const body = "M8 10C24 2 60 6 95 6C130 6 166 2 182 10C190 16 188 34 180 38L10 38C2 34 0 16 8 10Z";
  return [
    tuft({
      root: [
        [12, 36],
        [178, 36],
      ],
      tip: [
        [5, 69],
        [185, 69],
      ],
      tones: tampico,
      hairs: 96,
      width: 2.4,
      seed: 71,
      ragged: 4,
      bend: 4,
    }),
    solid(body, wood, 4),
    line("M26 18L84 15M108 24L164 21", wood.deep, 1.3, { opacity: 0.4 }),
  ].join("");
};

const dishBrush: Drawing = () => {
  const wood = paint(beech);
  return [
    tuft({
      root: [
        [18, 176],
        [66, 176],
      ],
      tip: [
        [3, 238],
        [81, 238],
      ],
      tones: tampico,
      hairs: 64,
      width: 2.3,
      seed: 73,
      ragged: 6,
      bend: 10,
    }),
    handle(
      42,
      soft([
        [4, 5],
        [12, 9],
        [40, 10],
        [92, 7],
        [130, 6.5],
        [150, 8],
      ]),
      wood,
      79,
      3,
    ),
    oval(42, 18, 2.6, 3.4, wood.deep),
    line("M33 142C22 146 16 152 15 162M51 142C62 146 68 152 69 162", steel.base, 3.4),
    solid(
      "M16 158C26 150 58 150 68 158C74 164 74 178 68 182C58 187 26 187 16 182C10 178 10 164 16 158Z",
      wood,
      3.4,
    ),
  ].join("");
};

const nailBrush: Drawing = () => {
  const wood = paint("#a96f42");
  return [
    tuft({
      root: [
        [8, 24],
        [94, 24],
      ],
      tip: [
        [4, 49],
        [98, 49],
      ],
      tones: tampico,
      hairs: 66,
      width: 1.9,
      seed: 83,
      ragged: 3,
    }),
    solid("M4 24C4 8 22 2 51 2C80 2 98 8 98 24L98 27L4 27Z", wood, 3),
    line("M22 13C40 8 60 8 80 12", wood.deep, 1, { opacity: 0.4 }),
  ].join("");
};

const bottleBrush: Drawing = () => {
  const hair = paint("#efe6d2", 1.2);
  const chance = dice(89);
  const byTone: Record<string, string> = {};
  for (let index = 0; index < 150; index++) {
    const y = mix(26, 196, index / 150);
    for (const side of [-1, 1]) {
      const reach = 28 * (0.86 + chance() * 0.14);
      const lit = side * 0.4 + (chance() - 0.5) * 0.9;
      const tone =
        lit < -0.5 ? hair.bright : lit < -0.05 ? hair.light : lit < 0.35 ? hair.base : hair.shade;
      byTone[tone] =
        `${byTone[tone] ?? ""}M${at([30, y])}l${at([side * reach, -3 + chance() * 6])}`;
    }
  }
  const twist = Array.from(
    { length: 11 },
    (_, index) => `M27 ${204 + index * 9}L33 ${209 + index * 9}`,
  ).join("");
  return [
    ...Object.entries(byTone).map(([tone, path]) => line(path, tone, 1.9)),
    ...[
      [30, 14, 13],
      [19, 21, 10],
      [41, 21, 10],
      [30, 26, 12],
    ].map(([x = 0, y = 0, r = 0], index) =>
      oval(x, y, r, r, [hair.bright, hair.light, hair.shade, hair.base][index] ?? hair.base),
    ),
    line("M30 24L30 306", steel.shade, 4.6),
    line(twist, steel.bright, 1.6),
    line(
      "M30 304C14 316 10 340 14 358C18 374 42 374 46 358C50 340 46 316 30 304Z",
      steel.shade,
      4.6,
    ),
    line("M27 310C14 322 12 342 15 356", steel.bright, 1.6),
  ].join("");
};

const oliveSoap: Drawing = () => {
  const soap = paint("#aaa661");
  return [
    shape("M4 18L58 14L78 4L22 2Z", soap.bright),
    shape("M58 14L78 4L78 50L59 63Z", soap.shade),
    solid(
      "M4 20C4 17 6 16 9 16L55 14C58 14 59 15 59 18L60 59C60 62 59 63 56 63L8 61C5 61 4 60 4 57Z",
      soap,
      1.6,
    ),
    // A pail, pressed into it.
    line("M20 34L24 50L41 51L44 34ZM22 34C22 22 42 22 42 34", soap.shade, 2, {
      "stroke-linejoin": "round",
    }),
    line("M10 26C18 24 24 25 30 23", soap.light, 1.2),
  ].join("");
};

const soapFlakes: Drawing = () => {
  const paper = paint("#c9a678");
  const flake = paint("#f1ead6");
  const label = paint("#f2ede1");
  const chance = dice(97);
  const flakes = Array.from({ length: 34 }, () =>
    moved(
      mix(44, 108, chance()),
      mix(150, 194, chance()),
      box(
        -6,
        -2,
        12,
        4.5,
        [flake.bright, flake.light, flake.shade][Math.floor(chance() * 3)] ?? flake.base,
      ),
      chance() * 180,
    ),
  ).join("");
  return [
    shape("M118 34L144 44L146 226L120 228Z", paper.deep),
    solid("M8 34L118 34L122 228L4 228Z", paper, 5),
    solid("M12 6L114 6L118 42L8 42Z", paint(paper.shade), 4),
    line("M12 20L114 20", paper.deep, 1.6, { opacity: 0.5 }),
    ...[36, 90].map((x) => oval(x, 27, 4, 4, steel.light)),
    box(22, 62, 84, 70, label.base, { rx: 3 }),
    line("M46 88L52 118L76 118L82 88ZM50 88C50 68 78 68 78 88", paint("#33507a").base, 4, {
      "stroke-linejoin": "round",
    }),
    box(38, 144, 76, 56, flake.deep, { rx: 10 }),
    inside(
      "M48 144L104 144C110 144 114 148 114 154L114 190C114 196 110 200 104 200L48 200C42 200 38 196 38 190L38 154C38 148 42 144 48 144Z",
      flakes,
    ),
    line("M30 212L98 212", paper.deep, 3, { opacity: 0.6 }),
  ].join("");
};

const washboard: Drawing = () => {
  const wood = paint(beech);
  const zinc = paint("#aab7bd", 1.15);
  const waves = (up: number) =>
    Array.from({ length: 21 }, (_, row) => {
      const y = 158 + row * 15 + up;
      return `M44 ${y}${Array.from({ length: 8 }, (_, bow) => `q14 ${bow % 2 ? -7 : 7} 28 0`).join("")}`;
    }).join("");
  return [
    box(40, 146, 230, 326, zinc.base),
    line(waves(4), zinc.deep, 4.4),
    line(waves(0), zinc.bright, 4.4),
    box(236, 146, 34, 326, zinc.deep, { opacity: 0.25 }),
    solid("M36 32L274 32L274 144L36 144Z", wood, 5),
    solid("M36 470L274 470L274 512L36 512Z", wood, 5),
    solid("M22 60L288 60L288 74L22 74Z", paint(wood.shade), 3),
    solid("M8 20C8 8 14 4 24 4C34 4 40 8 40 20L40 574L8 574Z", wood, 5),
    solid("M270 20C270 8 276 4 286 4C296 4 302 8 302 20L302 574L270 574Z", wood, 5),
    line("M84 96C110 92 140 98 224 92M70 118L150 114M92 494L200 490", wood.deep, 1.8, {
      opacity: 0.4,
    }),
    line("M20 120L21 300M26 340L25 520M284 90L285 260M290 330L288 480", wood.deep, 1.6, {
      opacity: 0.35,
    }),
  ].join("");
};

export const wash: Record<string, Drawing> = {
  "enamel-bucket": enamelBucket,
  "enamel-basin": enamelBasin,
  "enamel-jug": enamelJug,
  "scrubbing-brush": scrubbingBrush,
  "dish-brush": dishBrush,
  "nail-brush": nailBrush,
  "bottle-brush": bottleBrush,
  "olive-soap": oliveSoap,
  "soap-flakes": soapFlakes,
  washboard,
};
export { straight };
