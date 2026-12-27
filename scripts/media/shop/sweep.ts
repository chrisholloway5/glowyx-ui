import {
  arc,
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
  plait,
  round,
  shape,
  soft,
  straight,
  tuft,
} from "./kit.ts";

/** A drawing for one colour, in the box that the size in the assortment gives it. */
export type Drawing = (color: string) => string;

export const beech = "#dcae76";
const hazel = "#96704a";
const horsehair = paint("#463a36", 1.1);
const steel = paint("#aeb6ba");
const cord = paint("#e9dcc0");

/** Cut out of one piece: its upper left edge in the light, its lower right one in the shade. */
export function solid(path: string, tones: Paint, edge: number): string {
  const back = moved(-2 * edge, -2 * edge, shape(path, tones.base));
  return `${shape(path, tones.light)}${inside(path, moved(edge, edge, `${shape(path, tones.shade)}${inside(path, back)}`))}`;
}

/** By which it hangs on its nail. */
const loop = (x: number, y: number, size: number) =>
  line(
    curve([
      [x - 2, y + size],
      [x - size * 0.42, y + size * 0.35],
      [x, y + 3],
      [x + size * 0.42, y + size * 0.35],
      [x + 2, y + size],
    ]),
    cord.base,
    4.5,
  );

const broomstick = (
  x: number,
  top: number,
  bottom: number,
  radius: number,
  color: string,
  seed: number,
) =>
  handle(
    x,
    [
      [top, radius * 0.5],
      [top + 5, radius * 0.86],
      [top + 14, radius],
      [mix(top, bottom, 0.4), radius * 1.06],
      [bottom, radius],
    ],
    paint(color),
    seed,
    color === beech ? 7 : 2,
  );

const kitchenBroom: Drawing = (color) => {
  const wood = paint(beech);
  const block = curve(
    [
      [26, 1212],
      [30, 1190],
      [90, 1178],
      [150, 1172],
      [210, 1178],
      [270, 1190],
      [274, 1212],
      [268, 1236],
      [150, 1240],
      [32, 1236],
    ],
    true,
  );
  return [
    loop(150, 0, 46),
    broomstick(150, 34, 1186, 13, color, 3),
    tuft({
      root: [
        [34, 1228],
        [266, 1228],
      ],
      tip: [
        [6, 1416],
        [294, 1416],
      ],
      tones: horsehair,
      hairs: 150,
      width: 3.2,
      seed: 5,
      ragged: 12,
      bend: 26,
    }),
    solid(block, wood, 6),
    line(`M62 1210L132 1205M176 1222L240 1217`, wood.deep, 1.8, { opacity: 0.4 }),
    shape(
      round(150, [
        [1150, 15],
        [1166, 19],
        [1184, 19],
      ]).band(-1, 1),
      wood.shade,
    ),
    shape(
      round(150, [
        [1150, 15],
        [1166, 19],
        [1184, 19],
      ]).band(-0.8, -0.2),
      wood.light,
    ),
  ].join("");
};

const yardBroom: Drawing = () => {
  const wood = paint(beech);
  const bassine = paint("#8c4f2a", 1.1);
  const block = straight([
    [16, 1290],
    [28, 1268],
    [372, 1268],
    [384, 1290],
    [384, 1330],
    [16, 1330],
  ]);
  return [
    broomstick(200, 4, 1272, 15, beech, 11),
    line("M200 1120L92 1272M200 1120L308 1272", steel.shade, 9),
    line("M198 1120L90 1270M198 1120L306 1270", steel.light, 3.4),
    box(182, 1102, 36, 34, steel.base, { rx: 4 }),
    box(186, 1102, 8, 34, steel.bright),
    tuft({
      root: [
        [26, 1326],
        [374, 1326],
      ],
      tip: [
        [4, 1516],
        [396, 1516],
      ],
      tones: bassine,
      hairs: 92,
      width: 6.4,
      seed: 8,
      ragged: 22,
      bend: 14,
    }),
    solid(block, wood, 7),
    line("M50 1302L150 1298M230 1314L344 1308M96 1318L180 1316", wood.deep, 2, { opacity: 0.4 }),
    ...[92, 200, 308].map((x) => oval(x, 1284, 5, 5, steel.deep)),
  ].join("");
};

