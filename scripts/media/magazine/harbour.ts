/** The pictures of the subjects Boats and Harbour. */
import {
  blob,
  box,
  curve,
  type Drawn,
  dice,
  disc,
  type Inks,
  line,
  mix,
  moved,
  oval,
  type Point,
  path,
  range,
  shape,
  through,
  turned,
  weathers,
  within,
} from "./kit.ts";

/** A point on a curve with one point to pull at it. */
const bent = (a: Point, b: Point, c: Point, t: number): Point => [
  (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t ** 2 * c[0],
  (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t ** 2 * c[1],
];

/** The side of a boat, plank by plank, from the rail (0) to the keel (1). The bow is on the left. */
function planked(
  {
    count,
    bow,
    stern,
    sag,
  }: {
    count: number;
    bow: [Point, Point, Point];
    stern: [Point, Point, Point];
    sag: [number, number];
  },
  colour: (plank: number) => string,
  edge: string,
  width = 4,
): string {
  const lineAt = (t: number, back = false) => {
    const [a, b] = [bent(...bow, t), bent(...stern, t)];
    const deep = sag[0] + (sag[1] - sag[0]) * t;
    const points = range(9).map((i): Point => {
      const u = i / 8;
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + Math.sin(Math.PI * u) * deep];
    });
    return back ? points.reverse() : points;
  };
  const planks = range(count).map((i) => {
    const [top, bottom] = [lineAt(i / count), lineAt((i + 1) / count, true)];
    return path(`${through(top)}L${through(bottom).slice(1)}Z`, colour(i));
  });
  const edges = range(count + 1).map((i) =>
    curve(lineAt(i / count), edge, i === 0 ? width * 2.4 : width),
  );
  return planks.join("") + edges.join("");
}

/** Somebody who stands or sits, by the hat, the coat and the legs. */
const person = (x: number, y: number, coat: string, skin: string, dark: string, size = 1) =>
  moved(
    x,
    y,
    [
      path("M-15 0C-20 -40 -16 -66 0 -68C16 -66 20 -40 15 0Z", coat),
      disc(0, -80, 12, skin),
      path("M-14 -83C-13 -99 13 -99 14 -83Z", dark),
    ].join(""),
    size,
  );

const hull: Drawn = {
  weather: weathers.noon,
  level: 452,
  aside: 18,
  waves: 26,
  thing: ({ ink, wood, bark, sand, pale, red }) =>
    [
      // The mast lies in her, and an oar.
      line(
        [
          [232, 300],
          [905, 246],
        ],
        bark,
        13,
      ),
      line(
        [
          [380, 322],
          [1010, 292],
        ],
        sand,
        9,
      ),
      oval(1020, 291, 38, 11, sand),
      // The far rail, and the thwarts inside.
      path("M150 286C330 372 880 380 1058 314L1040 350C860 420 340 410 165 320Z", bark),
      ...[380, 560, 740].map((x) => box(x, 352, 92, 14, sand, 3)),
      planked(
        {
          count: 9,
          bow: [
            [118, 266],
            [128, 500],
            [318, 622],
          ],
          stern: [
            [1082, 300],
            [1070, 470],
            [968, 604],
          ],
          sag: [96, 26],
        },
        (i) => (i === 5 || i === 6 ? pale : i % 2 ? wood : mix(wood, sand, 0.22)),
        ink,
      ),
      // The stem, the keel and the rudder.
      path(
        "M96 246C104 500 210 606 330 646L980 634L1006 604L322 616C214 566 142 470 126 250Z",
        ink,
      ),
      path(
        "M1070 292L1114 298L1100 470L1062 628L1000 636L966 604C1030 540 1058 440 1070 292Z",
        bark,
      ),
      ...range(15).flatMap((i) =>
        [0, 1, 2].map((row) =>
          disc(
            214 + i * 58,
            398 + row * 52 + Math.sin((i / 14) * Math.PI) * (28 - row * 8),
            3.2,
            ink,
          ),
        ),
      ),
      disc(162, 312, 8, red),
    ].join(""),
};

const goat = (x: number, y: number, pale: string, ink: string) =>
  moved(
    x,
    y,
    [
      box(-22, -30, 40, 20, pale, 9),
      ...[-19, -12, 8, 14].map((leg) =>
        line(
          [
            [leg, -14],
            [leg, 0],
          ],
          pale,
          5,
        ),
      ),
      path("M14 -28L26 -46L38 -40L26 -26Z", pale),
      curve(
        [
          [27, -46],
          [24, -56],
          [16, -60],
        ],
        ink,
        4,
      ),
      line(
        [
          [33, -38],
          [32, -28],
        ],
        pale,
        4,
      ),
      line(
        [
          [-22, -26],
          [-29, -32],
        ],
        pale,
        5,
      ),
    ].join(""),
  );

const ferry: Drawn = {
  weather: weathers.noon,
  level: 486,
  aside: 26,
  behind: ({ amber }) =>
    path(
      "M-900 486V462C-600 430 -300 470 0 452C160 440 260 430 420 446C560 458 700 430 860 440C1000 448 1100 436 1200 446C1500 420 1800 460 2100 440V486Z",
      amber,
    ),
  thing: ({ ink, petrol, pale, red, mist, sand, bark, yellow }) =>
    [
      // Funnel, mast and flag.
      path("M470 196H540L532 312H478Z", red),
      box(470, 196, 70, 22, ink),
      line(
        [
          [700, 132],
          [700, 236],
        ],
        ink,
        7,
      ),
      path("M704 138L768 152L704 172Z", red),
      line(
        [
          [700, 160],
          [930, 372],
        ],
        ink,
        3,
      ),
      // Wheelhouse and cabin.
      path("M612 226H772L790 308H602Z", pale),
      box(596, 214, 196, 14, ink, 4),
      ...[626, 678, 730].map((x) => box(x, 244, 40, 34, petrol, 3)),
      box(356, 306, 470, 100, pale),
      box(342, 296, 498, 14, ink, 4),
      ...range(7).map((i) =>
        i === 5 ? "" : box(384 + i * 62, 330, 38, 38, mist, 19, { stroke: ink, width: 5 }),
      ),
      box(692, 324, 42, 82, petrol, 3),
      // Those who are on board, and the goat.
      person(896, 402, petrol, sand, ink, 0.86),
      goat(948, 402, pale, ink),
      line(
        [
          [902, 372],
          [962, 372],
        ],
        ink,
        3,
      ),
      person(276, 402, red, sand, bark, 0.86),
      person(314, 402, yellow, sand, ink, 0.8),
      // The rail.
      ...range(5).map((i) =>
        line(
          [
            [222 + i * 32, 366],
            [222 + i * 32, 404],
          ],
          ink,
          4,
        ),
      ),
      line(
        [
          [218, 366],
          [352, 366],
        ],
        ink,
        5,
      ),
      ...range(6).map((i) =>
        line(
          [
            [842 + i * 32, 366],
            [842 + i * 32, 404],
          ],
          ink,
          4,
        ),
      ),
      line(
        [
          [836, 366],
          [1010, 366],
        ],
        ink,
        5,
      ),
      // The hull with its white band and its red below.
      path("M196 402H1030C1016 470 986 560 930 604H262C224 560 200 480 196 402Z", ink),
      path("M197 420H1026L1020 440H199Z", pale),
      path("M206 492H1006C992 540 964 580 930 604H262C234 572 216 532 206 492Z", red),
      // Two tyres on the side, and the anchor.
      ...[380, 560, 740].map((x) =>
        disc(x, 462, 17, "none", { stroke: mix(ink, mist, 0.45), width: 10 }),
      ),
      line(
        [
          [940, 452],
          [940, 474],
        ],
        mist,
        5,
      ),
      curve(
        [
          [926, 466],
          [940, 477],
          [954, 466],
        ],
        mist,
        5,
      ),
      // The screw and the rudder.
      path("M250 604L206 640H244L286 604Z", bark),
      oval(214, 596, 9, 34, sand),
    ].join(""),
};

/** The crane alone, with its feet at 0, 0. */
const craneOf = ({ ink, red, pale, mist }: Inks) => {
  const lattice = (a: Point, b: Point, wide: number, narrow: number, count: number) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const long = Math.hypot(dx, dy);
    const side = (t: number, sign: number): Point => {
      const w = (wide + (narrow - wide) * t) / 2;
      return [a[0] + dx * t - (dy / long) * w * sign, a[1] + dy * t + (dx / long) * w * sign];
    };
    return [
      line([side(0, 1), side(1, 1)], ink, 9),
      line([side(0, -1), side(1, -1)], ink, 9),
      line(
        range(count + 1).map((i) => side(i / count, i % 2 ? 1 : -1)),
        ink,
        5,
      ),
    ].join("");
  };
  return [
    lattice([0, 0], [0, -214], 150, 84, 7),
    line(
      [
        [-96, 0],
        [96, 0],
      ],
      ink,
      14,
    ),
    box(-74, -232, 148, 22, ink, 3),
    // The cabin turns on it, with its weight behind.
    path("M-128 -310H84V-232H-104Z", red),
    path("M20 -298H72V-262H20Z", mist),
    box(-160, -296, 48, 58, ink, 4),
    lattice([58, -250], [404, -452], 62, 18, 12),
    line(
      [
        [-60, -310],
        [-20, -402],
        [404, -452],
      ],
      ink,
      5,
    ),
    line(
      [
        [-20, -402],
        [40, -310],
      ],
      ink,
      7,
    ),
    line(
      [
        [-20, -402],
        [-140, -296],
      ],
      ink,
      5,
    ),
    disc(404, -452, 13, pale, { stroke: ink, width: 7 }),
    // It hasn't lifted anything since 1998.
    line(
      [
        [404, -446],
        [404, -246],
      ],
      ink,
      4,
    ),
    path("M404 -250V-232C404 -218 424 -214 426 -230", "none", { stroke: ink, width: 9 }),
  ].join("");
};

