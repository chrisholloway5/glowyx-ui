import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useId,
} from "react";
import { type Picture, SamplePicture } from "./sample-pictures.js";

/**
 * Sixteen goods drawn for this library, so that no shop template needs a product photograph from
 * somewhere else. No "use client": a server draws them, and a page carries none of their code.
 *
 * Every drawing is 800 by 1000. What matters stands between 100 and 900 from the top, so a square crop
 * takes nothing away. A good is drawn once: its other views are that drawing with other details, close
 * up, or set into a room, on a table, beside a hand or a door. There is no filter and no blur in it:
 * they cost frames on phones.
 */

const color = "var(--glowyx-good-color)";
const mix = (one: string, percent: number, other: string) =>
  `color-mix(in oklab, ${one} ${percent}%, ${other})`;

// What the goods and the rooms are made of keeps its own colour in every theme, as `color` does.
const wood = "oklch(0.72 0.07 65)";
const darkWood = "oklch(0.55 0.065 55)";
const metal = "oklch(0.72 0.012 260)";
const darkMetal = "oklch(0.42 0.015 260)";
const cream = "oklch(0.95 0.018 85)";
const paper = "oklch(0.97 0.008 90)";
const clay = "oklch(0.7 0.075 50)";
const leaf = "oklch(0.58 0.1 150)";
const darkLeaf = "oklch(0.45 0.085 155)";
const crust = "oklch(0.68 0.105 62)";
const darkCrust = "oklch(0.53 0.095 52)";
const skin = "oklch(0.7 0.07 52)";
const ink = "oklch(0.24 0.015 265)";

// The ground is the theme's: a shade off the card, and dark in dark mode.
const ground = mix("var(--foreground)", 7, "var(--card)");
const wall = mix(wood, 9, ground);
const floor = mix(wood, 34, ground);
const lamplight = `color-mix(in oklab, white, oklch(0.88 0.09 80) calc(var(--glow-dark, 0) * 100%))`;

/** The light on an empty ground: a glow in a dark page would be louder than the good. */
const softer: CSSProperties = { opacity: "calc(1 - 0.85 * var(--glow-dark, 0))" };

/** What is white in a room by day is dim in the evening, or it would be the brightest thing there. */
const dimmer: CSSProperties = { opacity: "calc(1 - 0.6 * var(--glow-dark, 0))" };

/** The gradients of one picture, as `fill` takes them. */
interface Fills {
  /** The good's colour, lit from the start side. */
  body: string;
  /** Shadow that comes in from the side away from the light, over any colour. */
  shade: string;
  /** What lies under a thing that stands. */
  contact: string;
  /** Light that ends in nothing, from the middle. */
  halo: string;
}

type Side = "front" | "back";

/** A line in the good that shows on a black coat and on a white one: it is dark, with a light edge. */
const seam = (d: string, width = 5) => (
  <g fill="none" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
    <path stroke="white" strokeOpacity="0.28" d={d} transform="translate(3 3)" />
    <path stroke="black" strokeOpacity="0.34" d={d} />
  </g>
);

/** A shadow on the wall behind a thing that hangs or lies. */
const cast = (d: string) => <path fill="black" opacity="0.1" d={d} transform="translate(20 22)" />;

const contact = ({ contact }: Fills, x: number, y: number, rx: number, ry = 20) => (
  <ellipse fill={contact} cx={x} cy={y} rx={rx} ry={ry} />
);

/** The same drawing on the other side of the middle. */
const mirrored = (children: ReactNode) => <g transform="matrix(-1 0 0 1 800 0)">{children}</g>;

type Material = "weave" | "grain" | "speckle";

interface Good {
  /** The first word of the label. */
  label: string;
  draw: (fills: Fills, side: Side) => ReactNode;
  /** The outline of what `color` colours, for the material that is drawn into it close up. */
  body: string;
  material: Material;
  /** The part that is seen close up: its corner, and its width. */
  crop: readonly [x: number, y: number, width: number];
  /** The room it takes in the drawing: it stands on the last. */
  box: readonly [left: number, top: number, right: number, foot: number];
  /** How high it is in life, in centimetres: it is drawn beside a hand or a door by it. */
  height: number;
  /** What it stands beside to show its size. */
  beside: "hand" | "door";
  /** Where it is used, and how large it is there. */
  use: readonly [place: Place, size: number];
}

type Place = "wall" | "bench" | "floor" | "table";

const coat =
  "M340 226C312 250 272 262 244 278c14 84 18 154 10 242-8 100-22 190-32 270q-1 14 13 14h330q14 0 13-14c-10-80-24-170-32-270-8-88-4-158 10-242-28-16-68-28-96-52-30 26-90 26-120 0z";
const coatSleeve = "M250 274c-34 12-46 42-54 82l-50 272q-2 13 11 16l50 9q13 2 16-11l42-196z";
const shirt =
  "M338 232c-34 26-74 38-108 52 10 70 24 130 22 200l-6 280q0 14 14 14h280q14 0 14-14l-6-280c-2-70 12-130 22-200-34-14-74-26-108-52-34 30-90 30-124 0z";
const shirtSleeve = "M240 280c-42 14-62 42-76 82l-40 122q-4 13 9 17l84 24q13 3 17-10l28-91z";
const shoe =
  "M186 470c44 20 104 14 142-24 56 58 122 100 212 122 74 18 112 44 118 100H178c-14-66-12-136 8-198z";
const bag = "M208 408h384q14 0 16 14l34 350q2 30-28 30H186q-30 0-28-30l34-350q2-14 16-14z";
const bowl = "M156 500c6 150 98 252 206 266h76c108-14 200-116 206-266z";
const mug = "M232 400h276v296q0 78-78 78H310q-78 0-78-78z";
const shade = "M452 236c62-34 142-4 168 62l44 114-230 88-44-114c-22-60 0-120 62-150z";
const seat = "M196 566q4-26 32-26h344q28 0 32 26l10 44q4 28-26 28H212q-30 0-26-28z";
const back = "M238 214q160-44 324 0 18 6 18 24v132q0 20-20 20H240q-20 0-20-20V238q0-18 18-24z";
const blanket =
  "M208 384h384q42 0 42 46t-20 46q28 8 28 52t-22 50q30 8 30 58 0 60-52 60H210q-52 0-52-58 0-50 30-60-22-8-22-50t28-52q-28-4-28-48 0-44 42-44z";
const bottle =
  "M356 330h88v26c0 34 66 48 66 118v292q0 38-38 38H328q-38 0-38-38V474c0-70 66-84 66-118z";
const book = "M262 224h298q18 0 18 18v520q0 18-18 18H262z";
const pot = "M268 590h264l-26 190q-4 24-28 24H322q-24 0-28-24z";
const frame = "M250 622l96-190h176l-134 190zM346 432l42 190M522 432l68 190M508 392l14 40";
const cloth =
  "M110 728c26-44 66-76 118-88h352c50 12 88 44 112 88-14 30-30 48-58 64-90 14-130-4-214 4s-150 10-256-4c-28-16-42-36-54-64z";
const loaf =
  "M172 640c-10-130 100-196 230-196s238 60 230 190c-4 60-60 76-116 78H280c-60-2-104-16-108-72z";