const birchBesom: Drawing = () => {
  const stick = paint(hazel);
  const twigs = paint("#7b5a3e", 1.15);
  const willow = paint("#c69a5c");
  const band = (y: number, left: number, right: number) =>
    [0, 12, 24]
      .map((down) =>
        line(
          `M${at([left, y + down])}Q${at([(left + right) / 2, y + down + 16])} ${at([right, y + down])}`,
          down === 12 ? willow.base : willow.light,
          10,
        ),
      )
      .join("");
  const chance = dice(23);
  const forks = Array.from({ length: 30 }, () => {
    const y = mix(1000, 1220, chance());
    const wide = mix(84, 140, (y - 1000) / 220);
    const x = 170 + mix(-wide, wide, chance());
    const lean = (x - 170) / 5;
    return `M${at([x, y])}l${at([lean * 0.4 + 9, 34])}M${at([x + 2, y + 12])}l${at([lean * 0.4 - 9, 30])}`;
  }).join("");
  return [
    handle(
      170,
      [
        [4, 11],
        [12, 15],
        [150, 14],
        [300, 17],
        [430, 15],
        [640, 18],
        [800, 17],
      ],
      stick,
      29,
      9,
    ),
    ...[
      [150, -9],
      [430, 10],
      [600, -8],
    ].map(([y = 0, x = 0]) => oval(170 + x, y, 5, 8, stick.deep)),
    tuft({
      root: [
        [118, 770],
        [222, 770],
      ],
      tip: [
        [14, 1292],
        [326, 1292],
      ],
      tones: twigs,
      hairs: 120,
      width: 4.6,
      seed: 31,
      ragged: 74,
      bend: -58,
    }),
    line(forks, twigs.shade, 2.6),
    band(796, 112, 228),
    band(872, 106, 234),
  ].join("");
};

const handBrush: Drawing = (color) => {
  const wood = paint(color);
  const body =
    "M4 32C6 16 26 12 52 17C84 23 96 25 116 19C140 12 170 8 214 8C268 8 318 10 326 20C330 28 328 40 322 46L126 46C108 46 92 42 70 44C42 48 8 50 4 32Z";
  return [
    tuft({
      root: [
        [134, 44],
        [318, 44],
      ],
      tip: [
        [126, 89],
        [329, 89],
      ],
      tones: horsehair,
      hairs: 120,
      width: 2.6,
      seed: 13,
      ragged: 5,
      bend: 5,
    }),
    solid(body, wood, 5),
    oval(24, 31, 6, 6, wood.deep),
    line("M60 24C92 31 116 26 146 19M190 30L286 27", wood.deep, 1.5, { opacity: 0.35 }),
  ].join("");
};

const dustpan: Drawing = (color) => {
  const tones = paint(color);
  const rim = paint(color === "#f2ede1" ? "#33507a" : color, 1.3);
  const pan =
    "M34 132C36 118 48 112 66 112L174 112C192 112 204 118 206 132L236 306C237 314 232 318 224 318L16 318C8 318 3 314 4 306Z";
  const floor = "M58 146L182 146L206 300L34 300Z";
  return [
    solid("M98 118L102 34C102 14 108 4 120 4C132 4 138 14 138 34L142 118Z", tones, 6),
    oval(120, 27, 7, 9, tones.deep),
    solid(pan, tones, 7),
    shape(floor, tones.shade),
    inside(
      floor,
      `${shape("M58 146L182 146L176 168L64 168Z", tones.deep, { opacity: 0.55 })}${shape("M34 300L58 146L70 146L52 300Z", tones.deep, { opacity: 0.35 })}`,
    ),
    line("M84 190L76 288M108 190L104 288M132 190L136 288M156 190L164 288", tones.light, 4, {
      opacity: 0.7,
    }),
    line("M14 312L226 312", rim.shade, 7),
    line("M44 130C46 122 54 119 66 119", tones.bright, 5),
  ].join("");
};