const quay = ({ petrol, mist }: Inks, from: number, to: number, y: number, bottom: number) =>
  [
    box(from, y, to - from, bottom - y, petrol),
    box(from - 10, y - 14, to - from + 20, 18, mix(petrol, mist, 0.4), 3),
  ].join("");

const crane: Drawn = {
  weather: weathers.noon,
  level: 592,
  aside: 0,
  waves: 16,
  behind: ({ amber, pale }) =>
    disc(884, 250, 88, pale) +
    path(
      "M-900 592V540C-600 560 -300 530 0 560C200 540 420 556 640 552C860 548 1040 536 1200 548C1500 560 1800 530 2100 552V592Z",
      amber,
    ),
  thing: (inks) =>
    [
      quay(inks, 214, 720, 540, 640),
      ...range(4).map((i) => box(270 + i * 122, 556, 14, 40, inks.ink, 3)),
      // Somebody looks up at it.
      person(646, 526, inks.pale, inks.sand, inks.ink, 0.66),
      moved(440, 526, craneOf(inks)),
    ].join(""),
  below: (inks) =>
    [
      box(214, 592, 506, 22, inks.petrol),
      `<g transform="translate(440 616) skewX(14) scale(1 -0.4)">${craneOf({ ...inks, ink: inks.sand, red: inks.yellow })}</g>`,
    ].join(""),
};