const plum = "M0-86c50-34 104 8 104 72S54 92 0 92s-104-42-104-106 54-106 104-72z";
const fruit =
  "M296 552c50-34 104 8 104 72s-50 106-104 106-104-42-104-106 54-106 104-72zM504 552c50-34 104 8 104 72s-50 106-104 106-104-42-104-106 54-106 104-72z";
const soup = "M204 590a196 78 0 1 0 392 0 196 78 0 1 0-392 0z";

const goods = {
  coat: {
    label: "Coat",
    body: coat,
    material: "weave",
    crop: [330, 210, 250],
    box: [148, 170, 652, 804],
    height: 105,
    beside: "door",
    use: ["wall", 0.78],
    draw: ({ body }, side) => (
      <>
        {cast(coat)}
        <path
          fill="none"
          stroke={darkMetal}
          strokeWidth="8"
          strokeLinecap="round"
          d="M400 232v-24c0-12 22-14 22-34a22 22 0 0 0-44 0"
        />
        <path fill={body} d={coatSleeve} />
        {mirrored(<path fill={mix(color, 80, "black")} d={coatSleeve} />)}
        {side === "front" && (
          <path
            fill={mix(color, 52, "black")}
            d="M330 236c10-46 130-46 140 0-20 44-120 44-140 0z"
          />
        )}
        <path fill={body} d={coat} />
        {side === "front" ? (
          <>
            <path
              fill={mix(color, 88, "white")}
              d="M340 226c-18 12-26 28-26 46l62 44 34-34c-30-6-56-26-70-56zM460 226c18 12 26 28 26 46l-54 44-22-34c20-10 38-30 50-56z"
            />
            {seam(
              "M340 226c-18 12-26 28-26 46l62 44 34-34M460 226c18 12 26 28 26 46l-54 44-22-34M410 284v518M446 306v496M266 560l76 16v26l-78-16M534 560l-60 16v26l62-16",
            )}
            <g fill={darkMetal}>
              {[356, 450, 544, 638].map((y) => (
                <circle key={y} cx="428" cy={y} r="8" />
              ))}
            </g>
          </>
        ) : (
          <>
            <path
              fill={mix(color, 88, "white")}
              d="M318 240c50-24 114-24 164 0 8 66-20 120-82 132-62-12-90-66-82-132z"
            />
            {seam(
              "M318 240c-8 66 20 120 82 132 62-12 90-66 82-132M252 356c40 28 90 42 148 42s108-14 148-42M400 398v404M400 640l-14 162M286 548h228v22H286z",
            )}
          </>
        )}
        {seam("M256 380l-4 132M546 380l2 132", 4)}
      </>
    ),
  },
  shirt: {
    label: "Shirt",
    body: shirt,
    material: "weave",
    crop: [322, 214, 240],
    box: [110, 170, 690, 778],
    height: 74,
    beside: "door",
    use: ["wall", 0.7],
    draw: ({ body }, side) => (
      <>
        {cast(shirt)}
        <path
          fill="none"
          stroke={darkMetal}
          strokeWidth="8"
          strokeLinecap="round"
          d="M400 236v-28c0-12 22-14 22-34a22 22 0 0 0-44 0"
        />
        <path fill={body} d={shirtSleeve} />
        {mirrored(<path fill={mix(color, 84, "black")} d={shirtSleeve} />)}
        {side === "front" && (
          <path
            fill={mix(color, 56, "black")}
            d="M332 240c10-36 126-36 136 0-20 50-116 50-136 0z"
          />
        )}
        <path fill={body} d={shirt} />
        {side === "front" ? (
          <>
            <path
              fill={mix(color, 84, "white")}
              d="M338 232c-10 6-14 14-14 26l44 62 32-46c-28-6-48-20-62-42zM462 232c10 6 14 14 14 26l-44 62-32-46c28-6 48-20 62-42z"
            />
            {seam(
              "M338 232c-10 6-14 14-14 26l44 62 32-46 32 46 44-62c0-12-4-20-14-26M386 294v482M414 294v482M452 410h76v72l-38 20-38-20z",
              4,
            )}
            <g fill={paper} stroke="black" strokeOpacity="0.25" strokeWidth="2">
              {[330, 424, 518, 612, 706].map((y) => (
                <circle key={y} cx="400" cy={y} r="7" />
              ))}
            </g>
          </>
        ) : (
          <>
            <path
              fill={mix(color, 84, "white")}
              d="M324 246c50-26 102-26 152 0l-10 36c-44 14-88 14-132 0z"
            />
            {seam(
              "M324 246l10 36c44 14 88 14 132 0l10-36M246 350c100 20 208 20 308 0M384 362l-4 414M416 362l4 414",
              4,
            )}
          </>
        )}
        {seam("M236 306c12 60 20 108 18 168M564 306c-12 60-20 108-18 168M250 752h300", 4)}
      </>
    ),
  },
  shoe: {
    label: "Shoe",
    body: shoe,
    material: "grain",
    crop: [300, 450, 260],
    box: [162, 440, 672, 730],
    height: 11,
    beside: "hand",
    use: ["bench", 0.62],
    draw: (fills, side) => {
      const drawn = (
        <>
          <path fill={mix(color, 50, "black")} d="M190 470c30-30 104-52 140-24l-10 40-124 16z" />
          <path fill={fills.body} d={shoe} />
          <path fill={fills.shade} d={shoe} />
          <path
            fill={cream}
            d="M170 660h484q18 0 18 18v18q0 34-34 34H196q-34 0-34-34v-28q0-8 8-8z"
          />
          {seam("M164 692h506", 3)}
          {side === "front" ? (
            <>
              {seam(
                "M540 568c-26 24-38 56-36 92M186 566c34 4 64 34 70 94M258 482c8 70 60 130 146 178",
              )}
              <g fill="none" stroke={cream} strokeWidth="13" strokeLinecap="round">
                <path d="M340 486l54-22M378 520l52-28M420 550l48-30M462 574l44-30" />
              </g>
            </>
          ) : (
            <>
              {seam("M540 568c-26 24-38 56-36 92M196 520h120l64 140M186 600h166")}
              <path fill={mix(color, 60, "white")} d="M178 540h26v104h-26z" />
            </>
          )}
        </>
      );
      return (
        <>
          {contact(fills, 420, 730, 330)}
          {side === "front" ? drawn : mirrored(drawn)}
        </>
      );
    },
  },
  bag: {
    label: "Bag",
    body: bag,
    material: "grain",
    crop: [270, 380, 260],
    box: [156, 220, 644, 802],
    height: 42,
    beside: "hand",
    use: ["bench", 0.64],
    draw: (fills, side) => (
      <>
        {contact(fills, 400, 802, 310)}
        <path
          fill="none"
          stroke={mix(color, 56, "black")}
          strokeWidth="22"
          d="M320 440V330c0-120 160-120 160 0v110"
        />
        <path fill={fills.body} d={bag} />
        <path fill={fills.shade} d={bag} />
        {side === "front" ? (
          <>
            <path
              fill={mix(color, 86, "white")}
              d="M200 408h400l10 104c-10 76-90 108-210 108S200 588 190 512z"
            />
            {seam("M190 512c10 76 90 108 210 108s200-32 210-108M178 768h444")}
            <path fill={mix(color, 62, "black")} d="M374 560h52v100q0 12-12 12h-28q-12 0-12-12z" />
            <rect
              fill="none"
              stroke={metal}
              strokeWidth="9"
              x="368"
              y="596"
              width="64"
              height="44"
              rx="8"
            />
          </>
        ) : (
          <>
            {seam("M178 768h444M234 540h332v170H234zM234 576h332")}
            <path fill={metal} d="M250 568h40v16h-40z" />
          </>
        )}
        <path
          fill="none"
          stroke={mix(color, 72, "black")}
          strokeWidth="22"
          strokeLinecap="round"
          d="M300 470V340c0-150 200-150 200 0v130"
        />
        <g fill={metal}>
          <circle cx="300" cy="470" r="9" />
          <circle cx="500" cy="470" r="9" />
        </g>
      </>
    ),
  },
  bowl: {
    label: "Bowl",
    body: bowl,
    material: "speckle",
    crop: [390, 470, 250],
    box: [156, 448, 644, 790],
    height: 9,
    beside: "hand",
    use: ["table", 0.7],
    draw: (fills, side) =>
      side === "front" ? (
        <>
          {contact(fills, 400, 790, 210)}
          <path fill={clay} d="M326 744h148l-10 42q-2 6-10 6H346q-8 0-10-6z" />
          <path fill={fills.body} d={bowl} />
          <path
            fill={clay}
            d="M250 700c36 38 76 60 112 66h76c36-6 76-28 112-66-90 34-210 34-300 0z"
          />
          <path fill={fills.shade} d={bowl} />
          <ellipse fill={mix(color, 74, "white")} cx="400" cy="500" rx="244" ry="54" />
          <ellipse fill={mix(color, 66, "black")} cx="400" cy="504" rx="226" ry="44" />
          <path
            fill={mix(color, 88, "black")}
            d="M182 520c70-34 366-34 436 0-40 38-396 38-436 0z"
          />
          <path
            fill="none"
            stroke="white"
            strokeOpacity="0.4"
            strokeWidth="14"
            strokeLinecap="round"
            d="M204 588c14 46 38 82 68 108"
          />
        </>
      ) : (
        <>
          {contact(fills, 400, 786, 300)}
          <g transform="translate(0 1284) scale(1 -1)">
            <path fill={fills.body} d={bowl} />
            <path fill={fills.shade} d={bowl} />
          </g>
          <path fill={clay} d="M250 584c70-54 230-54 300 0-90 30-210 30-300 0z" />
          <path fill={clay} d="M322 494h156l8 56c-40 16-132 16-172 0z" />
          <ellipse fill={mix(clay, 82, "white")} cx="400" cy="494" rx="78" ry="17" />
          <ellipse fill={mix(clay, 76, "black")} cx="400" cy="496" rx="58" ry="11" />
        </>
      ),
  },
  mug: {
    label: "Mug",
    body: mug,
    material: "speckle",
    crop: [300, 390, 230],
    box: [232, 372, 626, 776],
    height: 10,
    beside: "hand",
    use: ["table", 0.62],
    draw: (fills, side) => {
      const handle = (
        <path
          fill="none"
          stroke={mix(color, 82, "black")}
          strokeWidth="38"
          strokeLinecap="round"
          d="M508 476c150-26 150 196-8 190"
        />
      );
      return (
        <>
          {contact(fills, 380, 774, 210)}
          {side === "front" ? handle : <g transform="translate(-60 0)">{mirrored(handle)}</g>}
          <path fill={fills.body} d={mug} />
          {side === "front" && (
            <path
              fill={clay}
              d="M232 640c60 26 90-6 140 8s86 22 136-6v54q0 78-78 78H310q-78 0-78-78z"
            />
          )}
          <path fill={fills.shade} d={mug} />
          <ellipse fill={mix(color, 74, "white")} cx="370" cy="400" rx="138" ry="28" />
          <ellipse fill={mix(color, 56, "black")} cx="370" cy="403" rx="122" ry="20" />
          <path
            fill="none"
            stroke="white"
            strokeOpacity="0.4"
            strokeWidth="13"
            strokeLinecap="round"
            d="M262 462v150"
          />
        </>
      );
    },
  },
  lamp: {
    label: "Lamp",
    body: shade,
    material: "speckle",
    crop: [390, 220, 250],
    box: [190, 216, 712, 806],
    height: 48,
    beside: "hand",
    use: ["table", 0.84],
    draw: (fills, side) => {
      const drawn = (
        <>
          {contact(fills, 320, 806, 190)}
          <path fill={darkMetal} d="M190 790q0-26 130-26t130 26q0 18-130 18t-130-18z" />
          <ellipse fill={metal} cx="320" cy="784" rx="122" ry="16" />
          <path
            fill="none"
            stroke={darkMetal}
            strokeWidth="16"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M320 776l-76-254 218-178"
          />
          <circle fill={metal} cx="244" cy="522" r="22" />
          <circle fill={metal} cx="320" cy="770" r="18" />
          <path fill={mix(color, 70, "black")} d="M416 266l42-34 24 34-44 34z" />
          <path fill={fills.body} d={shade} />
          <path fill={fills.shade} d={shade} />
        </>
      );
      return side === "front" ? (
        <>
          <g style={{ opacity: "calc(0.25 + 0.5 * var(--glow-dark, 0))" }}>
            <circle fill={fills.halo} cx="580" cy="560" r="230" />
          </g>
          {drawn}
          <ellipse
            fill="oklch(0.93 0.09 92)"
            cx="549"
            cy="456"
            rx="122"
            ry="26"
            transform="rotate(-21 549 456)"
          />
        </>
      ) : (
        mirrored(
          <>
            {drawn}
            {seam("M480 300l24-10M494 332l24-10M508 364l24-10")}
            <path
              fill="none"
              stroke={darkMetal}
              strokeWidth="7"
              strokeLinecap="round"
              d="M452 236c-60-10-150 90-206 250"
            />
          </>,
        )
      );
    },
  },
  chair: {
    label: "Chair",
    body: `${back}${seat}`,
    material: "weave",
    crop: [330, 200, 250],
    box: [182, 200, 618, 824],
    height: 82,
    beside: "door",
    use: ["floor", 0.84],
    draw: (fills, side) => {
      const seatPart = (
        <>
          <path fill={fills.body} d={seat} />
          <path fill={fills.shade} d={seat} />
          {seam("M194 606h412", 4)}
        </>
      );
      return (
        <>
          {contact(fills, 400, 818, 270, 24)}
          <path fill={darkWood} d="M270 630h24l-12 156h-20zM506 630h24l8 156h-20z" />
          {side === "back" && seatPart}
          <path fill={darkWood} d="M250 340h30v250h-30zM520 340h30v250h-30z" />
          <path fill={fills.body} d={back} />
          <path fill={fills.shade} d={back} />
          {side === "front" ? (
            seam("M246 366h308M400 206v160", 4)
          ) : (
            <>
              <path fill={wood} d="M262 262h276v26H262zM262 326h276v26H262z" />
              <path fill={wood} d="M246 206h34v390h-34zM520 206h34v390h-34z" />
            </>
          )}
          {side === "front" && seatPart}
          <path fill={wood} d="M210 636h36l-22 182h-24zM554 636h36l10 182h-24z" />
          <path fill={wood} d="M224 726h352v18H224z" />
        </>
      );
    },
  },
  blanket: {
    label: "Blanket",
    body: blanket,
    material: "weave",
    crop: [180, 372, 260],
    box: [156, 380, 644, 696],
    height: 24,
    beside: "hand",
    use: ["bench", 0.7],
    draw: (fills, side) => (
      <>
        {contact(fills, 400, 696, 310, 22)}
        <path fill={fills.body} d={blanket} />
        <path fill={fills.shade} d={blanket} />
        {seam("M196 476h418M196 578h424", 6)}
        {side === "front" ? (
          <>
            <path
              fill="none"
              stroke={cream}
              strokeWidth="13"
              d="M462 384v92M496 384v92M462 486v90M496 486v90M462 588v108M496 588v108"
            />
            <path
              fill="none"
              stroke={cream}
              strokeWidth="5"
              d="M479 384v92M479 486v90M479 588v108"
            />
          </>
        ) : (
          <>
            <path
              fill="none"
              stroke={mix(color, 60, "white")}
              strokeWidth="7"
              strokeLinecap="round"
              d={Array.from({ length: 21 }, (_, i) => `M${184 + i * 21.6} 470v40`).join("")}
            />
            {seam("M186 466h430", 4)}
          </>
        )}
      </>
    ),
  },
  bottle: {
    label: "Bottle",
    body: bottle,
    material: "speckle",
    crop: [286, 330, 230],
    box: [290, 236, 510, 804],
    height: 25,
    beside: "hand",
    use: ["table", 0.74],
    draw: (fills, side) => (
      <>
        {contact(fills, 400, 802, 170)}
        <path fill={fills.body} d={bottle} />
        <path fill={fills.shade} d={bottle} />
        {seam("M290 772h220", 4)}
        <path fill={wood} d="M350 250q0-14 14-14h72q14 0 14 14v74H350z" />
        <path fill={darkWood} d="M350 296h100v12H350z" />
        <path fill={metal} d="M346 324h108v18H346z" />
        {side === "front" ? (
          <>
            <path
              fill="none"
              stroke={darkMetal}
              strokeWidth="11"
              strokeLinejoin="round"
              d="M358 252c-6-60 90-60 84 0"
            />
            <circle fill="white" opacity="0.5" cx="400" cy="570" r="34" />
            <path fill={color} d="M400 546c18 22 22 42 0 48-22-6-18-26 0-48z" />
          </>
        ) : (
          seam("M400 476v230M384 706h32", 4)
        )}
        <path
          fill="none"
          stroke="white"
          strokeOpacity="0.42"
          strokeWidth="13"
          strokeLinecap="round"
          d="M322 486v220"
        />
      </>
    ),
  },
  book: {
    label: "Book",
    body: book,
    material: "weave",
    crop: [230, 212, 240],
    box: [222, 224, 578, 792],
    height: 24,
    beside: "hand",
    use: ["table", 0.7],
    draw: (fills, side) => {
      const drawn = (
        <>
          <path fill={paper} d="M250 772h318l-16 18H238z" />
          {seam("M252 781h308", 2)}
          <path fill={fills.body} d={book} />
          <path
            fill={mix(color, 66, "black")}
            d="M236 224h34v556h-34q-14 0-14-14V238q0-14 14-14z"
          />
          <path fill={fills.shade} d={book} />
          {seam("M284 226v552", 4)}
        </>
      );
      return (
        <>
          {contact(fills, 400, 792, 230)}
          {side === "front" ? (
            <>
              {drawn}
              <circle fill="oklch(0.9 0.11 88)" cx="470" cy="394" r="54" />
              <path
                fill={mix(color, 30, "white")}
                d="M316 594c50-90 90-90 132-20 34-50 62-40 98 20v118H316z"
              />
              <path fill={mix(color, 58, "black")} d="M316 650c70-50 150-40 230-8v70H316z" />
            </>
          ) : (
            <>
              {mirrored(drawn)}
              <path
                fill="none"
                stroke="white"
                strokeOpacity="0.55"
                strokeWidth="9"
                strokeLinecap="round"
                d="M264 312h208M264 346h186M264 380h204M264 414h120"
              />
              <rect fill={paper} x="264" y="664" width="96" height="60" rx="4" />
            </>
          )}
        </>
      );
    },
  },
  plant: {
    label: "Plant",
    body: pot,
    material: "speckle",
    crop: [262, 560, 230],
    box: [150, 190, 650, 806],
    height: 52,
    beside: "hand",
    use: ["bench", 0.7],
    draw: (fills, side) => {
      // One leaf, from its stalk upwards.
      const one = (turn: number, size: number, fill: string) => (
        <g key={turn} transform={`translate(400 600) rotate(${turn}) scale(${size})`}>
          <path
            fill={fill}
            d="M0 0c-10-60-84-120-82-216C-80-300-34-350 0-384c34 34 80 84 82 168C84-120 10-60 0 0z"
          />
          <path
            fill="none"
            stroke="white"
            strokeOpacity="0.32"
            strokeWidth="5"
            d="M0-6v-350M0-110l-52-50M0-110l52-50M0-190l-60-54M0-190l60-54M0-270l-36-34M0-270l36-34"
          />
        </g>
      );
      const leaves = (
        <>
          {[-64, 62].map((turn) => one(turn, 0.72, darkLeaf))}
          {[-34, 40].map((turn) => one(turn, 0.92, darkLeaf))}
          {one(4, 1.04, leaf)}
          {[-50, 24].map((turn) => one(turn, 0.66, leaf))}
        </>
      );
      return (
        <>
          {contact(fills, 400, 804, 180)}
          {side === "front" ? (
            leaves
          ) : (
            <>
              {mirrored(leaves)}
              {one(-12, 0.6, darkLeaf)}
            </>
          )}
          <path fill={ink} d="M280 596h240l-6 30H286z" />
          <path fill={fills.body} d={pot} />
          <path
            fill={mix(color, 86, "white")}
            d="M256 582h288q8 0 8 8v40q0 8-8 8H256q-8 0-8-8v-40q0-8 8-8z"
          />
          <path fill={fills.shade} d={pot} />
          {side === "back" && seam("M330 700h140", 4)}
        </>
      );
    },
  },
  bicycle: {
    label: "Bicycle",
    body: "",
    material: "speckle",
    crop: [280, 390, 280],
    box: [114, 336, 726, 762],
    height: 104,
    beside: "door",
    use: ["floor", 0.96],
    draw: (fills, side) => {
      const drawn = (
        <>
          {[250, 590].map((x) => (
            <g key={x} fill="none">
              <path
                stroke={metal}
                strokeWidth="3"
                d={[0, 30, 60, 90, 120, 150]
                  .map((turn) => {
                    const [dx, dy] = [
                      Math.round(118 * Math.cos((turn * Math.PI) / 180)),
                      Math.round(118 * Math.sin((turn * Math.PI) / 180)),
                    ];
                    return `M${x - dx} ${622 - dy}L${x + dx} ${622 + dy}`;
                  })
                  .join("")}
              />
              <circle stroke={ink} strokeWidth="17" cx={x} cy="622" r="128" />
              <circle stroke={cream} strokeWidth="5" cx={x} cy="622" r="117" />
              <circle fill={metal} cx={x} cy="622" r="11" />
            </g>
          ))}
          <g fill="none" strokeLinejoin="round" strokeLinecap="round">
            <path stroke={color} strokeWidth="17" d={frame} />
            <path
              stroke="white"
              strokeOpacity="0.35"
              strokeWidth="4"
              d={frame}
              transform="translate(-3 -3)"
            />
            <path stroke={metal} strokeWidth="10" d="M346 432l-14-52" />
            <path
              stroke={ink}
              strokeWidth="13"
              d="M508 392l-6-34c20-20 60-22 76 4 10 20-6 36-24 34"
            />
          </g>
          <path
            fill={darkWood}
            d="M282 372c10-22 40-14 100-16 10 0 12 12 2 16-30 10-70 24-92 20-10-2-14-10-10-20z"
          />
          {side === "front" ? (
            <>
              <path stroke={darkMetal} strokeWidth="4" d="M250 612l138-16M250 632l138 22" />
              <circle fill="none" stroke={darkMetal} strokeWidth="8" cx="388" cy="624" r="29" />
              <path
                fill="none"
                stroke={darkMetal}
                strokeWidth="11"
                strokeLinecap="round"
                d="M388 624l22 62M396 690h32"
              />
            </>
          ) : (
            <path
              fill="none"
              stroke={darkMetal}
              strokeWidth="11"
              strokeLinecap="round"
              d="M388 624l-22-62M352 560h30"
            />
          )}
        </>
      );
      return (
        <>
          {contact(fills, 250, 760, 130, 14)}
          {contact(fills, 590, 760, 130, 14)}
          {side === "front" ? drawn : <g transform="translate(40 0)">{mirrored(drawn)}</g>}
        </>
      );
    },
  },
  bread: {
    label: "Bread",
    body: loaf,
    material: "speckle",
    crop: [270, 440, 260],
    box: [110, 440, 692, 790],
    height: 13,
    beside: "hand",
    use: ["table", 0.68],
    draw: (fills, side) => {
      return (
        <>
          {contact(fills, 400, 800, 330, 22)}
          <path fill={fills.body} d={cloth} />
          <path
            fill="none"
            stroke="white"
            strokeOpacity="0.55"
            strokeWidth="7"
            d="M146 730c22-30 54-50 94-60h326c40 10 68 30 90 60-10 18-22 30-40 40-84 10-124-4-202 4s-130 8-228-4c-18-10-32-22-40-40z"
          />
          <ellipse fill="black" opacity="0.2" cx="404" cy="708" rx="236" ry="20" />
          <path fill={side === "front" ? crust : darkCrust} d={loaf} />
          {side === "front" ? (
            <>
              <g fill="oklch(0.87 0.06 80)">
                <path d="M258 500c44 14 74 52 82 104-40-14-76-56-82-104zM362 462c46 22 74 70 78 132-42-22-78-76-78-132zM470 468c40 24 62 68 64 124-38-24-66-74-64-124z" />
              </g>
              <path
                fill="none"
                stroke={darkCrust}
                strokeWidth="7"
                strokeLinecap="round"
                d="M258 500c44 14 74 52 82 104M362 462c46 22 74 70 78 132M470 468c40 24 62 68 64 124"
              />
            </>
          ) : (
            <path
              fill="none"
              stroke={mix(crust, 80, "white")}
              strokeWidth="9"
              strokeLinecap="round"
              d="M230 540h340M206 590h390M200 640h400M330 480h150"
            />
          )}
          <path fill={fills.shade} d={loaf} />
        </>
      );
    },
  },
  fruit: {
    label: "Fruit",
    body: fruit,
    material: "speckle",
    crop: [180, 500, 250],
    box: [190, 370, 608, 734],
    height: 14,
    beside: "hand",
    use: ["table", 0.72],
    draw: (fills, side) => {
      const one = (x: number, y: number, turned = false) => (
        <g transform={`translate(${x} ${y})`}>
          <path
            fill="none"
            stroke={darkWood}
            strokeWidth="9"
            strokeLinecap="round"
            d="M0-84c0-22 6-38 18-52"
          />
          {turned && <path fill={leaf} d="M12-120c26-40 66-42 96-26-22 34-58 44-96 26z" />}
          <path fill={fills.body} d={plum} />
          <path fill={fills.shade} d={plum} />
          {seam("M0-80c-22 40-26 100-8 150", 4)}
          <ellipse
            fill="white"
            opacity="0.32"
            cx="-54"
            cy="-22"
            rx="13"
            ry="28"
            transform="rotate(18 -54 -22)"
          />
        </g>
      );
      const pile = (
        <>
          {one(400, 490, true)}
          {one(296, 638)}
          {one(504, 638, true)}
        </>
      );
      return (
        <>
          {contact(fills, 400, 730, 260, 22)}
          {side === "front"
            ? pile
            : mirrored(
                <>
                  {one(296, 638)}
                  {one(504, 638)}
                  {one(400, 500, true)}
                </>,
              )}
        </>
      );
    },
  },
  dish: {
    label: "Dish",
    body: soup,
    material: "speckle",
    crop: [250, 480, 260],
    box: [118, 440, 682, 740],
    height: 9,
    beside: "hand",
    use: ["table", 0.68],
    draw: (fills, side) => (
      <>
        {contact(fills, 400, 716, 330, 34)}
        <path fill={mix(cream, 74, "black")} d="M120 590c10 80 140 136 280 136s270-56 280-136z" />
        <ellipse fill={paper} cx="400" cy="584" rx="282" ry="120" />
        <ellipse fill={mix(cream, 88, "black")} cx="400" cy="588" rx="216" ry="88" />
        <path fill={fills.body} d={soup} />
        <g transform={side === "back" ? "matrix(-1 0 0 1 800 0)" : undefined}>
          <path
            fill={mix(color, 60, "white")}
            d="M260 584c40-50 150-60 210-30 40 20 10 40-40 34-60-8-110 34-170-4z"
          />
          <path fill={leaf} d="M330 560c20-44 66-56 102-40-18 40-60 56-102 40z" />
          <path fill={darkLeaf} d="M356 566c40-22 84-12 104 18-38 18-80 12-104-18z" />
          <g fill={crust}>
            <path d="M470 600l46-14 22 26-44 18zM250 606l40-10 22 22-38 16z" />
            <path d="M392 626l44-8 14 24-44 10z" />
          </g>
          {side === "back" && (
            <path
              fill="none"
              stroke={metal}
              strokeWidth="15"
              strokeLinecap="round"
              d="M530 588l150-96"
            />
          )}
        </g>
        <path
          fill="none"
          stroke="white"
          strokeOpacity="0.7"
          strokeWidth="9"
          strokeLinecap="round"
          d="M150 560c24-46 96-74 170-84"
        />
      </>
    ),
  },
} as const satisfies Record<string, Good>;

