import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";

export type SkeletonProps = PartProps<"div">;

/** A placeholder for content that is still loading. Hidden from screen readers. */
export const Skeleton = forwardRef<HTMLElement, SkeletonProps>(function Skeleton(props, ref) {
  return usePart(
    "div",
    "skeleton",
    "animate-pulse rounded-(--glowyx-skeleton-radius,--theme(--radius-md)) bg-muted motion-reduce:animate-none forced-colors:border",
    props,
    ref,
    { "aria-hidden": "true" },
  );
});
