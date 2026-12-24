import { type ForwardedRef, forwardRef, type ReactNode } from "react";
import { Illustration, type IllustrationProps } from "./illustration.js";

/** What every picture takes: all of Illustration's props but the shapes. */
export type ProductIllustrationProps = Omit<IllustrationProps, "children">;

const surface = "var(--glowyx-art-surface)";
const soft = "var(--glowyx-art-soft)";
const accent = "var(--glowyx-art-accent)";
const glow = "var(--glowyx-art-glow)";

/**
 * The frame with the ground that all of them stand on, so that three in a row share one line. No picture
 * has a gradient, a mask or a clip, so none has an id that two of them could share.
 */
function draw(
  shapes: ReactNode,
  props: ProductIllustrationProps,
  ref: ForwardedRef<SVGSVGElement>,
) {
  return (
    <Illustration ref={ref} {...props}>
      <path d="M26 126h148" />
      {shapes}
    </Illustration>
  );
}

/** A point of light, for the one thing that is on. */
const light = (x: number, y: number) => (
  <g data-pop="" stroke="none">
    <circle cx={x} cy={y} r="14" fill={glow} />
    <circle cx={x} cy={y} r="6" fill={accent} />
  </g>
);

// Marked as pure, so that an app brings only the pictures it imports.

/** A shield in front of layered cards: safety, privacy, access rights. */
export const SecurityIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ProductIllustrationProps
>(function SecurityIllustration(props, ref) {
  return draw(
    <>
      <rect x="62" y="24" width="96" height="102" rx="10" fill={soft} />
      <rect x="42" y="38" width="96" height="88" rx="10" fill={surface} />
      <circle data-detail="" cx="60" cy="58" r="7" fill={soft} />
      <path data-detail="" d="M76 58h34M54 78h38M54 92h30M54 106h36" />
      <g data-pop="">
        <path
          d="M140 54c8 6 16 9 26 9v22c0 17-10 27-26 34-16-7-26-17-26-34V63c10 0 18-3 26-9z"
          fill={accent}
          stroke={surface}
          strokeWidth={4}
        />
        <circle cx="140" cy="81" r="5" fill={surface} stroke="none" />
        <path d="M140 84v11" stroke={surface} strokeWidth={4} />
      </g>
    </>,
    props,
    ref,
  );
});

/** Three people's cards, joined by lines: teams, sharing, working together. */
export const TeamworkIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ProductIllustrationProps
>(function TeamworkIllustration(props, ref) {
  return draw(
    <>
      <path data-draw="" pathLength={1} d="M100 30H66a10 10 0 0 0-10 10v28" />
      <path data-draw="" pathLength={1} d="M100 30h34a10 10 0 0 1 10 10v28" />
      <path data-draw="" pathLength={1} d="M100 30v22" />
      <rect x="32" y="68" width="52" height="58" rx="9" fill={surface} />
      <rect x="116" y="68" width="52" height="58" rx="9" fill={surface} />
      <circle cx="54" cy="88" r="9" fill={soft} />
      <circle cx="146" cy="88" r="9" fill={soft} />
      <path data-detail="" d="M46 108h14M140 108h14" />
      <rect x="70" y="52" width="60" height="74" rx="10" fill={surface} />
      <circle cx="100" cy="78" r="13" fill={accent} stroke="none" />
      <path d="M84 104h32" />
      <path data-detail="" d="M90 114h20" />
      {light(100, 30)}
    </>,
    props,
    ref,
  );
});

/** A gauge with a trail of light: speed, short waits, little effort. */
export const SpeedIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ProductIllustrationProps
>(function SpeedIllustration(props, ref) {
  return draw(
    <>
      <path d="M36 126V96a64 64 0 0 1 128 0v30z" fill={surface} />
      <g strokeWidth={10} strokeLinecap="butt">
        <path d="M52 98a48 48 0 0 1 96 0" stroke={soft} />
        <path d="M52 98a48 48 0 0 1 14.1-33.9" stroke={accent} opacity={0.35} />
        <path d="M66.1 64.1A48 48 0 0 1 100 50" stroke={accent} opacity={0.65} />
        <path d="M100 50a48 48 0 0 1 33.9 14.1" stroke={accent} />
      </g>
      <path data-detail="" d="M74 98h.01M81.6 79.6h.01M100 72h.01M126 98h.01" strokeWidth={3} />
      <g data-pop="">
        <path d="m100 98 23-23" strokeWidth={4} />
        <circle cx="100" cy="98" r="7" fill={accent} stroke={surface} strokeWidth={3} />
      </g>
      <path data-detail="" d="M88 114h24M14 74h14M20 88h8M16 102h10" />
    </>,
    props,
    ref,
  );
});

