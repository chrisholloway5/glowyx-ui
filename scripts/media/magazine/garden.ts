/** The pictures of the subjects Kitchen and Garden, and the tools that stand for those who write. */
import {
  blob,
  box,
  curve,
  type Drawn,
  dice,
  disc,
  line,
  mix,
  moved,
  oval,
  type Point,
  path,
  range,
  shape,
  turned,
  weathers,
  within,
} from "./kit.ts";

const loafForm: Point[] = [
  [262, 470],
  [282, 350],
  [392, 262],
  [600, 226],
  [812, 262],
  [918, 350],
  [938, 470],
  [900, 580],
  [760, 634],
  [600, 644],
  [440, 634],
  [300, 580],
];
const loaf: Drawn = {
  weather: weathers.night,
  level: 452,
  aside: 0,
  waves: 0,
  behind: ({ yellow, pale }) =>
    [
      // Three in the morning.
      path("M958 128A66 66 0 1 0 1010 232A84 84 0 0 1 958 128Z", yellow),
      ...(
        [
          [230, 150, 5],
          [330, 90, 4],
          [480, 130, 4],
          [760, 90, 5],
          [1120, 110, 4],
          [170, 270, 4],
          [-140, 120, 5],
          [-380, 210, 4],
          [-600, 90, 5],
          [-760, 260, 4],
          [1330, 90, 5],
          [1540, 220, 4],
          [1760, 120, 5],
          [1960, 250, 4],
        ] as const
      ).map(([x, y, r]) => disc(x, y, r, pale)),
    ].join(""),
  thing: ({ wood, bark, sand, ink, pale }) =>
    [
      blob(loafForm, wood, { stroke: ink, width: 8 }),
      ...range(4).map((i) =>
        path(
          `M${372 + i * 128} 300C${402 + i * 128} 340 ${400 + i * 128} 400 ${380 + i * 128} 446C${420 + i * 128} 430 ${452 + i * 128} 340 ${420 + i * 128} 282Z`,
          sand,
          { stroke: bark, width: 5 },
        ),
      ),
      curve(
        [
          [320, 380],
          [380, 306],
          [520, 262],
        ],
        mix(wood, pale, 0.4),
        9,
      ),
    ].join(""),
  below: () => "",
  front: ({ wood, sand, bark, ink, pale }) => {
    const throwing = dice("crumb");
    return [
      within(
        `<path d="M200 452H1000V700H200Z"/>`,
        [
          blob(loafForm, bark, { stroke: ink, width: 8 }),
          blob(
            loafForm.map(([x, y]): Point => [600 + (x - 600) * 0.94, 436 + (y - 436) * 0.9]),
            sand,
          ),
          ...range(64).map(() => {
            const [x, y] = [300 + throwing() * 600, 462 + throwing() * 150];
            const size = 4 + throwing() ** 2 * 17;
            return oval(x, y, size * 1.4, size, mix(sand, wood, 0.4 + throwing() * 0.3));
          }),
        ].join(""),
      ),
      line(
        [
          [256, 452],
          [944, 452],
        ],
        pale,
        6,
      ),
      // The board that it lies on.
      box(170, 648, 860, 40, wood, 6, { stroke: ink, width: 7 }),
      line(
        [
          [200, 668],
          [860, 668],
        ],
        bark,
        5,
      ),
    ].join("");
  },
};