/** A house with its gable to the water, by its left corner on the ground. */
const house = (
  x: number,
  y: number,
  w: number,
  h: number,
  wall: string,
  roof: string,
  light: string,
  windows: readonly Point[],
) =>
  [
    shape(
      [
        [x, y],
        [x, y - h],
        [x + w / 2, y - h - w * 0.52],
        [x + w, y - h],
        [x + w, y],
      ],
      wall,
    ),
    line(
      [
        [x - 8, y - h + 5],
        [x + w / 2, y - h - w * 0.52],
        [x + w + 8, y - h + 5],
      ],
      roof,
      13,
    ),
    ...windows.map(([u, v]) => box(x + w * u - 10, y - h * v, 20, 28, light, 2)),
  ].join("");

const town = (inks: Inks) => {
  const { pale, red, ink, sand, yellow, petrol, amber, mist, sea } = inks;
  const three: Point[] = [
    [0.28, 0.9],
    [0.72, 0.9],
    [0.28, 0.48],
    [0.72, 0.48],
  ];
  const two: Point[] = [
    [0.5, 0.86],
    [0.5, 0.42],
  ];
  return [
    // The church, behind.
    shape(
      [
        [360, 430],
        [360, 206],
        [390, 92],
        [420, 206],
        [420, 430],
      ],
      sea,
    ),
    box(378, 222, 24, 40, ink, 12),
    line(
      [
        [390, 92],
        [390, 62],
      ],
      ink,
      5,
    ),
    house(96, 430, 92, 108, pale, ink, petrol, two),
    house(180, 430, 104, 158, sand, red, ink, three),
    house(276, 430, 84, 122, red, ink, yellow, two),
    house(352, 430, 110, 142, pale, ink, petrol, three),
    house(454, 430, 82, 104, amber, ink, pale, two),
    house(528, 430, 98, 172, mist, red, ink, three),
    house(618, 430, 86, 116, sand, ink, petrol, two),
    // The newer half is lower, and has the ice house and the crane.
    box(704, 330, 150, 100, petrol),
    path("M696 332C740 286 818 286 862 332Z", ink),
    box(764, 372, 30, 58, yellow, 2),
    moved(944, 426, craneOf(inks), 0.42),
    box(78, 420, 1050, 26, ink, 3),
  ].join("");
};

const harbour: Drawn = {
  weather: weathers.morning,
  level: 444,
  aside: 0,
  waves: 30,
  behind: ({ pale, yellow }) =>
    disc(250, 176, 58, yellow) +
    blob(
      [
        [620, 150],
        [700, 128],
        [800, 140],
        [880, 128],
        [960, 152],
        [860, 166],
        [700, 166],
      ],
      pale,
    ),
  thing: town,
  below: (inks) => `<g transform="translate(6 818) scale(1 -0.84)">${town(inks)}</g>`,
};