/** A card with a rising line: reports and figures. The curve is a shape and stands for no number. */
export const InsightsIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ProductIllustrationProps
>(function InsightsIllustration(props, ref) {
  return draw(
    <>
      <rect x="54" y="20" width="108" height="106" rx="10" fill={soft} />
      <rect x="38" y="32" width="112" height="94" rx="10" fill={surface} />
      <path data-detail="" d="M50 46h26M50 56h14" />
      <g fill={soft} stroke="none">
        <rect x="52" y="96" width="14" height="22" rx="3" />
        <rect x="74" y="88" width="14" height="30" rx="3" />
        <rect x="96" y="92" width="14" height="26" rx="3" />
        <rect x="118" y="78" width="14" height="40" rx="3" />
      </g>
      <path
        data-draw=""
        pathLength={1}
        d="M52 88c10 0 14-12 26-12s16 6 26 2 14-22 30-24"
        stroke={accent}
        strokeWidth={3}
      />
      {light(134, 54)}
    </>,
    props,
    ref,
  );
});

/** Boxes joined by a path on which a point runs: rules, workflows, work that does itself. */
export const AutomationIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ProductIllustrationProps
>(function AutomationIllustration(props, ref) {
  return draw(
    <>
      <path data-draw="" pathLength={1} d="M52 86V58a10 10 0 0 1 10-10h16" />
      <path data-draw="" pathLength={1} d="M122 48h16a10 10 0 0 1 10 10v28" stroke={accent} />
      <rect x="32" y="86" width="40" height="40" rx="9" fill={surface} />
      <path data-detail="" d="M43 99h18M43 106h18M43 113h10" />
      <rect x="128" y="86" width="40" height="40" rx="9" fill={surface} />
      <path d="m140 106.5 5.5 5.5 11-11" />
      <rect x="78" y="26" width="44" height="44" rx="10" fill={accent} stroke="none" />
      <g stroke={surface}>
        <circle cx="100" cy="48" r="8" />
        <path
          d="M100 36v4M100 56v4M88 48h4M108 48h4M91.5 39.5l2.8 2.8M105.7 53.7l2.8 2.8M108.5 39.5l-2.8 2.8M94.3 53.7l-2.8 2.8"
          strokeWidth={3}
        />
      </g>
      {light(145, 51)}
    </>,
    props,
    ref,
  );
});

/** Sockets around a middle piece: connections to other tools. */
export const IntegrationsIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ProductIllustrationProps
>(function IntegrationsIllustration(props, ref) {
  return draw(
    <>
      <path d="M94 92v18M106 92v18M94 48V36M106 48V36M78 64H64M78 76H64" />
      <path data-draw="" pathLength={1} d="M122 64h14" stroke={accent} />
      <path data-draw="" pathLength={1} d="M122 76h14" stroke={accent} />
      <path d="M82 126v-8a8 8 0 0 1 8-8h20a8 8 0 0 1 8 8v8z" fill={surface} />
      <path
        d="M88 12h24a6 6 0 0 1 6 6v4a14 14 0 0 1-14 14h-8a14 14 0 0 1-14-14v-4a6 6 0 0 1 6-6z"
        fill={surface}
      />
      <path
        d="M46 52h4a14 14 0 0 1 14 14v8a14 14 0 0 1-14 14h-4a6 6 0 0 1-6-6V58a6 6 0 0 1 6-6z"
        fill={surface}
      />
      <path
        d="M154 52h-4a14 14 0 0 0-14 14v8a14 14 0 0 0 14 14h4a6 6 0 0 0 6-6V58a6 6 0 0 0-6-6z"
        fill={soft}
        stroke={accent}
      />
      <rect x="76" y="46" width="48" height="48" rx="11" fill={surface} />
      <rect x="88" y="58" width="24" height="24" rx="6" fill={accent} stroke="none" />
      {light(148, 70)}
    </>,
    props,
    ref,
  );
});