const mackerel: Drawn = {
  weather: weathers.fog,
  level: 408,
  aside: 0,
  waves: 24,
  thing: () => "",
  front: ({ sea, petrol, ink, pale, mist, yellow }) => {
    const back =
      "M176 416C300 300 520 268 720 306C840 330 930 372 990 402L1096 300C1086 380 1084 440 1100 530L990 432C920 470 830 516 700 536C500 562 300 530 176 416Z";
    return [
      path("M560 282L610 214L664 288Z", petrol, { stroke: ink, width: 6 }),
      path("M560 538L590 600L640 540Z", mist, { stroke: ink, width: 6 }),
      path(back, sea),
      within(
        `<path d="${back}"/>`,
        [
          path("M150 408H1110V600H150Z", pale),
          path("M150 408H1110V452H150Z", mist),
          // The stripes, which end where the sea begins.
          ...range(17).map((i) =>
            curve(
              [
                [356 + i * 38, 250],
                [370 + i * 38, 306],
                [350 + i * 38, 348],
                [366 + i * 38, 398],
              ],
              ink,
              13,
            ),
          ),
          line(
            [
              [300, 470],
              [900, 470],
            ],
            mix(pale, sea, 0.35),
            4,
          ),
          line(
            [
              [360, 496],
              [820, 496],
            ],
            mix(pale, sea, 0.35),
            4,
          ),
        ].join(""),
      ),
      path(back, "none", { stroke: ink, width: 8 }),
      path("M334 316C366 370 366 452 330 514", "none", { stroke: ink, width: 7 }),
      disc(252, 390, 21, yellow, { stroke: ink, width: 6 }),
      disc(252, 390, 8, ink),
      line(
        [
          [186, 420],
          [236, 436],
        ],
        ink,
        6,
      ),
      path("M380 430L470 440L396 476Z", mist, { stroke: ink, width: 5 }),
      ...range(5).map((i) =>
        shape(
          [
            [884 + i * 22, 344 + i * 10],
            [896 + i * 22, 326 + i * 11],
            [902 + i * 22, 352 + i * 10],
          ],
          petrol,
        ),
      ),
      // Smoke, salt and a lemon.
      ...range(3).map((i) =>
        curve(
          [
            [820 + i * 60, 226],
            [806 + i * 60, 180],
            [838 + i * 60, 136],
            [820 + i * 60, 86],
          ],
          mix("#dfe7e3", sea, 0.32),
          9,
        ),
      ),
      ...range(22).map((i) => box(230 + ((i * 131) % 700), 640 + ((i * 53) % 90), 8, 8, pale)),
      disc(1010, 660, 48, yellow, { stroke: ink, width: 6 }),
      disc(1010, 660, 36, "#fbe58e"),
      ...range(4).map((i) =>
        turned(
          i * 45,
          1010,
          660,
          line(
            [
              [976, 660],
              [1044, 660],
            ],
            yellow,
            5,
          ),
        ),
      ),
    ].join("");
  },
};

const pudding: Drawn = {
  weather: weathers.dusk,
  level: 446,
  aside: 14,
  waves: 0,
  behind: ({ pale }) =>
    range(5)
      .map((i) =>
        curve(
          [
            [400 + i * 100, 210],
            [380 + i * 100, 160],
            [420 + i * 100, 104],
            [396 + i * 100, 40],
          ],
          mix("#d8674a", pale, 0.42),
          11,
        ),
      )
      .join(""),
  thing: ({ bark, ink, pale, sand, wood, red }) =>
    [
      disc(600, 456, 196, mix(bark, ink, 0.25), { stroke: ink, width: 8 }),
      ...range(26).map((i) => {
        const [a, r] = [i * 2.4, 40 + ((i * 53) % 130)];
        return oval(600 + Math.cos(a) * r, 456 + Math.sin(a) * r, 11, 8, i % 3 ? "#38201a" : wood);
      }),
      // The cloth, and the string that holds it.
      path(
        "M416 390C430 300 520 254 600 254C680 254 770 300 784 390C740 404 720 380 690 398C660 414 640 384 600 400C560 416 540 384 508 398C480 410 450 384 416 390Z",
        pale,
        { stroke: ink, width: 6 },
      ),
      line(
        [
          [570, 250],
          [630, 250],
        ],
        red,
        15,
      ),
      path("M574 244C520 200 560 170 598 238C640 170 680 204 626 244Z", pale, {
        stroke: ink,
        width: 6,
      }),
      curve(
        [
          [500, 300],
          [540, 280],
          [570, 276],
        ],
        sand,
        6,
      ),
    ].join(""),
  front: ({ mist, ink, petrol, pale, yellow }) =>
    [
      // The basin, open to the eye.
      path(
        "M250 330H296C300 560 350 690 460 716H740C850 690 900 560 904 330H950C946 620 880 740 760 764H440C320 740 254 620 250 330Z",
        mist,
        { stroke: ink, width: 8 },
      ),
      line(
        [
          [230, 330],
          [310, 330],
        ],
        ink,
        16,
      ),
      line(
        [
          [890, 330],
          [970, 330],
        ],
        ink,
        16,
      ),
      ...(
        [
          [340, 600, 11],
          [380, 520, 7],
          [830, 560, 10],
          [812, 650, 7],
          [420, 660, 8],
          [780, 500, 6],
        ] as const
      ).map(([x, y, r]) => disc(x, y, r, "none", { stroke: mix(petrol, pale, 0.4), width: 4 })),
      ...range(9).map((i) =>
        path(
          `M${360 + i * 60} 800C${344 + i * 60} 786 ${372 + i * 60} 776 ${366 + i * 60} 768C${392 + i * 60} 780 ${388 + i * 60} 792 ${380 + i * 60} 800Z`,
          yellow,
        ),
      ),
    ].join(""),
};

