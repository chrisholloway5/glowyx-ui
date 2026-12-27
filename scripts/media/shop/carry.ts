import {
  arc,
  at,
  box,
  dice,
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
  woven,
} from "./kit.ts";
import { beech, type Drawing, solid } from "./sweep.ts";

const willow = paint("#b98447", 1.05);
const linen = paint("#ece3cd");

/** The opening of a basket: what lies in it, and the plaited edge in front of that. */
function mouth(
  x: number,
  y: number,
  rx: number,
  ry: number,
  tones: Paint,
  content = "",
  wide = 15,
) {
  const hole = `M${at([x - rx, y])}a${rx} ${ry} 0 0 1 ${2 * rx} 0a${rx} ${ry} 0 0 1 ${-2 * rx} 0Z`;
  return {
    back: `${oval(x, y, rx, ry, tones.deep)}${inside(hole, `${oval(x, y + ry * 0.5, rx * 0.95, ry * 0.8, paint(tones.deep).deep)}`)}${content}`,
    edge: `${plait(arc(x, y, rx, ry, 0.5, 1, 20), wide, paint(tones.shade))}${plait(arc(x, y, rx, ry, 0.5, 0, 20), wide, tones)}`,
  };
}

const laundryBasket: Drawing = () => {
  const body = round(
    320,
    soft([
      [76, 296],
      [150, 286],
      [240, 258],
      [300, 232],
    ]),
    0.13,
  );
  const { back, edge } = mouth(
    320,
    76,
    298,
    44,
    willow,
    [
      shape(
        "M70 92C90 40 160 30 220 44C262 10 350 6 392 40C450 22 540 40 566 92C520 130 120 132 70 92Z",
        linen.base,
      ),
      shape(
        "M392 40C450 22 540 40 566 92C530 116 460 122 420 122C446 96 430 60 392 40Z",
        linen.shade,
      ),
      line(
        "M220 44C250 60 262 84 256 112M392 40C376 58 372 82 382 108M130 58C140 74 142 90 138 106",
        linen.deep,
        3,
        { opacity: 0.6 },
      ),
      line("M88 86C104 56 150 44 200 52", paint("#2f5f8f").base, 7),
      line("M236 48C276 22 340 18 376 40", linen.bright, 5),
    ].join(""),
    17,
  );
  const grip = (side: number) => {
    const x = 320 + side * 296;
    return plait(
      arc(x - side * 6, 98, 24, 40, side > 0 ? -0.24 : 0.74, side > 0 ? 0.25 : 0.25, 14),
      13,
      willow,
    );
  };
  return [
    grip(-1),
    grip(1),
    back,
    woven(body, { top: 78, bottom: 298, rows: 13, uprights: 26 }, willow, 103),
    edge,
    plait(arc(320, 298, 232, 31, 0.5, 0, 18), 14, paint(willow.shade)),
  ].join("");
};

const marketBasket: Drawing = () => {
  const body = round(
    220,
    soft([
      [204, 204],
      [250, 208],
      [320, 194],
      [376, 160],
    ]),
    0.13,
  );
  const { back, edge } = mouth(220, 204, 205, 28, willow, "", 15);
  const bow = (width: number, tones: Paint, tone: "deep" | "base") =>
    line(`M40 206C30 60 110 14 220 14C330 14 410 60 400 206`, tones[tone], width);
  const wraps = Array.from({ length: 40 }, (_, index) => {
    const angle = Math.PI * mix(0.94, 0.06, index / 39);
    const [x, y] = [220 + Math.cos(angle) * 182, 200 - Math.sin(angle) * 184];
    const [dx, dy] = [Math.cos(angle) * 9, -Math.sin(angle) * 9];
    return `M${at([x - dx, y - dy + 3])}L${at([x + dx, y + dy - 3])}`;
  }).join("");
  return [
    back,
    bow(23, willow, "deep"),
    bow(18, willow, "base"),
    line(wraps, willow.light, 5.6),
    woven(body, { top: 206, bottom: 374, rows: 11, uprights: 20 }, willow, 107),
    edge,
    plait(arc(220, 376, 160, 20, 0.5, 0, 14), 13, paint(willow.shade)),
  ].join("");
};

