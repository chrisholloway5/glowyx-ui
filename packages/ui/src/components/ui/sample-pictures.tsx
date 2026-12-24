import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type ReactNode,
  useId,
} from "react";

/**
 * Ten scenes drawn for this library, so that no template needs a photograph from somewhere else. No
 * "use client": a server draws them, and a page carries none of their code.
 *
 * Every scene is 1200 by 800. Its subject stands right of the middle and its left third is quiet, for
 * words. Right to left it is mirrored, so the quiet third is always at the start. There is no filter
 * and no blur in it: they cost frames on phones.
 */

/** A shade, by its place in the picture: from the air to the nearest shapes, then what the light makes. */
type Shade =
  "sky" | "haze" | "far" | "mid" | "near" | "deep" | "pale" | "warm" | "sun" | "lit" | "skin";

const mix = (color: string, percent: number, into: string) =>
  `color-mix(in oklab, ${color} ${percent}%, ${into})`;

const brand = "var(--primary)";
const coral = "var(--glow-2, oklch(0.7 0.19 30))";
const amber = "var(--glow-3, oklch(0.87 0.16 95))";

/**
 * Each shade by day and at dusk. By day what is near is darker, at dusk too, but all of it is deep, and
 * `lit` turns from a cool pane into a warm light. White and black stand for paper and night: the page's
 * own background can't, as a picture may be asked to stay light in a dark page.
 */
const shades: Readonly<Record<Shade, readonly [day: string, dusk: string]>> = {
  sky: [mix(brand, 13, "white"), mix(brand, 29, "black")],
  haze: [mix(coral, 13, "white"), mix(coral, 34, mix(brand, 46, "black"))],
  far: [mix(brand, 25, "white"), mix(brand, 50, "black")],
  mid: [mix(brand, 43, "white"), mix(brand, 41, "black")],
  near: [mix(brand, 72, "white"), mix(brand, 32, "black")],
  deep: [mix(brand, 62, "black"), mix(brand, 21, "black")],
  pale: [mix(amber, 5, "white"), mix(brand, 63, "black")],
  warm: [mix(coral, 62, "white"), mix(coral, 66, mix(brand, 30, "black"))],
  sun: [mix(amber, 72, "white"), mix(amber, 90, "white")],
  lit: [mix(brand, 18, "white"), mix(amber, 88, coral)],
  skin: [mix(coral, 40, mix(amber, 22, "white")), mix(coral, 48, mix(brand, 34, "black"))],
};

const shade = (name: Shade) => `var(--glowyx-picture-${name})`;

const palette = Object.fromEntries(
  Object.entries(shades).map(([name, [day, dusk]]) => [
    `--glowyx-picture-${name}`,
    `color-mix(in oklab, ${day}, ${dusk} calc(var(--glowyx-picture-dusk) * 100%))`,
  ]),
);

const c = Object.fromEntries(
  Object.keys(shades).map((name) => [name, shade(name as Shade)]),
) as Readonly<Record<Shade, string>>;

/** Faint by day and strong at dusk: the light round a lamp. */
const glowing: CSSProperties = { opacity: "calc(0.3 + 0.45 * var(--glowyx-picture-dusk))" };

/** The gradients of one picture, as `fill` takes them. */
interface Fills {
  /** From the sky down to the haze. */
  sky: string;
  /** Light that ends in nothing, from the middle. */
  halo: string;
  /** Shadow that comes in from the side away from the light. */
  shadow: string;
  /** Light that falls and fades. */
  ray: string;
}

const windows = (across: readonly number[], down: readonly number[], width = 34, height = 48) =>
  down.flatMap((y) =>
    across.map((x) => <rect key={`${x} ${y}`} x={x} y={y} width={width} height={height} />),
  );