const thrift: Drawn = {
  weather: weathers.earth,
  level: 330,
  aside: 0,
  waves: 0,
  behind: ({ mist, sea, pale }) =>
    [
      box(-900, 262, 3000, 70, mist),
      ...range(12).map((i) =>
        path(`M${-880 + i * 260} ${284 + (i % 3) * 12}q30 -10 60 0t60 0`, "none", {
          stroke: sea,
          width: 4,
        }),
      ),
      ...(
        [
          [150, 90],
          [260, 130],
          [860, 70],
          [980, 120],
          [-300, 100],
          [-560, 140],
          [1420, 90],
          [1720, 130],
        ] as const
      ).map(([x, y], i) =>
        line(
          [
            [x, y],
            [x + 110 + (i % 2) * 40, y],
          ],
          pale,
          8,
        ),
      ),
    ].join(""),
  thing: () => "",
  front: ({ moss, green, red, sand, pale, ink }) => {
    const pink = mix(red, pale, 0.42);
    const tuft = (x: number, size: number, seed: string) => {
      const throwing = dice(seed);
      const leaves = range(17).map((i) => {
        const [from, long] = [x + (i - 8) * 8 * size, (70 + throwing() * 40) * size];
        return path(
          `M${from} 334Q${from + 14 * size} ${334 - long * 0.6} ${from + (30 + throwing() * 34) * size} ${334 - long}`,
          "none",
          { stroke: i % 2 ? moss : green, width: 8 },
        );
      });
      const flowers = range(5).map((i) => {
        const [from, to] = [x + (i - 2) * 22 * size, 334 - (136 + ((i * 37) % 52)) * size];
        const end = from + (84 + i * 9) * size;
        return (
          path(`M${from} 330Q${from + 20 * size} ${to + 40} ${end} ${to}`, "none", {
            stroke: moss,
            width: 5,
          }) +
          turned(
            28,
            end,
            to,
            oval(end, to, 23 * size, 16 * size, pink, { stroke: ink, width: 4 }) +
              oval(end, to - 6 * size, 12 * size, 5 * size, pale),
          )
        );
      });
      const roots = range(9).map((i) => {
        const [from, down] = [
          x + (i - 4) * 13 * size,
          (210 + throwing() * 170) * Math.min(size, 1.06),
        ];
        const side = (i - 4) * 24 * size + (throwing() - 0.5) * 40;
        return curve(
          [
            [from, 336],
            [from + side * 0.3, 336 + down * 0.3],
            [from + side * 0.55 + 12, 336 + down * 0.62],
            [from + side, 336 + down],
          ],
          i % 3 ? sand : pale,
          9 - Math.abs(i - 4) * 1.2,
        );
      });
      return roots.join("") + leaves.join("") + flowers.join("");
    };
    return [
      ...(
        [
          [210, 520, 44, 24],
          [470, 690, 60, 32],
          [760, 610, 40, 24],
          [1030, 720, 54, 30],
          [900, 430, 36, 20],
          [60, 700, 50, 26],
          [-340, 480, 50, 28],
          [-640, 640, 60, 32],
          [1420, 540, 56, 30],
          [1760, 680, 50, 28],
        ] as const
      ).map(([x, y, a, b], i) => oval(x, y, a, b, i % 2 ? "#6d5340" : "#836850")),
      tuft(330, 0.86, "a"),
      tuft(620, 1.16, "b"),
      tuft(890, 0.8, "c"),
    ].join("");
  },
};

