import { cn } from "cn";
import { type ForwardedRef, forwardRef, type ReactNode } from "react";
import { Illustration, type IllustrationProps } from "./illustration.js";

/** What every picture takes: all of Illustration's props but the shapes. */
export type SuccessIllustrationProps = Omit<IllustrationProps, "children">;

const line = "var(--glowyx-art-line)";
const surface = "var(--glowyx-art-surface)";
const soft = "var(--glowyx-art-soft)";
const accent = "var(--glowyx-art-accent)";
const glow = "var(--glowyx-art-glow)";
const success = "var(--glowyx-art-success)";

/** The theme's success colour, for one thing in each picture. It stays what it is in every tone. */
const successColor =
  "[--glowyx-art-success:--theme(--color-success)] forced-colors:[--glowyx-art-success:CanvasText]";

/**
 * The frame with what all of them share: a disc of light on top of the frame's own, and the ground.
 * No picture has a gradient, a mask or a clip, so none has an id that two of them could share.
 */
function draw(
  shapes: ReactNode,
  { className, ...props }: SuccessIllustrationProps,
  ref: ForwardedRef<SVGSVGElement>,
) {
  return (
    <Illustration ref={ref} className={cn(successColor, className)} {...props}>
      <circle cx="100" cy="69" r="57" fill={glow} stroke="none" />
      <path d="M26 126h148" />
      {shapes}
    </Illustration>
  );
}

/** A tick on a disc in the success colour, with a rim that parts it from what it lies on. */
const tick = (x: number, y: number) => (
  <g data-pop="">
    <circle cx={x} cy={y} r="15" fill={success} stroke={surface} strokeWidth={3} />
    <path
      data-draw=""
      pathLength={1}
      d={`M${x - 6.5} ${y + 0.5}l4.5 4.5 9-9`}
      stroke={surface}
      strokeWidth={3}
    />
  </g>
);

// Marked as pure, so that an app brings only the pictures it imports.

/** A list with every row ticked: nothing left to do, all steps finished. */
export const AllDoneIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  SuccessIllustrationProps
>(function AllDoneIllustration(props, ref) {
  return draw(
    <>
      <rect x="52" y="24" width="96" height="102" rx="10" fill={surface} />
      <rect x="80" y="16" width="40" height="16" rx="6" fill={soft} />
      {[52, 78, 104].map((y) => (
        <g key={y} data-pop="">
          <circle cx="72" cy={y} r="9" fill={success} stroke="none" />
          <path d={`M68 ${y + 0.5}l3 3 5.5-6`} stroke={surface} strokeWidth={2.5} />
        </g>
      ))}
      <path d="M90 52h42M90 78h30M90 104h38" />
      <path data-detail="" d="M164 40h8M168 36v8M32 62h6M35 59v6M174 74h.01M28 92h.01" />
    </>,
    props,
    ref,
  );
});

/** An envelope that leaves along a dotted line: a message, a form or an invitation was sent. */
export const MessageSentIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  SuccessIllustrationProps
>(function MessageSentIllustration(props, ref) {
  return draw(
    <>
      <path
        data-draw=""
        d="M28 104c12 14 34 14 48-2"
        stroke={accent}
        strokeDasharray="0.1 6"
        strokeWidth={3}
      />
      <g data-pop="">
        <g transform="rotate(-10 116 62)">
          <rect x="68" y="30" width="96" height="66" rx="9" fill={surface} />
          <path d="m72 35 38 31a10 10 0 0 0 12 0l38-31" fill={soft} />
        </g>
      </g>
      {tick(156, 88)}
      <path data-detail="" d="M44 40h8M48 36v8M34 72h6M37 69v6M176 44h.01M58 58h.01" />
    </>,
    props,
    ref,
  );
});

