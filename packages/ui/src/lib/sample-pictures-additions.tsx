import type { ReactNode } from "react";
import { c, type Fills, glowing, windows } from "./picture-frame.js";

/**
 * Ten more scenes, and other arrangements of three: a menu of six dishes isn't six times one picture.
 * They keep the rules of the first ten: 1200 by 800, the subject right of the middle, the left third
 * quiet, the light from the start.
 */

export interface MoreScene {
  label: string;
  /** `turn` is the arrangement, from 0 to 5. A scene that has only one leaves it out. */
  draw: (fills: Fills, turn: number) => ReactNode;
}

/** A soft shadow on the ground. */
const ground = (cx: number, cy: number, rx: number, ry = 14) => (
  <ellipse fill={c.deep} opacity="0.18" cx={cx} cy={cy} rx={rx} ry={ry} />
);
/** What is drawn in lines. */
const drawn = {
  fill: "none",
  stroke: c.deep,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** The same thing several times round a middle. */
const round = (count: number, draw: (i: number) => ReactNode, from = 0) =>
  Array.from({ length: count }, (_, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: a drawing whose parts never change places
    <g key={i} transform={`rotate(${from + (360 / count) * i})`}>
      {draw(i)}
    </g>
  ));

/** Squared paper, 50 apart. */
const squares = [
  ...Array.from({ length: 24 }, (_, i) => `M${i * 50 + 25} 0v800`),
  ...Array.from({ length: 16 }, (_, i) => `M0 ${i * 50 + 25}h1200`),
].join("");

const leaf = "M0-70c26 18 34 50 0 84-34-34-26-66 0-84z";

/** What lies on the plate, round its middle, within 190. */
const dishes: readonly ((fills: Fills) => ReactNode)[] = [
  // Filled pasta with leaves.
  () => (
    <>
      <path
        fill={c.warm}
        opacity="0.55"
        d="M-150 30c-20-110 60-170 150-160s170 50 150 150-120 130-190 110-100-50-110-100z"
      />
      {round(5, (i) => (
        <g transform={`translate(0 -92) rotate(${i * 9})`}>
          <path fill={c.sun} d="M-56 26c-6-52 22-78 56-78s62 26 56 78c-36 22-76 22-112 0z" />
          <path
            {...drawn}
            strokeWidth="5"
            opacity="0.35"
            d="M-40 18c26 14 54 14 80 0M-24-4c14 8 34 8 48 0"
          />
        </g>
      ))}
      <path fill={c.near} d={leaf} transform="rotate(24)" />
      <path fill={c.near} d={leaf} transform="rotate(150) scale(0.8)" />
      <path fill={c.mid} d={leaf} transform="rotate(265) scale(0.8)" />
    </>
  ),
  // Slices of a round fruit, laid in a ring.
  () => (
    <>
      {round(8, () => (
        <g transform="translate(0 -104)">
          <circle r="58" fill={c.warm} />
          <circle r="47" fill={c.sun} />
          <path stroke={c.warm} strokeWidth="5" d="M0-44V44M-38-22l76 44M-38 22l76-44" />
        </g>
      ))}
      <circle r="62" fill={c.pale} />
      <circle r="44" fill={c.near} />
      <path fill={c.mid} d={leaf} transform="translate(0 4) scale(0.6)" />
    </>
  ),
  // A soup in its bowl.
  ({ shadow }) => (
    <>
      <circle r="196" fill={c.near} />
      <circle r="196" fill={shadow} />
      <circle r="166" fill={c.warm} />
      <path
        fill="none"
        stroke={c.pale}
        strokeWidth="16"
        strokeLinecap="round"
        d="M-96 26c-8-76 54-116 108-100s74 76 34 112-104 6-88-40 58-34 60-8"
      />
      <path fill={c.near} d={leaf} transform="translate(78 62) rotate(48) scale(0.7)" />
      <path fill={c.near} d={leaf} transform="translate(100 34) rotate(96) scale(0.55)" />
      <g fill={c.deep}>
        <circle cx="-64" cy="-92" r="7" />
        <circle cx="-30" cy="-116" r="6" />
        <circle cx="-92" cy="-56" r="6" />
        <circle cx="20" cy="112" r="7" />
      </g>
    </>
  ),
  // A fish with slices of lemon.
  ({ shadow }) => (
    <>
      <g transform="rotate(-24)">
        <path
          fill={c.mid}
          d="M-176 0c52-84 170-92 262-14l70-52c-10 44-10 88 0 132l-70-52c-92 78-210 70-262-14z"
        />
        <path
          fill={shadow}
          d="M-176 0c52-84 170-92 262-14l70-52c-10 44-10 88 0 132l-70-52c-92 78-210 70-262-14z"
        />
        <path
          {...drawn}
          strokeWidth="6"
          opacity="0.4"
          d="M-104-42c18 26 18 58 0 84M-52-34c14 22 14 46 0 68M-4-32c14 20 14 44 0 64M42-24c10 14 10 32 0 46"
        />
        <circle cx="-136" cy="-8" r="8" fill={c.deep} />
      </g>
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * 70} ${side * 96})`}>
          <circle r="46" fill={c.warm} />
          <circle r="36" fill={c.sun} />
          <path stroke={c.warm} strokeWidth="5" d="M0-34V34M-30-17l60 34M-30 17l60-34" />
        </g>
      ))}
      <path fill={c.near} d={leaf} transform="translate(-10 104) rotate(70) scale(0.7)" />
    </>
  ),
  // A round tart with one slice drawn out.
  ({ shadow }) => (
    <>
      <path fill={c.warm} d="M0 0L168 40A172 172 0 1 1 92-146z" />
      <path fill={c.sun} d="M-6 0L132 34A138 138 0 1 1 70-120z" />
      <path fill={shadow} d="M0 0L168 40A172 172 0 1 1 92-146z" />
      <g transform="translate(34 -26)">
        <path fill={c.warm} d="M0 0L92-146A172 172 0 0 1 168 40z" />
        <path fill={c.sun} d="M10-2L82-112A138 138 0 0 1 136 26z" />
      </g>
      <g fill={c.near}>
        {[
          [-60, -60],
          [-96, 4],
          [-54, 62],
          [8, 84],
          [-24, 8],
          [2, -66],
          [92, -42],
          [64, -76],
        ].map(([x, y]) => (
          <circle key={`${x} ${y}`} cx={x} cy={y} r="19" />
        ))}
      </g>
    </>
  ),
  // A salad: leaves round some tomatoes.
  () => (
    <>
      {round(9, (i) => (
        <path
          fill={i % 3 === 0 ? c.mid : c.near}
          d={leaf}
          transform="translate(0 -92) scale(1.25)"
        />
      ))}
      {round(
        6,
        (i) => (
          <path fill={i % 2 ? c.near : c.mid} d={leaf} transform="translate(0 -46)" />
        ),
        20,
      )}
      {round(
        4,
        () => (
          <g transform="translate(0 -84)">
            <circle r="33" fill={c.warm} />
            <circle cx="-9" cy="-10" r="8" fill={c.pale} opacity="0.7" />
          </g>
        ),
        40,
      )}
      <circle r="30" fill={c.sun} />
    </>
  ),
];

interface House {
  wall: string;
  roof: ReactNode;
  /** Upper windows, a row each: where they begin across, and how high. */
  panes: ReactNode;
  door: string;
}

/** Houses 420 wide on a ground line at 0, up to 480 high. */
const houses: readonly House[] = [
  {
    wall: c.pale,
    roof: <path fill={c.warm} d="M-236-330L0-490l236 160z" />,
    panes: windows([-150, -30, 90], [-290], 60, 84),
    door: c.near,
  },
  {
    wall: c.warm,
    roof: <path fill={c.deep} d="M-226-392h452v30h-452zM-180-422h60v32h-60z" />,
    panes: windows([-168, -84, 24, 108], [-336, -218], 56, 78),
    door: c.deep,
  },
  {
    wall: c.mid,
    roof: (
      <path
        fill={c.near}
        d="M-210-330c0-60 30-60 30-110h110c0-50 50-70 70-70s70 20 70 70h110c0 50 30 50 30 110z"
      />
    ),
    panes: windows([-150, 90], [-292], 60, 92),
    door: c.warm,
  },
  {
    wall: c.pale,
    roof: (
      <path fill={c.near} d="M-250-300l70-150h360l70 150zM-120-392h70v62h-70zM50-392h70v62H50z" />
    ),
    panes: windows([-160, -30, 100], [-262], 60, 78),
    door: c.warm,
  },
  {
    wall: c.near,
    roof: <path fill={c.warm} d="M-230-440L230-340v40h-460z" />,
    panes: windows([-150, -76, -2], [-272], 58, 100),
    door: c.sun,
  },
  {
    wall: c.sun,
    roof: <path fill={c.deep} d="M-228-340l114-120L0-340l114-120 114 120z" />,
    panes: windows([-146, 82], [-316], 64, 90),
    door: c.near,
  },
];

/** Things on the blocks of the scene "object", whose top is at 564, round the middle 790. */
export const objects: readonly ((fills: Fills) => ReactNode)[] = [
  // A jug.
  ({ shadow }) => (
    <>
      <path fill="none" stroke={c.near} strokeWidth="24" d="M866 366c84-22 104 92-4 122" />
      <path
        fill={c.near}
        d="M716 290l-26-26 30-10h140l-12 40c-6 50 42 90 42 164 0 50-24 88-46 106H732c-26-18-50-56-50-106 0-76 42-116 34-168z"
      />
      <path fill={c.pale} d="M688 432c50 22 152 22 198 0l4 46c-52 20-156 20-206 0z" />
      <path
        fill={shadow}
        d="M716 290l-26-26 30-10h140l-12 40c-6 50 42 90 42 164 0 50-24 88-46 106H732c-26-18-50-56-50-106 0-76 42-116 34-168z"
      />
    </>
  ),
  // Three bowls in a pile.
  ({ shadow }) => (
    <>
      <path fill={c.near} d="M664 478h252c0 46-44 86-90 86h-72c-46 0-90-40-90-86z" />
      <path fill={c.sun} d="M678 412h224c0 44-34 78-78 78h-68c-44 0-78-34-78-78z" />
      <path fill={c.pale} d="M694 350h192c0 42-26 72-66 72h-60c-40 0-66-30-66-72z" />
      <path
        fill={shadow}
        d="M694 350h192c0 26-10 48-28 60l44 2c0 28-14 52-36 66h50c0 46-44 86-90 86h-72c-46 0-90-40-90-86h50c-22-14-36-38-36-66l44-2c-18-12-28-34-28-60z"
      />
      <path {...drawn} strokeWidth="5" opacity="0.3" d="M700 368h180M684 430h212M670 498h240" />
    </>
  ),
  // A lamp with a wide shade.
  ({ halo, shadow }) => (
    <>
      <circle fill={halo} cx="790" cy="330" r="280" style={glowing} />
      <path fill={c.near} d="M780 350h20v170h-20z" />
      <path fill={c.near} d="M716 564c0-34 32-54 74-54s74 20 74 54z" />
      <path fill={c.pale} d="M714 212h152l66 150H648z" />
      <path fill={shadow} d="M714 212h152l66 150H648z" />
      <path fill={c.sun} d="M648 362h284l4 12H644z" />
    </>
  ),
  // Two cups.
  ({ shadow }) => (
    <>
      <path fill="none" stroke={c.near} strokeWidth="18" d="M762 432c56-10 60 74 0 78" />
      <path fill={c.near} d="M644 396h124v110c0 34-22 58-52 58h-20c-30 0-52-24-52-58z" />
      <path fill={shadow} d="M644 396h124v110c0 34-22 58-52 58h-20c-30 0-52-24-52-58z" />
      <path fill="none" stroke={c.pale} strokeWidth="18" d="M926 462c50-8 52 62 0 66" />
      <path fill={c.pale} d="M812 430h120v84c0 32-20 50-48 50h-24c-28 0-48-18-48-50z" />
      <path fill={shadow} d="M812 430h120v84c0 32-20 50-48 50h-24c-28 0-48-18-48-50z" />
      <path
        {...drawn}
        stroke={c.pale}
        strokeWidth="9"
        opacity="0.8"
        d="M688 362c-16-26 16-40 0-68M724 362c-16-26 16-40 0-68"
      />
    </>
  ),
  // A bag of cloth.
  ({ shadow }) => (
    <>
      <path {...drawn} stroke={c.near} strokeWidth="16" d="M734 360c-6-150 118-150 112 0" />
      <path fill={c.near} d="M668 340h244l22 208c2 10-4 16-14 16H660c-10 0-16-6-14-16z" />
      <path fill={shadow} d="M668 340h244l22 208c2 10-4 16-14 16H660c-10 0-16-6-14-16z" />
      <circle fill={c.sun} cx="790" cy="456" r="46" />
      <path fill={c.near} d="M744 464c30-14 62-14 92 0v44h-92z" />
      <path
        {...drawn}
        stroke={c.pale}
        strokeWidth="5"
        strokeDasharray="12 9"
        opacity="0.7"
        d="M674 364h232"
      />
    </>
  ),
];

export const moreScenes = {
  dish: {
    label: "A plate of food on a table, seen from above",
    draw: (fills, turn) => (
      <>
        <path fill={turn % 2 ? c.far : c.haze} d="M0 0h1200v800H0z" />
        <circle fill={fills.halo} cx="240" cy="60" r="640" opacity="0.6" />
        <path fill={turn % 2 ? c.mid : c.far} opacity="0.6" d="M420 0h680v800H420z" />
        <path
          {...drawn}
          stroke={c.pale}
          strokeWidth="5"
          strokeDasharray="16 12"
          opacity="0.8"
          d="M436 0v800M1084 0v800"
        />
        <circle fill={c.deep} opacity="0.16" cx="782" cy="428" r="286" />
        <circle fill={c.pale} cx="760" cy="400" r="286" />
        <circle fill={fills.shadow} cx="760" cy="400" r="286" opacity="0.6" />
        <circle fill={c.pale} cx="760" cy="400" r="214" />
        <circle
          fill="none"
          stroke={c.deep}
          strokeOpacity="0.12"
          strokeWidth="4"
          cx="760"
          cy="400"
          r="214"
        />
        <g transform="translate(760 400)">{dishes[turn]?.(fills)}</g>
        <g fill={c.near}>
          <path d="M392 236h9v108h13V236h9v108h13V236h9v130c0 22-12 34-18 38l4 196c0 20-26 20-26 0l4-196c-6-4-17-16-17-38z" />
          <path d="M1106 236c28 10 36 60 34 130 0 30-8 46-14 50l4 184c0 20-26 20-26 0z" />
        </g>
      </>
    ),
  },
  "dining-room": {
    label: "A dining room with laid tables under hanging lamps",
    draw: ({ sky, halo, shadow, ray }) => (
      <>
        <path fill={c.far} d="M0 0h1200v600H0z" />
        <path fill={ray} d="M0 80l360 70v330L0 420z" />
        <path fill={c.pale} d="M470 110h210v300H470zM720 110h210v300H720zM970 110h230v300H970z" />
        <path fill={sky} d="M484 124h182v272H484zM734 124h182v272H734zM984 124h216v272H984z" />
        <path
          fill={c.mid}
          d="M484 330c60-30 120-10 182-30v96H484zM734 300c60 20 120-20 182 10v86H734zM984 310c70-26 150 10 216-10v96H984z"
        />
        <path fill={c.warm} d="M420 432h780v110H420z" />
        <path
          {...drawn}
          strokeWidth="4"
          opacity="0.22"
          d="M520 432v110M620 432v110M720 432v110M820 432v110M920 432v110M1020 432v110M1120 432v110"
        />
        <path fill={shadow} d="M420 432h780v110H420z" />
        <path fill={c.near} d="M0 590h1200v210H0z" />
        <path fill={shadow} d="M0 590h1200v210H0z" />
        {[560, 1010].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <circle fill={halo} cx="0" cy="250" r="230" style={glowing} />
            <path fill={c.deep} d="M-3 0h6v196h-6z" />
            <path fill={c.sun} d="M-58 236c0-32 26-52 58-52s58 20 58 52z" />
            {ground(0, 752, 170)}
            <path
              {...drawn}
              strokeWidth="11"
              d="M-176 520v96h70l14 134M-106 616l-70 134M176 520v96h-70l-14 134M106 616l70 134"
            />
            <path fill={c.deep} d="M-9 580h18v164H-9zM-54 740H54v12H-54z" />
            <path fill={c.pale} d="M-130 554h260l10 78c-40 14-60-6-86 6s-50 12-78 0-54 10-112-8z" />
            <path fill={shadow} d="M-130 554h260l10 78c-40 14-60-6-86 6s-50 12-78 0-54 10-112-8z" />
            <path fill={c.near} d="M-8 514h16v42H-8z" />
            <path fill={c.sun} d="M-22 512c-8-26 10-40 22-52 12 12 30 26 22 52z" />
            <path
              fill={c.lit}
              d="M-84 520h22l-4 20h-14zM-76 538h6v18h-6zM62 520h22l-4 20H66zM70 538h6v18h-6z"
            />
          </g>
        ))}
      </>
    ),
  },
  gym: {
    label: "A gym with a rack of weights and a barbell on the floor",
    draw: ({ sky, shadow, ray }) => (
      <>
        <path fill={sky} d="M0 0h1200v610H0z" />
        <path fill={ray} d="M50 70l280 60v380L50 420z" />
        <path fill={c.far} d="M470 70h640v470H470z" />
        <path fill={c.pale} opacity="0.5" d="M560 70h90L520 540h-50V400zM720 70h40L630 540h-40z" />
        <path {...drawn} stroke={c.pale} strokeWidth="8" d="M790 70v470" />
        <path fill={c.near} d="M0 600h1200v200H0z" />
        <path fill={shadow} d="M0 600h1200v200H0z" />
        <path
          fill={c.deep}
          d="M520 330h16v300h-16zM1044 330h16v300h-16zM506 616h44v14h-44zM1030 616h44v14h-44z"
        />
        {[380, 470, 560].map((y, row) => (
          <g key={y}>
            <path fill={c.deep} d={`M520 ${y}h540v14H520z`} />
            {(row === 0 ? [590, 690, 790, 890, 990] : [605, 730, 855, 980]).map((x) => (
              <g key={x} transform={`translate(${x} ${y - 20})`}>
                <path fill={c.mid} d="M-22-5h44V5h-44z" />
                <path
                  fill={row === 1 ? c.warm : c.near}
                  d={
                    row === 2
                      ? "M-42-26h22v46h-22zM20-26h22v46H20z"
                      : "M-36-18h16v36h-16zM20-18h16v36H20z"
                  }
                />
              </g>
            ))}
          </g>
        ))}
        {ground(790, 760, 390, 16)}
        <path fill={c.pale} d="M400 690h780v12H400z" />
        {[428, 1106].map((x, end) => (
          <g key={x}>
            <rect fill={c.sun} x={end ? x + 30 : x - 2} y="648" width="18" height="96" rx="8" />
            <rect fill={c.warm} x={end ? x : x + 20} y="626" width="26" height="140" rx="10" />
          </g>
        ))}
        <path fill="none" stroke={c.deep} strokeWidth="18" d="M292 686c-6-54 62-54 56 0" />
        <circle fill={c.deep} cx="320" cy="716" r="46" />
      </>
    ),
  },
  "treatment-room": {
    label: "A quiet treatment room with a couch, rolled towels and a plant",
    draw: ({ sky, halo, shadow, ray }) => (
      <>
        <path fill={c.haze} d="M0 0h1200v620H0z" />
        <path fill={ray} d="M50 90l270 60v360L50 440z" />
        <path fill={c.pale} d="M520 90h330v300H520z" />
        <path fill={sky} d="M536 106h298v268H536z" />
        <path
          {...drawn}
          stroke={c.pale}
          strokeWidth="9"
          d="M536 136h298M536 170h298M536 204h298M536 238h298M536 272h298"
        />
        <path fill={c.far} d="M0 610h1200v190H0z" />
        <circle fill={halo} cx="1010" cy="270" r="260" style={glowing} />
        <path fill={c.deep} d="M1005 0h8v200h-8z" />
        <circle fill={c.sun} cx="1009" cy="236" r="44" />
        {ground(720, 742, 300, 16)}
        <path fill={c.near} d="M470 560h22v180h-22zM926 560h22v180h-22zM480 650h460v12H480z" />
        <path
          fill={c.pale}
          d="M430 500h560c14 0 22 10 22 24v30c0 12-8 20-22 20H430c-14 0-22-8-22-20v-30c0-14 8-24 22-24z"
        />
        <path fill={c.mid} d="M560 500h330v92c-40 18-70-8-108 6s-70 12-108-2-70 12-114-4z" />
        <path
          fill={shadow}
          d="M430 500h560c14 0 22 10 22 24v30c0 12-8 20-22 20H430c-14 0-22-8-22-20v-30c0-14 8-24 22-24z"
        />
        <rect fill={c.pale} x="426" y="452" width="120" height="50" rx="24" />
        <rect fill={shadow} x="426" y="452" width="120" height="50" rx="24" />
        <g fill={c.warm}>
          <circle cx="862" cy="472" r="29" />
          <circle cx="920" cy="472" r="29" />
          <circle cx="891" cy="424" r="29" />
        </g>
        <path
          fill="none"
          stroke={c.pale}
          strokeWidth="6"
          strokeLinecap="round"
          d="M862 484c-16-4-14-26 2-24s14 24 4 28M920 484c-16-4-14-26 2-24s14 24 4 28M891 436c-16-4-14-26 2-24s14 24 4 28"
        />
        <path fill={c.warm} d="M1062 560h116l-14 180h-88z" />
        <path fill={shadow} d="M1062 560h116l-14 180h-88z" />
        <g fill={c.near}>
          <path d={leaf} transform="translate(1120 500) scale(1.3 1.7)" />
          <path d={leaf} transform="translate(1078 520) rotate(-38) scale(1.1 1.5)" />
          <path d={leaf} transform="translate(1160 520) rotate(38) scale(1.1 1.5)" />
        </g>
      </>
    ),
  },
  classroom: {
    label: "A classroom with a board, two desks and a globe",
    draw: ({ sky, shadow, ray }) => (
      <>
        <path fill={sky} d="M0 0h1200v610H0z" />
        <path fill={ray} d="M50 80l280 60v380L50 440z" />
        <path fill={c.warm} d="M466 90h560v300H466z" />
        <path fill={c.near} d="M484 108h524v264H484z" />
        <path fill={shadow} d="M484 108h524v264H484z" />
        <g fill="none" stroke={c.pale} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M548 310l92-150 92 150zM640 160v150M800 180h140M800 216h96M800 252h120M640 296h14v14" />
          <path d="M596 232l-10-6M684 232l10-6" />
        </g>
        <path fill={c.pale} d="M700 372h56v10h-56z" />
        <circle fill={c.pale} cx="1112" cy="150" r="46" />
        <path {...drawn} strokeWidth="7" d="M1112 150v-28M1112 150l18 12" />
        <path fill={c.mid} d="M0 600h1200v200H0z" />
        {[560, 900].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            {ground(6, 760, 170)}
            <path
              {...drawn}
              strokeWidth="11"
              d="M-120 580l-20 176M130 580l20 176M-40 690l-14 66M66 690l14 66"
            />
            <path fill={c.near} d="M-56 672H80v20H-56z" />
            <path fill={c.warm} d="M-150 548h310v34h-310z" />
            <path fill={shadow} d="M-150 548h310v34h-310z" />
          </g>
        ))}
        <path
          fill={c.pale}
          d="M470 522c32-14 56-12 80 0 24-12 48-14 80 0v26c-32-10-56-10-80 0-24-10-48-10-80 0z"
        />
        <path {...drawn} strokeWidth="4" opacity="0.4" d="M550 522v26" />
        <path fill={c.near} d="M862 534h92v14h-92z" />
        <path {...drawn} strokeWidth="9" d="M862 426c-16 60 40 112 100 90M908 516v20" />
        <circle fill={c.lit} cx="912" cy="450" r="56" />
        <path
          fill={c.near}
          d="M880 414c20-14 40-10 44 6s-24 14-22 32-26 12-34-6 0-24 12-32zM926 456c16-6 32 4 28 20s-18 22-28 12-10-26 0-32z"
        />
        <path fill={shadow} d="M912 394a56 56 0 0 1 0 112z" />
      </>
    ),
  },
  facade: {
    label: "The front of a house, seen from the street",
    draw: ({ sky, halo, shadow }, turn) => {
      const house = houses[turn] ?? houses[0];
      // A pale frame can't be seen in a pale wall.
      const frame = house?.wall === c.pale ? c.mid : c.pale;
      return (
        <>
          <path fill={sky} d="M0 0h1200v700H0z" />
          <circle fill={halo} cx={turn % 2 ? 420 : 1040} cy="230" r="330" />
          <circle fill={c.sun} cx={turn % 2 ? 420 : 1040} cy="230" r="46" />
          <path fill={c.far} d="M0 560c140-60 260-20 380-50s240-60 420-20 280-20 400 10v200H0z" />
          <path fill={c.mid} d="M0 652h1200v148H0z" />
          <g transform="translate(760 664)">
            <path fill={house?.wall} d="M-210-350h420V0h-420z" />
            <path fill={shadow} d="M-210-350h420V0h-420z" />
            {house?.roof}
            <g fill={c.lit} stroke={frame} strokeWidth="9">
              {house?.panes}
              <path d="M-164-140h120v84h-120zM70-140h100v84H70z" />
            </g>
            <path {...drawn} stroke={frame} strokeWidth="6" d="M-104-140v84M120-140v84" />
            <path fill={house?.door} d="M-22-152h70V0h-70z" />
            <circle fill={c.pale} cx="34" cy="-72" r="6" />
            <path fill={c.pale} d="M-38 0H64v14H-38z" />
            <path fill={c.near} d="M-176-52h144v22h-144zM58-52h124v22H58z" />
            <g fill={turn % 2 ? c.sun : c.warm}>
              {[-160, -132, -104, -76, -48, 76, 104, 132, 160].map((x) => (
                <circle key={x} cx={x} cy="-56" r="11" />
              ))}
            </g>
          </g>
          <path fill={c.near} d="M0 678h1200v14H0z" />
          <path fill={c.deep} d="M1060 520h16v160h-16z" />
          <circle fill={c.near} cx="1068" cy={turn % 2 ? 450 : 430} r={turn % 2 ? 84 : 98} />
          <circle fill={shadow} cx="1068" cy={turn % 2 ? 450 : 430} r={turn % 2 ? 84 : 98} />
          <path fill={c.far} d="M0 740h1200v60H0z" />
        </>
      );
    },
  },
  plan: {
    label: "The plan of a small house, drawn in lines",
    draw: ({ halo }) => (
      <>
        <path fill={c.pale} d="M0 0h1200v800H0z" />
        <circle fill={halo} cx="200" cy="80" r="560" opacity="0.35" />
        <path stroke={c.far} strokeWidth="2" d={squares} />
        <path fill={c.far} opacity="0.7" d="M470 130h280v260H470z" />
        <path fill={c.haze} d="M470 390h400v280H470z" />
        <path fill={c.sun} opacity="0.35" d="M750 130h330v260H750z" />
        <g fill="none" stroke={c.deep} strokeWidth="16" strokeLinejoin="miter">
          <path d="M560 670H470V130h180M730 130h150M1000 130h80v220M1080 470v200H700M620 670h-6" />
          <path
            strokeWidth="11"
            d="M470 390h90M650 390h230M970 390h110M750 130v80M750 300v90M870 390v120M870 600v70"
          />
        </g>
        <g fill="none" stroke={c.near} strokeWidth="5">
          <path d="M560 390a90 90 0 0 0 90 90V390M750 210a90 90 0 0 0-90 90h90M870 510a90 90 0 0 1 90 90h-90M614 670a86 86 0 0 1 86-86v86" />
          <path d="M650 124v12h80v-12zM880 124v12h120v-12zM1074 350v120h12V350z" />
          <path d="M500 160h130v110H500zM500 160h130v36H500zM800 250h150v90H800zM820 222h40v28h-40zM890 222h40v28h-40zM820 340h40v28h-40zM890 340h40v28h-40z" />
          <path d="M500 540h70v100h-70M500 560h50v60h-50M640 470h120v60H640zM910 160h140v50H910zM1010 430h50v50h-50zM910 630h70v22h-70z" />
          <circle cx="945" cy="185" r="13" />
          <circle cx="985" cy="185" r="13" />
          <circle cx="1035" cy="600" r="24" />
        </g>
        <g fill="none" stroke={c.warm} strokeWidth="5" strokeLinecap="round">
          <path d="M470 90h610M470 78v24M1080 78v24M750 78v24M430 130v540M418 130h24M418 670h24M418 390h24" />
        </g>
        <path fill={c.warm} d="M1130 700l18-56 18 56-18-12z" />
      </>
    ),
  },
  site: {
    label: "A building site with scaffolding and a crane",
    draw: ({ sky, halo, shadow }) => (
      <>
        <path fill={sky} d="M0 0h1200v700H0z" />
        <circle fill={halo} cx="430" cy="420" r="340" />
        <circle fill={c.sun} cx="430" cy="420" r="50" />
        <path fill={c.far} d="M0 660V560h70v-60h90v80h80v-50h110v60h120v70z" />
        <path fill={c.warm} d="M690 300h330v380H690z" />
        <path fill={shadow} d="M690 300h330v380H690z" />
        <path fill={c.pale} d="M690 290h330v16H690zM690 420h330v14H690zM690 550h330v14H690z" />
        <g fill={c.deep}>{windows([724, 806, 940], [332, 458, 590], 48, 66)}</g>
        <g fill="none" stroke={c.near} strokeWidth="8" strokeLinecap="round">
          <path d="M650 236v444M860 236v444M1062 236v444M640 420h432M640 550h432M640 300h432" />
          <path
            strokeWidth="5"
            d="M650 550l210 130M860 550L650 680M860 420l202 130M650 420l210-120M1062 420L860 300"
          />
        </g>
        <path fill={c.sun} d="M636 412h440v10H636zM636 542h440v10H636zM636 292h440v10H636z" />
        <g fill="none" stroke={c.deep} strokeWidth="9" strokeLinejoin="round" strokeLinecap="round">
          <path d="M538 690V120M578 690V120M538 640l40-50-40-50 40-50-40-50 40-50-40-50 40-50-40-50 40-50-40-50" />
          <path d="M430 150h640M430 120h640l-20 30M558 60L430 120M558 60l420 60M538 120l20-60 20 60" />
          <path
            strokeWidth="5"
            d="M600 150l30-30 30 30 30-30 30 30 30-30 30 30 30-30 30 30 30-30 30 30 30-30 30 30 30-30 30 30"
          />
        </g>
        <path fill={c.near} d="M420 150h76v50h-76z" />
        <path fill={c.lit} d="M582 158h44v46h-44z" />
        <path {...drawn} strokeWidth="5" d="M930 150v58M930 208l-46 34M930 208l46 34" />
        <path fill={c.warm} d="M872 242h116v18H872z" />
        <path fill={c.mid} d="M0 676h1200v124H0z" />
        <path fill={c.near} d="M0 740c260-24 520 10 760-8s320-6 440 2v66H0z" />
        <path fill={c.warm} d="M1096 676l22-70 22 70z" />
        <path fill={c.pale} d="M1108 636h20l6 18h-32z" />
      </>
    ),
  },
  instrument: {
    label: "A cello leaning against a chair",
    draw: ({ sky, halo, shadow, ray }) => (
      <>
        <path fill={sky} d="M0 0h1200v640H0z" />
        <path fill={ray} d="M60 80l280 60v380L60 430z" />
        <circle fill={halo} cx="780" cy="340" r="480" />
        <path fill={c.far} d="M0 626h1200v174H0z" />
        {ground(800, 736, 260, 18)}
        <g fill={c.near}>
          <path d="M880 250h18v490h-18zM1050 250h18v490h-18zM812 520h18v220h-18z" />
          <path d="M880 262c60-26 130-26 188 0v44c-58-26-128-26-188 0zM880 350c60-26 130-26 188 0v26c-58-26-128-26-188 0z" />
          <path d="M800 500h280v34H800z" />
        </g>
        <path fill={shadow} d="M800 500h280v34H800z" />
        <g transform="rotate(12 720 480)">
          <path fill={c.deep} d="M709 60h22v300h-22zM716 690h8v72h-8z" />
          <path {...drawn} strokeWidth="9" d="M698 84h44M698 112h44" />
          <circle fill={c.deep} cx="720" cy="52" r="19" />
          <path
            fill={c.warm}
            d="M720 268c70 0 104 34 104 88 0 40-24 52-24 88s44 60 44 134c0 80-56 116-124 116s-124-36-124-116c0-74 44-98 44-134s-24-48-24-88c0-54 34-88 104-88z"
          />
          <path
            fill={shadow}
            d="M720 268c70 0 104 34 104 88 0 40-24 52-24 88s44 60 44 134c0 80-56 116-124 116s-124-36-124-116c0-74 44-98 44-134s-24-48-24-88c0-54 34-88 104-88z"
          />
          <path
            fill={c.deep}
            d="M708 230h24l6 230h-36zM694 500h52l-6 14h-40zM706 566h28l8 92h-44z"
          />
          <path
            {...drawn}
            strokeWidth="8"
            d="M672 460c-20 10 10 40-8 62M768 460c20 10-10 40 8 62"
          />
          <path
            stroke={c.pale}
            strokeWidth="2.5"
            fill="none"
            d="M713 90v480M718 90v480M723 90v480M728 90v480"
          />
        </g>
        <path {...drawn} stroke={c.warm} strokeWidth="9" d="M1000 740L1112 330" />
        <path {...drawn} stroke={c.pale} strokeWidth="4" d="M1012 732l106-388" />
      </>
    ),
  },
  machine: {
    label: "A machine with large gears on a bench",
    draw: ({ sky, halo, shadow, ray }) => {
      const gear = (x: number, y: number, r: number, teeth: number, color: string, from = 0) => (
        <g transform={`translate(${x} ${y})`} fill={color}>
          {round(
            teeth,
            () => (
              <path
                d={`M-${r * 0.12}-${r * 0.9}l${r * 0.03}-${r * 0.26}h${r * 0.18}l${r * 0.03} ${r * 0.26}z`}
              />
            ),
            from,
          )}
          <circle r={r * 0.92} />
          <circle r={r * 0.92} fill={shadow} />
          <circle r={r * 0.68} fill={c.deep} opacity="0.16" />
          {round(5, () => (
            <path d={`M-${r * 0.07} 0v-${r * 0.7}h${r * 0.14}V0z`} />
          ))}
          <circle r={r * 0.22} />
          <circle r={r * 0.1} fill={c.deep} />
        </g>
      );
      return (
        <>
          <path fill={sky} d="M0 0h1200v640H0z" />
          <path fill={ray} d="M50 80l280 60v380L50 430z" />
          <path fill={c.far} d="M0 630h1200v170H0z" />
          <circle fill={halo} cx="800" cy="300" r="440" />
          <path fill={c.pale} d="M520 150h560c16 0 26 10 26 26v344H494V176c0-16 10-26 26-26z" />
          <path fill={shadow} d="M520 150h560c16 0 26 10 26 26v344H494V176c0-16 10-26 26-26z" />
          {gear(690, 340, 136, 16, c.near)}
          {gear(886, 276, 80, 10, c.warm, 9)}
          {gear(982, 398, 86, 10, c.mid, 14)}
          <path fill="none" stroke={c.deep} strokeWidth="12" d="M886 276l96 122" />
          <path fill={c.near} d="M1106 300h44v28h-44z" />
          <path {...drawn} strokeWidth="14" d="M1150 314v-86" />
          <circle fill={c.warm} cx="1150" cy="216" r="22" />
          <g fill={c.lit}>
            <circle cx="548" cy="196" r="13" />
            <circle cx="588" cy="196" r="13" />
          </g>
          {ground(800, 748, 380, 16)}
          <path fill={c.near} d="M476 560h34v186h-34zM1090 560h34v186h-34zM490 660h620v18H490z" />
          <path fill={c.warm} d="M440 516h720v46H440z" />
          <path fill={shadow} d="M440 516h720v46H440z" />
          <path fill={c.mid} d="M620 604h110v58H620zM746 624h90v38h-90z" />
          <path fill={c.deep} d="M654 630h42v8h-42z" />
        </>
      );
    },
  },
} as const satisfies Record<string, MoreScene>;
