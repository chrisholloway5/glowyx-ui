import type { ReactNode } from "react";
import { c, type Fills, mix } from "./picture-frame.js";

/**
 * Twelve people drawn for this library, who are nobody: no face, no likeness, and no clothes that
 * stand for a job. Each is 800 by 1000 with the head's middle at 400, 320. What they have in common,
 * the head, the neck and the light, is drawn once.
 */

/** A colour by day and at dusk. Skin and hair don't follow the theme: a violet one would make people violet. */
const dusky = (day: string, dusk: string) =>
  `color-mix(in oklab, ${day}, ${dusk} calc(var(--glowyx-picture-dusk) * 100%))`;
const natural = (color: string) => dusky(color, mix(color, 86, "black"));

/** From light to dark in even steps, so that no tone is the usual one. */
const skins = [
  natural("oklch(0.9 0.04 62)"),
  natural("oklch(0.82 0.065 60)"),
  natural("oklch(0.73 0.08 58)"),
  natural("oklch(0.62 0.085 55)"),
  natural("oklch(0.5 0.075 50)"),
  natural("oklch(0.39 0.055 45)"),
] as const;

const hairs = {
  black: natural("oklch(0.25 0.02 40)"),
  brown: natural("oklch(0.37 0.05 48)"),
  chestnut: natural("oklch(0.47 0.09 45)"),
  copper: natural("oklch(0.6 0.13 48)"),
  sand: natural("oklch(0.76 0.09 80)"),
  grey: natural("oklch(0.68 0.012 80)"),
  white: natural("oklch(0.92 0.01 85)"),
} as const;

/** Cloth: the theme's colours, thinned, so that eight people beside each other don't shout. */
const cloth = {
  ink: dusky(
    mix(mix("var(--primary)", 45, "oklch(0.4 0 0)"), 62, "black"),
    mix("var(--primary)", 18, "black"),
  ),
  blue: c.near,
  sky: c.mid,
  paper: c.pale,
  clay: c.warm,
  sand: dusky(
    mix("var(--glow-3, oklch(0.87 0.16 95))", 34, "white"),
    mix("var(--glow-3, oklch(0.87 0.16 95))", 34, mix("var(--primary)", 34, "black")),
  ),
} as const;

/** The line of a seam or a fold: the cloth's own colour, a step darker. */
const line = {
  fill: "none",
  stroke: c.deep,
  strokeOpacity: 0.28,
  strokeWidth: 7,
  strokeLinecap: "round",
} as const;

/** Neck and head. `ears` are left out where hair or cloth lies over them. */
function Head({ skin, ears = true }: { skin: string; ears?: boolean }) {
  return (
    <>
      <path fill={skin} d="M348 420h104v120c2 16 10 28 26 36l-78 110-78-110c16-8 24-20 26-36z" />
      <path fill={c.deep} opacity="0.2" d="M348 430c26 50 78 50 104 0v58c-26 38-78 38-104 0z" />
      {ears && (
        <g fill={skin}>
          <ellipse cx="292" cy="334" rx="17" ry="29" />
          <ellipse cx="508" cy="334" rx="17" ry="29" />
        </g>
      )}
      <path
        fill={skin}
        d="M296 300c0-88 44-136 104-136s104 48 104 136c0 48-10 88-30 120-20 32-46 50-74 50s-54-18-74-50c-20-32-30-72-30-120z"
      />
      {/* The light comes from the start, so the far cheek lies in the shade. */}
      <path
        fill={c.deep}
        opacity="0.13"
        d="M462 184c28 24 42 64 42 116 0 48-10 88-30 120-20 32-46 50-74 50 58-22 84-84 84-160 0-48-8-94-22-126z"
      />
    </>
  );
}

/** The line from the hip over the shoulder to the neck. `wide` is half the shoulders' width: 232 to 286. */
const outline = (wide: number) =>
  `M${400 - wide} 1000C${398 - wide} 850 ${390 - wide} 716 ${476 - wide} 662c50-28 ${wide - 152} -44 ${wide - 140} -90`;

/** Shoulders and chest, with a round neck. */
const torso = (wide: number) =>
  `${outline(wide)}c22 40 106 40 128 0c12 46 ${wide - 190} 62 ${wide - 140} 90c86 54 78 188 76 338z`;

/** One side of what is worn open. `inner` goes from the neck, at 336 572, down to the hem. */
function Side({ wide, color, inner }: { wide: number; color: string; inner: string }) {
  const shape = `${outline(wide)}${inner}z`;
  return (
    <>
      <path fill={color} d={shape} />
      <path fill={color} d={shape} transform="translate(800) scale(-1 1)" />
    </>
  );
}

