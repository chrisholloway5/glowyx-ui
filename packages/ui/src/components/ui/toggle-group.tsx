"use client";

import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import { forwardRef, useMemo } from "react";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { type ToggleOwnProps, ToggleStyleContext } from "../../lib/toggle-style.js";

export type ToggleGroupProps = BaseToggleGroup.Props & ToggleOwnProps;

export const ToggleGroup = forwardRef<HTMLDivElement, ToggleGroupProps>(function ToggleGroup(
  { variant, size, className, ...props },
  ref,
) {
  const style = useMemo(() => ({ variant, size }), [variant, size]);
  return (
    <ToggleStyleContext.Provider value={style}>
      <BaseToggleGroup
        ref={ref}
        data-slot="toggle-group"
        className={mergeClassName(
          "flex flex-wrap items-center gap-1 data-[orientation=vertical]:flex-col data-[orientation=vertical]:flex-nowrap",
          className,
        )}
        {...props}
      />
    </ToggleStyleContext.Provider>
  );
});