/** A bank card and its receipt with a tick. It names no currency and no bank. */
export const PaymentDoneIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  SuccessIllustrationProps
>(function PaymentDoneIllustration(props, ref) {
  return draw(
    <>
      <path
        d="M90 112V26a8 8 0 0 1 8-8h48a8 8 0 0 1 8 8v86l-8-6-8 6-8-6-8 6-8-6-8 6-8-6z"
        fill={surface}
      />
      <path data-detail="" d="M140 78h4M140 90h4" />
      <rect x="38" y="70" width="92" height="56" rx="9" fill={surface} />
      <path d="M39 83h90v11H39z" fill={accent} stroke="none" />
      <path data-detail="" d="M50 110h22M112 110h6" />
      {tick(122, 44)}
    </>,
    props,
    ref,
  );
});

/** An open door with light behind it: come in, for the first page after signing up. */
export const WelcomeIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  SuccessIllustrationProps
>(function WelcomeIllustration(props, ref) {
  return draw(
    <>
      <path d="M70 126h64l16 14H72z" fill={glow} stroke="none" />
      <path d="M62 126V26a10 10 0 0 1 10-10h60a10 10 0 0 1 10 10v100z" fill={surface} />
      <path d="M70 126V30a6 6 0 0 1 6-6h52a6 6 0 0 1 6 6v96z" fill={soft} />
      <path data-pop="" d="M82 126a22 22 0 0 1 44 0z" fill={accent} stroke="none" />
      <path data-draw="" pathLength={1} d="M104 96V84" stroke={accent} />
      <path data-draw="" pathLength={1} d="m122 102 6-9" stroke={accent} />
      <path data-draw="" pathLength={1} d="m86 102-6-9" stroke={accent} />
      <path d="m70 25-26 11v101l26-11z" fill={surface} />
      <circle cx="62" cy="84" r="4" fill={success} stroke="none" />
      <path data-detail="" d="M164 56h8M168 52v8M28 70h6M31 67v6M160 92h.01" />
    </>,
    props,
    ref,
  );
});

/** Somebody's card with a seal: an account, a profile or a membership is ready. */
export const AccountReadyIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  SuccessIllustrationProps
>(function AccountReadyIllustration(props, ref) {
  return draw(
    <>
      <rect x="62" y="18" width="76" height="108" rx="10" fill={surface} />
      <path d="M92 29h16" />
      <circle cx="100" cy="61" r="19" fill={soft} />
      <circle cx="100" cy="56" r="6" fill={accent} stroke="none" />
      <path d="M88.5 71a11.5 9 0 0 1 23 0 19 19 0 0 1-23 0z" fill={accent} stroke="none" />
      <path d="M78 94h30" />
      <path data-detail="" d="M78 108h22M46 44h8M50 40v8M158 58h6M161 55v6M40 84h.01M168 88h.01" />
      <g data-pop="">
        <path
          transform="translate(136 104)"
          d="M4.5-13.8A5 5 0 0 1 11.7-8.5 5 5 0 0 1 14.5 0 5 5 0 0 1 11.7 8.5 5 5 0 0 1 4.5 13.8a5 5 0 0 1-9 0 5 5 0 0 1-7.2-5.3A5 5 0 0 1-14.5 0a5 5 0 0 1 2.8-8.5 5 5 0 0 1 7.2-5.3 5 5 0 0 1 9 0z"
          fill={success}
          stroke={surface}
          strokeWidth={3}
        />
        <path
          data-draw=""
          pathLength={1}
          d="m129.5 104.5 4.5 4.5 9-9"
          stroke={surface}
          strokeWidth={3}
        />
      </g>
    </>,
    props,
    ref,
  );
});

/** A parcel with a bow of light: an order was placed, a present is on its way. */
export const OrderPlacedIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  SuccessIllustrationProps
>(function OrderPlacedIllustration(props, ref) {
  return draw(
    <>
      <path
        data-pop=""
        d="M100 50c-3-16-16-25-26-20s-4 20 26 20zm0 0c3-16 16-25 26-20s4 20-26 20z"
        fill={soft}
        stroke={accent}
      />
      <rect x="56" y="64" width="88" height="62" rx="6" fill={surface} />
      <path d="M92 66h16v59H92z" fill={soft} stroke="none" />
      <rect x="48" y="50" width="104" height="18" rx="5" fill={surface} />
      <path d="M92 51h16v16H92z" fill={accent} stroke="none" />
      {tick(100, 96)}
      <path data-detail="" d="M156 32h8M160 28v8M36 40h6M39 37v6M168 84h.01M34 90h.01" />
    </>,
    props,
    ref,
  );
});