/** What there is to draw: "coat", "bowl", "lamp" … */
export type SampleGoodName = keyof typeof goods;

export type SampleGoodView = "front" | "back" | "detail" | "in-use" | "in-scale";

/** All sixteen, clothes first and food last. */
export const sampleGoodNames = Object.keys(goods) as readonly SampleGoodName[];

/** Puts the middle of a good's foot at a place, that many times its size. */
const placed = ({ box }: Good, x: number, y: number, size: number, children: ReactNode) => (
  <g
    transform={`translate(${x} ${y}) scale(${size}) translate(${-(box[0] + box[2]) / 2} ${-box[3]})`}
  >
    {children}
  </g>
);

/** A wall and what the good hangs on, lies on or stands on in it. */
function room(fills: Fills, place: Place): ReactNode {
  if (place === "table") {
    return (
      <>
        <path fill={wall} d="M0 0h800v1000H0z" />
        <path fill={mix("white", 70, wall)} d="M470 0h330v470H470z" style={dimmer} />
        <path
          fill={mix("var(--glow-1, white)", 14, wall)}
          d="M494 0h142v446H494zM660 0h140v446H660z"
        />
        <circle fill={fills.halo} cx="640" cy="260" r="420" opacity="0.5" />
        <path fill={mix(wood, 78, ground)} d="M0 640h800v360H0z" />
        <path fill={mix(wood, 60, "white")} d="M0 634h800v12H0z" opacity="0.7" />
        <path fill={mix(cream, 80, ground)} d="M90 700h470l70 160H20z" style={dimmer} />
        <g transform="translate(620 706)">
          {contact(fills, 0, 0, 80, 14)}
          <path fill={mix(paper, 86, ground)} d="M-38-150h76L30-8q-2 8-10 8h-40q-8 0-10-8z" />
          <path
            fill="none"
            stroke={darkLeaf}
            strokeWidth="6"
            d="M-6-150c0-80-10-130-46-180M4-150c0-90 20-140 40-190"
          />
          <path
            fill={leaf}
            d="M-52-330c-34-6-52-30-50-58 34 4 52 28 50 58zM-26-262c-30 6-54-8-62-34 30-8 54 4 62 34zM44-340c-4-34 14-58 44-66 4 34-12 58-44 66zM16-250c10-28 34-42 62-36-8 30-32 42-62 36z"
          />
        </g>
      </>
    );
  }
  return (
    <>
      <path fill={wall} d="M0 0h800v1000H0z" />
      <path fill={mix("white", 30, wall)} style={dimmer} d="M80 150l300-60v440L80 610z" />
      <path fill={floor} d="M0 800h800v200H0z" />
      <path fill={mix(paper, 70, wall)} d="M0 776h800v24H0z" style={dimmer} />
      {place === "wall" && (
        <>
          <path fill={wood} d="M90 236h620v34H90z" />
          <g fill={darkWood}>
            {[170, 400, 630].map((x) => (
              <rect key={x} x={x - 9} y="240" width="18" height="40" rx="9" />
            ))}
          </g>
          <g opacity="0.7">
            <path fill={mix(clay, 58, wall)} d="M612 262h38l8 292h-50z" />
            <path fill={mix(clay, 44, wall)} d="M604 262h30l-12 214h-46z" />
          </g>
        </>
      )}
      {place === "floor" && (
        <>
          <path fill="none" stroke={wood} strokeWidth="14" d="M150 200h210v270H150z" />
          <path fill={mix(cream, 80, wall)} d="M157 207h196v256H157z" />
          <circle fill={mix(clay, 70, wall)} cx="290" cy="290" r="34" />
          <path fill={mix(leaf, 55, wall)} d="M157 400c60-50 130-50 196-10v73H157z" />
          <ellipse fill={mix(cream, 70, floor)} cx="400" cy="880" rx="400" ry="62" style={dimmer} />
        </>
      )}
      {place === "bench" && (
        <>
          <path fill="none" stroke={wood} strokeWidth="12" d="M520 190h160v200H520z" />
          <path fill={mix(clay, 40, wall)} d="M526 196h148v188H526z" />
          <path fill={darkWood} d="M130 664h34v216h-34zM636 664h34v216h-34z" />
          <path fill={wood} d="M90 640h620v36H90z" />
          <path fill={mix(wood, 70, "white")} d="M90 640h620v8H90z" />
        </>
      )}
    </>
  );
}

