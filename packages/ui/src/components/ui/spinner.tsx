import { cn } from "cn";
import { LoaderCircleIcon } from "lucide-react";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { multiplier } from "../../lib/effect-numbers.js";

export interface SpinnerOwnProps {
  /** Text a screen reader reads for the spinner. Default "Loading". */
  label?: string | undefined;
  /**
   * `arc` is most of a ring, `track` a short arc on a faint ring, `double` two arcs that turn against
   * each other, `spokes` twelve lines, `comet` a ring that fades out behind its head. Default `"arc"`.
   */
  variant?: "arc" | "track" | "double" | "spokes" | "comet" | undefined;
  /** `xs` 12px, `sm` 16px, `md` 24px, `lg` 40px, `xl` 64px. A size in `className` wins. Default `"sm"`. */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /** Milliseconds before it shows. Its room is there from the start. Default `0`. */
  delay?: number | undefined;
  /** `2` turns twice as fast. Anything that isn't above 0 counts as 1. Default `1`, a round a second. */
  speed?: number | undefined;
  /**
   * Leaves out the status region and its text, for a spinner inside something that says by itself that
   * it is busy. Default `false`.
   */
  decorative?: boolean | undefined;
}
export type SpinnerProps = SpinnerOwnProps & Omit<PartProps<"span">, "children">;

const sizes = {
  xs: "size-3",
  sm: "size-(--glowyx-spinner-size,var(--glowyx-icon-md,--spacing(4)))",
  md: "size-6",
  lg: "size-10",
  xl: "size-16",
};

/**
 * The width of the lines, in units of 24. It grows with the spinner up to `md`. Above that the lines
 * get finer, or a large spinner would look clumsy.
 */
const lines = { xs: 2, sm: 2, md: 2, lg: 1.5, xl: 1.25 };

/**
 * It is always the whole box that turns: parts inside an svg lose their centre in Safari when the page
 * is zoomed, and stutter while the page is busy.
 */
const turns =
  "animate-spin [:where(&)]:[stroke-width:var(--glowyx-spinner-stroke,revert-layer)] motion-reduce:animate-none";

/** With a size in its own classes, or a Button around the spinner gives the drawing the size of its icons. */
const fills = `${turns} size-full`;

const Drawing = (props: ComponentPropsWithoutRef<"svg">) => (
  <svg
    aria-hidden="true"
    data-slot="spinner-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    {...props}
  />
);

/** Twelve lines like the hours of a clock, the first of them the brightest. */
const spokes = Array.from({ length: 12 }, (_, index) => ({
  turn: `rotate(${index * -30} 12 12)`,
  opacity: Number((1 - index * 0.075).toFixed(3)),
}));

function draw(
  variant: SpinnerOwnProps["variant"],
  size: SpinnerOwnProps["size"],
  style: { animationDuration: string } | undefined,
) {
  const line = lines[size ?? "sm"];
  const motion = { className: fills, style };
  if (variant === "track") {
    return (
      <Drawing strokeWidth={line} {...motion}>
        <circle cx="12" cy="12" r="9" opacity="0.25" />
        <path d="M12 3a9 9 0 0 1 9 9" />
      </Drawing>
    );
  }
  if (variant === "double") {
    return (
      <span
        aria-hidden="true"
        data-slot="spinner-icon"
        className="grid size-full *:[grid-area:1/1]"
      >
        <Drawing data-slot="spinner-arc" strokeWidth={line} {...motion}>
          <path d="M12 3a9 9 0 0 1 0 18" />
        </Drawing>
        <Drawing
          data-slot="spinner-arc"
          strokeWidth={line}
          className={cn(fills, "[animation-direction:reverse]")}
          style={style}
        >
          <path d="M12 17a5 5 0 0 1 0-10" />
        </Drawing>
      </span>
    );
  }
  if (variant === "spokes") {
    return (
      // In steps from line to line, it looks as if they stood still and faded one after another.
      <Drawing
        strokeWidth={line}
        className={cn(fills, "[animation-timing-function:steps(12)]")}
        style={style}
      >
        {spokes.map(({ turn, opacity }) => (
          <path key={turn} d="M12 2.5V6" transform={turn} opacity={opacity} />
        ))}
      </Drawing>
    );
  }
  if (variant === "comet") {
    return (
      <span
        aria-hidden="true"
        data-slot="spinner-icon"
        // A ring cut out of a cone of light, whose head is a dot. As wide as the other rings, and in
        // shares of its size, so that it can have any.
        className={cn(
          turns,
          // Forced colours take every gradient away, and with it all there is.
          "forced-colors:text-[CanvasText] forced-colors:[forced-color-adjust:none]",
          "m-auto size-5/6 rounded-full [background:radial-gradient(calc(var(--glowyx-spinner-line)/2)_calc(var(--glowyx-spinner-line)/2)_at_50%_calc(var(--glowyx-spinner-line)/2),currentColor_96%,transparent),conic-gradient(transparent_10%,currentColor)] [mask-image:radial-gradient(farthest-side,transparent_calc(99%_-_var(--glowyx-spinner-line)*2),black_calc(100%_-_var(--glowyx-spinner-line)*2))]",
        )}
        style={{ ...style, ["--glowyx-spinner-line" as string]: `${line * 5}%` }}
      />
    );
  }
  return (
    <LoaderCircleIcon
      aria-hidden="true"
      data-slot="spinner-icon"
      strokeWidth={line}
      // Without a size it is drawn as in 0.1.0, class by class.
      className={size === undefined ? turns : fills}
      style={style}
    />
  );
}

/** A turning mark in a status region. It takes its colour from the text around it. */
export const Spinner = forwardRef<HTMLElement, SpinnerProps>(function Spinner(
  { label = "Loading", variant, size, delay = 0, speed = 1, decorative = false, ...props },
  ref,
) {
  const rate = multiplier(speed);
  const icon = draw(variant, size, rate === 1 ? undefined : { animationDuration: `${1 / rate}s` });
  return usePart(
    "span",
    "spinner",
    // relative holds the hidden label, or it would escape a scrolling container. In :where() it
    // loses to the caller's sr-only.
    cn("[:where(&)]:relative inline-flex", sizes[size ?? "sm"], "shrink-0 [&>svg]:size-full"),
    {
      ...props,
      children: (
        <>
          {delay > 0 ? (
            <span
              data-slot="spinner-delay"
              className="flex size-full [&>svg]:size-full"
              // In CSS, so that it also holds while the page has no script yet.
              style={{ animation: `glowyx-spinner-appear 150ms ease-out ${delay}ms backwards` }}
            >
              {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
              <style {...{ href: "glowyx-spinner", precedence: "default" }}>
                {"@keyframes glowyx-spinner-appear{from{visibility:hidden;opacity:0}}"}
              </style>
              {icon}
            </span>
          ) : (
            icon
          )}
          {!decorative && (
            <span data-slot="spinner-label" className="sr-only">
              {label}
            </span>
          )}
        </>
      ),
    },
    ref,
    {
      "data-variant": variant,
      "data-size": size,
      role: decorative ? undefined : "status",
    },
  );
});
