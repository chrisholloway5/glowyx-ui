import { cn } from "cn";
import { createElement, type ForwardedRef, type ReactElement, type ReactNode } from "react";
import { type PartProps, usePart } from "./use-part.js";

export interface LoaderOwnProps {
  /** Text a screen reader reads for the loader. Default `"Loading"`. */
  label?: string | undefined;
  /** How high it is: `xs` 12px, `sm` 16px, `md` 24px, `lg` 40px, `xl` 64px. Default `"md"`. */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /** Milliseconds before it shows. Its room is there from the start. Default `0`. */
  delay?: number | undefined;
  /**
   * Leaves out the status region and its text, for a loader inside something that says by itself that
   * it is busy, or for all but one of several. Default `false`.
   */
  decorative?: boolean | undefined;
}

/** The height alone: a row of bars or dots is wider than it is high. A square loader adds `aspect-square`. */
const heights = { xs: "h-3", sm: "h-4", md: "h-6", lg: "h-10", xl: "h-16" };

/**
 * The fill of a loader's shape: the colour of the text around it. Forced colours paint over every fill
 * that isn't one of theirs, and the loader would be gone.
 */
export const loaderFill = "bg-current forced-colors:bg-[CanvasText]";

const appear = "@keyframes glowyx-use-loader-appear{from{visibility:hidden;opacity:0}}";

/**
 * The root of a loader: a status region with its label as hidden text, and `shapes`, which screen
 * readers pass over. `classes` win over the height that `size` gives, and the caller's over both.
 *
 * A shape moves by CSS on an element of HTML, by `transform` and `opacity` alone: the browser goes on
 * with those while the page's script is busy, which is when people look at a loader. It moves only
 * under `motion-safe:`, and stands in a pose that still reads as a loader.
 *
 * Kept free of "use client": a loader works in a server component.
 */
export function useLoader(
  slot: string,
  classes: string,
  {
    label = "Loading",
    size = "md",
    delay = 0,
    decorative = false,
    ...props
  }: LoaderOwnProps & Omit<PartProps<"span">, "children">,
  ref: ForwardedRef<HTMLElement>,
  shapes: ReactNode,
): ReactElement {
  const waits = delay > 0;
  return usePart(
    "span",
    slot,
    // relative holds the hidden label, or it would escape a scrolling container. In :where() it
    // loses to the caller's sr-only.
    cn("[:where(&)]:relative inline-flex shrink-0", heights[size], classes),
    {
      ...props,
      children: [
        createElement(
          "span",
          {
            key: "shapes",
            "aria-hidden": "true",
            "data-slot": `${slot}-shapes`,
            className: "flex size-full items-center justify-center",
            // In CSS, so that it also holds while the page has no script yet.
            style: waits
              ? { animation: `glowyx-use-loader-appear 150ms ease-out ${delay}ms backwards` }
              : undefined,
          },
          shapes,
          // Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it.
          waits &&
            createElement(
              "style",
              { ...{ href: "glowyx-use-loader", precedence: "default" } },
              appear,
            ),
        ),
        decorative
          ? null
          : createElement(
              "span",
              { key: "label", "data-slot": `${slot}-label`, className: "sr-only" },
              label,
            ),
      ],
    },
    ref,
    { "data-size": size, role: decorative ? undefined : "status" },
  );
}
