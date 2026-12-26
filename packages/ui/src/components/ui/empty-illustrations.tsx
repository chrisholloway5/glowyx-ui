import { type ForwardedRef, forwardRef, type ReactNode } from "react";
import { Illustration, type IllustrationProps } from "./illustration.js";

/** What every picture takes: all of Illustration's props but the shapes. */
export type EmptyIllustrationProps = Omit<IllustrationProps, "children">;

const surface = "var(--glowyx-art-surface)";
const soft = "var(--glowyx-art-soft)";
const accent = "var(--glowyx-art-accent)";
const glow = "var(--glowyx-art-glow)";

/** A dashed outline says "it could be here", in all of them. */
const missing = { "data-draw": "", stroke: accent, strokeDasharray: "5 6" };

/**
 * The frame with the ground that all of them stand on. No picture has a gradient, a mask or a clip, so
 * none has an id that two of them could share.
 */
function draw(shapes: ReactNode, props: EmptyIllustrationProps, ref: ForwardedRef<SVGSVGElement>) {
  return (
    <Illustration ref={ref} {...props}>
      <path d="M26 126h148" />
      {shapes}
    </Illustration>
  );
}

/** A plus, for what people can add themselves. */
const plus = (x: number, y: number) => (
  <path data-pop="" d={`M${x} ${y - 7}v14M${x - 7} ${y}h14`} stroke={accent} strokeWidth={3} />
);

/** The light in something open and empty, brighter in its middle. */
const light = (y: number) => (
  <g fill={glow} stroke="none">
    <path d={`M66 ${y}a34 27 0 0 1 68 0z`} />
    <path d={`M80 ${y}a20 16 0 0 1 40 0z`} />
  </g>
);

// Marked as pure, so that an app brings only the pictures it imports.

/** A list with room for its first row: nothing has been added yet. */
export const EmptyListIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  EmptyIllustrationProps
>(function EmptyListIllustration(props, ref) {
  return draw(
    <>
      <rect x="44" y="18" width="112" height="108" rx="10" fill={surface} />
      <rect {...missing} x="55" y="29" width="90" height="28" rx="7" />
      {plus(100, 43)}
      <g opacity={0.7}>
        <circle cx="68" cy="77" r="7" fill={soft} stroke="none" />
        <path d="M84 77h50" />
      </g>
      <g opacity={0.4}>
        <circle cx="68" cy="103" r="7" fill={soft} stroke="none" />
        <path d="M84 103h36" />
      </g>
    </>,
    props,
    ref,
  );
});

/** A magnifier over rows that fade away: a search or a filter without a hit. */
export const NoResultsIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  EmptyIllustrationProps
>(function NoResultsIllustration(props, ref) {
  return draw(
    <>
      <g>
        <rect x="38" y="20" width="106" height="28" rx="8" fill={surface} />
        <path d="M52 34h44" />
      </g>
      <g opacity={0.6}>
        <rect x="38" y="56" width="106" height="28" rx="8" fill={surface} />
        <path d="M52 70h30" />
      </g>
      <g opacity={0.3}>
        <rect x="38" y="92" width="106" height="28" rx="8" fill={surface} />
        <path d="M52 106h36" />
      </g>
      <g data-pop="">
        <path d="m143 93 20 20" stroke={accent} strokeWidth={9} />
        <circle cx="122" cy="72" r="29" fill={surface} stroke={accent} strokeWidth={4} />
        <path {...missing} d="M107 72h30" />
      </g>
    </>,
    props,
    ref,
  );
});

/** An open tray with a soft light in it: every message has been read or moved. */
export const EmptyInboxIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  EmptyIllustrationProps
>(function EmptyInboxIllustration(props, ref) {
  return draw(
    <>
      <rect {...missing} x="70" y="14" width="60" height="38" rx="6" />
      <path {...missing} data-detail="" d="m73 19 20 16a11 11 0 0 0 14 0l20-16" />
      <path d="m42 90 16-30h84l16 30v10H42z" fill={soft} />
      {light(101)}
      <path
        d="M42 90h27a5 5 0 0 1 5 4 8 8 0 0 0 8 6h36a8 8 0 0 0 8-6 5 5 0 0 1 5-4h27v28a8 8 0 0 1-8 8H50a8 8 0 0 1-8-8z"
        fill={surface}
      />
      <path data-detail="" d="M90 113h20" />
    </>,
    props,
    ref,
  );
});