const mud: Drawn = {
  weather: { air: "#e9d9b6", low: "#efe2c6", water: "#7a5b43", deep: "#694c37", keeps: 0.55 },
  level: 352,
  aside: 0,
  waves: 34,
  behind: ({ amber, mist, sand }) =>
    [
      disc(300, 210, 54, amber),
      path(
        "M-900 352V306C-500 320 -200 300 0 318C180 300 300 316 470 306C680 296 860 318 1200 300C1500 290 1800 316 2100 304V352Z",
        mist,
      ),
      line(
        [
          [-900, 352],
          [2100, 352],
        ],
        sand,
        12,
      ),
    ].join(""),
  thing: () => "",
  front: ({ ink, red, pale, sea, mist, wood, bark, sand }) =>
    [
      // What is left of the water.
      path(
        "M-900 420C-600 436 -300 412 0 430C220 414 380 436 560 428C800 418 980 438 1200 424C1500 412 1800 432 2100 420V436C1800 450 1500 430 1200 446C1000 462 820 440 600 452C360 462 200 440 0 452C-300 436 -600 456 -900 438Z",
        mist,
      ),
      path(
        "M-900 430C-500 442 -300 426 0 440C240 428 380 448 560 440C800 430 980 448 1200 436C1500 424 1800 440 2100 428",
        "none",
        { stroke: pale, width: 4 },
      ),
      // A boat on her side.
      turned(
        -19,
        690,
        570,
        [
          path("M440 520C560 566 860 566 962 508L930 620C860 676 560 676 492 634Z", red),
          path("M440 520C560 566 860 566 962 508L956 528C850 586 566 586 446 540Z", pale),
          path("M470 528C590 570 840 566 940 520C840 500 580 506 470 528Z", bark),
          line(
            [
              [700, 540],
              [716, 282],
            ],
            wood,
            12,
          ),
          line(
            [
              [716, 290],
              [470, 520],
            ],
            ink,
            3,
          ),
          line(
            [
              [716, 290],
              [950, 512],
            ],
            ink,
            3,
          ),
          path("M560 660L640 706L850 700L900 650Z", ink),
        ].join(""),
      ),
      path("M470 690C620 662 900 676 1010 702C900 730 620 734 470 690Z", "#5c4230"),
      // Whose is the trolley?
      turned(
        9,
        250,
        600,
        [
          path("M166 520H330L306 616H190Z", "none", { stroke: pale, width: 8 }),
          ...[198, 230, 262, 294].map((x) =>
            line(
              [
                [x, 522],
                [x + (248 - x) * 0.16, 614],
              ],
              pale,
              4,
            ),
          ),
          ...[546, 580].map((y) =>
            line(
              [
                [172 + (y - 520) * 0.24, y],
                [324 - (y - 520) * 0.24, y],
              ],
              pale,
              4,
            ),
          ),
          line(
            [
              [330, 520],
              [368, 498],
            ],
            sea,
            11,
          ),
        ].join(""),
      ),
      path("M150 606C220 588 300 592 360 612C300 640 200 640 150 606Z", "#5c4230"),
      // A bird, and where it has been.
      moved(
        1010,
        566,
        [
          path("M-20 -26C-6 -40 20 -36 30 -22C16 -10 -8 -10 -20 -26Z", pale),
          line(
            [
              [28, -24],
              [48, -20],
            ],
            sand,
            4,
          ),
          line(
            [
              [0, -14],
              [-2, 4],
            ],
            ink,
            3,
          ),
          line(
            [
              [8, -14],
              [10, 4],
            ],
            ink,
            3,
          ),
        ].join(""),
      ),
      ...range(7).map((i) =>
        path(`M${880 + i * 17} ${592 + (i % 2) * 7}l8 -5m-8 5l9 1m-9 -1l7 6`, "none", {
          stroke: "#4d3626",
          width: 3,
        }),
      ),
    ].join(""),
};

/** The digits as they are painted on walls, 60 wide and 100 high. */
const digits: Record<string, string> = {
  "3": "M4 10H52L26 42C62 40 64 96 24 96C12 96 6 90 2 84",
  "4": "M42 98V4L2 68H60",
  "5": "M54 6H14L10 46C30 34 60 42 56 70C52 100 14 102 2 84",
  "6": "M48 6C16 18 2 48 4 72C8 104 58 102 56 70C54 44 18 42 5 64",
  "7": "M2 6H56L22 98",
};

const gauge: Drawn = {
  weather: { ...weathers.night, air: "#1b4655", low: "#1b4655" },
  level: 458,
  aside: 20,
  behind: ({ petrol, ink }) => {
    // The stones of the wall, no two alike.
    const throwing = dice("wall");
    return range(6)
      .flatMap((row) => {
        let x = -940 - throwing() * 90;
        return range(20).map((i) => {
          const w = 110 + throwing() * 90;
          const stone = box(
            x,
            row * 78 + 2,
            w - 7,
            71,
            mix(petrol, i % 3 ? "#2b7183" : ink, 0.2 + throwing() * 0.32),
            9,
          );
          x += w;
          return stone;
        });
      })
      .join("");
  },
  thing: ({ pale, ink, red, mist, bark }) =>
    [
      box(478, -10, 250, 900, pale),
      ...range(46).map((i) => {
        const y = 406 - (20 - i) * 26;
        const isTen = (i - 20) % 10 === 0;
        return box(
          478,
          y - (isTen ? 6 : 3),
          isTen ? 112 : (i - 20) % 5 === 0 ? 74 : 44,
          isTen ? 12 : 6,
          isTen ? red : ink,
        );
      }),
      moved(616, 356, path(digits["6"] ?? "", "none", { stroke: ink, width: 19 })),
      moved(616, 616, path(digits["5"] ?? "", "none", { stroke: ink, width: 19 })),
      moved(616, 96, path(digits["7"] ?? "", "none", { stroke: ink, width: 19 })),
      // An iron ring, with a rope that somebody has left.
      disc(906, 330, 40, "none", { stroke: mist, width: 13 }),
      box(888, 276, 36, 26, mist, 5),
      curve(
        [
          [884, 364],
          [860, 470],
          [900, 560],
          [850, 680],
          [880, 830],
        ],
        bark,
        14,
      ),
    ].join(""),
  waves: 30,
};