const logBasket: Drawing = () => {
  const dark = paint("#8d6238", 1.1);
  const body = round(
    250,
    soft([
      [130, 226],
      [240, 220],
      [340, 206],
      [404, 188],
    ]),
    0.12,
  );
  const log = (x: number, y: number, size: number, turn: number) => {
    const bark = paint("#7b5b43");
    const wood = paint("#e0bd8b");
    return moved(
      x,
      y,
      [
        solid(`M${-size} -110L${size} -110L${size} 120L${-size} 120Z`, bark, 6),
        oval(0, -110, size, size * 0.62, wood.shade),
        oval(-1.5, -111, size * 0.86, size * 0.5, wood.base),
        `<ellipse cx="-2" cy="-111" rx="${size * 0.52}" ry="${size * 0.3}" fill="none" stroke="${wood.shade}" stroke-width="2.4"/>`,
        oval(-2, -111, size * 0.16, size * 0.1, wood.deep),
      ].join(""),
      turn,
    );
  };
  const { back, edge } = mouth(
    250,
    130,
    228,
    32,
    dark,
    [
      log(150, 150, 40, -9),
      log(338, 148, 44, 8),
      log(246, 142, 46, 1),
      log(196, 176, 36, -4),
      log(300, 180, 38, 5),
      log(100, 190, 30, -15),
      log(404, 190, 30, 14),
    ].join(""),
    17,
  );
  const grip = (side: number) =>
    plait(arc(250 + side * 214, 172, 26, 40, side > 0 ? -0.25 : 0.75, 0.25, 14), 14, dark);
  return [
    back,
    grip(-1),
    grip(1),
    woven(body, { top: 132, bottom: 402, rows: 15, uprights: 22 }, dark, 109),
    edge,
    plait(arc(250, 404, 188, 22, 0.5, 0, 16), 15, paint(dark.shade)),
  ].join("");
};

const gardenTrug: Drawing = () => {
  const ash = paint("#d9b98a");
  const chestnut = paint("#8a5a35");
  const slat = (index: number) => {
    const [from, to] = [index / 5, (index + 1) / 5];
    const y = (part: number) => mix(150, 258, part);
    const x = (part: number) => mix(12, 92, part ** 1.7);
    return solid(
      `M${at([x(from), y(from)])}Q240 ${mix(172, 286, from)} ${at([480 - x(from), y(from)])}L${at([480 - x(to), y(to)])}Q240 ${mix(172, 286, to)} ${at([x(to), y(to)])}Z`,
      index % 2 ? ash : paint(ash.light, 0.9),
      3,
    );
  };
  const nails = (part: number) =>
    [110, 240, 370]
      .map((x) =>
        oval(x, mix(160, 262, part) + (1 - ((x - 240) / 240) ** 2) * 10, 3, 3, chestnut.deep),
      )
      .join("");
  return [
    line("M80 154C84 40 150 14 240 14C330 14 396 40 400 154", chestnut.deep, 22),
    line("M80 154C84 40 150 14 240 14C330 14 396 40 400 154", chestnut.base, 17),
    line("M78 148C84 40 150 12 240 12", chestnut.light, 5),
    shape("M12 150Q240 118 468 150Q240 190 12 150Z", ash.deep),
    ...Array.from({ length: 5 }, (_, index) => slat(index)),
    ...[0.1, 0.32, 0.55, 0.78].map(nails),
    shape("M66 158L94 160L128 256L104 250Z", chestnut.base),
    shape("M414 158L386 160L352 256L376 250Z", chestnut.shade),
    line("M12 150Q240 190 468 150", chestnut.base, 14),
    line("M14 146Q240 185 440 148", chestnut.light, 4),
    solid("M120 254L166 262L160 268L118 268Z", chestnut, 2),
    solid("M360 254L314 262L320 268L362 268Z", chestnut, 2),
  ].join("");
};

const stringBag: Drawing = (color) => {
  const cord = paint(color, 1.2);
  const lemon = paint("#e8c23c");
  const chance = dice(113);
  const fruit = ([x, y]: Point) =>
    moved(
      x,
      y,
      [
        shape(
          "M-50 4C-46 -30 -20 -40 4 -38C26 -36 42 -22 50 -4C56 0 56 8 48 10C38 32 18 40 -4 38C-28 36 -44 26 -50 4Z",
          lemon.base,
        ),
        shape(
          "M50 -4C56 0 56 8 48 10C38 32 18 40 -4 38C-18 37 -28 33 -36 26C0 30 34 20 50 -4Z",
          lemon.shade,
        ),
        oval(-18, -16, 13, 7, lemon.bright, { transform: "rotate(-24 -18 -16)" }),
      ].join(""),
      chance() * 90 - 45,
    );
  const outline =
    "M96 168C60 210 14 262 14 338C14 400 60 434 150 434C240 434 286 400 286 338C286 262 240 210 204 168Z";
  const mesh = (lean: number) =>
    Array.from({ length: 15 }, (_, index) => {
      const x = -130 + index * 40;
      return lean > 0
        ? `M${x} 150Q${x + 60} 300 ${x + 210} 450`
        : `M${300 - x} 150Q${240 - x} 300 ${90 - x} 450`;
    }).join("");
  return [
    line("M104 176C84 96 96 14 124 14C150 14 150 96 140 172", cord.shade, 10),
    line("M160 172C150 96 154 14 180 14C208 14 218 96 196 176", cord.base, 10),
    line("M108 176C90 96 100 20 124 18M164 172C156 96 160 20 180 18", cord.light, 3),
    inside(
      outline,
      (
        [
          [96, 230],
          [196, 226],
          [62, 300],
          [150, 286],
          [240, 302],
          [84, 382],
          [170, 372],
          [230, 384],
        ] as Point[]
      )
        .map(fruit)
        .join(""),
    ),
    inside(outline, `${line(mesh(1), cord.base, 4.4)}${line(mesh(-1), cord.shade, 4.4)}`),
    line(
      "M96 168C60 210 14 262 14 338C14 400 60 434 150 434C240 434 286 400 286 338C286 262 240 210 204 168",
      cord.base,
      5,
    ),
    line("M94 170C120 182 180 182 206 170", cord.base, 13),
    line("M96 167C120 178 170 179 200 169", cord.light, 4),
  ].join("");
};