/** A page that rises over a line like the sun: an article, a site or a version is out. */
export const PublishedIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  SuccessIllustrationProps
>(function PublishedIllustration(props, ref) {
  return draw(
    <>
      <path d="M60 126V32a10 10 0 0 1 10-10h60a10 10 0 0 1 10 10v94z" fill={surface} />
      <rect x="72" y="36" width="56" height="34" rx="5" fill={soft} />
      <path d="m74 66 14-14 10 9 8-7 20 14" stroke={accent} />
      <path d="M72 84h56M72 98h40" />
      <path data-detail="" d="M72 112h50" />
      <path data-draw="" pathLength={1} d="M46 104 32 98" stroke={accent} />
      <path data-draw="" pathLength={1} d="M46 80 34 70" stroke={accent} />
      <path data-draw="" pathLength={1} d="m154 104 14-6" stroke={accent} />
      <path data-draw="" pathLength={1} d="m154 80 12-10" stroke={accent} />
      <path data-detail="" d="M64 134h72M80 142h40" />
      {tick(138, 30)}
    </>,
    props,
    ref,
  );
});

/** A flag on the highest of three steps: a target, a streak or a level was reached. */
export const GoalReachedIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  SuccessIllustrationProps
>(function GoalReachedIllustration(props, ref) {
  return draw(
    <>
      <path d="M38 126v-16a6 6 0 0 1 6-6h36v22z" fill={surface} />
      <path d="M80 126V90a6 6 0 0 1 6-6h36v42z" fill={surface} />
      <path d="M122 126V70a6 6 0 0 1 6-6h28a6 6 0 0 1 6 6v56z" fill={soft} />
      <path
        data-draw=""
        d="M50 94c4-28 34-48 76-52"
        stroke={accent}
        strokeDasharray="0.1 6"
        strokeWidth={3}
      />
      <g data-pop="">
        <path d="M134 19c9-5 17 5 30 0v24c-13 5-21-5-30 0z" fill={success} stroke="none" />
        <path d="M134 64V16" />
      </g>
      <path data-detail="" d="M46 42h8M50 38v8M96 22h6M99 19v6M174 88h.01M30 74h.01" />
    </>,
    props,
    ref,
  );
});

/** A letter with a glowing seal in an open tray: for a page that waits for a click in an email. */
export const CheckInboxIllustration = /* @__PURE__ */ forwardRef<
  SVGSVGElement,
  SuccessIllustrationProps
>(function CheckInboxIllustration(props, ref) {
  return draw(
    <>
      <path d="m44 92 14-32h84l14 32v10H44z" fill={soft} />
      <g data-pop="">
        <rect x="62" y="22" width="76" height="84" rx="8" fill={surface} />
        <path d="m65 27 28 25a10 10 0 0 0 14 0l28-25" />
        <circle cx="100" cy="56" r="20" fill={glow} stroke="none" />
        <circle cx="100" cy="56" r="11" fill={success} stroke={surface} strokeWidth={3} />
        <circle cx="100" cy="56" r="3.5" fill={surface} stroke="none" />
      </g>
      <path
        d="M44 92h26a5 5 0 0 1 5 4 8 8 0 0 0 8 6h34a8 8 0 0 0 8-6 5 5 0 0 1 5-4h26v26a8 8 0 0 1-8 8H52a8 8 0 0 1-8-8z"
        fill={surface}
      />
      <path data-detail="" d="M90 114h20" stroke={line} />
      <path data-detail="" d="M156 38h8M160 34v8M38 44h6M41 41v6M168 68h.01M32 70h.01" />
    </>,
    props,
    ref,
  );
});