const allotment: Drawn = {
  weather: weathers.meadow,
  level: 440,
  aside: 0,
  waves: 0,
  behind: ({ sea, mist, red, ink, pale, amber }) =>
    [
      // The gasworks, or what is left of it.
      box(-900, 372, 3000, 70, mix("#c9d9a9", sea, 0.25)),
      ...range(9).map((i) =>
        line(
          [
            [200 + i * 44, 130],
            [200 + i * 44, 400],
          ],
          sea,
          7,
        ),
      ),
      ...range(3).map((i) =>
        line(
          [
            [196, 134 + i * 92],
            [556, 134 + i * 92],
          ],
          sea,
          9,
        ),
      ),
      path("M210 400V262C260 236 490 236 540 262V400Z", mix(sea, mist, 0.35)),
      // Everybody's shed breaks the rule in the same way: it has a window to the south.
      box(830, 268, 190, 170, amber, 0, { stroke: ink, width: 7 }),
      shape(
        [
          [804, 274],
          [860, 196],
          [1046, 226],
          [1040, 274],
        ],
        red,
        { stroke: ink, width: 7 },
      ),
      box(860, 316, 60, 50, pale, 0, { stroke: ink, width: 6 }),
      box(950, 312, 48, 126, ink, 2),
      disc(960, 380, 4, pale),
    ].join(""),
  thing: () => "",
  front: ({ green, moss, pale, sand, ink, mist }) =>
    [
      ...range(15).map((i) => {
        const x = -780 + i * 196;
        return [
          ...range(5).map((k) => {
            const lean = (k - 2) * 38;
            return path(
              `M${x - 14 + k * 7} 446Q${x + lean * 0.4} 340 ${x + lean * 1.5} ${270 + Math.abs(k - 2) * 34}Q${x + lean * 0.8 + 16} 350 ${x + 2 + k * 7} 446Z`,
              k % 2 ? green : moss,
              { stroke: mix(moss, ink, 0.4), width: 3 },
            );
          }),
          path(
            `M${x - 17} 440H${x + 25}V640Q${x + 25} 666 ${x + 4} 666Q${x - 17} 666 ${x - 17} 640Z`,
            pale,
            { stroke: ink, width: 4 },
          ),
          box(x - 15, 442, 38, 40, mix(green, pale, 0.55)),
          line(
            [
              [x - 5, 500],
              [x - 5, 640],
            ],
            mist,
            4,
          ),
          line(
            [
              [x + 10, 490],
              [x + 10, 646],
            ],
            mist,
            4,
          ),
          ...range(7).map((k) =>
            curve(
              [
                [x - 12 + k * 5, 664],
                [x - 20 + k * 8, 690],
                [x - 26 + k * 10, 712 + (k % 2) * 12],
              ],
              sand,
              3,
            ),
          ),
        ].join("");
      }),
      path("M-900 440H2100", "none", { stroke: "#7d5a40", width: 12 }),
    ].join(""),
};

const nettle: Drawn = {
  weather: weathers.meadow,
  level: 520,
  aside: 0,
  waves: 0,
  behind: ({ yellow }) => disc(870, 170, 56, yellow),
  thing: () => "",
  front: ({ green, moss, yellow, ink, amber, pale }) => {
    const toothed = (
      x: number,
      y: number,
      long: number,
      side: 1 | -1,
      droop: number,
      fill: string,
    ) => {
      const tip: Point = [x + side * long, y + droop];
      const steps = 6;
      const edge = (up: number) =>
        range(steps * 2).map((i): Point => {
          const t = (i + 1) / (steps * 2 + 1);
          const belly = Math.sin(Math.PI * t ** 0.72) * long * 0.27;
          return [
            x + (tip[0] - x) * t + side * (i % 2 ? 0 : 7),
            y + (tip[1] - y) * t + up * (belly + (i % 2 ? 0 : 11)),
          ];
        });
      return (
        shape([[x, y], ...edge(-1), tip, ...edge(1).reverse()], fill, {
          stroke: mix(moss, ink, 0.5),
          width: 4,
        }) +
        line(
          [
            [x, y],
            [x + side * long * 0.9, y + droop * 0.9],
          ],
          mix(moss, ink, 0.4),
          4,
        )
      );
    };
    const plant = (x: number, tall: number, size: number) =>
      [
        line(
          [
            [x, 524],
            [x, 524 - tall],
          ],
          moss,
          14 * size,
        ),
        ...range(6).flatMap((i) => {
          const y = 524 - tall * (0.16 + i * 0.155);
          const long = (150 - i * 19) * size;
          return [
            toothed(x, y, long, 1, 34 - i * 8, i % 2 ? green : moss),
            toothed(x, y, long, -1, 34 - i * 8, i % 2 ? moss : green),
          ];
        }),
        ...range(3).flatMap((i) =>
          [1, -1].map((side) =>
            curve(
              [
                [x, 524 - tall * (0.55 + i * 0.14)],
                [x + side * 26 * size, 524 - tall * (0.55 + i * 0.14) + 16],
                [x + side * 34 * size, 524 - tall * (0.55 + i * 0.14) + 46],
              ],
              pale,
              6,
            ),
          ),
        ),
      ].join("");
    return [
      // The roots are yellow, and they run.
      curve(
        [
          [-900, 640],
          [-500, 600],
          [-100, 650],
          [260, 606],
          [600, 560],
          [920, 620],
          [1300, 590],
          [1700, 650],
          [2100, 610],
        ],
        yellow,
        13,
      ),
      ...range(24).map((i) =>
        curve(
          [
            [-860 + i * 124, 616 + Math.sin(i) * 16],
            [-846 + i * 124, 664 + Math.sin(i) * 16],
            [-880 + i * 124 + (i % 3) * 22, 700 + (i % 4) * 18],
          ],
          i % 2 ? yellow : amber,
          5,
        ),
      ),
      ...[600, 370, 850].map((x) =>
        curve(
          [
            [x, 520],
            [x + 6, 560],
            [x - 8, 604],
          ],
          yellow,
          13,
        ),
      ),
      plant(370, 270, 0.72),
      plant(850, 300, 0.76),
      plant(600, 440, 1.06),
      path("M-900 520H2100", "none", { stroke: "#7d5a40", width: 12 }),
    ].join("");
  },
};