const small = (inks: Inks, side: string, band: string) => {
  const { ink, bark, sand } = inks;
  return [
    path("M-190 -92C-90 -62 90 -62 200 -98L188 -78C90 -46 -90 -46 -182 -76Z", bark),
    box(-60, -84, 26, 14, sand),
    box(60, -86, 26, 14, sand),
    planked(
      {
        count: 6,
        bow: [
          [-196, -100],
          [-186, 0],
          [-112, 70],
        ],
        stern: [
          [204, -104],
          [190, 0],
          [140, 66],
        ],
        sag: [38, 12],
      },
      (i) => (i === 0 ? band : i % 2 ? side : mix(side, sand, 0.14)),
      ink,
      3,
    ),
    path(
      "M-206 -112C-198 10 -160 66 -104 86L150 82L156 64L-104 66C-150 40 -186 -10 -190 -112Z",
      ink,
    ),
  ].join("");
};

const twoboats: Drawn = {
  weather: weathers.morning,
  level: 470,
  aside: 14,
  behind: ({ mist, sea }) =>
    [
      box(-900, 356, 3000, 114, mist),
      box(-900, 344, 3000, 16, sea),
      ...range(22).map((i) => box(-906 + i * 138, 360, 18, 110, mix(mist, sea, 0.4))),
      // The bollards, from which one looks.
      ...[-700, -240, 250, 720, 1010, 1500, 1960].map((x) =>
        path(`M${x} 344V322C${x - 8} 312 ${x + 36} 312 ${x + 28} 322V344Z`, sea),
      ),
    ].join(""),
  thing: (inks) =>
    [
      moved(340, 470, small(inks, inks.sea, inks.pale), 1.16),
      line(
        [
          [250, 372],
          [262, 330],
        ],
        inks.ink,
        4,
      ),
      turned(9, 850, 470, moved(850, 478, small(inks, inks.red, inks.yellow), 1.16)),
      line(
        [
          [1010, 330],
          [1050, 400],
        ],
        inks.ink,
        4,
      ),
      // A shine on the new paint.
      turned(
        9,
        850,
        470,
        curve(
          [
            [700, 436],
            [780, 454],
            [860, 458],
          ],
          inks.pale,
          7,
        ),
      ),
    ].join(""),
};

const sculler = ({ ink, yellow, sand, petrol, bark }: Inks) =>
  [
    // Legs, coat, arms and a cap.
    path("M706 468L716 372H760L786 468H760L738 404L730 468Z", ink),
    path("M694 380C692 300 708 258 744 254C780 256 794 300 786 380Z", yellow),
    curve(
      [
        [716, 284],
        [760, 330],
        [842, 338],
      ],
      yellow,
      25,
    ),
    curve(
      [
        [772, 284],
        [806, 306],
        [846, 324],
      ],
      mix(yellow, bark, 0.2),
      23,
    ),
    disc(748, 224, 28, sand),
    path("M718 218C718 182 780 182 780 214L800 222H720Z", petrol),
    disc(848, 332, 12, sand),
  ].join("");

const scull: Drawn = {
  weather: weathers.dusk,
  level: 496,
  aside: 12,
  behind: ({ yellow, bark }) =>
    disc(330, 330, 104, yellow) +
    path(
      "M-900 496V452C-600 470 -300 446 0 470C120 452 260 462 380 458C520 452 640 470 800 462C960 456 1080 466 1200 456C1500 440 1800 470 2100 450V496Z",
      mix(bark, "#d8674a", 0.45),
    ),
  thing: (inks) =>
    [
      moved(610, 496, small(inks, inks.pale, inks.sea), 1.24),
      sculler(inks),
      line(
        [
          [836, 322],
          [985, 610],
        ],
        inks.sand,
        13,
      ),
    ].join(""),
  below: (inks) =>
    [
      moved(610, 496, small(inks, inks.pale, inks.sea), 1.24),
      line(
        [
          [836, 322],
          [975, 590],
        ],
        inks.sand,
        13,
      ),
      // What the blade writes.
      path(
        "M972 660C1040 590 1130 600 1130 660C1130 722 1040 726 972 660C904 596 812 598 812 660C812 722 904 726 972 660Z",
        "none",
        { stroke: inks.yellow, width: 8, dash: "3 20" },
      ),
      turned(24, 976, 616, oval(976, 636, 22, 62, inks.sand)),
    ].join(""),
  waves: 14,
};