/** A bell at rest: nothing new has happened. */
export const NoNotificationsIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  EmptyIllustrationProps
>(function NoNotificationsIllustration(props, ref) {
  return draw(
    <>
      <path d="M86 96a14 14 0 0 0 28 0z" fill={accent} stroke="none" />
      <path
        d="M100 28a31 31 0 0 1 31 31c0 19 6 24 11 30a4 4 0 0 1-3 7H61a4 4 0 0 1-3-7c5-6 11-11 11-30a31 31 0 0 1 31-31z"
        fill={surface}
      />
      <path d="M100 28v-9" strokeWidth={5} />
      <path {...missing} d="M52 32a54 54 0 0 0-11 30M148 32a54 54 0 0 1 11 30" />
      <path data-detail="" d="M84 60a16 16 0 0 1 11-15" />
    </>,
    props,
    ref,
  );
});

/** Two bubbles, one of them still to come: no conversation yet. */
export const NoMessagesIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  EmptyIllustrationProps
>(function NoMessagesIllustration(props, ref) {
  return draw(
    <>
      <path
        d="M46 18h60a10 10 0 0 1 10 10v28a10 10 0 0 1-10 10H62L49 78V66h-3a10 10 0 0 1-10-10V28a10 10 0 0 1 10-10z"
        fill={surface}
      />
      <path d="M51 35h48" />
      <path data-detail="" d="M51 49h30" />
      <path
        {...missing}
        d="M96 76h58a10 10 0 0 1 10 10v14a10 10 0 0 1-10 10h-3v11l-13-11H96a10 10 0 0 1-10-10V86a10 10 0 0 1 10-10z"
      />
      <path data-pop="" d="M113 93h.01M125 93h.01M137 93h.01" stroke={accent} strokeWidth={5} />
    </>,
    props,
    ref,
  );
});

/** An open folder with room for a sheet: nothing has been uploaded yet. */
export const NoFilesIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  EmptyIllustrationProps
>(function NoFilesIllustration(props, ref) {
  return draw(
    <>
      <path d="M46 126V48a8 8 0 0 1 8-8h26a8 8 0 0 1 6 3l5 6h55a8 8 0 0 1 8 8v69z" fill={soft} />
      <path {...missing} d="M66 84V22a6 6 0 0 1 6-6h38l22 22v46M110 16v16a6 6 0 0 0 6 6h16" />
      <path
        d="M36 81a6 6 0 0 1 6-7h116a6 6 0 0 1 6 7l-7 38a8 8 0 0 1-8 7H51a8 8 0 0 1-8-7z"
        fill={surface}
      />
      <path d="M90 101h20" stroke={accent} strokeWidth={4} />
    </>,
    props,
    ref,
  );
});

/** Axes with a dashed line where a chart will be. The line stands for no number. */
export const NoDataIllustration = /* @__PURE__ */ forwardRef<SVGSVGElement, EmptyIllustrationProps>(
  function NoDataIllustration(props, ref) {
    return draw(
      <>
        <rect x="38" y="20" width="124" height="106" rx="10" fill={surface} />
        <path data-detail="" d="M58 88h88M58 68h88M58 48h88" stroke={soft} />
        <path d="M56 36v72h90" />
        <path {...missing} d="M62 98c14 0 18-26 32-26s14 12 26 8 10-30 22-34" strokeWidth={3} />
        <circle data-pop="" cx="143" cy="45" r="6" fill={accent} stroke={surface} strokeWidth={3} />
      </>,
      props,
      ref,
    );
  },
);

/** A basket with a light in it and nothing else: an empty shopping cart. */
export const EmptyCartIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  EmptyIllustrationProps
>(function EmptyCartIllustration(props, ref) {
  return draw(
    <>
      {light(63)}
      <circle {...missing} cx="100" cy="46" r="17" />
      <path d="m60 64 18-40M140 64l-18-40" strokeWidth={4} />
      <path d="M48 76h104l-9 43a9 9 0 0 1-9 7H66a9 9 0 0 1-9-7z" fill={surface} />
      <path d="M79 90l3 22M100 90v22M121 90l-3 22" stroke={accent} strokeWidth={4} />
      <rect x="40" y="62" width="120" height="15" rx="6" fill={surface} />
    </>,
    props,
    ref,
  );
});