const seedheads: Drawn = {
  weather: { air: "#e6d3ae", low: "#dcc79f", water: "#6b5138", deep: "#5a432e", keeps: 0.4 },
  level: 640,
  aside: 0,
  waves: 0,
  behind: ({ pale }) => disc(270, 200, 70, pale),
  thing: () => "",
  front: ({ bark, ink, wood, amber, yellow, red, pale }) => {
    const brown = mix(bark, ink, 0.35);
    const teasel = (x: number, y: number, size: number, lean = 0) =>
      [
        curve(
          [
            [x + lean, 660],
            [x + lean * 0.4, (660 + y) / 2],
            [x, y + 60 * size],
          ],
          brown,
          9,
        ),
        ...[-1, 1].map((side) =>
          path(
            `M${x} ${y + 74 * size}Q${x + side * 60 * size} ${y + 60 * size} ${x + side * 74 * size} ${y - 34 * size}`,
            "none",
            { stroke: brown, width: 6 },
          ),
        ),
        oval(x, y, 34 * size, 68 * size, wood, { stroke: brown, width: 5 }),
        ...range(7).map((i) =>
          line(
            [
              [x - 30 * size, y - 42 * size + i * 15 * size],
              [x + 30 * size, y - 60 * size + i * 15 * size],
            ],
            brown,
            3,
          ),
        ),
        ...range(7).map((i) =>
          line(
            [
              [x + 30 * size, y - 42 * size + i * 15 * size],
              [x - 30 * size, y - 60 * size + i * 15 * size],
            ],
            brown,
            3,
          ),
        ),
        ...range(9).map((i) =>
          line(
            [
              [x + (i - 4) * 7 * size, y - 60 * size],
              [x + (i - 4) * 10 * size, y - 86 * size],
            ],
            brown,
            3,
          ),
        ),
      ].join("");
    const fennel = (x: number, y: number, size: number) =>
      [
        curve(
          [
            [x + 20, 660],
            [x + 6, (660 + y) / 2],
            [x, y],
          ],
          brown,
          7,
        ),
        ...range(9).map((i) => {
          const a = -Math.PI / 2 + (i - 4) * 0.3;
          const [u, v] = [x + Math.cos(a) * 92 * size, y + Math.sin(a) * 76 * size];
          return (
            line(
              [
                [x, y],
                [u, v],
              ],
              brown,
              3,
            ) +
            range(4)
              .map((k) => disc(u + (k - 1.5) * 9, v - (k % 2) * 8, 5, k % 2 ? amber : brown))
              .join("")
          );
        }),
      ].join("");
    return [
      ...(
        [
          [-700, 420, 0.7],
          [-420, 360, 0.8],
          [1460, 390, 0.8],
          [1800, 430, 0.7],
        ] as const
      ).map(([x, y, s]) => fennel(x, y, s)),
      ...(
        [
          [-560, 380, 0.8, 20],
          [1620, 360, 0.86, -20],
        ] as const
      ).map(([x, y, s, l]) => teasel(x, y, s, l)),
      fennel(330, 330, 1),
      fennel(1010, 380, 0.86),
      fennel(500, 440, 0.7),
      teasel(430, 300, 0.86, -26),
      teasel(880, 330, 0.8, 24),
      teasel(660, 236, 1.2, 20),
      // The goldfinch, who weighs as much as three sheets of paper.
      moved(
        708,
        250,
        [
          path("M150 40L236 76L228 92L132 66Z", ink),
          path("M4 -6C10 -58 74 -66 112 -30C142 0 156 30 160 60C110 84 40 76 16 34Z", amber, {
            stroke: ink,
            width: 5,
          }),
          path("M60 4C92 -10 130 10 168 66C120 62 80 46 60 4Z", ink),
          path("M84 18C104 22 124 38 138 56C114 54 96 42 84 18Z", yellow),
          disc(28, -26, 33, pale, { stroke: ink, width: 5 }),
          path("M-6 -30C-4 -62 40 -66 50 -46C40 -54 26 -46 18 -26C16 -8 6 0 -2 -6Z", red),
          path("M40 -56C62 -48 66 -20 56 -2C50 -16 50 -36 40 -56Z", ink),
          path("M-6 -28L-30 -18L-4 -12Z", pale, { stroke: ink, width: 4 }),
          disc(16, -28, 5, ink),
          line(
            [
              [46, 70],
              [34, 92],
            ],
            ink,
            5,
          ),
          line(
            [
              [72, 74],
              [64, 96],
            ],
            ink,
            5,
          ),
        ].join(""),
      ),
      path("M-900 640H2100", "none", { stroke: "#8a6a49", width: 10 }),
    ].join("");
  },
};

