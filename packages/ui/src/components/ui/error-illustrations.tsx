import { cn } from "cn";
import { type ForwardedRef, forwardRef, type ReactNode } from "react";
import { Illustration, type IllustrationProps } from "./illustration.js";

/** What every picture takes: all of Illustration's props but the shapes. */
export type ErrorIllustrationProps = Omit<IllustrationProps, "children">;

/*
 * An error page may have to show before the theme's styles, or without them. So each colour has a grey
 * to fall back on, and the svg a size of its own.
 */
const line = "var(--glowyx-art-line,#71717a)";
const surface = "var(--glowyx-art-surface,Canvas)";
const soft = "var(--glowyx-art-soft,#a1a1aa66)";
const accent = "var(--glowyx-art-accent,#71717a)";
const warning = "var(--glowyx-art-warning,#71717a)";

/**
 * The theme's warning colour, for the one thing in each picture that is out of place. In light mode it is
 * as dark as in an Alert's icon, since the plain yellow can hardly be seen on white.
 */
const warningColor =
  "[--glowyx-art-warning:color-mix(in_oklab,--theme(--color-warning)_calc(65%_+_35%_*_var(--glow-dark,0)),--theme(--color-warning-foreground))] forced-colors:[--glowyx-art-warning:CanvasText]";

const widths = { sm: 96, md: 160, lg: 240 };

/**
 * The frame with the ground that all of them stand on. No picture has a gradient, a mask or a clip, so
 * none has an id that two of them could share.
 */
function draw(
  shapes: ReactNode,
  { size = "md", tone = "neutral", className, ...props }: ErrorIllustrationProps,
  ref: ForwardedRef<SVGSVGElement>,
) {
  return (
    <Illustration
      ref={ref}
      size={size}
      tone={tone}
      width={widths[size]}
      height={(widths[size] * 3) / 4}
      stroke={line}
      className={cn(warningColor, className)}
      {...props}
    >
      <path d="M26 126h148" />
      {shapes}
    </Illustration>
  );
}

// Marked as pure, so that an app brings only the pictures it imports.

/** A dotted path from one page to a frame without one: the address leads nowhere. */
export const NotFoundIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ErrorIllustrationProps
>(function NotFoundIllustration(props, ref) {
  return draw(
    <>
      <rect x="32" y="48" width="56" height="78" rx="9" fill={surface} />
      <path d="M44 64h32" />
      <path data-detail="" d="M44 92h32M44 106h20" />
      <path d="M44 78h20" stroke={accent} strokeWidth={4} />
      <path
        data-draw=""
        d="M66 38C74 14 126 12 138 34"
        stroke={accent}
        strokeDasharray="0.1 8"
        strokeWidth={4}
      />
      <path
        data-draw=""
        d="M112 126V57a9 9 0 0 1 9-9h38a9 9 0 0 1 9 9v69"
        stroke={warning}
        strokeDasharray="5 6"
        strokeWidth={3}
      />
    </>,
    props,
    ref,
  );
});

/** Two servers on top of each other, one of them out of line, with its lamp lit. */
export const ServerErrorIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ErrorIllustrationProps
>(function ServerErrorIllustration(props, ref) {
  return draw(
    <>
      <rect x="46" y="86" width="108" height="40" rx="9" fill={surface} />
      <circle cx="64" cy="106" r="5" fill={accent} stroke="none" />
      <path d="M82 106h20" />
      <path data-detail="" d="M124 98v16M132 98v16M140 98v16" />
      <g data-pop="">
        <g transform="rotate(-7 118 58)">
          <rect x="58" y="36" width="108" height="40" rx="9" fill={surface} />
          <circle cx="76" cy="56" r="6" fill={warning} stroke="none" />
          <path d="M94 56h20" />
          <path data-detail="" d="M136 48v16M144 48v16M152 48v16" />
        </g>
      </g>
    </>,
    props,
    ref,
  );
});

/** A plug and a socket apart from each other: no connection. */
export const OfflineIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ErrorIllustrationProps
>(function OfflineIllustration(props, ref) {
  return draw(
    <>
      <path d="M46 76h-4a10 10 0 0 0-10 10v40M154 76h4a10 10 0 0 1 10 10v40" />
      <path d="M76 67h12M76 85h12" strokeWidth={5} />
      <path d="M76 54v44H60a14 14 0 0 1-14-14V68a14 14 0 0 1 14-14z" fill={surface} />
      <path d="M120 50v52h18a16 16 0 0 0 16-16V66a16 16 0 0 0-16-16z" fill={surface} />
      <path d="M128 67h8M128 85h8" stroke={accent} strokeWidth={5} />
      <g data-draw="" stroke={warning} strokeWidth={4}>
        <path d="M104 40V26M91 44l-8-11M117 44l8-11" />
      </g>
    </>,
    props,
    ref,
  );
});

/** A door behind a closed barrier: this account may not go in. */
export const ForbiddenIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ErrorIllustrationProps
>(function ForbiddenIllustration(props, ref) {
  return draw(
    <>
      <path d="M62 126V28a10 10 0 0 1 10-10h56a10 10 0 0 1 10 10v98z" fill={surface} />
      <path d="M72 126V34a6 6 0 0 1 6-6h44a6 6 0 0 1 6 6v92z" fill={soft} />
      <circle cx="118" cy="66" r="3" fill={line} stroke="none" />
      <path d="M44 126V84M156 126V84" strokeWidth={5} />
      <g data-pop="">
        <rect x="34" y="78" width="132" height="20" rx="6" fill={surface} />
        <path
          d="M54 79h15L57 97H42zM84 79h15L87 97H72zM114 79h15l-12 18h-15zM144 79h15l-12 18h-15z"
          fill={warning}
          stroke="none"
        />
      </g>
    </>,
    props,
    ref,
  );
});