const loft: Drawn = {
  weather: weathers.fog,
  level: 578,
  aside: 14,
  behind: ({ pale }) => disc(930, 190, 70, pale),
  thing: ({ ink, bark, wood, mist, petrol, red, yellow }) =>
    [
      ...range(16).map((i) =>
        line(
          [
            [176 + i * 57, 470],
            [176 + i * 57 + (i % 5 === 2 ? 13 : 0), 760],
          ],
          i % 3 ? bark : ink,
          15,
          { flat: true },
        ),
      ),
      ...range(7).map((i) =>
        line(
          [
            [182 + i * 122, 500],
            [290 + i * 122, 566],
          ],
          bark,
          7,
        ),
      ),
      box(140, 298, 924, 174, wood),
      ...range(30).map((i) =>
        line(
          [
            [156 + i * 31, 300],
            [156 + i * 31, 470],
          ],
          bark,
          3,
        ),
      ),
      path("M104 304L180 172H1026L1100 304Z", petrol),
      ...range(5).map((i) =>
        line(
          [
            [118 + (4 - i) * 15, 278 - (4 - i) * 26],
            [1086 - (4 - i) * 15, 278 - (4 - i) * 26],
          ],
          ink,
          3,
        ),
      ),
      // Its light comes from the north, through eleven windows.
      ...range(9).map((i) =>
        box(186 + i * 94, 336, 52, 62, i === 6 ? yellow : mist, 2, { stroke: ink, width: 6 }),
      ),
      ...range(9).map((i) =>
        line(
          [
            [212 + i * 94, 336],
            [212 + i * 94, 398],
          ],
          ink,
          4,
        ),
      ),
      box(128, 464, 948, 18, ink, 3),
      // The hoist, and a board that says that it's for sale.
      line(
        [
          [1064, 250],
          [1140, 250],
        ],
        ink,
        10,
      ),
      line(
        [
          [1128, 252],
          [1128, 372],
        ],
        ink,
        4,
      ),
      turned(-5, 640, 440, box(566, 414, 132, 42, red, 4)),
    ].join(""),
};

const stormy: Drawn = {
  weather: weathers.rain,
  level: 432,
  aside: 0,
  waves: 12,
  behind: ({ mist, pale }) =>
    [
      ...range(80).map((i) => {
        const [x, y] = [-900 + ((i * 1117) % 3000), (i * 71) % 400];
        return line(
          [
            [x, y],
            [x - 16, y + 46],
          ],
          mist,
          4,
        );
      }),
      path(
        "M-900 432V404C-600 384 -200 410 0 400C300 384 700 404 1200 394C1500 388 1800 410 2100 398V432Z",
        mix("#7fa9b0", pale, 0.45),
      ),
    ].join(""),
  thing: ({ pale, red, ink, petrol, mist, yellow, green }) =>
    [
      path(
        "M-900 720C-600 740 -300 730 0 690C240 640 900 640 1200 700C1500 740 1800 720 2100 730V800H-900Z",
        green,
      ),
      box(382, 330, 436, 350, pale),
      shape(
        [
          [350, 344],
          [600, 142],
          [850, 344],
        ],
        red,
      ),
      line(
        [
          [350, 344],
          [600, 142],
          [850, 344],
        ],
        ink,
        14,
      ),
      box(708, 170, 50, 100, red),
      box(700, 160, 66, 16, ink, 3),
      ...[430, 556, 682].map((x) =>
        [
          box(x, 384, 88, 104, petrol, 3, { stroke: ink, width: 9 }),
          line(
            [
              [x + 44, 386],
              [x + 44, 486],
            ],
            mist,
            7,
          ),
          line(
            [
              [x + 2, 436],
              [x + 86, 436],
            ],
            mist,
            7,
          ),
        ].join(""),
      ),
      disc(600, 266, 26, petrol, { stroke: ink, width: 8 }),
      box(558, 548, 84, 132, yellow, 3, { stroke: ink, width: 9 }),
      disc(626, 618, 6, ink),
      // For sale again.
      line(
        [
          [266, 700],
          [266, 556],
        ],
        ink,
        10,
      ),
      box(206, 540, 120, 66, red, 4),
      line(
        [
          [226, 562],
          [306, 562],
        ],
        pale,
        7,
      ),
      line(
        [
          [226, 582],
          [282, 582],
        ],
        pale,
        7,
      ),
      // The wall to the sea, which was no help.
      ...range(18).map((i) => box(858 + i * 70, 640, 62, 34, mist, 6)),
      ...range(19).map((i) => box(824 + i * 70, 678, 62, 34, mist, 6)),
    ].join(""),
};