const scenes = {
  hills: {
    label: "Hills and a small house under a low sun",
    draw: ({ sky, halo, shadow }: Fills) => (
      <>
        <path fill={sky} d="M0 0H1200V620H0z" />
        <circle fill={halo} cx="820" cy="318" r="360" />
        <circle fill={c.sun} cx="820" cy="318" r="58" />
        <path
          fill={c.far}
          d="M0 508C150 474 270 458 420 462S640 402 770 380s240-34 430 44v376H0z"
        />
        <path fill={c.mid} d="M0 574c180-44 380-22 560-54s420-62 640 6v274H0z" />
        <path fill={c.pale} d="M470 616c110-26 330-30 500-12-60 22-350 34-500 12z" />
        <path fill={c.near} d="M0 648c260-48 420 0 640-6s360-86 560-52v210H0z" />
        <path fill={shadow} d="M0 648c260-48 420 0 640-6s360-86 560-52v210H0z" />
        <path
          fill={c.deep}
          d="M936 598l34-128 34 128zM992 594l42-164 42 164zM1064 592l30-112 30 112z"
        />
        <path fill={c.pale} d="M796 574h96v54h-96z" />
        <path fill={c.warm} d="M784 578l60-44 60 44z" />
        <path fill={c.lit} d="M812 590h22v20h-22zM854 590h22v20h-22z" />
        <path fill={c.deep} d="M0 750c320-58 640-8 860-32s240-34 340-30v112H0z" />
      </>
    ),
  },
  harbour: {
    label: "Sailing boats in a harbour with three houses on the quay",
    draw: ({ sky, halo, shadow }: Fills) => (
      <>
        <path fill={sky} d="M0 0H1200V480H0z" />
        <circle fill={halo} cx="560" cy="440" r="330" />
        <circle fill={c.sun} cx="560" cy="440" r="54" />
        <path fill={c.far} d="M0 470c130-28 260-30 420 0z" />
        <path fill={c.far} d="M0 468h1200v332H0z" />
        <path fill={c.mid} d="M0 610c300-18 700-18 1200 0v190H0z" />
        <g fill={c.sun} style={glowing}>
          <rect x="478" y="488" width="164" height="7" rx="3.5" />
          <rect x="502" y="512" width="128" height="7" rx="3.5" />
          <rect x="488" y="540" width="118" height="8" rx="4" />
          <rect x="520" y="574" width="96" height="8" rx="4" />
          <rect x="500" y="660" width="104" height="9" rx="4.5" />
        </g>
        <path fill={c.near} d="M770 556h430v244H770z" />
        <path fill={c.deep} d="M758 540h442v24H758z" />
        <path fill={c.pale} d="M800 540V372l58-62 58 62v168z" />
        <path fill={c.warm} d="M916 540V324l64-70 64 70v216z" />
        <path fill={c.mid} d="M1044 540V392l78-72 78 72v148z" />
        <path
          fill="none"
          stroke={c.deep}
          strokeWidth="14"
          strokeLinejoin="round"
          d="M794 380l64-70 64 70M910 332l70-78 70 78M1036 400l86-80 86 80"
        />
        <path fill={shadow} d="M800 540V372l58-62 58 62v-48l64-70 64 70v68l78-72 78 72v148z" />
        <g fill={c.lit}>
          {windows([822, 868], [392, 456], 26, 38)}
          {windows([942, 992], [346, 412], 28, 42)}
          {windows([1076, 1134], [414], 32, 42)}
        </g>
        <path fill={c.deep} d="M962 484h36v56h-36zM1104 484h36v56h-36z" />
        <path fill={c.deep} d="M596 398h7v216h-7z" />
        <path fill={c.pale} d="M609 408c50 60 78 120 86 180h-86z" />
        <path fill={c.warm} d="M590 428c-10 60-38 116-74 160h74z" />
        <path fill={c.deep} d="M500 608h212l-30 46H538z" />
        <path fill={c.pale} d="M494 600h222l-4 12H498z" />
        <path fill={c.near} d="M424 484h3v42h-3zM406 526h46l-7 11h-32z" />
        <path fill={c.pale} d="M430 486c10 12 15 24 16 36h-16z" />
      </>
    ),
  },
  studio: {
    label: "A photo studio with a stool on a paper backdrop and a large lamp",
    draw: ({ sky, halo, shadow, ray }: Fills) => (
      <>
        <path fill={sky} d="M0 0H1200V640H0z" />
        <path fill={c.far} d="M0 626h1200v174H0z" />
        <path fill={ray} d="M80 120l210 44v330L80 434z" />
        <path fill={c.near} d="M478 96h10v600h-10zM972 96h10v600h-10z" />
        <path fill={c.warm} d="M506 116h448v420c0 90 40 152 96 196H410c56-44 96-106 96-196z" />
        <path fill={shadow} d="M506 116h448v420c0 90 40 152 96 196H410c56-44 96-106 96-196z" />
        <rect fill={c.pale} x="464" y="92" width="532" height="34" rx="17" />
        <ellipse fill={c.deep} opacity="0.18" cx="752" cy="694" rx="150" ry="18" />
        <g fill="none" stroke={c.deep} strokeWidth="12" strokeLinecap="round">
          <path d="M668 520l-30 168M792 520l30 168M730 520v180M654 616h152" />
        </g>
        <rect fill={c.deep} x="640" y="496" width="180" height="26" rx="13" />
        <circle fill={c.sun} cx="706" cy="444" r="52" />
        <circle fill={c.near} cx="776" cy="466" r="30" />
        <circle fill={halo} cx="1000" cy="286" r="300" style={glowing} />
        <g fill="none" stroke={c.deep} strokeWidth="10" strokeLinecap="round">
          <path d="M1092 300v408M1092 600l-56 120M1092 600l56 120" />
        </g>
        <path fill={c.deep} d="M1018 178l108 56v96l-84 76z" />
        <path fill={c.sun} d="M1018 178l24 228-26 6-28-228z" />
      </>
    ),
  },
  table: {
    label: "A table by a window with a jug, a bowl of fruit and a cup",
    draw: ({ sky, halo, shadow, ray }: Fills) => (
      <>
        <path fill={c.far} d="M0 0h1200v800H0z" />
        <path fill={ray} d="M0 60l420 96v300L0 350z" />
        <path fill={c.pale} d="M720 60h400v390H720z" />
        <path fill={sky} d="M738 78h172v354H738zM930 78h172v354H930z" />
        <path
          fill={c.mid}
          d="M738 372c60-30 110-34 172-14v74H738zM930 364c70 0 110-34 172-40v108H930z"
        />
        <path fill={c.near} d="M0 566h1200v234H0z" />
        <path fill={c.warm} d="M0 556h1200v22H0z" />
        <path fill={shadow} d="M0 578h1200v222H0z" />
        <g fill={c.deep} opacity="0.2">
          <ellipse cx="640" cy="640" rx="96" ry="13" />
          <ellipse cx="884" cy="654" rx="132" ry="15" />
          <ellipse cx="1080" cy="640" rx="62" ry="10" />
        </g>
        <path
          fill="none"
          stroke={c.deep}
          strokeWidth="6"
          strokeLinecap="round"
          d="M628 400c-8-90-40-150-84-196M634 400c0-110 14-180 42-240M640 400c14-70 46-110 88-130"
        />
        <g fill={c.near}>
          <ellipse cx="540" cy="216" rx="42" ry="17" transform="rotate(48 540 216)" />
          <ellipse cx="598" cy="236" rx="38" ry="15" transform="rotate(-52 598 236)" />
          <ellipse cx="572" cy="300" rx="42" ry="16" transform="rotate(26 572 300)" />
          <ellipse cx="640" cy="296" rx="38" ry="15" transform="rotate(64 640 296)" />
          <ellipse cx="682" cy="168" rx="44" ry="17" transform="rotate(-62 682 168)" />
          <ellipse cx="632" cy="190" rx="38" ry="15" transform="rotate(58 632 190)" />
          <ellipse cx="722" cy="268" rx="44" ry="16" transform="rotate(-18 722 268)" />
        </g>
        <path
          fill="none"
          stroke={c.pale}
          strokeWidth="18"
          d="M680 424c56-10 70 24 58 60s-34 48-56 52"
        />
        <path fill={c.pale} d="M594 392h84l4 46c36 34 40 92 24 200H564c-16-108-12-166 24-200z" />
        <path fill={shadow} d="M594 392h84l4 46c36 34 40 92 24 200H564c-16-108-12-166 24-200z" />
        <circle fill={c.warm} cx="834" cy="546" r="44" />
        <circle fill={c.sun} cx="936" cy="548" r="42" />
        <circle fill={c.warm} cx="886" cy="528" r="46" />
        <path fill={c.pale} d="M764 556h242c-6 60-52 94-86 96h-70c-34-2-80-36-86-96z" />
        <path fill={shadow} d="M764 556h242c-6 60-52 94-86 96h-70c-34-2-80-36-86-96z" />
        <path fill="none" stroke={c.sun} strokeWidth="11" d="M1118 588c36-6 38 36-4 36" />
        <path fill={c.sun} d="M1036 574h86c0 40-12 60-24 64h-38c-12-4-24-24-24-64z" />
        <circle fill={halo} cx="470" cy="520" r="210" style={glowing} />
        <path fill={c.pale} d="M456 548h28v88h-28z" />
        <path fill={c.sun} d="M470 494c16 20 18 34 0 46-18-12-16-26 0-46z" />
        <rect fill={c.deep} x="430" y="630" width="80" height="12" rx="6" />
      </>
    ),
  },
  street: {
    label: "A row of town houses with a tree and a street lamp",
    draw: ({ sky, halo, shadow }: Fills) => (
      <>
        <path fill={sky} d="M0 0H1200V700H0z" />
        <path fill={c.far} d="M0 660V540h60v-34h84v44h76v-70l50-44 50 44v50h120v130z" />
        <path fill={c.pale} d="M430 660V350l84-86 84 86v310z" />
        <path fill={c.warm} d="M598 660V232h196v428z" />
        <path fill={c.mid} d="M794 660V320l88-94 88 94v340z" />
        <path fill={c.pale} d="M970 660V178h230v482z" />
        <path fill={c.deep} d="M586 218h220v18H586zM958 164h242v18H958z" />
        <path
          fill="none"
          stroke={c.deep}
          strokeWidth="14"
          strokeLinejoin="round"
          d="M424 358l90-94 90 94M788 328l94-102 94 102"
        />
        <path fill={shadow} d="M598 660V232h196v84l88-90 88 90V178h230v482z" />
        <g fill={c.lit}>
          {windows([464, 530], [380, 470])}
          {windows([628, 680, 732], [276, 370, 464])}
          {windows([828, 902], [350, 446])}
          {windows([1004, 1068, 1132], [222, 316, 410])}
        </g>
        <path fill={c.deep} d="M496 566h42v94h-42zM862 556h46v104h-46z" />
        <path fill={c.lit} d="M622 574h148v86H622z" />
        <path fill={c.near} d="M610 540h172l16 40H594z" />
        <path fill={c.pale} d="M644 540h34l-4 40h-38zM712 540h34l12 40h-40z" />
        <path fill={c.mid} d="M0 656h1200v144H0z" />
        <path fill={c.near} d="M0 716h1200v84H0z" />
        <path fill={c.deep} d="M1078 520h16v150h-16z" />
        <circle fill={c.near} cx="1086" cy="456" r="96" />
        <circle fill={c.near} cx="1034" cy="514" r="58" />
        <circle fill={c.near} cx="1146" cy="510" r="54" />
        <circle fill={halo} cx="400" cy="372" r="230" style={glowing} />
        <path fill={c.deep} d="M395 384h10v300h-10zM378 676h44v12h-44zM374 384h52l-8-10h-36z" />
        <path fill={c.lit} d="M382 374l-6-44h48l-6 44z" />
        <path fill={c.deep} d="M372 330l28-22 28 22z" />
      </>
    ),
  },
  workshop: {
    label: "A workbench under a wall of tools",
    draw: ({ sky, halo, shadow, ray }: Fills) => (
      <>
        <path fill={sky} d="M0 0H1200V740H0z" />
        <path fill={c.far} d="M0 716h1200v84H0z" />
        <path fill={ray} d="M60 90l240 50v360L60 420z" />
        <rect fill={c.pale} x="500" y="96" width="600" height="330" rx="10" />
        <rect fill={shadow} x="500" y="96" width="600" height="330" rx="10" />
        <path fill={c.warm} d="M572 190h20v190h-20z" />
        <path fill={c.deep} d="M540 150h72c10 0 18 8 26 26l-20 6-10 12h-68z" />
        <path fill={c.near} d="M672 148h26v150l-26 92z" />
        <path fill={c.warm} d="M662 140h46c10 0 12 40 0 56h-46z" />
        <g fill={c.deep}>
          <path d="M764 200h16v136h-16z" />
          <path d="M744 166a28 28 0 0 0 56 0l-4-22-14 4v22h-20v-22l-14-4zM744 370a28 28 0 0 1 56 0l-4 22-14-4v-22h-20v22l-14 4z" />
        </g>
        <g fill={c.mid}>
          <path d="M850 220h9v150h-9zM902 220h9v126h-9zM954 220h9v104h-9z" />
        </g>
        <path fill={c.warm} d="M842 146h25v76h-25zM894 146h25v76h-25zM946 146h25v76h-25z" />
        <circle fill="none" stroke={c.near} strokeWidth="16" cx="1034" cy="240" r="40" />
        <circle fill="none" stroke={c.near} strokeWidth="12" cx="1034" cy="348" r="26" />
        <path fill={c.near} d="M440 580h720v170H440z" />
        <path fill={shadow} d="M440 580h720v170H440z" />
        <path
          fill={c.mid}
          d="M476 612h196v48H476zM476 676h196v48H476zM704 612h196v112H704zM932 612h196v112H932z"
        />
        <path
          fill={c.deep}
          d="M548 630h52v10h-52zM548 694h52v10h-52zM870 650h10v36h-10zM952 650h10v36h-10z"
        />
        <path fill={c.warm} d="M400 546h800v38H400z" />
        <path fill={c.deep} d="M424 484h72v62h-72zM508 484h34v62h-34zM542 508h48v12h-48z" />
        <path fill={c.pale} d="M650 498h150v48H650z" />
        <path fill={c.mid} d="M800 498l30 14v34h-30zM690 474h96v24h-96z" />
        <path fill={c.deep} d="M880 470h6v30h-6zM898 456h6v44h-6zM914 474h6v26h-6z" />
        <path fill={c.near} d="M868 492h64v54h-64z" />
        <circle fill={halo} cx="1006" cy="504" r="240" style={glowing} />
        <path
          fill="none"
          stroke={c.deep}
          strokeWidth="10"
          strokeLinejoin="round"
          d="M1130 540l40-110-122-34"
        />
        <path fill={c.deep} d="M1094 536h72v12h-72zM1046 368l24 40-60 44-34-54z" />
        <path fill={c.lit} d="M976 398l34 54-12 8-34-54z" />
      </>
    ),
  },
  room: {
    label: "A living room with an armchair, a floor lamp and a plant",
    draw: ({ sky, halo, shadow, ray }: Fills) => (
      <>
        <path fill={c.far} d="M0 0h1200v660H0z" />
        <path fill={ray} d="M70 110l250 54v350L70 430z" />
        <path fill={c.mid} d="M0 644h1200v156H0z" />
        <path fill={c.pale} d="M0 632h1200v14H0z" />
        <path fill={c.pale} d="M500 96h250v340H500z" />
        <path fill={sky} d="M516 112h218v308H516z" />
        <path fill={c.mid} d="M516 372c70-44 140-10 218-38v86H516z" />
        <path fill={c.pale} d="M619 104h12v324h-12z" />
        <ellipse fill={c.pale} cx="820" cy="724" rx="330" ry="46" />
        <ellipse fill={shadow} cx="820" cy="724" rx="330" ry="46" />
        <circle fill={halo} cx="1054" cy="250" r="320" style={glowing} />
        <path fill={c.deep} d="M1049 270h10v436h-10z" />
        <rect fill={c.deep} x="1006" y="700" width="96" height="12" rx="6" />
        <path fill={c.sun} d="M1010 176h88l40 116H970z" />
        <path fill={c.deep} d="M744 690h16v40h-16zM936 690h16v40h-16z" />
        <path fill={c.warm} d="M748 660V440c0-50 30-76 100-76s100 26 100 76v220z" />
        <path fill={shadow} d="M748 660V440c0-50 30-76 100-76s100 26 100 76v220z" />
        <rect fill={c.pale} x="764" y="566" width="170" height="60" rx="24" />
        <path fill={c.near} d="M796 470h96a14 14 0 0 1 14 14v76H782v-76a14 14 0 0 1 14-14z" />
        <path
          fill={c.warm}
          d="M716 546c0-44 62-44 62 0v74h140v-74c0-44 62-44 62 0v136c0 10-6 16-16 16H732c-10 0-16-6-16-16z"
        />
        <path
          fill={c.deep}
          opacity="0.14"
          d="M716 640h264v42c0 10-6 16-16 16H732c-10 0-16-6-16-16z"
        />
        <g fill={c.near}>
          <ellipse cx="560" cy="500" rx="26" ry="96" transform="rotate(-22 560 500)" />
          <ellipse cx="636" cy="496" rx="26" ry="100" transform="rotate(20 636 496)" />
          <ellipse cx="528" cy="556" rx="20" ry="74" transform="rotate(-52 528 556)" />
          <ellipse cx="672" cy="554" rx="20" ry="76" transform="rotate(50 672 554)" />
        </g>
        <ellipse fill={c.deep} cx="600" cy="476" rx="24" ry="110" />
        <path fill={c.pale} d="M546 590h108l-14 128h-80z" />
        <path fill={shadow} d="M546 590h108l-14 128h-80z" />
      </>
    ),
  },
  portrait: {
    label: "A drawn person with short hair in a round-necked jumper",
    draw: ({ sky, halo, shadow }: Fills) => (
      <>
        <path fill={sky} d="M0 0H1200V800H0z" />
        <circle fill={halo} cx="640" cy="372" r="600" />
        <circle fill={c.far} cx="640" cy="372" r="318" />
        <path
          fill={c.near}
          d="M318 800c8-138 70-196 176-222l90-24h112l90 24c106 26 168 84 176 222z"
        />
        <path
          fill={shadow}
          d="M318 800c8-138 70-196 176-222l90-24h112l90 24c106 26 168 84 176 222z"
        />
        <path fill={c.mid} d="M560 560c10 72 150 72 160 0l26 8c-14 104-198 104-212 0z" />
        <path fill={c.skin} d="M584 440h112v112c0 66-112 66-112 0z" />
        <path fill={c.deep} opacity="0.16" d="M584 484c30 32 82 32 112 0v40c-32 28-82 28-112 0z" />
        <path fill={c.deep} d="M524 330c-22-116 40-184 124-184 98 0 146 70 116 188l-22 60H546z" />
        <path
          fill={c.skin}
          d="M544 306c40-6 84-24 112-58 16 28 46 46 80 52v44c0 82-46 146-96 146s-96-64-96-146z"
        />
        <ellipse fill={c.skin} cx="541" cy="356" rx="15" ry="26" />
        <ellipse fill={c.skin} cx="739" cy="356" rx="15" ry="26" />
      </>
    ),
  },
  object: {
    label: "A vase with a dry branch on two blocks",
    draw: ({ sky, halo, shadow, ray }: Fills) => (
      <>
        <path fill={sky} d="M0 0H1200V800H0z" />
        <path fill={ray} d="M60 80l270 60v380L60 430z" />
        <circle fill={halo} cx="776" cy="330" r="460" />
        <circle fill={c.warm} cx="776" cy="330" r="236" />
        <path fill={c.far} d="M0 690h1200v110H0z" />
        <path
          fill="none"
          stroke={c.deep}
          strokeWidth="6"
          strokeLinecap="round"
          d="M742 330c-4-90-20-150-60-216M738 252c20-40 46-66 84-84M724 190c-30-14-60-18-92-14"
        />
        <g fill={c.sun}>
          <circle cx="682" cy="112" r="15" />
          <circle cx="824" cy="166" r="15" />
          <circle cx="630" cy="176" r="13" />
          <circle cx="784" cy="194" r="11" />
          <circle cx="702" cy="160" r="10" />
          <circle cx="668" cy="178" r="9" />
        </g>
        <path fill={c.mid} d="M560 610h200v190H560z" />
        <path fill={c.pale} d="M640 564h300v236H640z" />
        <path fill={shadow} d="M640 564h300v236H640z" />
        <path
          fill={c.near}
          d="M704 306h76c0 60 90 84 90 160 0 54-34 82-58 98H672c-24-16-58-44-58-98 0-76 90-100 90-160z"
        />
        <path
          fill={c.pale}
          d="M619 436c40 20 206 20 246 0 4 14 5 26 4 40-46 20-208 20-254 0-1-14 0-26 4-40z"
        />
        <path
          fill={shadow}
          d="M704 306h76c0 60 90 84 90 160 0 54-34 82-58 98H672c-24-16-58-44-58-98 0-76 90-100 90-160z"
        />
        <rect fill={c.near} x="694" y="298" width="96" height="16" rx="8" />
      </>
    ),
  },
  stage: {
    label: "A stage with a microphone and a stool in a beam of light",
    draw: ({ halo, shadow, ray }: Fills) => (
      <>
        <path fill={c.mid} d="M0 0h1200v800H0z" />
        <path fill={c.far} d="M0 90h1010v510H0z" />
        <path fill={c.near} d="M980 0h220v640H980c24-200 24-420 0-640z" />
        <path
          fill="none"
          stroke={c.deep}
          strokeWidth="10"
          opacity="0.35"
          d="M1040 0c20 220 20 430 0 640M1100 0c18 220 18 430 0 640M1160 0c14 220 14 430 0 640"
        />
        <path
          fill={c.deep}
          d="M0 0h1200v72c-60 26-120 26-180 0-60 26-120 26-180 0-60 26-120 26-180 0-60 26-120 26-180 0-60 26-120 26-180 0-60 26-120 26-180 0-40 18-80 24-120 18z"
        />
        <path fill={c.warm} d="M0 588h1200v72H0z" />
        <path fill={shadow} d="M0 588h1200v72H0z" />
        <path fill={c.near} d="M0 646h1200v154H0z" />
        <circle fill={halo} cx="730" cy="330" r="330" style={glowing} />
        <path fill={ray} d="M688 74h64l170 544H518z" />
        <ellipse fill={c.sun} opacity="0.75" cx="720" cy="618" rx="204" ry="22" />
        <g fill="none" stroke={c.deep} strokeWidth="9" strokeLinecap="round">
          <path d="M690 330v284M690 612l-44 12M690 612l44 12M690 334l56-22" />
          <path d="M806 484l-16 134M874 484l16 134M796 568h88" />
        </g>
        <rect
          fill={c.deep}
          x="736"
          y="292"
          width="46"
          height="24"
          rx="12"
          transform="rotate(-20 759 304)"
        />
        <rect fill={c.warm} x="784" y="464" width="112" height="22" rx="11" />
        <g fill={c.deep}>
          <path d="M0 800v-40c40-26 90-26 130 0h60c40-26 92-26 132 0h70c40-26 92-26 132 0h70c40-26 92-26 132 0h70c40-26 92-26 132 0h70c40-26 92-26 132 0h70v40z" />
          <circle cx="66" cy="732" r="30" />
          <circle cx="256" cy="736" r="28" />
          <circle cx="458" cy="730" r="31" />
          <circle cx="660" cy="736" r="28" />
          <circle cx="862" cy="730" r="31" />
          <circle cx="1064" cy="735" r="29" />
        </g>
      </>
    ),
  },
} as const satisfies Record<string, { label: string; draw: (fills: Fills) => ReactNode }>;

