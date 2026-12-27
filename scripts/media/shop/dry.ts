import {
  at,
  box,
  curve,
  dice,
  inside,
  line,
  mix,
  moved,
  oval,
  paint,
  plait,
  shape,
} from "./kit.ts";
import { beech, type Drawing, solid } from "./sweep.ts";

const linen = paint("#ece3cd");
const steel = paint("#aeb6ba");
const natural = "#e6d9ba";

const clothesHorse: Drawing = () => {
  const wood = paint(beech);
  // Three frames, folded like a screen: every second post stands nearer.
  const posts = [
    { x: 14, top: 40, foot: 1030 },
    { x: 262, top: 8, foot: 1056 },
    { x: 522, top: 40, foot: 1030 },
    { x: 766, top: 8, foot: 1056 },
  ];
  const rungs = [0.05, 0.27, 0.49, 0.71];
  const parts = posts.slice(0, -1).flatMap((left, index) => {
    const right = posts[index + 1] as (typeof posts)[number];
    const tones = index % 2 ? paint(wood.shade) : wood;
    return rungs.map((part) => {
      const [a, b] = [mix(left.top, left.foot, part), mix(right.top, right.foot, part)];
      const path = `M${at([left.x, a])}L${at([right.x, b])}`;
      return `${line(path, tones.shade, 17)}${line(path, tones.base, 13, { transform: "translate(0 -2)" })}${line(path, tones.light, 4, { transform: "translate(0 -5)" })}`;
    });
  });
  const towel = "M50 96C100 88 180 78 226 76L230 470C190 476 100 484 54 484Z";
  return [
    ...parts.slice(4, 8),
    ...parts.slice(0, 4),
    ...parts.slice(8),
    shape(towel, linen.base),
    inside(
      towel,
      `${line("M88 80L92 500M196 70L200 500", paint("#2f5f8f").base, 9)}${line("M76 80L80 500M208 70L212 500", paint("#2f5f8f").base, 3)}${shape("M150 70L240 70L240 490L158 490C148 350 156 200 150 70Z", linen.shade, { opacity: 0.6 })}`,
    ),
    line("M52 98C100 90 180 80 225 78", linen.bright, 5),
    ...posts.map(({ x, top, foot }) =>
      solid(
        `M${x - 13} ${top + 8}C${x - 13} ${top - 4} ${x + 13} ${top - 4} ${x + 13} ${top + 8}L${x + 13} ${foot}L${x - 13} ${foot}Z`,
        wood,
        5,
      ),
    ),
    ...posts
      .slice(1, 3)
      .flatMap(({ x, top, foot }) =>
        [0.1, 0.8].map((part) => oval(x, mix(top, foot, part), 6, 6, paint("#c9a24a").base)),
      ),
  ].join("");
};

/** A peg from its side: two legs, and a spring between them. */
const peg = (x: number, turn: number, color: string) => {
  const wood = paint(color);
  return moved(
    x,
    86,
    [
      solid("M-12 -80C-6 -86 0 -82 -1 -74L-2 -30L-5 0L-13 0C-10 -20 -14 -50 -12 -80Z", wood, 1.6),
      solid(
        "M12 -80C6 -86 0 -82 1 -74L2 -30L5 0L13 0C10 -20 14 -50 12 -80Z",
        paint(wood.shade, 0.8),
        1.6,
      ),
      oval(0, -46, 6.4, 6.4, steel.shade),
      oval(-0.8, -47, 4, 4, steel.light),
      line("M-12 -57L0 -52L12 -57", steel.shade, 2),
    ].join(""),
    turn,
  );
};

const clothesPegs: Drawing = () =>
  [
    peg(26, -9, "#cf9f68"),
    peg(104, 9, "#cf9f68"),
    peg(46, -4, beech),
    peg(84, 4, beech),
    peg(65, 0, "#e5bd8a"),
    line("M14 44C40 54 90 54 116 44M14 50C40 60 90 60 116 50", paint("#b3372b").base, 3.4),
    line(
      "M64 54C52 40 44 46 54 56M66 54C78 40 88 46 76 56M64 56L56 70M67 56L76 70",
      paint("#b3372b").shade,
      2.6,
    ),
  ].join("");

const pegBag: Drawing = (color) => {
  const wood = paint(beech);
  const cloth = paint(natural);
  const stripe = paint(color === natural ? "#cbbb94" : color);
  const bag =
    "M22 92C80 70 210 70 268 92L280 330C282 350 268 357 250 357L40 357C22 357 8 350 10 330Z";
  const mouth = "M74 122C100 142 190 142 216 122C214 176 196 206 145 206C94 206 76 176 74 122Z";
  return [
    line("M145 74L145 46C145 36 162 38 162 24C162 8 138 6 134 22", steel.shade, 6),
    line("M143 72L143 46", steel.bright, 2),
    solid("M20 90C60 66 110 60 145 60C180 60 230 66 270 90L262 100C200 82 90 82 28 100Z", wood, 4),
    shape(bag, cloth.base),
    inside(
      bag,
      [
        ...Array.from({ length: 10 }, (_, index) => {
          const x = 14 + index * 29;
          return line(`M${x + 6} 60L${x} 370`, stripe.base, index % 2 ? 5 : 13);
        }),
        shape("M206 60L300 60L300 370L222 370C200 270 222 160 206 60Z", cloth.deep, {
          opacity: 0.32,
        }),
        shape("M0 60L34 60L26 370L0 370Z", cloth.bright, { opacity: 0.45 }),
        line("M8 338L284 338", cloth.deep, 2, { "stroke-dasharray": "7 6", opacity: 0.6 }),
      ].join(""),
    ),
    shape(mouth, paint(cloth.deep).deep),
    inside(
      "M60 90L230 90L230 176C214 200 190 208 145 208C100 208 78 200 66 176Z",
      [
        moved(76, 98, peg(30, -14, beech)),
        moved(106, 88, peg(32, 6, "#e5bd8a")),
        moved(128, 100, peg(40, 18, "#cf9f68")),
      ].join(""),
    ),
    shape(
      "M74 122C76 176 94 206 145 206C196 206 214 176 216 122C222 190 196 218 145 218C94 218 68 190 74 122Z",
      stripe.shade,
    ),
  ].join("");
};