const featherDuster: Drawing = () => {
  const grey = paint("#8f8a86", 1.15);
  const wood = paint("#7a4632");
  const chance = dice(41);
  const feather = (angle: number, length: number, tone: number) => {
    const [dx, dy] = [Math.sin(angle), -Math.cos(angle)];
    const wide = 19 + chance() * 8;
    const side = (away: number, part: number): Point => [
      120 + dx * length * part + dy * wide * away,
      262 + dy * length * part - dx * wide * away,
    ];
    const [fill, quill] = [
      [grey.deep, grey.shade],
      [grey.shade, grey.base],
      [grey.base, grey.light],
      [grey.light, grey.bright],
    ][tone] as [string, string];
    // Ostrich: broad and round at its end, and it falls over a little.
    const outline = `M120 262C${at(side(0.5, 0.3))} ${at(side(1.15, 0.72))} ${at(side(0.95, 0.9))}S${at(side(-1.2, 1.08))} ${at(side(-1, 0.86))}S${at(side(-0.5, 0.3))} 120 262Z`;
    const barbs = Array.from({ length: 5 }, (_, index) => {
      const part = 0.45 + index * 0.1;
      const stem: Point = [120 + dx * length * part, 262 + dy * length * part];
      return [-0.8, 0.8].map((away) => `M${at(stem)}L${at(side(away, part + 0.1))}`).join("");
    }).join("");
    return `${shape(outline, fill)}${line(`${barbs}M120 262L${at([120 + dx * length * 0.92, 262 + dy * length * 0.92])}`, quill, 1.3)}`;
  };
  const ring = (count: number, spread: number, length: number, tones: readonly number[]) =>
    Array.from({ length: count }, (_, index) => {
      const angle = mix(-spread, spread, (index + 0.5) / count) + (chance() - 0.5) * 0.12;
      const reach = length * (1 - Math.abs(angle) ** 2 * 0.11) * (0.92 + chance() * 0.08);
      // None may leave the box at the sides.
      const most = Math.abs(92 / (Math.sin(angle) || 0.001));
      const tone = tones[angle < -0.2 ? 0 : angle < 0.45 ? 1 : 2] ?? 1;
      return feather(angle, Math.min(reach, most), tone);
    }).join("");
  return [
    ring(12, 1.75, 236, [1, 0, 0]),
    ring(9, 1.35, 226, [2, 1, 0]),
    ring(7, 1, 186, [3, 2, 1]),
    ring(5, 0.7, 132, [3, 3, 2]),
    handle(
      120,
      soft([
        [250, 13],
        [268, 17],
        [284, 11],
        [306, 14],
        [352, 10],
        [430, 13],
        [470, 15],
        [488, 11],
        [498, 4],
      ]),
      wood,
      43,
      4,
    ),
    line("M106 268Q120 274 134 268M108 276Q120 281 132 276", paint("#c9a24a").base, 3.4),
  ].join("");
};

const cobwebBrush: Drawing = () => {
  const wood = paint(beech);
  const hair = paint("#c7a878", 1.1);
  const chance = dice(53);
  const around = (inner: number, outer: number, count: number) => {
    const byTone: Record<string, string> = {};
    for (let index = 0; index < count; index++) {
      const angle = (index / count) * Math.PI * 2 + chance() * 0.05;
      const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
      const end = outer * (0.93 + chance() * 0.07);
      const lit = -dx * 0.6 - dy * 0.8 + (chance() - 0.5) * 0.7;
      const tone =
        lit > 0.6 ? hair.bright : lit > 0.1 ? hair.light : lit > -0.45 ? hair.base : hair.shade;
      byTone[tone] =
        `${byTone[tone] ?? ""}M${at([110 + dx * inner, 112 + dy * inner])}L${at([110 + dx * end, 112 + dy * end])}`;
    }
    return Object.entries(byTone)
      .map(([tone, path]) => line(path, tone, 3.4))
      .join("");
  };
  return [
    broomstick(110, 150, 1646, 14, beech, 59),
    oval(110, 112, 88, 88, hair.shade),
    around(20, 109, 130),
    around(6, 78, 70),
    oval(110, 112, 22, 22, wood.shade),
    oval(107, 109, 19, 19, wood.base),
    oval(103, 104, 9, 8, wood.light),
  ].join("");
};

