import { cn } from "cn";
import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  layoutWriter,
  type RespondTo,
  type Responsive,
  type Space,
  spaceSteps,
  stepsOf,
} from "../../lib/layout-props.js";

const ratios = {
  square: "1",
  video: "16 / 9",
  photo: "3 / 2",
  portrait: "3 / 4",
  wide: "21 / 9",
};

export interface AspectRatioOwnProps {
  /**
   * Width divided by height, or a name for it: `square` 1, `video` 16/9, `photo` 3/2, `portrait` 3/4,
   * `wide` 21/9. A number that is no ratio counts as not given. Default `"video"`.
   */
  ratio?: Responsive<number | keyof typeof ratios> | undefined;
  /**
   * How a picture, video, drawing or frame directly inside fills the box: `cover` cuts off what is too
   * much, `contain` shows all of it, `none` leaves it alone. Default `"cover"`.
   */
  fit?: "cover" | "contain" | "none" | undefined;
  /** Which part of the picture stays in view, as in CSS `object-position`. Default the middle. */
  position?: Responsive<string> | undefined;
  /** The least height, for a wide ratio on a narrow screen. */
  minHeight?: Responsive<Space> | undefined;
  /** What the widths in the other props are widths of. Default `"screen"`. */
  respondTo?: RespondTo | undefined;
}

export interface AspectRatioProps
  extends Omit<PartProps<"div">, keyof AspectRatioOwnProps>,
    AspectRatioOwnProps {}

const boxClasses = cn(
  // Several children lie on each other in one cell. The column may be narrower than a long word.
  "relative isolate grid w-full min-w-0 grid-cols-[minmax(0,1fr)] *:[grid-area:1/1]",
  // Clipped and not hidden: a box with overflow hidden never grows with its content.
  "wrap-break-word overflow-clip rounded-(--glowyx-aspect-ratio-radius,--theme(--radius-md)) bg-muted",
  // Safari alone knows this property, and alone keeps a grid from growing out of its shape.
  "supports-[hanging-punctuation:first]:min-h-fit",
  // Around the box and not in it, for when it is rendered as a link or a button.
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
  // In dark mode a hairline, or a dark picture has no edge. --glow-dark is 0 in light mode.
  "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_calc(var(--glow-dark,0)*14%),transparent)]",
);

/**
 * Out of the flow, or a large picture would make the box grow. Below the other children, which needn't
 * be positioned for that. The alternative text of a picture that failed wraps inside the box.
 */
const fills = cn(
  "[&>:is(img,video,iframe,svg,canvas,embed,object)]:absolute [&>:is(img,video,iframe,svg,canvas,embed,object)]:inset-0 [&>:is(img,video,iframe,svg,canvas,embed,object)]:-z-1",
  "[&>:is(img,video,iframe,svg,canvas,embed,object)]:size-full [&>:is(img,video,iframe,svg,canvas,embed,object)]:max-w-none",
  "[&>picture]:contents [&>picture>img]:absolute [&>picture>img]:inset-0 [&>picture>img]:-z-1 [&>picture>img]:size-full [&>picture>img]:max-w-none",
  "[:where(&)>:where(img)]:text-muted-foreground [:where(&)>:where(img)]:text-sm [:where(&)>:where(picture)>:where(img)]:text-muted-foreground [:where(&)>:where(picture)>:where(img)]:text-sm",
  "[:where(&)>:where(iframe):not(br)]:border-0",
);

/** They weigh as much as one element, so that a class on the picture itself wins. */
const fits = {
  cover:
    "[:where(&)>:where(img,video,canvas):not(br)]:object-cover [:where(&)>:where(picture)>:where(img):not(br)]:object-cover",
  contain:
    "[:where(&)>:where(img,video,canvas):not(br)]:object-contain [:where(&)>:where(picture)>:where(img):not(br)]:object-contain",
};

/** Holds a shape for what is inside, before that has loaded and after. */
export const AspectRatio = forwardRef<HTMLElement, AspectRatioProps>(function AspectRatio(
  { ratio, fit = "cover", position, minHeight, respondTo, ...props },
  ref,
) {
  const { classes, style, write } = layoutWriter(respondTo);
  const shape = stepsOf(ratio, (each) =>
    // A name may come from data, and so may a number.
    typeof each === "number"
      ? each > 0 && Number.isFinite(each)
        ? String(each)
        : undefined
      : ratios[each],
  );
  write("ratio", "aspect-(--glowyx-ratio)", { base: ratios.video, ...shape });
  if (fit !== "none") {
    classes.push(fills, fits[fit] ?? fits.cover);
    write(
      "position",
      "[:where(&)>:where(img,video,canvas):not(br)]:object-(--glowyx-position) [:where(&)>:where(picture)>:where(img):not(br)]:object-(--glowyx-position)",
      stepsOf(position, (each) => (/[;{}]/.test(each) ? undefined : each.trim() || undefined)),
      "50% 50%",
    );
  }
  // Something so high in the cell, and not on the box: a least height of its own would keep the box from
  // growing with text.
  write(
    "min-height",
    "before:pointer-events-none before:min-h-(--glowyx-min-height) before:[grid-area:1/1]",
    spaceSteps(minHeight),
    "0px",
  );
  return usePart("div", "aspect-ratio", cn(boxClasses, classes), props, ref, {
    "data-fit": fit,
    style,
  });
});