const heights: Readonly<Record<Place, number>> = { wall: 0, bench: 646, floor: 872, table: 760 };

function inUse(good: Good, fills: Fills): ReactNode {
  const [place, size] = good.use;
  // What hangs is held by its top, whatever its length.
  const y = place === "wall" ? 262 + (good.box[3] - good.box[1]) * size : heights[place];
  return (
    <>
      {room(fills, place)}
      {placed(good, place === "table" ? 350 : 400, y, size, good.draw(fills, "front"))}
    </>
  );
}

/** A hand of 18 centimetres, from its wrist up, as high as 180 here. */
const hand = (
  <g>
    <g fill="none" stroke={skin} strokeLinecap="round">
      <path strokeWidth="19" d="M-31-78l-9-62M-10-84l-3-82M12-84l4-76M33-76l10-54" />
      <path strokeWidth="21" d="M-28-30l-34-40" />
    </g>
    <path fill={skin} d="M-41-92q0-10 10-10h64q10 0 10 10v52q0 26-18 40v20h-50V0q-16-16-16-40z" />
    <path fill={mix(ink, 66, ground)} d="M-34 4h68v96h-68z" />
  </g>
);

/** The measure beside a good: a mark for each centimetre, or for each ten when the good is high. */
function measure(x: number, foot: number, height: number, perCm: number): ReactNode {
  const step = height > 30 ? 10 : 1;
  const top = foot - height * perCm;
  const marks = Array.from({ length: Math.floor(height / step) + 1 }, (_, i) => {
    const y = Math.round(foot - i * step * perCm);
    return `M${x} ${y}h${i % 5 ? 14 : 26}`;
  });
  return (
    <path
      fill="none"
      stroke={mix("var(--foreground)", 62, ground)}
      strokeWidth="4"
      strokeLinecap="round"
      d={`M${x} ${foot}V${Math.round(top)}h26${marks.join("")}`}
    />
  );
}

