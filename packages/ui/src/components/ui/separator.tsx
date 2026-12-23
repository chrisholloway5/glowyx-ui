"use client";

import { Separator as BaseSeparator } from "@base-ui/react/separator";
import { forwardRef } from "react";
import { mergeClassName } from "../../lib/merge-class-name.js";

export type SeparatorProps = BaseSeparator.Props;

/** A thin line between sections, across or down. */
export const Separator = forwardRef<HTMLDivElement, SeparatorProps>(function Separator(
  { className, ...props },
  ref,
) {
  return (
    <BaseSeparator
      ref={ref}
      data-slot="separator"
      className={mergeClassName(
        [
          "shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch",
        ],
        className,
      )}
      {...props}
    />
  );
});