const washingLine: Drawing = () => {
  const wood = paint(beech);
  const rope = paint("#efe7d3");
  const turns = Array.from({ length: 17 }, (_, index) => {
    const y = 58 + index * 7.6;
    return plait(
      [
        [30, y + 3],
        [140, y - 3],
      ],
      7.4,
      index % 4 === 3 ? paint(rope.shade) : rope,
      6,
    );
  }).join("");
  return [
    solid("M8 6L30 6C32 40 32 200 30 234L8 234C2 200 2 40 8 6Z", wood, 4),
    solid("M140 6L162 6C168 40 168 200 162 234L140 234C138 200 138 40 140 6Z", wood, 4),
    solid("M22 28L148 28L148 44L22 44Z", paint(wood.shade), 3),
    solid("M22 198L148 198L148 214L22 214Z", paint(wood.shade), 3),
    turns,
    shape("M112 52L142 52L142 188L118 188Z", rope.deep, { opacity: 0.22 }),
    plait(
      [
        [138, 184],
        [150, 196],
        [150, 214],
        [138, 222],
        [122, 222],
      ],
      7.4,
      rope,
      6,
    ),
    line("M122 222C108 214 100 226 110 232C118 237 126 232 124 226", steel.shade, 4),
  ].join("");
};

const teaTowel: Drawing = (color) => {
  const mark = paint(color === natural ? "#b9a67c" : color);
  const cloth = "M10 24C60 18 180 18 230 24L234 296L6 296Z";
  const lines = [44, 54, 74].flatMap((x) => [x, 240 - x]);
  return [
    line("M120 24C112 4 128 4 121 22", mark.shade, 5),
    shape("M16 16C60 10 180 10 224 16L228 40L12 40Z", linen.shade),
    shape(cloth, linen.base),
    inside(
      cloth,
      [
        line(lines.map((x) => `M${x} 10L${x + (x - 120) * 0.03} 300`).join(""), mark.base, 5, {
          opacity: 0.9,
        }),
        line(
          "M0 60C80 54 160 54 240 60M0 72C80 66 160 66 240 72M0 96C80 90 160 90 240 96M0 226C80 220 160 220 240 226M0 250C80 244 160 244 240 250M0 262C80 256 160 256 240 262",
          mark.base,
          5,
          { opacity: 0.72 },
        ),
        shape("M168 10L240 10L240 300L186 300C172 220 184 110 168 10Z", linen.deep, {
          opacity: 0.3,
        }),
        shape("M96 14L112 14C120 100 108 210 118 300L100 300C92 200 102 100 96 14Z", linen.bright, {
          opacity: 0.55,
        }),
        line("M0 282C80 277 160 277 240 282", linen.shade, 2),
      ].join(""),
    ),
    line("M6 296L234 296", linen.shade, 5),
    line("M8 290L232 290", linen.bright, 2),
  ].join("");
};

const floorCloth: Drawing = () => {
  const chance = dice(101);
  const folded = (y: number, color: string, mark: string) => {
    const tones = paint(color);
    const path = `M20 ${y}L244 ${y + 2}C256 ${y + 3} 258 ${y + 30} 244 ${y + 31}L18 ${y + 32}C-2 ${y + 31} -2 ${y + 2} 20 ${y}Z`;
    const weave = Array.from({ length: 26 }, () => {
      const x = mix(24, 226, chance());
      const down = mix(y + 5, y + 27, chance());
      return `M${at([x, down])}l9 0`;
    }).join("");
    return [
      solid(path, tones, 3),
      line(weave, tones.shade, 1.4),
      line(`M206 ${y + 1}L206 ${y + 32}M216 ${y + 1}L216 ${y + 32}`, paint(mark).base, 5),
      line(`M20 ${y + 11}L250 ${y + 13}M16 ${y + 21}L250 ${y + 22}`, tones.deep, 1.5, {
        opacity: 0.45,
      }),
    ].join("");
  };
  return [
    folded(66, "#d8cdb2", "#b3372b"),
    folded(34, "#c9c6bd", "#2f5f8f"),
    folded(2, "#e2d8bf", "#b3372b"),
  ].join("");
};

export const dry: Record<string, Drawing> = {
  "clothes-horse": clothesHorse,
  "clothes-pegs": clothesPegs,
  "peg-bag": pegBag,
  "washing-line": washingLine,
  "tea-towel": teaTowel,
  "floor-cloths": floorCloth,
};
export { box, curve };