export const kitchenAndGarden: Record<string, Drawn> = {
  loaf,
  mackerel,
  pudding,
  thrift,
  allotment,
  nettle,
  seedheads,
};

/** What stands for a writer: one thing that they use, up to the middle in water. 400 by 400. */
const tool = (
  weather: keyof typeof weathers,
  level: number,
  thing: Drawn["thing"],
  aside = 9,
): Drawn => ({
  weather: weathers[weather],
  level,
  aside,
  thing,
});
const outline = 5;

export const tools: Record<string, Drawn> = {
  pencil: tool("noon", 226, ({ red, sand, ink, pale, mist }) =>
    turned(
      14,
      200,
      200,
      [
        box(172, 40, 56, 220, red, 0, { stroke: ink, width: outline }),
        box(172, 40, 18, 220, mix(red, pale, 0.25)),
        path("M172 260H228L200 340Z", sand, { stroke: ink, width: outline }),
        path("M191 314H209L200 340Z", red),
        box(172, 26, 56, 26, mist, 0, { stroke: ink, width: outline }),
        path("M172 28V12Q200 -8 228 12V28Z", pale, { stroke: ink, width: outline }),
      ].join(""),
    ),
  ),
  plane: tool("morning", 250, ({ wood, bark, mist, ink, sand, red }) =>
    [
      path("M54 206H346V268Q346 280 334 280H66Q54 280 54 268Z", wood, {
        stroke: ink,
        width: outline,
      }),
      path("M84 206C78 160 96 134 126 140C150 146 146 176 150 206Z", bark, {
        stroke: ink,
        width: outline,
      }),
      path("M196 206L236 110H266L240 206Z", mist, { stroke: ink, width: outline }),
      disc(296, 186, 22, red, { stroke: ink, width: outline }),
      line(
        [
          [70, 246],
          [330, 246],
        ],
        sand,
        5,
      ),
      path("M206 206C196 150 158 120 172 90C186 66 214 84 204 104", "none", {
        stroke: sand,
        width: 9,
      }),
    ].join(""),
  ),
  iron: tool("lamp", 236, ({ mist, ink, pale, petrol }) =>
    [
      path("M160 330L240 330L222 110H178Z", mist, { stroke: ink, width: outline }),
      path("M176 112H224V78Q224 66 212 66H188Q176 66 176 78Z", petrol, {
        stroke: ink,
        width: outline,
      }),
      box(158, 50, 84, 20, ink, 8),
      line(
        [
          [188, 130],
          [178, 316],
        ],
        pale,
        8,
      ),
      line(
        [
          [152, 330],
          [248, 330],
        ],
        ink,
        8,
      ),
    ].join(""),
  ),
  can: tool("meadow", 232, ({ green, ink, moss, mist, pale, sea }) =>
    [
      path("M130 150H262L272 316H120Z", green, { stroke: ink, width: outline }),
      path("M266 268L350 140L362 150L274 300Z", moss, { stroke: ink, width: outline }),
      turned(-34, 356, 136, box(336, 120, 40, 16, mist, 3, { stroke: ink, width: outline })),
      path("M140 150C130 60 262 60 252 150", "none", { stroke: ink, width: 13 }),
      path("M126 180C50 170 50 290 122 290", "none", { stroke: ink, width: 13 }),
      line(
        [
          [150, 176],
          [146, 296],
        ],
        mix(green, pale, 0.45),
        8,
      ),
      ...range(3).map((i) =>
        line(
          [
            [372 + i * 8, 172 + i * 16],
            [376 + i * 8, 186 + i * 16],
          ],
          sea,
          5,
        ),
      ),
    ].join(""),
  ),
  ladle: tool("dusk", 230, ({ mist, ink, pale, yellow }) =>
    [
      path("M190 200V54C190 20 236 20 236 50", "none", { stroke: ink, width: 24 }),
      path("M190 200V54C190 20 236 20 236 50", "none", { stroke: mist, width: 13 }),
      path("M98 200H302C302 280 264 326 200 326C136 326 98 280 98 200Z", mist, {
        stroke: ink,
        width: outline,
      }),
      oval(200, 200, 102, 20, yellow, { stroke: ink, width: outline }),
      curve(
        [
          [124, 226],
          [136, 270],
          [170, 300],
        ],
        pale,
        9,
      ),
    ].join(""),
  ),
  notebook: tool("rain", 236, ({ red, ink, pale, yellow, sand, mist }) =>
    [
      turned(
        -7,
        200,
        200,
        [
          box(106, 66, 180, 260, red, 8, { stroke: ink, width: outline }),
          box(120, 80, 154, 232, pale, 3),
          box(106, 66, 34, 260, mix(red, ink, 0.25), 8, { stroke: ink, width: outline }),
          ...range(8).map((i) =>
            line(
              [
                [158, 106 + i * 24],
                [i % 3 === 2 ? 216 : 256, 106 + i * 24],
              ],
              i === 1 ? ink : mist,
              5,
            ),
          ),
          box(256, 62, 12, 268, yellow),
        ].join(""),
      ),
      turned(
        20,
        318,
        200,
        box(306, 96, 20, 180, yellow, 0, { stroke: ink, width: outline }) +
          path("M306 276H326L316 304Z", sand, { stroke: ink, width: 4 }),
      ),
    ].join(""),
  ),
  lens: tool("fog", 240, ({ mist, ink, pale, bark, amber, sand }) =>
    [
      box(44, 250, 312, 90, pale, 4, { stroke: ink, width: outline }),
      ...range(3).map((i) =>
        line(
          [
            [70, 276 + i * 20],
            [330 - i * 40, 276 + i * 20],
          ],
          sand,
          6,
        ),
      ),
      turned(-40, 200, 180, box(276, 168, 130, 28, bark, 12, { stroke: ink, width: outline })),
      disc(180, 176, 100, mist, { stroke: ink, width: 26 }),
      disc(180, 176, 100, "none", { stroke: amber, width: 14 }),
      path("M122 156C130 124 154 108 184 106", "none", { stroke: pale, width: 12 }),
    ].join(""),
  ),
  "gauge-tool": tool("sun", 222, ({ wood, bark, ink, amber, sand, mist }) =>
    [
      box(40, 186, 320, 34, wood, 4, { stroke: ink, width: outline }),
      ...range(12).map((i) =>
        line(
          [
            [120 + i * 20, 190],
            [120 + i * 20, i % 4 ? 200 : 208],
          ],
          ink,
          3,
        ),
      ),
      path("M150 110H226V302H150Q138 302 138 290V122Q138 110 150 110Z", bark, {
        stroke: ink,
        width: outline,
      }),
      line(
        [
          [158, 128],
          [158, 284],
        ],
        sand,
        6,
      ),
      box(174, 82, 28, 32, amber, 4, { stroke: ink, width: outline }),
      box(162, 64, 52, 22, amber, 9, { stroke: ink, width: outline }),
      line(
        [
          [330, 220],
          [330, 246],
        ],
        mist,
        7,
      ),
      line(
        [
          [330, 240],
          [330, 250],
        ],
        ink,
        4,
      ),
    ].join(""),
  ),
};