function inScale(good: Good, fills: Fills): ReactNode {
  const [left, top, right, bottom] = good.box;
  const drawn = bottom - top;
  const broad = (good.height * (right - left)) / drawn;
  const drawing = good.draw(fills, "front");
  if (good.beside === "door") {
    // A door of two metres. What hangs, hangs from a hook at 175 cm.
    const perCm = 3.2;
    const foot = good.use[0] === "wall" ? 800 - (175 - good.height) * perCm : 826;
    return (
      <>
        <path fill={wall} d="M0 0h800v1000H0z" />
        <path fill={floor} d="M0 800h800v200H0z" />
        <path
          fill={mix(paper, 70, wall)}
          d="M0 776h800v24H0zM426 142h306v658H426z"
          style={dimmer}
        />
        <path fill={mix(wood, 70, wall)} d="M448 164h262v636H448z" />
        <path
          fill="none"
          stroke={mix(wood, 70, "black")}
          strokeOpacity="0.3"
          strokeWidth="6"
          d="M484 204h190v230H484zM484 486h190v270H484z"
        />
        <circle fill={metal} cx="474" cy="476" r="11" />
        {placed(good, 110 + (broad * perCm) / 2, foot, (good.height * perCm) / drawn, drawing)}
        {measure(66, foot, good.height, perCm)}
      </>
    );
  }
  // As large as fits: measure, good and hand, one beside the other, the hand as high as it is in life.
  const perCm = Math.min(500 / good.height, 26, 560 / (broad + 11));
  const start = 400 - ((broad + 11) * perCm) / 2;
  return (
    <>
      <path fill={wall} d="M0 0h800v1000H0z" />
      <path fill={mix(wood, 60, ground)} d="M0 780h800v220H0z" />
      {measure(start - 32, 820, good.height, perCm)}
      {placed(good, start + 10 + (broad * perCm) / 2, 820, (good.height * perCm) / drawn, drawing)}
      <g
        transform={`translate(${start + 24 + (broad + 6.6) * perCm} ${820 - perCm * 1.5}) scale(${perCm / 10})`}
      >
        {hand}
      </g>
    </>
  );
}