const canvasBag: Drawing = (color) => {
  const cloth = paint(color);
  const strap = paint(color === "#e6d9ba" ? "#8a5a35" : cloth.deep);
  const body = "M22 116L358 116L370 384C370 392 364 396 356 396L24 396C16 396 10 392 10 384Z";
  return [
    line("M112 124C108 10 272 10 268 124", strap.deep, 17),
    solid(body, cloth, 6),
    inside(
      body,
      [
        shape("M250 100L372 100L372 400L282 400C262 300 276 200 250 100Z", cloth.shade, {
          opacity: 0.75,
        }),
        shape("M64 100L86 100C98 200 74 320 92 400L68 400C54 300 76 200 64 100Z", cloth.light, {
          opacity: 0.8,
        }),
        box(0, 336, 380, 64, strap.base),
        box(0, 336, 380, 7, strap.light),
        line("M0 350L380 350M22 132L360 132", cloth.bright, 2, {
          "stroke-dasharray": "9 7",
          opacity: 0.8,
        }),
      ].join(""),
    ),
    line("M112 336L112 130C112 24 268 24 268 130L268 336", strap.shade, 19),
    line("M110 336L110 130C110 22 266 22 266 130L266 336", strap.base, 14),
    line("M106 332L106 130C108 40 180 34 200 38", strap.light, 3.4),
    ...[112, 268].flatMap((x) =>
      [150, 320].map((y) => oval(x - 2, y, 4.4, 4.4, paint("#c9a24a").light)),
    ),
  ].join("");
};

const bottleCrate: Drawing = () => {
  const wood = paint(beech);
  const bottle = (x: number, color: string, back: boolean) => {
    const glass = paint(color, 1.1);
    const y = back ? 14 : 26;
    const body = round(
      x,
      soft([
        [y + 14, 11],
        [y + 60, 12],
        [y + 92, 26],
        [y + 120, 29],
        [280, 29],
      ]),
    );
    return [
      painted(body, back ? paint(glass.shade) : glass),
      box(x - 13, y, 26, 18, paint("#efe7d3").base, { rx: 4 }),
      box(x + 3, y, 10, 18, paint("#efe7d3").shade, { rx: 3 }),
      line(`M${x - 14} ${y + 22}L${x + 14} ${y + 22}`, paint("#aeb6ba").shade, 4),
    ].join("");
  };
  const board = (y: number) => solid(`M6 ${y}L354 ${y}L354 ${y + 46}L6 ${y + 46}Z`, wood, 4);
  return [
    ...[92, 180, 268].map((x) => bottle(x, "#5f7d4e", true)),
    ...[60, 146, 232, 306].map((x, index) => bottle(x, index % 2 ? "#a8673a" : "#4d7352", false)),
    solid("M6 150L30 150L30 306L6 306Z", paint(wood.shade), 4),
    solid("M330 150L354 150L354 306L330 306Z", paint(wood.shade), 4),
    board(158),
    board(210),
    board(262),
    solid(
      "M136 172C136 168 140 166 144 166L216 166C220 166 224 168 224 172L224 184C224 188 220 190 216 190L144 190C140 190 136 188 136 184Z",
      paint(wood.deep),
      3,
    ),
    line("M30 176L110 172M244 228L330 224M40 284L170 280", wood.deep, 1.8, { opacity: 0.4 }),
    ...[18, 342].flatMap((x) =>
      [180, 232, 284].map((y) => oval(x, y, 3.6, 3.6, paint("#6d747a").deep)),
    ),
  ].join("");
};

export const carry: Record<string, Drawing> = {
  "laundry-basket": laundryBasket,
  "market-basket": marketBasket,
  "log-basket": logBasket,
  "garden-trug": gardenTrug,
  "string-bag": stringBag,
  "canvas-bag": canvasBag,
  "bottle-crate": bottleCrate,
};
