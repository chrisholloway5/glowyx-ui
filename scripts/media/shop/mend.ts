import {
  at,
  box,
  dice,
  handle,
  inside,
  line,
  mix,
  moved,
  oval,
  paint,
  painted,
  round,
  shape,
  soft,
  tuft,
} from "./kit.ts";
import { beech, type Drawing, solid } from "./sweep.ts";

const steel = paint("#b4bcc0", 1.15);
const brass = paint("#c9a24a");
const cream = paint("#f2ede1");
const blue = paint("#33507a");

const juteTwine: Drawing = (color) => {
  const cord = paint(color, 1.15);
  const ball = "M50 12C78 12 96 32 96 64C96 96 78 116 50 116C22 116 4 96 4 64C4 32 22 12 50 12Z";
  const chance = dice(127);
  const wind = (tone: string, count: number, lean: number) =>
    line(
      Array.from({ length: count }, (_, index) => {
        const y = mix(-10, 126, (index + chance() * 0.6) / count);
        return `M-4 ${y + lean}Q50 ${y - lean * 0.6 + 16} 104 ${y - lean}`;
      }).join(""),
      tone,
      2.6,
    );
  return [
    shape(ball, cord.shade),
    inside(
      ball,
      [
        wind(cord.base, 15, 26),
        wind(cord.light, 11, -20),
        oval(38, 46, 30, 20, cord.base, { opacity: 0.6 }),
        line(
          Array.from(
            { length: 7 },
            (_, index) =>
              `M${14 + index * 8} ${28 + index * 2}Q${40 + index * 4} ${52 + index * 3} ${26 + index * 9} ${84 + index * 2}`,
          ).join(""),
          cord.bright,
          2.4,
        ),
        shape("M96 20L110 20L110 120L20 120C66 112 92 80 96 20Z", cord.deep, { opacity: 0.35 }),
      ].join(""),
    ),
    line("M52 13C54 2 66 0 70 6C74 13 62 18 56 14", cord.base, 3),
    line("M84 100C92 112 96 117 82 118L60 118", cord.base, 3),
  ].join("");
};

const darningMushroom: Drawing = () => {
  const wood = paint("#a96f42");
  const cap = round(
    35,
    soft([
      [4, 8],
      [10, 21],
      [22, 31],
      [34, 34],
      [42, 31],
      [46, 12],
    ]),
  );
  return [
    handle(
      35,
      soft([
        [42, 8],
        [52, 6],
        [70, 7],
        [92, 9],
        [108, 10],
        [116, 7],
        [119, 3],
      ]),
      wood,
      131,
      3,
    ),
    painted(cap, wood),
    line("M10 28Q34 34 60 26M16 18Q34 23 52 16", wood.deep, 1.1, { opacity: 0.4 }),
  ].join("");
};

const needleTin: Drawing = () => {
  const tin = paint("#8f3f33");
  const body = round(
    45,
    [
      [14, 41],
      [54, 41],
    ],
    0.13,
  );
  const lid = round(
    45,
    [
      [12, 43],
      [26, 43],
    ],
    0.13,
  );
  return [
    painted(body, tin),
    painted(lid, tin),
    line(`M${at(lid.on(-1, 26))}Q45 37 ${at(lid.on(1, 26))}`, tin.deep, 1.6),
    oval(45, 12, 43, 6, tin.light),
    `<ellipse cx="45" cy="12" rx="38" ry="4.6" fill="none" stroke="${brass.light}" stroke-width="1.2"/>`,
    box(24, 34, 42, 18, cream.base, { rx: 2 }),
    line("M30 43L58 43", blue.base, 1.6),
    oval(56.4, 43, 2.6, 1.1, cream.base),
    line("M54 43C50 36 42 37 38 40S32 48 36 48", paint("#b3372b").base, 1.2),
  ].join("");
};

const beeswaxPolish: Drawing = () => {
  const tin = paint("#d9a02f");
  const body = round(
    55,
    [
      [12, 51],
      [42, 51],
    ],
    0.12,
  );
  const lid = round(
    55,
    [
      [11, 53],
      [24, 53],
    ],
    0.12,
  );
  // Six cells of a comb.
  const cell = (x: number, y: number) => `M${x} ${y - 4}l3.6 2l0 4.2l-3.6 2l-3.6 -2l0 -4.2Z`;
  return [
    painted(body, tin),
    painted(lid, paint(tin.shade)),
    oval(55, 11, 53, 6.4, tin.light),
    `<ellipse cx="55" cy="11" rx="46" ry="4.8" fill="none" stroke="${tin.shade}" stroke-width="1.4"/>`,
    line(
      `${cell(47.6, 34)}${cell(55, 34)}${cell(62.4, 34)}${cell(51.3, 40)}${cell(58.7, 40)}`,
      cream.bright,
      1.4,
    ),
    line("M20 36L36 38M74 38L90 36", cream.bright, 2),
    solid("M103 18L109 16L109 28L103 30Z", steel, 1),
  ].join("");
};