/** A panel with an open cover and a gear: somebody is at work on it. */
export const MaintenanceIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ErrorIllustrationProps
>(function MaintenanceIllustration(props, ref) {
  return draw(
    <>
      <rect x="36" y="20" width="96" height="106" rx="10" fill={surface} />
      <rect x="48" y="32" width="72" height="72" rx="6" fill={soft} />
      <path d="m120 32 40-10v92l-40-10z" fill={surface} />
      <path data-detail="" d="M152 62v12M48 115h20" />
      <g data-pop="" stroke={warning} fill="none">
        <circle cx="84" cy="68" r="14" strokeWidth={9} />
        <path
          d="M84 46v4M84 86v4M62 68h4M102 68h4M68.4 52.4l2.9 2.9M96.7 80.7l2.9 2.9M99.6 52.4l-2.9 2.9M71.3 80.7l-2.9 2.9"
          strokeWidth={7}
        />
      </g>
    </>,
    props,
    ref,
  );
});

/** An hourglass that has run out, where a link of a chain should be: an old address or invitation. */
export const ExpiredIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ErrorIllustrationProps
>(function ExpiredIllustration(props, ref) {
  return draw(
    <>
      <path d="M62 60H40a16 16 0 0 0 0 32h22M138 60h22a16 16 0 0 1 0 32h-22" strokeWidth={6} />
      <path
        d="M76 26h48v12c0 18-16 24-16 38s16 20 16 38v12H76v-12c0-18 16-24 16-38S76 56 76 38z"
        fill={surface}
      />
      <path
        data-pop=""
        d="M80 125v-7c0-10 10-15 20-15s20 5 20 15v7z"
        fill={warning}
        stroke="none"
      />
      <path d="M68 24h64M68 126h64" strokeWidth={6} />
    </>,
    props,
    ref,
  );
});

/** A clock with one hand still missing: the answer took too long. */
export const TimeoutIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ErrorIllustrationProps
>(function TimeoutIllustration(props, ref) {
  return draw(
    <>
      <path d="m70 106-10 20M130 106l10 20" strokeWidth={5} />
      <circle cx="100" cy="68" r="48" fill={surface} />
      <path d="M100 28v6M100 102v6M60 68h6M134 68h6" />
      <path data-draw="" d="M100 68V40" stroke={warning} strokeDasharray="4 7" strokeWidth={5} />
      <path d="m100 68-17 13" stroke={accent} strokeWidth={5} />
      <circle cx="100" cy="68" r="5" fill={accent} stroke="none" />
    </>,
    props,
    ref,
  );
});

/** A browser's window and a piece that doesn't fit into it. */
export const UnsupportedIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ErrorIllustrationProps
>(function UnsupportedIllustration(props, ref) {
  return draw(
    <>
      <rect x="32" y="20" width="112" height="106" rx="10" fill={surface} />
      <path d="M32 40h112" />
      <path data-detail="" d="M44 30h.01M54 30h.01M64 30h.01" strokeWidth={5} />
      <circle cx="88" cy="83" r="22" fill={soft} />
      <g data-pop="">
        <g transform="rotate(12 146 92)">
          <path
            d="M124 72h12a7 7 0 1 1 14 0h12a4 4 0 0 1 4 4v11a7 7 0 1 0 0 14v11a4 4 0 0 1-4 4h-38a4 4 0 0 1-4-4V76a4 4 0 0 1 4-4z"
            fill={warning}
            stroke={surface}
            strokeWidth={4}
          />
        </g>
      </g>
    </>,
    props,
    ref,
  );
});

/** A card that has stopped halfway into its slot: the payment didn't go through. */
export const PaymentFailedIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ErrorIllustrationProps
>(function PaymentFailedIllustration(props, ref) {
  return draw(
    <>
      <path d="M42 84h116v34a8 8 0 0 1-8 8H50a8 8 0 0 1-8-8z" fill={surface} />
      <g data-pop="">
        <path d="M66 90V26a8 8 0 0 1 8-8h52a8 8 0 0 1 8 8v64z" fill={surface} />
        <path d="M114 19h12a7 7 0 0 1 7 7v63h-19z" fill={accent} stroke="none" />
        <rect data-detail="" x="78" y="32" width="16" height="20" rx="4" fill={soft} />
      </g>
      <rect x="36" y="78" width="128" height="16" rx="7" fill={surface} />
      <path d="M58 86h84" strokeWidth={4} />
      <circle cx="140" cy="110" r="5" fill={warning} stroke="none" />
      <path data-detail="" d="M58 110h30" />
    </>,
    props,
    ref,
  );
});

/** A full funnel and those that still wait before it: too many at once. */
export const TooManyRequestsIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  ErrorIllustrationProps
>(function TooManyRequestsIllustration(props, ref) {
  return draw(
    <>
      <g fill={accent} stroke="none">
        <circle cx="40" cy="25" r="6" />
        <circle cx="59" cy="25" r="6" />
        <circle cx="78" cy="25" r="6" />
      </g>
      <circle data-pop="" cx="100" cy="31" r="8" fill={warning} stroke="none" />
      <path d="M52 50h96l-36 40v20l-24 10V90z" fill={surface} />
      <g data-detail="" fill={soft} stroke="none">
        <circle cx="80" cy="66" r="6" />
        <circle cx="98" cy="66" r="6" />
        <circle cx="116" cy="66" r="6" />
        <circle cx="90" cy="80" r="6" />
        <circle cx="108" cy="80" r="6" />
      </g>
      <rect x="44" y="42" width="112" height="13" rx="6" fill={surface} />
    </>,
    props,
    ref,
  );
});
