"use client";

import { Separator as BaseSeparator } from "@base-ui/react/separator";
import { cn } from "cn";
import { Children, forwardRef } from "react";
import { mergeClassName } from "../../lib/merge-class-name.js";

export interface SeparatorOwnProps {
  /** How the line is drawn. "fade" runs out towards its ends. Default "solid". */
  variant?: "solid" | "dashed" | "fade" | undefined;
  /** Where the words stand in the line, when it has some. Default "center". */
  labelPosition?: "start" | "center" | "end" | undefined;
}

export type SeparatorProps = SeparatorOwnProps & BaseSeparator.Props;

// The fill is the line, so it prints without backgrounds and shows in forced colours.
const fill = "[print-color-adjust:exact] forced-colors:bg-[CanvasText]";

/**
 * Dashes and fades are cut out of the fill, so that one bg- class colours all three variants. Dashes
 * are fitted to the length, so none is cut at an end.
 */
const dashes = {
  horizontal:
    "[mask-image:linear-gradient(90deg,transparent_25%,#000_25%_75%,transparent_75%)] [mask-repeat:round] [mask-size:8px_100%]",
  vertical:
    "[mask-image:linear-gradient(transparent_25%,#000_25%_75%,transparent_75%)] [mask-repeat:round] [mask-size:100%_8px]",
};
const wholeFade = {
  horizontal:
    "[mask-image:linear-gradient(90deg,transparent,#000_25%_75%,transparent)] forced-colors:[mask-image:none]",
  vertical:
    "[mask-image:linear-gradient(transparent,#000_25%_75%,transparent)] forced-colors:[mask-image:none]",
};
/** Beside words each line runs out at its outer end only. */
const halfFades = {
  horizontal: [
    "[mask-image:linear-gradient(90deg,transparent,#000)] rtl:[mask-image:linear-gradient(270deg,transparent,#000)] forced-colors:[mask-image:none]",
    "[mask-image:linear-gradient(270deg,transparent,#000)] rtl:[mask-image:linear-gradient(90deg,transparent,#000)] forced-colors:[mask-image:none]",
  ],
  vertical: [
    "[mask-image:linear-gradient(transparent,#000)] forced-colors:[mask-image:none]",
    "[mask-image:linear-gradient(#000,transparent)] forced-colors:[mask-image:none]",
  ],
};

const bare =
  "shrink-0 bg-(--glowyx-separator-color,--theme(--color-border)) data-[orientation=horizontal]:h-(--glowyx-separator-size,var(--glowyx-line,1px)) data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-(--glowyx-separator-size,var(--glowyx-line,1px)) data-[orientation=vertical]:self-stretch";
/**
 * The words' look is on the element around them, so that a class there reaches them, and bare text
 * wraps as a SeparatorLabel does.
 */
const labelled = {
  // wrap-anywhere lets a long word break before it pushes a line out.
  horizontal:
    "flex w-full min-w-0 items-center gap-3 wrap-anywhere text-center font-medium text-muted-foreground text-sm",
  // As wide as its longest word at least, or "or" could break in two between wide columns.
  vertical:
    "wrap-break-word flex min-w-min flex-col items-center gap-2 self-stretch text-center font-medium text-muted-foreground text-sm",
};
const lineSizes = {
  horizontal: "h-(--glowyx-separator-size,var(--glowyx-line,1px)) min-w-4",
  vertical: "min-h-4 w-(--glowyx-separator-size,var(--glowyx-line,1px))",
};

/** Screen readers skip what is in a separator. So with words in it, it is none. */
const noSeparator = { role: undefined, "aria-orientation": undefined };

/**
 * A thin line between sections, across or down. With a `SeparatorLabel` in it, it is two lines with
 * words between them.
 */
export const Separator = forwardRef<HTMLDivElement, SeparatorProps>(function Separator(
  {
    className,
    variant = "solid",
    labelPosition = "center",
    orientation = "horizontal",
    children,
    ...props
  },
  ref,
) {
  // Words that come from data may be empty.
  const hasWords = Children.toArray(children).some((child) => child !== "");
  const line = (end: 0 | 1) => (
    <span
      aria-hidden="true"
      data-slot="separator-line"
      className={cn(
        fill,
        "bg-(--glowyx-separator-color,--theme(--color-border))",
        lineSizes[orientation],
        labelPosition === (end ? "end" : "start") ? "flex-none" : "flex-1",
        variant === "dashed" && dashes[orientation],
        variant === "fade" && halfFades[orientation][end],
      )}
    />
  );
  const lineClasses = [
    fill,
    bare,
    variant === "dashed" ? dashes[orientation] : "",
    variant === "fade" ? wholeFade[orientation] : "",
  ];
  return (
    <BaseSeparator
      ref={ref}
      orientation={orientation}
      data-slot="separator"
      data-variant={hasWords || variant !== "solid" ? variant : undefined}
      data-label-position={hasWords ? labelPosition : undefined}
      className={mergeClassName(hasWords ? labelled[orientation] : lineClasses, className)}
      // A caller who wants a separator all the same, such as a handle to drag, gets a whole one.
      {...(hasWords && props.role !== "separator" && noSeparator)}
      {...props}
    >
      {hasWords ? (
        <>
          {line(0)}
          {children}
          {line(1)}
        </>
      ) : null}
    </BaseSeparator>
  );
});