/** The low stand of `ground="scene"`, with an arch behind it. What hangs has the arch alone. */
function stand(fills: Fills, { box: [, , , foot] }: Good, hangs: boolean): ReactNode {
  return (
    <>
      <path fill={mix(color, 16, ground)} d="M130 1000V430a270 270 0 0 1 540 0v570z" />
      {hangs ? (
        <path fill={wood} d="M386 176q0-14 14-14t14 14v12h-28z" />
      ) : (
        <>
          <path fill={floor} d={`M0 ${foot + 30}h800v${970 - foot}H0z`} />
          {contact(fills, 400, foot + 92, 420, 30)}
          <path fill={mix(cream, 74, ground)} d={`M50 ${foot - 6}v68c0 56 700 56 700 0v-68z`} />
          <ellipse fill={mix(cream, 88, ground)} cx="400" cy={foot - 6} rx="350" ry="44" />
        </>
      )}
    </>
  );
}

const materials: Readonly<Record<Material, readonly [size: number, draw: ReactNode]>> = {
  weave: [
    12,
    <>
      <path key="d" stroke="black" strokeOpacity="0.2" strokeWidth="2.4" d="M0 3h6M6 9h6" />
      <path key="l" stroke="white" strokeOpacity="0.3" strokeWidth="2.4" d="M3 6v6M9 0v6" />
    </>,
  ],
  grain: [
    34,
    <path
      key="g"
      fill="none"
      stroke="black"
      strokeOpacity="0.16"
      strokeWidth="1.8"
      d="M0 8c8-6 12 4 18 0s10-2 16 0M4 20c6 6 12-4 18 2M0 30c10-6 14 4 20 0s8-4 14 0M26 12c-4 6 0 10 4 14M12 10c2 4 0 8-2 12"
    />,
  ],
  speckle: [
    46,
    <>
      <path
        key="d"
        fill="black"
        fillOpacity="0.24"
        d="M8 8h3v3H8zM30 14h2v2h-2zM18 26h2v3h-2zM38 34h3v2h-3zM6 38h2v2H6z"
      />
      <path
        key="l"
        fill="white"
        fillOpacity="0.3"
        d="M20 6h2v2h-2zM40 22h2v2h-2zM10 24h2v2h-2zM28 40h2v2h-2z"
      />
    </>,
  ],
};