const stairs: Drawn = {
  weather: { ...weathers.night, air: "#123a49", low: "#123a49" },
  level: 602,
  aside: 14,
  waves: 18,
  behind: ({ yellow, sand }) =>
    [
      // The lamp at the top, and what it reaches.
      shape(
        [
          [958, 92],
          [600, 602],
          [1360, 602],
          [1002, 92],
        ],
        mix("#123a49", sand, 0.16),
      ),
      line(
        [
          [980, 0],
          [980, 60],
        ],
        sand,
        5,
      ),
      path("M940 92C944 50 1016 50 1020 92Z", yellow),
      disc(980, 100, 20, "#fff3c4"),
    ].join(""),
  thing: ({ wood, bark, pale, mist, red, ink, sand, yellow, petrol }) => {
    const step = (i: number): Point => [150 + i * 112, 740 - i * 66];
    return [
      ...range(9).map((i) => {
        const [x, y] = step(i);
        return (
          box(x, y, 2100 - x, 70, i % 2 ? wood : mix(wood, bark, 0.35)) +
          box(x - 12, y - 8, 2112 - x, 16, sand, 3)
        );
      }),
      // Paper by the ream, as the eleven left it for a moment.
      ...[1, 2, 3, 4, 5, 7].map((i) => {
        const [x, y] = step(i);
        const high = [0, 3, 5, 2, 4, 3, 0, 5][i] ?? 3;
        return range(high)
          .map(
            (k) =>
              box(x + 10 + ((k * 7) % 9), y - 28 - k * 21, 82, 19, k % 3 === 2 ? mist : pale, 2) +
              box(x + 40 + ((k * 7) % 9), y - 28 - k * 21, 10, 19, k % 2 ? red : petrol),
          )
          .join("");
      }),
      person(884, 268, yellow, sand, ink, 1.12),
      box(842, 208, 84, 19, pale, 2),
      box(845, 188, 80, 19, mist, 2),
    ].join("");
  },
};

const barn: Drawn = {
  weather: { air: "#cfdcd3", low: "#c5d5c9", water: "#c9962f", deep: "#b07f22", keeps: 0.5 },
  level: 588,
  aside: 0,
  waves: 0,
  behind: ({ green, moss }) =>
    path(
      "M-900 588V440C-600 400 -300 480 0 470C140 420 260 450 380 440C700 420 900 470 1200 430C1500 390 1800 450 2100 420V588Z",
      green,
    ) +
    path(
      "M-900 588V530C-500 550 -200 520 0 540C200 520 260 540 420 536C800 530 1000 550 1200 530C1500 510 1800 540 2100 524V588Z",
      moss,
    ),
  thing: () => "",
  front: (inks) => {
    const { red, ink, bark, wood, pale } = inks;
    const throwing = dice("straw");
    const straw = (y: number, count: number, from: number, to: number) =>
      range(count).map(() => {
        const [x, a] = [from + throwing() * (to - from), -0.5 + throwing()];
        const top = y + throwing() * 50;
        return line(
          [
            [x, top],
            [x + 60 * Math.cos(a), top + 60 * Math.sin(a)],
          ],
          throwing() > 0.5 ? "#e6bd5a" : "#d3a23a",
          4,
        );
      });
    return [
      shape(
        [
          [210, 640],
          [210, 330],
          [330, 176],
          [600, 92],
          [870, 176],
          [990, 330],
          [990, 640],
        ],
        mix(red, bark, 0.35),
      ),
      ...range(13).map((i) =>
        line(
          [
            [240 + i * 60, 640],
            [240 + i * 60, 330 - (i < 7 ? i : 12 - i) * 28],
          ],
          bark,
          3,
        ),
      ),
      line(
        [
          [186, 348],
          [320, 172],
          [600, 84],
          [880, 172],
          [1014, 348],
        ],
        ink,
        18,
      ),
      // The dark inside, and the boat, which is the lighter part of it.
      box(346, 300, 508, 340, "#0a1f27"),
      within(
        '<path d="M346 300H854V640H346Z"/>',
        [
          moved(
            600,
            540,
            `<g opacity="0.62">${small(inks, mix(wood, ink, 0.25), mix(pale, ink, 0.3))}</g>`,
            1.12,
          ),
          ...[430, 600, 770].map((x) =>
            line(
              [
                [x, 300],
                [x, 640],
              ],
              "#17323b",
              14,
            ),
          ),
        ].join(""),
      ),
      // The doors stand open.
      shape(
        [
          [346, 300],
          [246, 330],
          [246, 660],
          [346, 640],
        ],
        red,
      ),
      shape(
        [
          [854, 300],
          [954, 330],
          [954, 660],
          [854, 640],
        ],
        red,
      ),
      line(
        [
          [346, 300],
          [246, 660],
        ],
        ink,
        6,
      ),
      line(
        [
          [854, 300],
          [954, 660],
        ],
        ink,
        6,
      ),
      path("M330 640C420 566 520 604 610 584C720 562 800 590 870 640Z", "#c9962f"),
      ...straw(590, 60, 360, 800),
      path("M-900 640H2100V800H-900Z", "#7c8a55"),
      path("M330 640H870L960 800H240Z", "#c9962f"),
      ...straw(650, 70, 300, 850),
      ...range(6).map((i) =>
        line(
          [
            [330 - i * 6, 660 + i * 24],
            [300 - i * 10, 664 + i * 24],
          ],
          "#d3a23a",
          4,
        ),
      ),
    ].join("");
  },
};