/** A card with the outline of a heart: nothing has been kept yet. */
export const NoFavoritesIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  EmptyIllustrationProps
>(function NoFavoritesIllustration(props, ref) {
  return draw(
    <>
      <rect x="72" y="16" width="80" height="110" rx="10" fill={soft} />
      <rect x="50" y="26" width="88" height="100" rx="10" fill={surface} />
      <path
        {...missing}
        d="M94 86C66 68 68 46 81 46c7 0 11 5 13 10 2-5 6-10 13-10 13 0 15 22-13 40z"
        strokeWidth={3}
      />
      <path d="M66 102h40" />
      <path data-detail="" d="M66 113h24" />
    </>,
    props,
    ref,
  );
});

/** A calendar sheet with one ringed day: nothing is planned. */
export const NoEventsIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  EmptyIllustrationProps
>(function NoEventsIllustration(props, ref) {
  return draw(
    <>
      <rect x="46" y="24" width="108" height="102" rx="10" fill={surface} />
      <path d="M46 48V34a10 10 0 0 1 10-10h88a10 10 0 0 1 10 10v14z" fill={soft} />
      <path d="M74 16v16M126 16v16" strokeWidth={4} />
      <path
        d="M64 65h.01M82 65h.01M100 65h.01M118 65h.01M136 65h.01M64 86h.01M82 86h.01M100 86h.01M136 86h.01M64 107h.01M82 107h.01M100 107h.01"
        strokeWidth={5}
      />
      <circle {...missing} cx="118" cy="86" r="12" />
      <path data-pop="" d="M118 86h.01" stroke={accent} strokeWidth={8} />
    </>,
    props,
    ref,
  );
});

/** Somebody's card with room for another beside it: nobody has been invited yet. */
export const NoMembersIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  EmptyIllustrationProps
>(function NoMembersIllustration(props, ref) {
  return draw(
    <>
      <rect x="34" y="30" width="62" height="96" rx="10" fill={surface} />
      <circle cx="65" cy="64" r="18" fill={soft} />
      <circle cx="65" cy="59" r="6" fill={accent} stroke="none" />
      <path d="M53.5 74a11.5 9 0 0 1 23 0 18 18 0 0 1-23 0z" fill={accent} stroke="none" />
      <path d="M49 98h32" />
      <path data-detail="" d="M55 110h20" />
      <path {...missing} d="M106 126V40a10 10 0 0 1 10-10h40a10 10 0 0 1 10 10v86" />
      {plus(136, 78)}
    </>,
    props,
    ref,
  );
});

/** A frame with hills and a corner still open: no picture or video yet. */
export const NoImagesIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  EmptyIllustrationProps
>(function NoImagesIllustration(props, ref) {
  return draw(
    <>
      <path
        d="M122 24H50a10 10 0 0 0-10 10v82a10 10 0 0 0 10 10h100a10 10 0 0 0 10-10V62z"
        fill={surface}
      />
      <path d="m41 110 29-32 25 27 17-16 47 32a10 10 0 0 1-9 5H50a10 10 0 0 1-9-6z" fill={soft} />
      <circle cx="74" cy="51" r="9" fill={accent} stroke="none" />
      <path {...missing} d="M130 18h26a10 10 0 0 1 10 10v26" />
    </>,
    props,
    ref,
  );
});

/** An open parcel with nothing in it: nothing has been ordered yet. */
export const NoOrdersIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  EmptyIllustrationProps
>(function NoOrdersIllustration(props, ref) {
  return draw(
    <>
      <rect {...missing} x="84" y="12" width="32" height="28" rx="5" />
      <path d="M56 76 70 58h60l14 18z" fill={soft} />
      {light(76)}
      <path d="M56 76 70 58 48 48 32 64zM144 76l-14-18 22-10 16 16z" fill={surface} />
      <path d="M56 76h88v44a6 6 0 0 1-6 6H62a6 6 0 0 1-6-6z" fill={surface} />
      <path d="M92 77h16v18H92z" fill={accent} stroke="none" />
      <path data-detail="" d="M70 112h20" />
    </>,
    props,
    ref,
  );
});