const householdScissors: Drawing = () => {
  const black = paint("#33302f", 1.2);
  return [
    shape("M37 92L56 104L47 216C46 220 43 219 42 215Z", steel.shade),
    shape("M53 92L34 104L43 216C44 220 47 219 48 215Z", steel.base),
    shape("M34 104L40 100L45 210L43 216Z", steel.bright),
    line("M37 98C26 84 8 74 8 40C8 16 40 12 42 38C43 58 46 78 52 96", black.base, 10),
    line("M53 98C64 84 82 74 82 40C82 16 50 12 48 38C47 58 44 78 38 96", black.base, 10),
    line("M10 52C5 24 24 12 34 24M79 58C82 48 84 38 80 28", black.bright, 2.4),
    oval(45, 104, 6, 6, brass.base),
    line("M42 107L48 101", brass.deep, 1.6),
  ].join("");
};

const shoeBox: Drawing = () => {
  const wood = paint(beech);
  const dark = paint("#7a4632");
  const hair = paint("#463a36", 1.1);
  return [
    // Two brushes and a tin look out of it.
    moved(
      74,
      70,
      `${tuft({
        root: [
          [-44, 0],
          [44, 0],
        ],
        tip: [
          [-46, -26],
          [46, -26],
        ],
        tones: hair,
        hairs: 60,
        width: 2.2,
        seed: 137,
        ragged: 3,
      })}${solid("M-50 -2L50 -2L50 60L-50 60Z", dark, 3)}`,
      -7,
    ),
    moved(
      252,
      66,
      `${tuft({
        root: [
          [-36, 0],
          [36, 0],
        ],
        tip: [
          [-38, -24],
          [38, -24],
        ],
        tones: paint("#e6d8bd", 1.2),
        hairs: 50,
        width: 2.2,
        seed: 139,
        ragged: 3,
      })}${solid("M-42 -2L42 -2L42 60L-42 60Z", dark, 3)}`,
      9,
    ),
    // The rest for the shoe stands across it.
    solid("M136 46L184 46L184 110L136 110Z", paint(wood.shade), 4),
    solid(
      "M104 26C104 10 118 5 160 5C202 5 216 10 216 26C216 40 206 46 190 46L130 46C114 46 104 40 104 26Z",
      wood,
      5,
    ),
    solid("M10 96L310 96L310 246L10 246Z", wood, 6),
    solid("M4 84L316 84L316 104L4 104Z", paint(wood.light, 0.9), 4),
    line("M26 132L150 126M170 158L296 152M30 200L190 194M210 224L290 220", wood.deep, 1.8, {
      opacity: 0.4,
    }),
    box(118, 142, 84, 42, cream.base, { rx: 3 }),
    // A boot.
    shape("M142 148L158 148L159 163C164 167 176 166 178 174L178 178L142 178Z", blue.base),
    line("M142 178L178 178", blue.deep, 2.4),
    ...[22, 298].flatMap((x) => [116, 226].map((y) => oval(x, y, 4, 4, brass.shade))),
  ].join("");
};

const weeklyRound: Drawing = () => {
  const cover = paint("#2f5f55");
  const paper = paint("#f2ede1");
  const day = (index: number) => {
    const y = 106 + index * 12;
    return `${box(34, y, 5.4, 5.4, index < 3 ? paint("#e0a92e").base : "none", { stroke: paper.base, "stroke-width": 1.4 })}${line(`M46 ${y + 3}L${[104, 92, 110, 88, 100, 96, 84][index]} ${y + 3}`, paper.base, 2.2)}`;
  };
  return [
    solid("M10 6L136 4L138 194L12 197Z", paper, 2),
    line("M134 8L136 192M131 8L133 193", paper.shade, 1.2),
    solid("M6 5C6 3 7 2 9 2L128 2L130 196L9 198C7 198 6 197 6 195Z", cover, 2.4),
    shape("M6 5C6 3 7 2 9 2L18 2L18 198L9 198C7 198 6 197 6 195Z", cover.deep, { opacity: 0.6 }),
    // A pail and a broom.
    line("M46 46L51 82L83 82L88 46ZM50 46C50 22 84 22 84 46", paper.base, 3.4, {
      "stroke-linejoin": "round",
    }),
    line("M112 24L112 64", paint("#e0a92e").base, 3.4),
    shape("M106 62L118 62L122 82L102 82Z", paint("#e0a92e").base),
    ...Array.from({ length: 7 }, (_, index) => day(index)),
  ].join("");
};

export const mend: Record<string, Drawing> = {
  "jute-twine": juteTwine,
  "darning-mushroom": darningMushroom,
  "needle-tin": needleTin,
  "beeswax-polish": beeswaxPolish,
  "household-scissors": householdScissors,
  "shoe-box": shoeBox,
  "weekly-round": weeklyRound,
};