/** Twelve planks bent round the side of a boat, two of them new. */
const planks: Drawn = {
  weather: weathers.sun,
  level: 424,
  aside: 20,
  waves: 12,
  thing: ({ wood, bark, sand, pale, ink, sea, amber }) => {
    const bow = (u: number, i: number) =>
      150 + i * 66 + Math.sin(Math.PI * (u * 0.9 + 0.05)) * (150 - i * 9) - 74 - u * 40;
    const curveAt = (i: number): Point[] =>
      range(7).map((k): Point => {
        const u = k / 6;
        return [-960 + u * 3120, bow(u, i)];
      });
    return range(8)
      .map((i) => {
        const [top, bottom] = [curveAt(i), curveAt(i + 1).reverse()];
        const isNew = i === 3 || i === 4;
        const grain = range(2).map((g) =>
          curve(
            curveAt(i).map(
              ([x, y], k): Point => [x, y + 20 + g * 20 + Math.sin(k * 1.7 + g + i) * 4],
            ),
            isNew ? sand : i % 2 ? bark : sea,
            2.5,
          ),
        );
        return [
          path(
            `${through(top)}L${through(bottom).slice(1)}Z`,
            isNew ? pale : i % 2 ? wood : mix(wood, sea, 0.5),
          ),
          ...grain,
          curve(curveAt(i), ink, 7),
          // The nails: dots on a line that isn't there.
          ...(
            [
              [ink, 15],
              [isNew ? amber : bark, 10],
            ] as const
          ).map(([colour, size]) =>
            curve(
              curveAt(i).map(([x, y]): Point => [x + 40, y + 14]),
              colour,
              size,
              { dash: "0 156" },
            ),
          ),
        ].join("");
      })
      .join("");
  },
};

const mallet: Drawn = {
  weather: weathers.lamp,
  level: 470,
  aside: 12,
  waves: 0,
  thing: () => "",
  front: ({ wood, bark, sand, ink, pale, amber, mist, petrol, red }) =>
    [
      // Two planks, and the gap between them, half full of cotton.
      box(-900, 470, 3000, 130, wood),
      box(-900, 640, 3000, 170, mix(wood, bark, 0.3)),
      ...range(4).map((i) =>
        curve(
          [
            [-900, 504 + i * 25],
            [-400, 494 + i * 28],
            [0, 500 + i * 26],
            [380, 492 + i * 28],
            [800, 510 + i * 24],
            [1200, 498 + i * 27],
            [1700, 506 + i * 24],
            [2100, 498 + i * 26],
          ],
          bark,
          3,
        ),
      ),
      ...range(4).map((i) =>
        curve(
          [
            [-900, 676 + i * 30],
            [-450, 664 + i * 32],
            [0, 672 + i * 30],
            [420, 664 + i * 32],
            [760, 682 + i * 27],
            [1200, 668 + i * 30],
            [1650, 680 + i * 28],
            [2100, 670 + i * 30],
          ],
          bark,
          3,
        ),
      ),
      box(-900, 598, 3000, 44, ink),
      path(
        `M-924 620${range(37)
          .map((i) => `q21 ${i % 2 ? 22 : -22} 42 0`)
          .join("")}`,
        "none",
        { stroke: pale, width: 22 },
      ),
      curve(
        [
          [630, 620],
          [700, 650],
          [760, 720],
          [860, 730],
          [930, 690],
        ],
        pale,
        15,
      ),
      // The iron, on the seam.
      path("M596 612L672 612L652 420H616Z", mist, { stroke: ink, width: 6 }),
      path("M608 420H660V396H608Z", ink),
      line(
        [
          [634, 440],
          [634, 590],
        ],
        petrol,
        5,
      ),
      // The mallet, with the slot that makes it ring.
      turned(
        -24,
        560,
        250,
        [
          box(344, 214, 520, 34, sand, 15, { stroke: ink, width: 5 }),
          box(560, 98, 104, 270, wood, 16, { stroke: ink, width: 7 }),
          box(558, 118, 108, 30, ink, 4),
          box(558, 316, 108, 30, ink, 4),
          box(600, 166, 24, 44, ink, 11),
          box(600, 254, 24, 44, ink, 11),
          line(
            [
              [578, 160],
              [578, 306],
            ],
            amber,
            5,
          ),
        ].join(""),
      ),
      ...[-34, 0, 34].map((a) =>
        turned(
          a,
          634,
          372,
          line(
            [
              [634, 352],
              [634, 322],
            ],
            red,
            8,
          ),
        ),
      ),
    ].join(""),
};

export const boatsAndHarbour: Record<string, Drawn> = {
  hull,
  ferry,
  crane,
  harbour,
  mud,
  gauge,
  twoboats,
  scull,
  loft,
  house: stormy,
  stairs,
  barn,
  planks,
  mallet,
};