const seen: Readonly<Record<SampleGoodView, (good: Good) => string>> = {
  front: ({ label }) => label,
  back: ({ label }) => `${label}, from the back`,
  detail: ({ label }) => `${label}, close up`,
  "in-use": ({ label, use: [place] }) =>
    `${label}, ${{ wall: "hanging in a hall", bench: "on a bench", floor: "in a room", table: "on a table" }[place]}`,
  "in-scale": ({ label, beside }) => `${label}, beside a ${beside} for its size`,
};

/** A view of a Sample Good in a template's data, beside Sample Pictures' photograph and scene. */
export type GoodPicture = {
  good: SampleGoodName;
  /** Default "front". */
  view?: SampleGoodView | undefined;
  /** Any CSS colour. Default `var(--chart-1)`. */
  color?: string | undefined;
  alt: string;
} & { src?: undefined; scene?: undefined };

export interface SampleGoodOwnProps {
  good: SampleGoodName;
  /**
   * `detail` is close up, `in-use` in a room or on a table, and `in-scale` beside a hand or a door with
   * a measure. Default `front`.
   */
  view?: SampleGoodView | undefined;
  /** Any CSS colour for the part that varies: the cloth of a coat, the glaze of a bowl. Default `var(--chart-1)`. */
  color?: string | undefined;
  /**
   * What the front and the back stand on: a calm field, nothing, or a low stand in front of an arch. A
   * close-up stands on the field or on nothing, and the other views bring their own. Default `plain`.
   */
  ground?: "plain" | "none" | "scene" | undefined;
  /**
   * Fills the box and is cut at the edges, or is shown whole on its ground. `stand` is the thing alone,
   * without a ground, as large as the box lets it be and standing at its foot. Default `cover`.
   */
  fit?: "cover" | "contain" | "stand" | undefined;
  /** What a screen reader says. Default: the good and the view, "Coat, from the back". `""` makes it decoration. */
  label?: string | undefined;
}

export type SampleGoodProps = Omit<
  ComponentPropsWithoutRef<"svg">,
  "children" | "viewBox" | "preserveAspectRatio" | "color"
> &
  SampleGoodOwnProps;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

function goodCalled(name: string): Good {
  if (Object.hasOwn(goods, name)) return goods[name as SampleGoodName];
  try {
    if (process.env.NODE_ENV !== "production" && !warned.has(name)) {
      warned.add(name);
      console.warn(`Sample Good: there is no "${name}", so it draws the bowl.`);
    }
  } catch {
    // No bundler put the environment in: nobody is developing here.
  }
  return goods.bowl;
}

/**
 * A drawn product in any colour, in place of a photograph. It fills any box as a picture with
 * `object-fit` does, and is 4 by 5 where nothing gives it a height. In a card with text below it, give
 * it a box of its own: cards in a grid are as high as their row, and it would fill all of that.
 */