const radiatorBrush: Drawing = () => {
  const goat = paint("#e6d8bd", 1.2);
  const chance = dice(61);
  const byTone: Record<string, string> = {};
  for (let index = 0; index < 190; index++) {
    const y = mix(14, 452, index / 190);
    const reach = 34 * Math.min(1, 0.55 + (y - 8) / 60);
    for (const side of [-1, 1]) {
      const lit = side * 0.4 + (chance() - 0.5) * 0.9;
      const tone =
        lit < -0.5 ? goat.bright : lit < -0.05 ? goat.light : lit < 0.35 ? goat.base : goat.shade;
      byTone[tone] =
        `${byTone[tone] ?? ""}M${at([35, y])}l${at([side * reach * (0.88 + chance() * 0.12), 7 + chance() * 6])}`;
    }
  }
  return [
    ...Object.entries(byTone).map(([tone, path]) => line(path, tone, 2.4)),
    line("M35 8L35 560", steel.shade, 7),
    line(
      Array.from({ length: 46 }, (_, index) => `M31 ${14 + index * 12}L39 ${20 + index * 12}`).join(
        "",
      ),
      steel.bright,
      2.2,
    ),
    handle(
      35,
      soft([
        [548, 8],
        [562, 13],
        [580, 9],
        [640, 13],
        [700, 14],
        [722, 11],
        [734, 5],
      ]),
      paint(beech),
      67,
      4,
    ),
  ].join("");
};

const carpetBeater: Drawing = () => {
  const cane = paint("#c98f4a");
  const knot = Array.from({ length: 61 }, (_, index): Point => {
    const t = (index / 60) * Math.PI * 2;
    return [
      120 + 38 * (Math.sin(t) + 2 * Math.sin(2 * t)),
      166 - 52 * (Math.cos(t) - 2 * Math.cos(2 * t)),
    ];
  });
  let strands = 0;
  const strand = (points: readonly Point[]) => {
    strands += 1;
    const path = `<path id="s${strands}" d="${curve(points)}"/>`;
    const again = (stroke: string, width: number, x = 0, y = 0) =>
      `<use href="#s${strands}"${x || y ? ` x="${x}" y="${y}"` : ""} fill="none" stroke="${stroke}" stroke-width="${width}"/>`;
    return `<defs>${path}</defs>${again(cane.deep, 20)}${again(cane.base, 16.5)}${again(cane.shade, 6)}${again(cane.light, 2.6, -4.6, -3.4)}${again(cane.light, 1.8, 3, 2)}`;
  };
  const wrap = (from: number, to: number) =>
    Array.from({ length: Math.round((to - from) / 9) }, (_, index) => {
      const y = from + index * 9;
      return `${line(`M107 ${y + 3}Q120 ${y + 9} 133 ${y + 3}`, cane.shade, 8)}${line(`M108 ${y}Q117 ${y + 5} 126 ${y + 3}`, cane.light, 3.4)}`;
    }).join("");
  // The lobes cross each other: what lies above is drawn a second time.
  return [
    strand(knot),
    strand(knot.slice(6, 11)),
    strand(knot.slice(26, 31)),
    strand(knot.slice(46, 51)),
    ...[108, 116, 124, 132].map((x, index) =>
      line(
        `M${x} 330L${x} 690`,
        [cane.light, cane.base, cane.base, cane.shade][index] ?? cane.base,
        9,
      ),
    ),
    wrap(318, 372),
    wrap(470, 500),
    wrap(640, 704),
  ].join("");
};

export const sweep: Record<string, Drawing> = {
  "kitchen-broom": kitchenBroom,
  "yard-broom": yardBroom,
  "birch-besom": birchBesom,
  "hand-brush": handBrush,
  dustpan,
  "feather-duster": featherDuster,
  "cobweb-brush": cobwebBrush,
  "radiator-brush": radiatorBrush,
  "carpet-beater": carpetBeater,
};
export { arc, painted, plait };