export type SampleScene = keyof typeof scenes;

/**
 * A picture in a template's data: a photograph or a drawn scene. Replacing the drawing takes one line
 * of data. `picture.scene` tells the two apart.
 */
export type Picture =
  | { src: string; alt: string; width: number; height: number; scene?: undefined }
  | { scene: SampleScene; alt: string; src?: undefined };

export interface SamplePictureOwnProps {
  scene: SampleScene;
  /** What a screen reader says. Default: a sentence about the scene. `""` makes it decoration. */
  label?: string | undefined;
  /** Default: `day` in light mode and `dusk` in dark mode, without a script. */
  light?: "day" | "dusk" | undefined;
  /**
   * The part that stays when the box is narrower than the drawing. `start` keeps the quiet third, for
   * words, and `end` the subject. Default `center`.
   */
  focus?: "start" | "center" | "end" | undefined;
}

export type SamplePictureProps = Omit<
  ComponentPropsWithoutRef<"svg">,
  "children" | "viewBox" | "preserveAspectRatio"
> &
  SamplePictureOwnProps;

const crops = {
  start: "xMinYMid slice",
  center: "xMidYMid slice",
  end: "xMaxYMid slice",
} as const;

const dusks = { day: 0, dusk: 1 } as const;

/** The label in lines of some 24 letters: SVG doesn't wrap text. */
function linesOf(text: string): string[] {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const last = lines.at(-1);
    if (last !== undefined && last.length + word.length < 24)
      lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/**
 * A drawn scene in the theme's colours, in place of a photograph. It fills any box as a picture with
 * `object-fit: cover` does, and is 3 by 2 where nothing gives it a height.
 */
export const SamplePicture = forwardRef<SVGSVGElement, SamplePictureProps>(function SamplePicture(
  { scene, label, light, focus = "center", className, style, ...props },
  ref,
) {
  const { label: ownLabel, draw } = scenes[scene] ?? scenes.hills;
  const name = label ?? ownLabel;
  // Fixed ids are why copied drawings lose their colours: the second takes the first one's gradients,
  // and none when that one is hidden. React's own ids hold signs that url() would need escaped.
  const id = `glowyx-picture-${useId().replace(/[^\w-]/g, "")}`;
  const fills = {
    sky: `url(#${id}-sky)`,
    halo: `url(#${id}-halo)`,
    shadow: `url(#${id}-shadow)`,
    ray: `url(#${id}-ray)`,
  };
  const lines = linesOf(name);

  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: named or hidden in the spread below; a title would show as a tooltip
    <svg
      ref={ref}
      data-slot="sample-picture"
      data-scene={scene}
      {...(name ? { role: "img", "aria-label": name } : { "aria-hidden": true })}
      {...props}
      className={cn("block aspect-3/2 h-full w-full forced-color-adjust-none", className)}
      style={
        {
          "--glowyx-picture-dusk": light ? dusks[light] : "var(--glow-dark, 0)",
          ...palette,
          ...style,
        } as CSSProperties
      }
    >
      {/* Mirrored in here and not on the root, whose own corners, borders and transforms are the caller's. */}
      <g
        data-slot="sample-picture-drawing"
        className="origin-center in-[.wireframe]:hidden rtl:[transform:scaleX(-1)]"
      >
        <svg
          aria-hidden="true"
          width="100%"
          height="100%"
          viewBox="0 0 1200 800"
          preserveAspectRatio={crops[focus]}
        >
          <defs>
            <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={c.sky} />
              <stop offset="1" stopColor={c.haze} />
            </linearGradient>
            <radialGradient id={`${id}-halo`}>
              <stop offset="0" stopColor={c.sun} stopOpacity="0.8" />
              <stop offset="0.35" stopColor={c.sun} stopOpacity="0.32" />
              <stop offset="1" stopColor={c.sun} stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${id}-shadow`} x1="0" y1="0" x2="1" y2="0.3">
              <stop offset="0.35" stopColor={c.deep} stopOpacity="0" />
              <stop offset="1" stopColor={c.deep} stopOpacity="0.3" />
            </linearGradient>
            <linearGradient id={`${id}-ray`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={c.pale} stopOpacity="0.75" />
              <stop offset="1" stopColor={c.pale} stopOpacity="0.15" />
            </linearGradient>
          </defs>
          {draw(fills)}
        </svg>
      </g>
      {/* What a wireframe shows for a picture. Out here its lines go from corner to corner of any box. */}
      <g data-slot="sample-picture-wireframe" className="not-in-[.wireframe]:hidden">
        <rect width="100%" height="100%" fill="var(--muted)" />
        <line x1="0" y1="0" x2="100%" y2="100%" stroke="var(--border)" strokeWidth="1.5" />
        {name && (
          <text
            y="50%"
            textAnchor="middle"
            fill="var(--muted-foreground)"
            stroke="var(--muted)"
            strokeWidth="8"
            strokeLinejoin="round"
            paintOrder="stroke"
            fontSize="0.875rem"
          >
            {lines.map((line, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: two lines can be the same, and none has a state
              <tspan key={i} x="50%" dy={i ? "1.4em" : `${0.35 - (lines.length - 1) * 0.7}em`}>
                {line}
              </tspan>
            ))}
          </text>
        )}
      </g>
    </svg>
  );
});
