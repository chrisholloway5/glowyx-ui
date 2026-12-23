"use client";

import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import { cn } from "cn";
import { forwardRef, useMemo } from "react";
import { type ToggleOwnProps, ToggleStyleContext } from "./toggle.js";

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
        className={(state) =>
          cn(
            "flex items-center gap-1 data-[orientation=vertical]:flex-col",
            typeof className === "function" ? className(state) : className,
          )
        }
        {...props}
      />
    </ToggleStyleContext.Provider>
  );
});
