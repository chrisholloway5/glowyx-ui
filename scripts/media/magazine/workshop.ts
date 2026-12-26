/** The pictures of the subjects Workshop, People, Books and Letters. */
import {
  box,
  curve,
  type Drawn,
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

const chisel: Drawn = {
  weather: weathers.bench,
  level: 520,
  aside: 0,
  waves: 0,
  thing: ({ wood, bark, amber, mist, pale, ink, sea }) =>
    [
      // It stands on its edge, and light falls on the one side.
      path("M560 520L566 290H634L640 520Z", mist, { stroke: ink, width: 6 }),
      path("M560 520L562 440L638 440L640 520Z", pale, { stroke: ink, width: 5 }),
      line(
        [
          [582, 306],
          [580, 426],
        ],
        pale,
        8,
      ),
      line(
        [
          [620, 306],
          [622, 426],
        ],
        sea,
        4,
      ),
      path("M570 292L584 256H616L630 292Z", mist, { stroke: ink, width: 6 }),
      box(576, 232, 48, 28, amber, 3, { stroke: ink, width: 6 }),
      path("M580 234C552 190 560 120 576 70C588 48 612 48 624 70C640 120 648 190 620 234Z", wood, {
        stroke: ink,
        width: 7,
      }),
      curve(
        [
          [590, 86],
          [580, 140],
          [590, 214],
        ],
        mix(wood, pale, 0.4),
        8,
      ),
      curve(
        [
          [614, 90],
          [622, 150],
          [610, 220],
        ],
        bark,
        4,
      ),
      box(568, 60, 64, 20, amber, 6, { stroke: ink, width: 5 }),
    ].join(""),
  below: (wet) =>
    `<g transform="translate(0 1040) scale(1 -1)">${(chisel.thing as (inks: Inks) => string)(wet)}</g>`,
  behind: ({ sea, mist, ink, yellow, red }) =>
    [
      // The two stones, and the oil.
      box(760, 480, 260, 40, sea, 4, { stroke: ink, width: 5 }),
      box(776, 452, 228, 30, mist, 3, { stroke: ink, width: 5 }),
      path("M250 520L262 400H318L330 520Z", red, { stroke: ink, width: 5 }),
      path("M276 400L286 330L294 330L304 400Z", yellow, { stroke: ink, width: 5 }),
    ].join(""),
};

const spade: Drawn = {
  weather: weathers.meadow,
  level: 430,
  aside: 0,
  waves: 0,
  thing: ({ pale, wood, bark, ink, mist, sea, sand }) =>
    [
      line(
        [
          [600, 80],
          [600, 420],
        ],
        wood,
        26,
        { flat: true },
      ),
      line(
        [
          [594, 90],
          [594, 410],
        ],
        sand,
        6,
      ),
      path("M540 40H660L640 92C630 104 570 104 560 92Z", "none", { stroke: bark, width: 20 }),
      line(
        [
          [546, 40],
          [654, 40],
        ],
        wood,
        26,
      ),
      path("M580 330L560 420H640L620 330Z", mist, { stroke: ink, width: 6 }),
      disc(600, 366, 6, ink),
      disc(600, 396, 6, ink),
      // Larger than one had thought.
      path("M500 420H700L694 620C690 700 640 744 600 760C560 744 510 700 506 620Z", mist, {
        stroke: ink,
        width: 7,
      }),
      box(490, 410, 220, 18, sea, 4, { stroke: ink, width: 5 }),
      path("M520 440H580L590 730C550 710 530 670 526 620Z", pale),
    ].join(""),
  behind: ({ green, moss, yellow, pale }) =>
    [
      disc(900, 150, 62, yellow),
      path(
        "M-900 430V360C-500 330 -200 380 200 350C500 330 800 370 1200 344C1500 330 1800 366 2100 350V430Z",
        green,
      ),
      path(
        `M-900 430${range(150)
          .map((i) => `l10 -${18 + ((i * 37) % 26)}l10 ${18 + ((i * 37) % 26)}`)
          .join("")}V430Z`,
        moss,
      ),
      ...[330, 400, 820, 930].map((x, i) => disc(x, 392 - (i % 2) * 14, 9, pale)),
    ].join(""),
  front: ({ sand, wood, red, bark }) =>
    [
      // Stones, roots, a worm, and somebody's spoon.
      ...(
        [
          [240, 560, 40, 24],
          [320, 700, 56, 30],
          [880, 620, 46, 30],
          [1010, 740, 60, 34],
          [-300, 620, 50, 28],
          [-620, 720, 60, 34],
          [1500, 580, 46, 26],
          [1820, 700, 64, 34],
        ] as const
      ).map(([x, y, a, b], i) => oval(x, y, a, b, i % 2 ? "#6d5340" : "#836850")),
      curve(
        [
          [806, 520],
          [840, 540],
          [872, 516],
          [904, 540],
        ],
        red,
        11,
      ),
      curve(
        [
          [330, 480],
          [350, 540],
          [330, 600],
        ],
        wood,
        5,
      ),
      turned(
        38,
        420,
        660,
        oval(420, 610, 20, 28, sand) +
          line(
            [
              [420, 636],
              [420, 710],
            ],
            sand,
            9,
          ),
      ),
      line(
        [
          [-900, 432],
          [2100, 432],
        ],
        bark,
        10,
      ),
    ].join(""),
};

const clamp: Drawn = {
  weather: weathers.bench,
  level: 556,
  aside: 12,
  waves: 10,
  thing: ({ wood, sand, bark, red, ink, mist, yellow, pale, petrol }) =>
    [
      // Two boards, edge to edge, and the line of glue between them.
      box(310, 392, 580, 84, wood, 4, { stroke: ink, width: 6 }),
      box(310, 476, 580, 84, sand, 4, { stroke: ink, width: 6 }),
      curve(
        [
          [330, 420],
          [520, 412],
          [700, 428],
          [870, 416],
        ],
        bark,
        4,
      ),
      curve(
        [
          [330, 448],
          [520, 444],
          [700, 454],
          [870, 446],
        ],
        bark,
        4,
      ),
      curve(
        [
          [330, 506],
          [520, 512],
          [700, 502],
          [870, 510],
        ],
        bark,
        4,
      ),
      curve(
        [
          [330, 536],
          [520, 540],
          [700, 532],
          [870, 538],
        ],
        bark,
        4,
      ),
      line(
        [
          [314, 476],
          [886, 476],
        ],
        yellow,
        7,
      ),
      path("M822 470C808 504 808 534 832 534C856 534 856 504 842 470Z", yellow, {
        stroke: ink,
        width: 5,
      }),
      ...[420, 620].map((x) =>
        path(
          `M${x} 472C${x - 6} 490 ${x - 4} 502 ${x + 5} 502C${x + 14} 502 ${x + 16} 490 ${x + 10} 472Z`,
          yellow,
        ),
      ),
      // The clamp.
      path("M520 372V230H700C740 230 760 250 760 290V660H520V600H700V296H584V372Z", red, {
        stroke: ink,
        width: 7,
      }),
      box(538, 120, 28, 262, mist, 0, { stroke: ink, width: 6 }),
      ...range(9).map((i) =>
        line(
          [
            [540, 136 + i * 24],
            [564, 146 + i * 24],
          ],
          ink,
          4,
        ),
      ),
      line(
        [
          [470, 116],
          [634, 116],
        ],
        ink,
        17,
      ),
      disc(470, 116, 13, petrol),
      disc(634, 116, 13, petrol),
      box(512, 372, 80, 22, petrol, 5, { stroke: ink, width: 5 }),
      curve(
        [
          [718, 300],
          [722, 440],
          [720, 580],
        ],
        mix(red, pale, 0.4),
        8,
      ),
    ].join(""),
};

const oils: Drawn = {
  weather: weathers.bench,
  level: 420,
  aside: 10,
  waves: 0,
  thing: () => "",
  behind: ({ pale, mist }) =>
    [
      // The window, on whose sill they stood for eleven weeks.
      box(180, -20, 840, 500, pale),
      box(180, 180, 840, 16, mist),
      box(592, -20, 16, 500, mist),
    ].join(""),
  front: ({ amber, yellow, bark, ink, pale, red, wood, petrol, sand }) => {
    const bottle = (
      x: number,
      wide: number,
      tall: number,
      full: number,
      oil: string,
      label: string,
      cork: string,
    ) => {
      const bottom = 640;
      const form = `M${x - wide * 0.2} ${bottom - tall}V${bottom - tall * 0.76}C${x - wide * 0.22} ${bottom - tall * 0.66} ${x - wide / 2} ${bottom - tall * 0.66} ${x - wide / 2} ${bottom - tall * 0.54}V${bottom - 14}Q${x - wide / 2} ${bottom} ${x - wide / 2 + 16} ${bottom}H${x + wide / 2 - 16}Q${x + wide / 2} ${bottom} ${x + wide / 2} ${bottom - 14}V${bottom - tall * 0.54}C${x + wide / 2} ${bottom - tall * 0.66} ${x + wide * 0.22} ${bottom - tall * 0.66} ${x + wide * 0.2} ${bottom - tall * 0.76}V${bottom - tall}Z`;
      return [
        path(form, "#ffffff"),
        within(
          path(form),
          box(x - wide, bottom - full, wide * 2, full, oil) +
            box(x - wide, bottom - full, wide * 2, 10, mix(oil, "#ffffff", 0.45)),
        ),
        path(form, "none", { stroke: ink, width: 7 }),
        line(
          [
            [x - wide * 0.36, bottom - tall * 0.48],
            [x - wide * 0.36, bottom - 40],
          ],
          pale,
          8,
        ),
        box(x - wide * 0.24, bottom - tall - 34, wide * 0.48, 42, cork, 5, {
          stroke: ink,
          width: 6,
        }),
        box(x - wide * 0.3, bottom - 170, wide * 0.76, 104, label, 3, { stroke: ink, width: 4 }),
      ].join("");
    };
    return [
      box(-900, 632, 3000, 40, wood),
      box(-900, 632, 3000, 9, sand),
      bottle(380, 170, 380, 214, amber, pale, bark),
      line(
        [
          [348, 500],
          [420, 500],
        ],
        ink,
        6,
      ),
      line(
        [
          [348, 524],
          [400, 524],
        ],
        ink,
        6,
      ),
      bottle(604, 150, 460, 118, yellow, sand, bark),
      line(
        [
          [574, 500],
          [640, 500],
        ],
        ink,
        6,
      ),
      line(
        [
          [574, 524],
          [622, 524],
        ],
        ink,
        6,
      ),
      // The one with the nice label.
      bottle(828, 190, 420, 286, bark, red, petrol),
      disc(850, 522, 27, yellow),
      path("M832 522L846 536L870 508", "none", { stroke: red, width: 8 }),
      // One board still takes fingerprints.
      turned(
        -3,
        1010,
        700,
        box(300, 700, 640, 54, mix(wood, sand, 0.4), 4, { stroke: ink, width: 5 }),
      ),
      ...range(3).map(
        (i) =>
          oval(790 + i * 36, 706, 12, 17, "none", { stroke: bark, width: 3 }) +
          oval(790 + i * 36, 706, 5, 9, "none", { stroke: bark, width: 3 }),
      ),
    ].join("");
  },
};

const hygrometer: Drawn = {
  weather: weathers.fog,
  level: 430,
  aside: 0,
  waves: 26,
  behind: () => "",
  thing: ({ pale, ink, amber, red, yellow, wood, mist }) => {
    const turn = (a: number, r: number): Point => [600 + Math.cos(a) * r, 430 + Math.sin(a) * r];
    return [
      disc(600, 430, 296, wood, { stroke: ink, width: 9 }),
      disc(600, 430, 254, pale, { stroke: ink, width: 7 }),
      // Dry on the left, wet on the right, and the needle between them.
      path(
        `M${turn(Math.PI * 0.86, 214).join(" ")}A214 214 0 0 1 ${turn(Math.PI * 1.32, 214).join(" ")}`,
        "none",
        { stroke: amber, width: 30, flat: true },
      ),
      path(
        `M${turn(Math.PI * 1.34, 214).join(" ")}A214 214 0 0 1 ${turn(Math.PI * 1.72, 214).join(" ")}`,
        "none",
        { stroke: yellow, width: 30, flat: true },
      ),
      path(
        `M${turn(Math.PI * 1.74, 214).join(" ")}A214 214 0 0 1 ${turn(Math.PI * 2.14, 214).join(" ")}`,
        "none",
        { stroke: mist, width: 30, flat: true },
      ),
      ...range(41).map((i) => {
        const a = Math.PI * (0.86 + (i / 40) * 1.28);
        return line([turn(a, 192), turn(a, i % 5 ? 178 : 160)], ink, i % 5 ? 4 : 8);
      }),
      // Made for tortoises.
      path("M556 566C556 526 644 526 644 566Z", mix(wood, ink, 0.2)),
      line(
        [
          [566, 566],
          [566, 580],
        ],
        ink,
        9,
      ),
      line(
        [
          [634, 566],
          [634, 580],
        ],
        ink,
        9,
      ),
      path("M642 560C652 544 670 548 668 562Z", wood),
      line(
        [
          [540, 436],
          [784, 426],
        ],
        red,
        11,
      ),
      disc(600, 433, 22, ink),
      disc(600, 433, 8, amber),
      line(
        [
          [600, 134],
          [600, 60],
        ],
        ink,
        9,
      ),
      disc(600, 52, 13, amber, { stroke: ink, width: 6 }),
    ].join("");
  },
};

/** Forty coats of paint, cut through. */
const coats: Drawn = {
  weather: weathers.morning,
  level: 236,
  aside: 0,
  waves: 0,
  thing: () => "",
  front: ({ green, pale, moss, red, yellow, sea, mist, sand, ink, petrol, amber, wood, bark }) => {
    const colours = [
      green,
      pale,
      green,
      moss,
      mist,
      pale,
      sand,
      red,
      pale,
      sea,
      mist,
      sea,
      petrol,
      pale,
      yellow,
      amber,
      pale,
      green,
      pale,
      moss,
      sand,
      pale,
    ];
    let y = 236;
    const wave = (at: number, k: number): Point[] =>
      range(16).map(
        (i): Point => [
          -900 + i * 200,
          at + Math.sin(i * 0.9 + k * 0.35) * 9 + Math.cos(i * 1.7 + k) * 5,
        ],
      );
    const layers = colours.map((colour, k) => {
      const high = 10 + ((k * 13) % 17) + (k === 7 || k === 14 ? 10 : 0);
      const top = wave(y, k);
      y += high;
      return path(`${through(top)}V800H-900Z`, colour, { stroke: mix(colour, ink, 0.3), width: 2 });
    });
    const soot = wave(430, 9);
    return [
      ...layers,
      // A winter with a coal stove.
      curve(soot, ink, 9),
      path(`${through(wave(y, 30))}V800H-900Z`, wood),
      ...range(5).map((i) => curve(wave(y + 34 + i * 34, i + 3), bark, 5)),
      // A scraper comes from above, and a curl of green goes off it.
      turned(
        28,
        690,
        236,
        box(652, -60, 76, 200, red, 14, { stroke: ink, width: 6 }) +
          path("M640 130H740L752 236H628Z", mist, { stroke: ink, width: 6 }),
      ),
      path(
        "M560 236C500 226 450 190 462 146C472 112 520 114 522 146C522 166 498 168 494 152",
        "none",
        { stroke: green, width: 17 },
      ),
      path("M560 226C508 218 464 188 474 150", "none", { stroke: pale, width: 5 }),
    ].join("");
  },
};

const rust: Drawn = {
  weather: weathers.fog,
  level: 420,
  aside: 14,
  thing: ({ red, bark, amber, ink, wood }) =>
    [
      box(536, 60, 128, 32, bark, 6, { stroke: ink, width: 6 }),
      // Thinnest just at the line.
      path(
        "M572 92H628C630 200 624 300 634 340C640 372 606 392 604 420C604 446 640 470 634 510C628 560 626 640 600 760C574 640 572 560 566 510C560 470 596 446 596 420C594 392 560 372 566 340C576 300 570 200 572 92Z",
        red,
        { stroke: ink, width: 6 },
      ),
      curve(
        [
          [586, 110],
          [588, 210],
          [582, 320],
        ],
        amber,
        9,
      ),
      curve(
        [
          [586, 500],
          [590, 580],
          [598, 700],
        ],
        wood,
        7,
      ),
      ...(
        [
          [548, 380, 9],
          [660, 396, 7],
          [640, 372, 11],
          [540, 446, 8],
          [668, 460, 10],
          [560, 410, 6],
          [646, 432, 5],
        ] as const
      ).map(([x, y, r]) => disc(x, y, r, bark)),
    ].join(""),
  front: ({ red, amber }) =>
    // What has come off lies on the water, and sinks.
    [
      ...range(16).map((i) =>
        disc(
          400 + ((i * 83) % 420),
          452 + ((i * 61) % 290),
          3 + (i % 4),
          i % 2 ? mix("#5d8f98", red, 0.6) : mix("#5d8f98", amber, 0.55),
        ),
      ),
    ].join(""),
};

const toolchest: Drawn = {
  weather: weathers.lamp,
  level: 440,
  aside: 0,
  waves: 0,
  thing: () => "",
  front: ({ wood, bark, ink, sand, pale, amber, petrol, mist }) => {
    const shade = mix(petrol, ink, 0.35);
    return [
      box(-900, 712, 3000, 90, "#5b3018"),
      // The lid, with the shapes of what hung there.
      box(250, 96, 700, 350, petrol, 6, { stroke: ink, width: 9 }),
      box(278, 122, 644, 300, mix(petrol, mist, 0.16), 3),
      turned(-8, 400, 270, box(388, 150, 26, 230, shade, 8) + box(350, 150, 104, 46, shade, 6)),
      path(
        "M520 168H708L700 196H664C680 236 652 262 620 250L604 384H574L584 240C548 236 530 210 520 168Z",
        shade,
      ),
      box(760, 150, 20, 240, shade, 6),
      box(744, 140, 52, 60, shade, 8),
      path("M840 160L880 160L872 330L888 392H832L848 330Z", shade),
      // One is still there.
      turned(
        4,
        470,
        330,
        box(482, 146, 18, 130, wood, 6, { stroke: ink, width: 4 }) +
          path("M478 274H504L500 386H482Z", mist, { stroke: ink, width: 4 }),
      ),
      // The chest, and its empty places.
      box(230, 446, 740, 266, wood, 8, { stroke: ink, width: 9 }),
      box(262, 474, 676, 96, bark, 4),
      ...range(6).map((i) => box(278 + i * 110, 488, 92, 68, mix(bark, ink, 0.45), 4)),
      box(262, 590, 676, 98, mix(wood, sand, 0.25), 4, { stroke: ink, width: 5 }),
      box(560, 624, 80, 26, amber, 5, { stroke: ink, width: 5 }),
      ...(
        [
          [250, 466],
          [950, 466],
          [250, 692],
          [950, 692],
        ] as const
      ).map(([x, y]) => disc(x, y, 7, amber)),
      // Somebody has to sit on something.
      moved(
        1010,
        636,
        box(0, 0, 90, 76, pale, 4, { stroke: ink, width: 5 }) +
          line(
            [
              [14, 24],
              [74, 24],
            ],
            ink,
            4,
          ) +
          line(
            [
              [14, 42],
              [60, 42],
            ],
            ink,
            4,
          ),
      ),
    ].join("");
  },
};

const timber: Drawn = {
  weather: weathers.sun,
  level: 604,
  aside: 18,
  waves: 14,
  behind: ({ green, moss }) =>
    path(
      "M-900 604V452C-600 420 -300 470 0 440C300 410 600 460 900 430C1200 410 1700 460 2100 430V604Z",
      green,
    ) +
    range(24)
      .map((i) =>
        path(
          `M${-880 + i * 128} 604L${-840 + i * 128} ${330 + ((i * 47) % 70)}L${-800 + i * 128} 604Z`,
          moss,
        ),
      )
      .join(""),
  thing: ({ wood, sand, bark, ink, red, pale, amber }) =>
    [
      ...range(9).flatMap((row) => {
        const y = 584 - row * 50;
        const x = 250 + ((row * 23) % 34);
        return [
          box(
            x,
            y - 32,
            690 - ((row * 31) % 60),
            32,
            [wood, sand, mix(wood, sand, 0.5)][row % 3] as string,
            3,
            { stroke: ink, width: 5 },
          ),
          curve(
            [
              [x + 20, y - 20],
              [x + 260, y - 12],
              [x + 480, y - 22],
              [x + 620, y - 14],
            ],
            bark,
            3,
          ),
          ...(row < 8
            ? [330, 590, 850].map((at) =>
                box(at, y - 50, 30, 18, bark, 0, { stroke: ink, width: 4 }),
              )
            : []),
        ];
      }),
      // Three feet for it to stand on, and a roof of tin with a stone on it.
      ...[310, 570, 830].map((x) => box(x, 584, 70, 200, bark, 3, { stroke: ink, width: 5 })),
      turned(-2, 600, 140, box(196, 126, 800, 18, red, 3, { stroke: ink, width: 5 })),
      path("M560 124C566 92 640 88 652 122Z", pale, { stroke: ink, width: 5 }),
      box(906, 250, 46, 62, pale, 3, { stroke: ink, width: 4 }),
      line(
        [
          [918, 270],
          [940, 270],
        ],
        amber,
        5,
      ),
      line(
        [
          [918, 288],
          [934, 288],
        ],
        amber,
        5,
      ),
    ].join(""),
};

const toaster: Drawn = {
  weather: weathers.bench,
  level: 452,
  aside: 0,
  waves: 0,
  behind: ({ sand, wood, ink, amber }) =>
    [
      // It wanted cleaning. The toast doesn't know that yet.
      path("M430 300V130C420 90 470 74 520 90C570 74 620 90 610 130V300Z", sand, {
        stroke: ink,
        width: 7,
      }),
      path("M452 290V146C450 120 480 110 520 118C560 110 590 120 588 146V290Z", wood),
      path("M610 300V160C600 124 650 108 700 122C750 108 800 124 790 160V300Z", sand, {
        stroke: ink,
        width: 7,
      }),
      path("M632 290V174C630 150 660 140 700 148C740 140 770 150 768 174V290Z", amber),
    ].join(""),
  thing: ({ mist, pale, ink, red, yellow, petrol }) =>
    [
      path("M300 640V320C300 260 340 236 390 236H820C870 236 910 260 910 320V640Z", mist, {
        stroke: ink,
        width: 9,
      }),
      curve(
        [
          [336, 440],
          [336, 330],
          [350, 284],
          [400, 270],
        ],
        pale,
        14,
      ),
      box(424, 230, 194, 16, ink, 6),
      box(606, 230, 194, 16, ink, 6),
      box(906, 330, 44, 34, red, 8, { stroke: ink, width: 6 }),
      line(
        [
          [910, 300],
          [910, 470],
        ],
        ink,
        10,
      ),
      disc(600, 380, 42, "none", { stroke: petrol, width: 8 }),
      line(
        [
          [600, 380],
          [624, 356],
        ],
        red,
        9,
      ),
      box(276, 632, 660, 34, ink, 10),
      disc(600, 380, 5, yellow),
    ].join(""),
  below: ({ mist, ink }) =>
    path("M300 640V320C300 260 340 236 390 236H820C870 236 910 260 910 320V640Z", "none", {
      stroke: mix(ink, mist, 0.5),
      width: 9,
    }),
  front: ({ red, yellow, amber, mist, pale, ink, bark, sand, petrol }) =>
    [
      // Below the line one sees into it.
      ...range(4).map((i) =>
        path(
          `M${392 + i * 108} 462${range(5)
            .map((k) => `q42 ${k % 2 ? 14 : 14} ${k % 2 ? -42 : 42} 28`)
            .join("")}`,
          "none",
          { stroke: i % 2 ? amber : red, width: 9 },
        ),
      ),
      ...range(4).map((i) =>
        box(376 + i * 108, 462, 74, 150, "none", 4, { stroke: mix(petrol, mist, 0.6), width: 5 }),
      ),
      curve(
        [
          [312, 520],
          [340, 580],
          [330, 626],
          [420, 632],
          [520, 620],
          [640, 634],
          [800, 622],
          [840, 560],
          [880, 500],
        ],
        yellow,
        9,
      ),
      curve(
        [
          [312, 540],
          [326, 600],
          [380, 612],
          [470, 606],
        ],
        red,
        7,
      ),
      ...range(4).map((i) =>
        path(`M${846} ${470 + i * 26}q22 8 0 13q-22 5 0 13`, "none", { stroke: pale, width: 6 }),
      ),
      ...range(26).map((i) =>
        disc(360 + ((i * 97) % 470), 640 + ((i * 7) % 12), 3 + (i % 3), i % 2 ? sand : bark),
      ),
      box(276, 652, 660, 14, ink, 5),
      // The tag that hangs on it.
      line(
        [
          [928, 366],
          [990, 520],
        ],
        sand,
        5,
      ),
      turned(8, 1020, 560, box(960, 520, 120, 76, sand, 6, { stroke: ink, width: 5 })),
      disc(980, 540, 6, ink),
      moved(
        1000,
        548,
        path("M0 2H16L7 12C22 12 20 32 4 30M34 6L42 0V31M60 6L68 0V31", "none", {
          stroke: ink,
          width: 6,
        }),
      ),
    ].join(""),
};

/** A rope as a line with a twist, along points. */
const rope = (points: readonly Point[], light: string, dark: string, width = 30) =>
  curve(points, dark, width + 8) +
  curve(points, light, width) +
  curve(points, dark, width * 0.72, { dash: `4 ${Math.round(width * 0.95)}`, flat: true });

const mooring: Drawn = {
  weather: weathers.morning,
  level: 452,
  aside: 26,
  behind: ({ mist, sea }) =>
    box(-900, 0, 1500, 460, mist) +
    range(5)
      .map((i) =>
        range(8)
          .map((k) =>
            box(
              -890 + k * 184 + (i % 2) * 60,
              14 + i * 92,
              168,
              78,
              mix(mist, sea, 0.12 + ((i * 3 + k * 5) % 4) * 0.05),
              8,
            ),
          )
          .join(""),
      )
      .join(""),
  thing: ({ sand, bark, ink, petrol, mist, red }) =>
    [
      box(500, 150, 100, 110, petrol, 8, { stroke: ink, width: 7 }),
      ...(
        [
          [520, 170],
          [580, 170],
          [520, 240],
          [580, 240],
        ] as const
      ).map(([x, y]) => disc(x, y, 6, mist)),
      disc(590, 268, 62, "none", { stroke: ink, width: 26 }),
      disc(590, 268, 62, "none", { stroke: mist, width: 14 }),
      // Round the ring twice, and two half hitches.
      rope(
        [
          [640, 300],
          [700, 330],
          [780, 352],
          [840, 420],
          [870, 520],
          [850, 640],
          [900, 840],
        ],
        sand,
        bark,
      ),
      rope(
        [
          [640, 252],
          [676, 280],
          [690, 330],
          [720, 372],
          [752, 392],
        ],
        sand,
        bark,
      ),
      rope(
        [
          [706, 300],
          [734, 332],
          [716, 372],
        ],
        sand,
        bark,
      ),
      rope(
        [
          [754, 316],
          [784, 350],
          [762, 396],
        ],
        sand,
        bark,
      ),
      line(
        [
          [752, 392],
          [770, 402],
        ],
        red,
        24,
      ),
    ].join(""),
};

const knot: Drawn = {
  weather: weathers.lamp,
  level: 400,
  aside: 0,
  waves: 0,
  thing: ({ sea, petrol, pale }) => {
    const blue = (points: readonly Point[]) => rope(points, mix(sea, pale, 0.15), petrol, 44);
    return [
      blue([
        [-960, 420],
        [-500, 396],
        [0, 412],
        [300, 400],
        [420, 330],
        [480, 250],
        [560, 230],
        [610, 300],
        [600, 420],
        [560, 540],
        [600, 610],
        [680, 590],
        [720, 480],
        [700, 380],
      ]),
      blue([
        [700, 380],
        [660, 270],
        [700, 200],
        [780, 210],
        [820, 300],
        [800, 440],
        [740, 560],
        [780, 640],
        [850, 600],
        [860, 480],
      ]),
      blue([
        [2160, 380],
        [1700, 410],
        [1300, 392],
        [1040, 404],
        [930, 400],
        [800, 390],
        [640, 404],
        [500, 430],
        [440, 500],
        [470, 590],
        [520, 560],
        [540, 470],
      ]),
      blue([
        [540, 470],
        [520, 380],
        [520, 300],
      ]),
      blue([
        [860, 480],
        [880, 420],
        [960, 340],
        [1000, 260],
      ]),
    ].join("");
  },
  front: ({ pale }) =>
    range(5)
      .map((i) =>
        line(
          [
            [1000 + i * 7, 250 - i * 3],
            [1010 + i * 12, 206 - i * 5],
          ],
          pale,
          5,
        ),
      )
      .join(""),
};

const bell: Drawn = {
  weather: weathers.dusk,
  level: 556,
  aside: 0,
  waves: 0,
  behind: ({ yellow, pale }) =>
    range(6)
      .map((i) =>
        disc(600, 540, 190 + i * 88, "none", { stroke: i % 2 ? yellow : pale, width: 7 - i }),
      )
      .join(""),
  thing: ({ amber, yellow, ink, bark, wood }) =>
    [
      box(380, -10, 440, 60, wood, 0, { stroke: ink, width: 7 }),
      ...[540, 600, 660].map((x) =>
        path(`M${x - 18} 130V84C${x - 18} 60 ${x + 18} 60 ${x + 18} 84V130`, "none", {
          stroke: ink,
          width: 13,
        }),
      ),
      disc(600, 552, 38, bark, { stroke: ink, width: 7 }),
      path(
        "M490 180C494 130 706 130 710 180C716 300 730 400 800 480C820 504 826 520 824 540H376C374 520 380 504 400 480C470 400 484 300 490 180Z",
        amber,
        { stroke: ink, width: 9 },
      ),
      path(
        "M530 180C532 160 560 154 580 154C566 300 540 420 470 516H410C480 430 524 320 530 180Z",
        yellow,
      ),
      line(
        [
          [494, 216],
          [706, 216],
        ],
        ink,
        5,
      ),
      line(
        [
          [494, 236],
          [706, 236],
        ],
        ink,
        5,
      ),
      line(
        [
          [430, 452],
          [770, 452],
        ],
        ink,
        5,
      ),
      box(364, 520, 472, 26, amber, 10, { stroke: ink, width: 8 }),
    ].join(""),
  below: () => "",
  front: ({ yellow, pale }) =>
    // The same sound, as water carries it.
    range(5)
      .map((i) => {
        const y = 594 + i * 40;
        const reach = 200 + i * 90;
        const steps = 6 + i * 2;
        const wide = (reach * 2) / steps;
        return path(
          `M${600 - reach} ${y}${range(steps)
            .map((k) => `q${wide / 2} ${(k % 2 ? 1 : -1) * (30 - i * 4)} ${wide} 0`)
            .join("")}`,
          "none",
          { stroke: mix("#153f50", i % 2 ? yellow : pale, 0.8 - i * 0.12), width: 8 - i },
        );
      })
      .join(""),
};

const chandlery: Drawn = {
  weather: { air: "#8a4a2a", water: "#8a4a2a", deep: "#8a4a2a" },
  // Its level is the one in the window, which the street makes.
  level: 800,
  aside: 0,
  waves: 0,
  thing: () => "",
  front: ({ yellow, amber, petrol, sand, bark, pale, mist, red, ink, sea, wood }) =>
    [
      // The wall of the shop.
      ...range(10).flatMap((row) =>
        range(17).map((k) =>
          box(
            -920 + k * 184 + (row % 2) * 92,
            row * 82 + 4,
            174,
            72,
            mix("#8a4a2a", row % 3 ? bark : wood, 0.25 + ((k * 7 + row * 3) % 5) * 0.09),
            4,
          ),
        ),
      ),
      box(180, 72, 840, 80, petrol, 4, { stroke: ink, width: 7 }),
      ...range(7).map((i) => box(330 + i * 82, 98, 50, 28, amber, 3)),
      box(200, 152, 800, 560, ink),
      box(226, 172, 748, 516, "#f3dca6"),
      // The lamp, the bucket and the rope that people write to us about.
      line(
        [
          [402, 172],
          [402, 220],
        ],
        ink,
        6,
      ),
      path("M362 260C362 216 442 216 442 260L456 330H348Z", mist, { stroke: ink, width: 6 }),
      disc(402, 300, 24, yellow),
      box(352, 328, 100, 22, red, 5, { stroke: ink, width: 5 }),
      path("M716 330H856L838 470H734Z", mist, { stroke: ink, width: 6 }),
      path("M722 330C730 250 842 250 850 330", "none", { stroke: ink, width: 6 }),
      line(
        [
          [726, 366],
          [848, 366],
        ],
        sea,
        6,
      ),
      ...range(5).map((i) =>
        oval(586, 460 - i * 26, 96 - (i % 2) * 6, 26, sand, { stroke: bark, width: 6 }),
      ),
      oval(586, 354, 46, 12, bark),
      curve(
        [
          [676, 372],
          [720, 412],
          [690, 470],
          [760, 500],
        ],
        sand,
        20,
      ),
      box(226, 486, 748, 22, wood, 0, { stroke: ink, width: 5 }),
      // Its lower half has the street in it: the houses over there, and us.
      `<g opacity="0.9">${path("M226 436H974V688H226Z", "#1b4a59")}</g>`,
      ...(
        [
          [226, 90, 150],
          [316, 110, 190],
          [426, 84, 130],
          [510, 120, 170],
          [630, 96, 206],
          [726, 116, 150],
          [842, 132, 184],
        ] as const
      ).map(([x, w, h], i) =>
        shape(
          [
            [x, 688],
            [x, 688 - h * 0.8],
            [x + w / 2, 688 - h * 0.8 - w * 0.36],
            [x + w, 688 - h * 0.8],
            [x + w, 688],
          ],
          mix("#1b4a59", [mist, sand, red, pale, amber, sea, sand][i] ?? pale, 0.4),
        ),
      ),
      path("M600 688V600C596 560 660 560 656 600V688Z", "#0f323d"),
      disc(628, 548, 22, "#0f323d"),
      path("M690 688V624C688 596 736 596 734 624V688Z", "#0f323d"),
      disc(712, 580, 17, "#0f323d"),
      box(596, 172, 10, 516, ink),
      line(
        [
          [226, 436],
          [974, 436],
        ],
        mist,
        4,
      ),
      box(180, 706, 840, 26, sand, 3, { stroke: ink, width: 6 }),
      box(-900, 760, 3000, 40, "#3f4e52"),
    ].join(""),
};

const press: Drawn = {
  weather: { ...weathers.rain, air: "#c3cfc6" },
  level: 494,
  aside: 14,
  behind: ({ mist, pale }) =>
    box(-900, 0, 3000, 500, mix("#c3cfc6", pale, 0.2)) + box(-900, 300, 3000, 12, mist),
  thing: ({ ink, red, sea, mist, amber, pale, bark, petrol }) =>
    [
      // Frame, rollers and a wheel to turn it by.
      path(
        "M330 760V260C330 200 380 180 430 180H800C860 180 890 220 890 270V760H800V300H420V760Z",
        petrol,
        { stroke: ink, width: 8 },
      ),
      box(420, 120, 380, 66, petrol, 6, { stroke: ink, width: 7 }),
      ...range(3).map((i) => box(470 + i * 98, 140, 70, 24, amber, 3)),
      ...(
        [
          [470, 356, 46, red],
          [600, 356, 46, mist],
          [730, 356, 46, red],
        ] as const
      ).map(
        ([x, y, r, colour]) =>
          disc(x, y, r, colour, { stroke: ink, width: 8 }) + disc(x, y, 12, ink),
      ),
      ...(
        [
          [540, 470, 70, sea],
          [680, 470, 70, sea],
        ] as const
      ).map(
        ([x, y, r, colour]) =>
          disc(x, y, r, colour, { stroke: ink, width: 8 }) + disc(x, y, 16, ink),
      ),
      // The last sheet that went in.
      path(
        "M250 420L424 420C470 420 480 404 520 404H690C730 404 760 420 800 420H980L1010 450H990L960 436H240Z",
        pale,
        { stroke: ink, width: 5 },
      ),
      ...range(4).map((i) =>
        line(
          [
            [280 + i * 34, 428],
            [300 + i * 34, 428],
          ],
          ink,
          4,
        ),
      ),
      disc(980, 520, 116, "none", { stroke: ink, width: 26 }),
      ...range(6).map((i) =>
        line(
          [
            [980, 520],
            [980 + Math.cos((i * Math.PI) / 3) * 112, 520 + Math.sin((i * Math.PI) / 3) * 112],
          ],
          ink,
          12,
        ),
      ),
      disc(980, 520, 26, red, { stroke: ink, width: 7 }),
      box(300, 620, 620, 34, bark, 3, { stroke: ink, width: 6 }),
      box(290, 750, 640, 60, ink, 4),
    ].join(""),
  front: ({ pale, mist }) =>
    // Paper that swims.
    (
      [
        [90, 498, -4],
        [190, 520, 6],
        [1110, 504, 3],
        [-160, 512, 5],
        [1330, 520, -5],
        [-420, 504, 2],
        [1620, 508, 4],
      ] as const
    )
      .map(([x, y, a], i) =>
        turned(
          a,
          x,
          y,
          shape(
            [
              [x - 60, y - 4],
              [x + 40, y - 9],
              [x + 62, y + 6],
              [x - 44, y + 11],
            ],
            i % 2 ? mist : pale,
          ),
        ),
      )
      .join(""),
};

const manual: Drawn = {
  weather: weathers.sun,
  level: 530,
  aside: 0,
  waves: 0,
  thing: ({ pale, mist, ink, red, sand, amber }) =>
    [
      // The wheel that rises from its pages.
      range(12)
        .map((i) =>
          turned(i * 30, 600, 356, box(570, 146, 60, 54, amber, 7, { stroke: ink, width: 6 })),
        )
        .join(""),
      disc(600, 356, 172, amber, { stroke: ink, width: 7 }),
      disc(600, 356, 120, "#f2d163", { stroke: ink, width: 6 }),
      ...range(6).map((i) =>
        turned(i * 60, 600, 356, box(588, 236, 24, 100, amber, 0, { stroke: ink, width: 5 })),
      ),
      disc(600, 356, 44, amber, { stroke: ink, width: 7 }),
      disc(600, 356, 15, ink),
      // The book, open and standing.
      path("M600 470C520 420 390 420 270 452V700C390 668 520 668 600 716Z", pale, {
        stroke: ink,
        width: 7,
      }),
      path("M600 470C680 420 810 420 930 452V700C810 668 680 668 600 716Z", mist, {
        stroke: ink,
        width: 7,
      }),
      ...range(7).map((i) =>
        curve(
          [
            [306, 488 + i * 26],
            [420, 468 + i * 26],
            [560, 492 + i * 27],
          ],
          sand,
          i === 0 ? 11 : 6,
        ),
      ),
      path("M690 520H860V640H690Z", "none", { stroke: ink, width: 5 }),
      curve(
        [
          [704, 620],
          [740, 560],
          [780, 610],
          [846, 540],
        ],
        red,
        6,
      ),
      path(
        "M270 452L250 470V728C390 690 520 694 600 742C680 694 810 690 950 728V470L930 452V700C810 668 680 668 600 716C520 668 390 668 270 700Z",
        red,
        { stroke: ink, width: 6 },
      ),
    ].join(""),
};

export const workshopAndPeople: Record<string, Drawn> = {
  chisel,
  spade,
  clamp,
  oils,
  hygrometer,
  coats,
  rust,
  toolchest,
  timber,
  toaster,
  rope: mooring,
  knot,
  bell,
  chandlery,
  press,
  manual,
};