/** A card with a bell over a stack of cards: alerts, reminders, news. */
export const NotificationsIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ProductIllustrationProps
>(function NotificationsIllustration(props, ref) {
  return draw(
    <>
      <rect x="60" y="80" width="80" height="46" rx="9" fill={soft} />
      <rect x="48" y="66" width="104" height="46" rx="10" fill={surface} />
      <rect x="36" y="38" width="128" height="58" rx="12" fill={surface} />
      <circle cx="64" cy="67" r="17" fill={accent} stroke="none" />
      <path
        d="M56 71.5c2.5-2 2.5-4.5 2.5-7a5.5 5.5 0 0 1 11 0c0 2.5 0 5 2.5 7zM62 75.5h4"
        stroke={surface}
      />
      <path d="M92 60h50" />
      <path data-detail="" d="M92 74h34" />
      {light(160, 40)}
    </>,
    props,
    ref,
  );
});

/** Drawers, one of them open and lit: storage, archives, files kept safe. */
export const StorageIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ProductIllustrationProps
>(function StorageIllustration(props, ref) {
  return draw(
    <>
      <rect x="54" y="18" width="92" height="108" rx="10" fill={surface} />
      <path d="M54 52h92M92 35h16M92 114h16" />
      <path d="M62 52h76l10 22H52z" fill={soft} />
      <g data-pop="">
        <rect x="72" y="46" width="34" height="36" rx="4" fill={surface} />
        <rect x="90" y="54" width="38" height="28" rx="4" fill={surface} />
        <path data-detail="" d="M80 55h10M98 63h14" />
      </g>
      <rect x="44" y="72" width="112" height="30" rx="7" fill={surface} />
      <path d="M90 87h20" stroke={accent} strokeWidth={5} />
    </>,
    props,
    ref,
  );
});

/** A globe of dots with three arcs: many countries, one network, languages. */
export const GlobalIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ProductIllustrationProps
>(function GlobalIllustration(props, ref) {
  return draw(
    <>
      <path d="M100 119v5M84 124h32" strokeWidth={4} />
      <circle cx="100" cy="70" r="50" fill={surface} />
      <path
        data-detail=""
        d="M106 99.8h.01M118.8 102.9h.01M79.2 104.1h.01M90.3 100.3h.01M109.1 86.1h.01M123 88.6h.01M132.3 93h.01M68.8 92.2h.01M79.1 88.1h.01M93.4 85.9h.01M111.2 70.5h.01M125.5 72.9h.01M136.4 76.8h.01M142.4 81.8h.01M59.5 79.7h.01M67.6 75h.01M80.1 71.7h.01M95.3 70.1h.01M111.9 54.8h.01M126.4 57.1h.01M137.7 61h.01M58.3 63.4h.01M67.5 58.9h.01M80.6 55.7h.01M96 54.3h.01M125.5 43.3h.01M136.4 47.2h.01M67.6 45.4h.01M80.1 42.1h.01M95.3 40.5h.01M109.1 30.6h.01M123 33.1h.01M79.1 32.5h.01M93.4 30.4h.01"
        strokeWidth={3}
      />
      <g stroke={accent} strokeWidth={2.5}>
        <path data-draw="" pathLength={1} d="M67.6 75c4-26 34-40 57.9-31.7" />
        <path data-draw="" pathLength={1} d="M67.6 75c10-16 50-20 68.8 1.8" />
        <path data-draw="" pathLength={1} d="M67.6 75c0 16 10 26 25.8 26" />
      </g>
      <g data-pop="" fill={accent} stroke={surface}>
        <circle cx="125.5" cy="43.3" r="5" />
        <circle cx="136.4" cy="76.8" r="5" />
        <circle cx="93.4" cy="101" r="5" />
      </g>
      {light(67.6, 75)}
    </>,
    props,
    ref,
  );
});

/** Steps with a light on the top one: a bigger plan, a new version, the next level. */
export const UpgradeIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ProductIllustrationProps
>(function UpgradeIllustration(props, ref) {
  return draw(
    <>
      <path d="M34 126v-20a6 6 0 0 1 6-6h38v26z" fill={surface} />
      <path d="M78 126V82a6 6 0 0 1 6-6h38v50z" fill={soft} />
      <path d="M122 126V58a6 6 0 0 1 6-6h32a6 6 0 0 1 6 6v68z" fill={accent} stroke="none" />
      <path
        data-draw=""
        pathLength={1}
        d="M144 104V74m-10 10 10-10 10 10"
        stroke={surface}
        strokeWidth={3}
      />
      <path data-detail="" d="M46 113h16M90 90h18M90 100h12" />
      {light(144, 30)}
      <path
        data-detail=""
        d="M144 10v2M124 30h2M162 30h2M130 16l1.5 1.5M158 16l-1.5 1.5"
        stroke={accent}
      />
    </>,
    props,
    ref,
  );
});