interface ClothesProps {
  wide: number;
  color: string;
  shadow: string;
  isHead: boolean;
  children?: ReactNode | undefined;
}

/** Below the edge of a picture of the head alone nobody sees them, and they would be half of its weight. */
function Clothes({ wide, color, shadow, isHead, children }: ClothesProps) {
  if (isHead) return null;
  return (
    <>
      <path fill={color} d={torso(wide)} />
      {children}
      <path fill={shadow} d={torso(wide)} />
      {/* The sleeves, told apart from the chest by a fold on each side. */}
      <path
        {...line}
        d={`M${476 - wide} 1000c2-90-2-160-16-212M${324 + wide} 1000c-2-90 2-160 16-212`}
      />
    </>
  );
}

interface Figure {
  /** What stands behind the head, in the order from the back. `isHead`: the picture ends at the neck. */
  draw: (fills: Fills, isHead: boolean) => ReactNode;
  /** The colour of the wall. */
  wall: string;
}

const walls = {
  air: mix(c.sky, 78, c.far),
  rose: c.haze,
  cream: mix(cloth.sand, 55, c.haze),
  dusk: mix(c.far, 82, c.sky),
} as const;

export const figures: readonly Figure[] = [
  // Wavy hair to the shoulders, a jumper with a round neck.
  {
    wall: walls.air,
    draw: ({ shadow }, isHead) => (
      <>
        <path
          fill={hairs.brown}
          d="M270 300c-10-116 52-176 132-176 84 0 142 62 130 178-4 54 38 84 22 152-8 38 14 60-8 92-24 34-84 30-96-8H350c-12 38-72 42-98 6-20-30 2-52-6-88-14-66 28-100 24-156z"
        />
        <Head skin={skins[1]} ears={false} />
        <Clothes wide={248} color={cloth.clay} shadow={shadow} isHead={isHead}>
          <path
            fill="none"
            stroke={c.deep}
            strokeOpacity="0.2"
            strokeWidth="16"
            d="M333 582c24 56 110 56 134 0"
          />
        </Clothes>
        <path
          fill={hairs.brown}
          d="M282 356c-18-120 34-206 120-206 88 0 138 82 118 206-10-50-34-92-78-126-40 48-122 52-160 126z"
        />
      </>
    ),
  },
  // Short grey hair, a beard, a shirt with a collar.
  {
    wall: walls.cream,
    draw: ({ shadow }, isHead) => (
      <>
        <Head skin={skins[0]} />
        <path
          fill={hairs.grey}
          d="M292 330c12 18 20 34 32 50 24-22 52-28 76-20 24-8 52-2 76 20 12-16 20-32 32-50 6 96-36 168-108 168s-114-72-108-168z"
        />
        <path
          fill={hairs.grey}
          d="M286 330c-24-118 28-190 114-190s138 72 114 190c-8-22-12-42-14-62-32-6-52-22-64-46-38 22-86 24-120 14-12 26-22 54-30 94z"
        />
        <Clothes wide={272} color={cloth.sky} shadow={shadow} isHead={isHead}>
          <path fill={cloth.paper} d="M336 566l64 84-54 62-54-104zM464 566l-64 84 54 62 54-104z" />
          <path {...line} d="M400 656v344" />
          <g fill={cloth.paper}>
            <circle cx="400" cy="744" r="7" />
            <circle cx="400" cy="836" r="7" />
            <circle cx="400" cy="928" r="7" />
          </g>
        </Clothes>
      </>
    ),
  },
  // A scarf over the head and the shoulders, a coat.
  {
    wall: walls.rose,
    draw: ({ shadow }, isHead) => (
      <>
        <Clothes wide={250} color={cloth.ink} shadow={shadow} isHead={isHead} />
        <path
          fill={cloth.blue}
          d="M254 330c-12-134 54-216 146-216s158 82 146 216c-6 96 14 178 74 250 6 96-116 170-220 170s-226-74-220-170c60-72 80-154 74-250z"
        />
        <path
          fill={shadow}
          d="M254 330c-12-134 54-216 146-216s158 82 146 216c-6 96 14 178 74 250 6 96-116 170-220 170s-226-74-220-170c60-72 80-154 74-250z"
        />
        <path
          fill={skins[2]}
          d="M306 314c0-84 36-130 94-130s94 46 94 130-42 152-94 152-94-68-94-152z"
        />
        <path
          fill={c.deep}
          opacity="0.13"
          d="M454 202c26 22 40 62 40 112 0 84-42 152-94 152 52-24 76-82 76-150 0-46-8-86-22-114z"
        />
        <path
          {...line}
          d="M286 470c40 74 150 96 268 58M250 560c70 74 190 92 330 34M330 150c-40 34-58 84-56 144"
        />
      </>
    ),
  },
  // No hair, a dark beard, a high collar.
  {
    wall: walls.dusk,
    draw: ({ shadow }, isHead) => (
      <>
        <Head skin={skins[4]} />
        <path
          fill={skins[4]}
          d="M298 290c-8-92 38-142 102-142s110 50 102 142c-60-20-144-20-204 0z"
        />
        <ellipse
          cx="362"
          cy="206"
          rx="34"
          ry="18"
          fill="white"
          opacity="0.14"
          transform="rotate(-32 362 206)"
        />
        <path
          fill={hairs.black}
          d="M294 330c10 26 20 46 36 62 24-18 48-24 70-18 22-6 46 0 70 18 16-16 26-36 36-62 4 96-36 172-106 172s-110-76-106-172z"
        />
        <Clothes wide={280} color={cloth.ink} shadow={shadow} isHead={isHead}>
          <path fill={cloth.ink} d="M340 500c38 24 82 24 120 0l14 96c-46 34-102 34-148 0z" />
          <path fill={shadow} d="M340 500c38 24 82 24 120 0l14 96c-46 34-102 34-148 0z" />
          <path
            fill="none"
            stroke="white"
            strokeOpacity="0.16"
            strokeWidth="6"
            d="M336 540c40 26 88 26 128 0"
          />
        </Clothes>
      </>
    ),
  },
  // Hair in a knot, a blouse with an open neck.
  {
    wall: walls.cream,
    draw: ({ shadow }, isHead) => (
      <>
        <circle cx="416" cy="96" r="62" fill={hairs.copper} />
        <path {...line} d="M382 88c22-24 52-24 70 0M386 112c20 16 44 16 62 0" />
        <Head skin={skins[1]} />
        <Clothes wide={236} color={cloth.blue} shadow={shadow} isHead={isHead}>
          <path fill={skins[1]} d="M336 568l64 158 64-158c-20 26-108 26-128 0z" />
          <path
            fill="none"
            stroke={cloth.paper}
            strokeWidth="12"
            strokeLinejoin="round"
            d="M334 570l66 162 66-162"
          />
        </Clothes>
        <path
          fill={hairs.copper}
          d="M284 330c-20-118 32-190 118-190 84 0 134 72 114 190-8-56-40-100-112-108-72 6-110 50-120 108z"
        />
        <g fill={cloth.sand}>
          <circle cx="291" cy="378" r="11" />
          <circle cx="509" cy="378" r="11" />
        </g>
      </>
    ),
  },
  // Round, thick curls, a jumper with a hood.
  {
    wall: walls.rose,
    draw: ({ shadow }, isHead) => (
      <>
        <g fill={hairs.black}>
          <circle cx="400" cy="250" r="176" />
          <circle cx="248" cy="250" r="66" />
          <circle cx="552" cy="250" r="66" />
          <circle cx="262" cy="342" r="58" />
          <circle cx="538" cy="342" r="58" />
          <circle cx="306" cy="140" r="64" />
          <circle cx="494" cy="140" r="64" />
          <circle cx="400" cy="104" r="66" />
        </g>
        <path fill={cloth.clay} d="M268 640c-10-86 30-124 132-124s142 38 132 124z" />
        <Head skin={skins[5]} ears={false} />
        <Clothes wide={255} color={cloth.clay} shadow={shadow} isHead={isHead}>
          <path
            fill={cloth.clay}
            d="M330 566c-54 8-86 32-90 74 60 52 110 78 160 78s100-26 160-78c-4-42-36-66-90-74 2 44-28 76-70 76s-72-32-70-76z"
          />
          <path
            fill={c.deep}
            opacity="0.16"
            d="M330 566c2 44-2 60 70 104 72-44 68-60 70-104 2 44-28 76-70 76s-72-32-70-76z"
          />
          <path {...line} stroke={cloth.paper} strokeOpacity="1" d="M366 690v96M434 690v82" />
        </Clothes>
        <path
          fill={hairs.black}
          d="M290 322c0-116 46-166 110-166s110 50 110 166c-10-46-26-74-52-92-30 14-86 14-116 0-26 18-42 46-52 92z"
        />
      </>
    ),
  },
  // Long, straight hair, a jacket over a plain shirt.
  {
    wall: walls.cream,
    draw: ({ shadow }, isHead) => (
      <>
        <path
          fill={hairs.black}
          d="M272 310c-12-120 48-186 128-186s140 66 128 186l26 400c-60 24-100 10-110-40H356c-10 50-50 64-110 40z"
        />
        <Head skin={skins[2]} ears={false} />
        <Clothes wide={245} color={cloth.paper} shadow={shadow} isHead={isHead}>
          <Side wide={245} color={cloth.ink} inner="l64 238v190" />
          <path
            fill="none"
            stroke="white"
            strokeOpacity="0.22"
            strokeWidth="6"
            strokeLinejoin="round"
            d="M292 612l-14 62 34 26-20 30 104 168M508 612l14 62-34 26 20 30-104 168"
          />
        </Clothes>
        <path
          fill={hairs.black}
          d="M280 420c-30-160 18-272 120-272s150 112 120 272c-4-84-40-148-120-206-80 58-116 122-120 206z"
        />
      </>
    ),
  },
  // A knitted cap, a jacket with a zip.
  {
    wall: walls.dusk,
    draw: ({ shadow }, isHead) => (
      <>
        <path
          fill={hairs.sand}
          d="M280 250h240c10 70 4 130-14 176-8-40-12-70-14-100H308c-2 30-6 60-14 100-18-46-24-106-14-176z"
        />
        <Head skin={skins[0]} />
        <Clothes wide={265} color={cloth.blue} shadow={shadow} isHead={isHead}>
          <path
            fill={cloth.blue}
            d="M332 548c-22 18-34 46-34 84l102 60 102-60c0-38-12-66-34-84-6 44-30 72-68 72s-62-28-68-72z"
          />
          <path
            fill={c.deep}
            opacity="0.22"
            d="M332 548c-22 18-34 46-34 84l102 60 102-60c0-38-12-66-34-84-6 44-30 72-68 72s-62-28-68-72z"
          />
          <path
            fill="none"
            stroke={cloth.paper}
            strokeWidth="8"
            strokeDasharray="10 7"
            d="M400 692v308"
          />
          <path fill={cloth.sand} d="M392 700h16v34h-16z" />
        </Clothes>
        <path fill={cloth.clay} d="M276 236c-6-86 50-142 124-142s130 56 124 142z" />
        <path fill={shadow} d="M276 236c-6-86 50-142 124-142s130 56 124 142z" />
        <path {...line} d="M330 222c-2-50 10-86 32-112M400 222V104M470 222c2-50-10-86-32-112" />
        <rect x="264" y="222" width="272" height="56" rx="24" fill={cloth.clay} />
        <rect x="264" y="222" width="272" height="56" rx="24" fill={c.deep} opacity="0.12" />
      </>
    ),
  },
  // White hair to the chin with a fringe, round glasses, a cardigan.
  {
    wall: walls.air,
    draw: ({ shadow }, isHead) => (
      <>
        <path
          fill={hairs.white}
          d="M264 310c-14-122 48-190 136-190s150 68 136 190c-4 52 22 86 12 138-12 40-66 40-90-4H342c-24 44-78 44-90 4-10-52 16-86 12-138z"
        />
        <Head skin={skins[3]} ears={false} />
        <Clothes wide={253} color={cloth.paper} shadow={shadow} isHead={isHead}>
          <Side wide={253} color={cloth.sky} inner="c10 110 34 200 38 428" />
          <g fill={cloth.ink}>
            <circle cx="358" cy="800" r="9" />
            <circle cx="364" cy="890" r="9" />
          </g>
        </Clothes>
        <path
          fill={hairs.white}
          d="M282 400c-34-160 16-256 122-256 98 0 146 96 114 256-4-70-18-122-46-158-64 6-112-10-142-44-24 46-42 116-48 202z"
        />
        <path {...line} d="M340 176c-20 30-36 70-44 124M360 170c40 32 84 46 128 44" />
        <g fill="white" fillOpacity="0.2" stroke={cloth.ink} strokeWidth="8">
          <circle cx="352" cy="338" r="36" />
          <circle cx="448" cy="338" r="36" />
          <path fill="none" d="M388 332c8-6 16-6 24 0" />
        </g>
      </>
    ),
  },
  // A turban, a full beard, a shirt with a small collar.
  {
    wall: walls.dusk,
    draw: ({ shadow }, isHead) => (
      <>
        <Head skin={skins[3]} />
        <path
          fill={hairs.black}
          d="M292 320c10 30 20 52 38 68 24-20 48-26 70-18 22-8 46-2 70 18 18-16 28-38 38-68 10 122-28 214-108 214s-118-92-108-214z"
        />
        <Clothes wide={268} color={cloth.paper} shadow={shadow} isHead={isHead}>
          <path
            fill={cloth.paper}
            d="M334 566c-14 14-20 34-18 60l84 34 84-34c2-26-4-46-18-60-14 40-38 56-66 56s-52-16-66-56z"
          />
          <path {...line} d="M316 626l84 34 84-34M400 660v220" />
        </Clothes>
        <path fill={hairs.black} d="M330 480c40 50 100 50 140 0-4 60-30 96-70 96s-66-36-70-96z" />
        <path
          fill={cloth.clay}
          d="M266 296c-44-116 30-214 134-214s178 98 134 214c-22-44-64-72-134-88-70 16-112 44-134 88z"
        />
        <path
          fill={shadow}
          d="M266 296c-44-116 30-214 134-214s178 98 134 214c-22-44-64-72-134-88-70 16-112 44-134 88z"
        />
        <path
          {...line}
          d="M264 250c40-64 94-102 168-116M276 194c34-44 74-72 122-86M400 208c52-6 94-26 124-60M444 218c36-4 66-16 92-34"
        />
      </>
    ),
  },
  // A plait over the shoulder, straps over a striped shirt.
  {
    wall: walls.rose,
    draw: ({ shadow }, isHead) => (
      <>
        <path
          fill={hairs.chestnut}
          d="M274 316c-14-122 44-188 126-188s140 66 126 188c-4 44-6 84-26 124H300c-20-40-22-80-26-124z"
        />
        <Head skin={skins[0]} ears={false} />
        <Clothes wide={241} color={cloth.paper} shadow={shadow} isHead={isHead}>
          <path
            fill="none"
            stroke={cloth.clay}
            strokeWidth="14"
            d="M200 664c120 44 280 44 400 0M176 730c130 48 318 48 448 0M164 800c130 48 342 48 472 0"
          />
          <path fill={cloth.ink} d="M276 616l48-22 22 218h108l22-218 48 22 24 246v138H252V862z" />
          <g fill={cloth.sand}>
            <circle cx="324" cy="826" r="13" />
            <circle cx="476" cy="826" r="13" />
          </g>
        </Clothes>
        <path
          fill={hairs.chestnut}
          d="M284 370c-24-136 20-224 116-224 98 0 142 88 116 224-10-66-46-118-94-152-46 46-114 72-138 152z"
        />
        <g fill={hairs.chestnut}>
          <ellipse cx="500" cy="470" rx="38" ry="46" transform="rotate(16 500 470)" />
          <ellipse cx="514" cy="540" rx="36" ry="46" transform="rotate(-14 514 540)" />
          <ellipse cx="510" cy="610" rx="34" ry="44" transform="rotate(16 510 610)" />
          <ellipse cx="520" cy="678" rx="30" ry="42" transform="rotate(-12 520 678)" />
          <path d="M498 724h44l-14 84h-18z" />
        </g>
        <path {...line} d="M478 452l46 34M544 528l-52 30M486 596l48 32M548 666l-48 28" />
        <rect x="496" y="714" width="48" height="18" rx="9" fill={cloth.clay} />
      </>
    ),
  },
  // Short hair combed to one side, an open shirt over a plain one.
  {
    wall: walls.cream,
    draw: ({ shadow }, isHead) => (
      <>
        <Head skin={skins[5]} />
        <Clothes wide={285} color={cloth.paper} shadow={shadow} isHead={isHead}>
          <path
            fill="none"
            stroke={c.deep}
            strokeOpacity="0.16"
            strokeWidth="14"
            d="M333 582c24 52 110 52 134 0"
          />
          <Side wide={285} color={cloth.sand} inner="c20 120 26 260 22 428" />
          <path
            {...line}
            fill={cloth.sand}
            strokeLinejoin="round"
            d="M334 570l-70 56 74 118 18-90zM466 570l70 56-74 118-18-90z"
          />
        </Clothes>
        <path
          fill={hairs.black}
          d="M288 326c-28-118 16-190 114-190s140 68 112 190c-4-34-12-62-24-84-58 6-110-4-148-30-24 24-42 62-54 114z"
        />
      </>
    ),
  },
];