export const SampleGood = forwardRef<SVGSVGElement, SampleGoodProps>(function SampleGood(
  {
    good: name,
    view: asked = "front",
    color: chosen = "var(--chart-1)",
    ground: standsOn = "plain",
    fit = "cover",
    label,
    className,
    style,
    ...props
  },
  ref,
) {
  const good = goodCalled(name);
  const view = fit === "stand" && asked !== "back" ? "front" : asked;
  const says = label ?? (seen[view] ?? seen.front)(good);
  // Fixed ids are why copied drawings lose their colours: the second takes the first one's gradients,
  // and none when that one is hidden. React's own ids hold signs that url() would need escaped.
  const id = `glowyx-good-${useId().replace(/[^\w-]/g, "")}`;
  const fills: Fills = {
    body: `url(#${id}-body)`,
    shade: `url(#${id}-shade)`,
    contact: `url(#${id}-contact)`,
    halo: `url(#${id}-halo)`,
  };
  const [cropX, cropY, cropWidth] = good.crop;
  const [grain, material] = materials[good.material];
  const place = good.use[0];
  // Alone it is seen from the front or the back: a room, a hand and a piece of it can't stand on a board.
  const stands = fit === "stand";
  const [left, top, right, foot] = good.box;

  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: named or hidden in the spread below; a title would show as a tooltip
    <svg
      ref={ref}
      data-slot="sample-good"
      data-good={name}
      data-view={view}
      {...(says ? { role: "img", "aria-label": says } : { "aria-hidden": true })}
      {...props}
      className={cn(
        "block aspect-4/5 h-full w-full forced-color-adjust-none",
        stands && "overflow-visible",
        className,
      )}
      style={{ "--glowyx-good-color": chosen, ...style } as CSSProperties}
    >
      {/* Mirrored in here and not on the root, whose own corners, borders and transforms are the caller's. */}
      <g
        data-slot="sample-good-drawing"
        className="origin-center in-[.wireframe]:hidden rtl:[transform:scaleX(-1)]"
      >
        {/* Over the whole box, also where the drawing is shown whole. In forced colours a dark coat would
            be lost on a page that is black, so there it always has its ground. */}
        <rect
          data-slot="sample-good-ground"
          className={standsOn === "none" || stands ? "hidden forced-colors:block" : undefined}
          width="100%"
          height="100%"
          fill={ground}
        />
        <svg
          aria-hidden="true"
          width="100%"
          height="100%"
          viewBox={stands ? `${left} ${top} ${right - left} ${foot - top}` : "0 0 800 1000"}
          preserveAspectRatio={
            stands ? "xMidYMax meet" : fit === "contain" ? "xMidYMid meet" : "xMidYMid slice"
          }
          // Its shadow lies a little below its foot.
          data-slot={stands ? "sample-good-alone" : undefined}
          className={stands ? "overflow-visible" : undefined}
        >
          <defs>
            <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="0.3">
              <stop offset="0" stopColor={mix(color, 84, "white")} />
              <stop offset="0.45" stopColor={color} />
              <stop offset="1" stopColor={mix(color, 82, "black")} />
            </linearGradient>
            <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="1" y2="0.45">
              <stop offset="0.5" stopColor="black" stopOpacity="0" />
              <stop offset="1" stopColor="black" stopOpacity="0.24" />
            </linearGradient>
            <radialGradient id={`${id}-contact`}>
              <stop offset="0" stopColor="black" stopOpacity="0.42" />
              <stop offset="0.6" stopColor="black" stopOpacity="0.2" />
              <stop offset="1" stopColor="black" stopOpacity="0" />
            </radialGradient>
            {/* The light is white by day and warm in dark mode. */}
            <radialGradient id={`${id}-halo`}>
              <stop offset="0" stopColor={lamplight} stopOpacity="0.7" />
              <stop offset="0.5" stopColor={lamplight} stopOpacity="0.25" />
              <stop offset="1" stopColor={lamplight} stopOpacity="0" />
            </radialGradient>
            {view === "detail" && (
              <pattern
                id={`${id}-material`}
                width={grain}
                height={grain}
                patternUnits="userSpaceOnUse"
                patternTransform="scale(0.5)"
              >
                {material}
              </pattern>
            )}
          </defs>
          {view === "in-use" ? (
            inUse(good, fills)
          ) : view === "in-scale" ? (
            inScale(good, fills)
          ) : view === "detail" ? (
            <svg
              aria-hidden="true"
              width="800"
              height="1000"
              viewBox={`${cropX} ${cropY} ${cropWidth} ${cropWidth * 1.25}`}
            >
              {good.draw(fills, "front")}
              <path fill={`url(#${id}-material)`} d={good.body} />
            </svg>
          ) : (
            <>
              {standsOn !== "none" && !stands && (
                <g style={softer}>
                  <circle fill={fills.halo} cx="250" cy="280" r="560" />
                </g>
              )}
              {standsOn === "scene" && !stands && stand(fills, good, place === "wall")}
              {good.draw(fills, view === "back" ? "back" : "front")}
            </>
          )}
        </svg>
      </g>
      {/* What a wireframe shows for a picture. Out here its lines go from corner to corner of any box. */}
      <g data-slot="sample-good-wireframe" className="not-in-[.wireframe]:hidden">
        <rect width="100%" height="100%" fill="var(--muted)" />
        <line x1="0" y1="0" x2="100%" y2="100%" stroke="var(--border)" strokeWidth="1.5" />
        {says && (
          <text
            y="50%"
            textAnchor="middle"
            fill="var(--muted-foreground)"
            stroke="var(--muted)"
            strokeWidth="8"
            strokeLinejoin="round"
            paintOrder="stroke"
            fontSize="0.8125rem"
          >
            {linesOf(says).map((text, i, lines) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: two lines can be the same, and none has a state
              <tspan key={i} x="50%" dy={i ? "1.4em" : `${0.35 - (lines.length - 1) * 0.7}em`}>
                {/* The space keeps the words of two lines apart where they are read as text. */}
                {i < lines.length - 1 ? `${text} ` : text}
              </tspan>
            ))}
          </text>
        )}
      </g>
    </svg>
  );
});

/** The label in lines of some 18 letters: SVG doesn't wrap text, and goods stand in narrow cards. */
function linesOf(text: string): string[] {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const last = lines.at(-1);
    if (last !== undefined && last.length + word.length < 18)
      lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

export interface ShopPictureOwnProps {
  /**
   * A photograph, a scene of Sample Pictures or a view of a Sample Good. `picture.src`, `picture.scene`
   * and `picture.good` tell them apart.
   */
  picture: (Picture & { good?: undefined }) | GoodPicture;
  /**
   * Fills the box and is cut at the edges, or is shown whole. `stand` is the thing alone at the foot of
   * the box, for goods on a shelf: a photograph has to be cut out itself, with a clear ground. A scene
   * has no edge to lose and fills its box in all three. Default `cover`.
   */
  fit?: "cover" | "contain" | "stand" | undefined;
  /** Default: the picture's own. `""` hides it, where the text beside it says the same. */
  alt?: string | undefined;
}

export type ShopPictureProps = Omit<
  ComponentPropsWithoutRef<"img">,
  "src" | "width" | "height" | "children" | "color" | "alt"
> &
  ShopPictureOwnProps;

/** What only a photograph has. */
const ofImages = [
  "crossOrigin",
  "decoding",
  "fetchPriority",
  "loading",
  "referrerPolicy",
  "sizes",
  "srcSet",
  "useMap",
];

/**
 * Draws whichever picture the data has, in the same box: 4 by 5 where nothing gives it a height, and
 * all of a box that has one, so in a card with text it wants a box of its own. When your photographs
 * replace the drawings, only the data changes. `loading`, `sizes` and the like go to a photograph and
 * are left out of a drawing.
 */
export const ShopPicture = /* @__PURE__ */ forwardRef<
  HTMLImageElement | SVGSVGElement,
  ShopPictureProps
>(function ShopPicture({ picture, fit = "cover", alt = picture.alt, className, ...props }, ref) {
  if (picture.src !== undefined) {
    return (
      <img
        ref={ref as ForwardedRef<HTMLImageElement>}
        data-slot="shop-picture"
        {...props}
        src={picture.src}
        alt={alt}
        width={picture.width}
        height={picture.height}
        className={cn(
          "block aspect-4/5 h-full w-full",
          fit === "cover" ? "object-cover" : "object-contain",
          fit === "stand" && "object-bottom",
          className,
        )}
      />
    );
  }
  const shared: Record<string, unknown> = { ...props };
  for (const name of ofImages) delete shared[name];
  const drawn = {
    ref: ref as ForwardedRef<SVGSVGElement>,
    "data-slot": "shop-picture",
    // The handlers and attributes that are left are those of any element.
    ...(shared as Omit<ComponentPropsWithoutRef<"svg">, "color">),
    label: alt,
    className: cn("aspect-4/5", className),
  };
  return picture.scene !== undefined ? (
    <SamplePicture {...drawn} scene={picture.scene} />
  ) : (
    <SampleGood
      {...drawn}
      good={picture.good}
      view={picture.view}
      color={picture.color}
      fit={fit}
    />
  );
});
