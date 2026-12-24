"use client";

import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import { forwardRef, type ReactElement, type RefAttributes, useMemo } from "react";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { type ToggleOwnProps, ToggleStyleContext } from "../../lib/toggle-style.js";

export type ToggleGroupProps<Value extends string = string> = BaseToggleGroup.Props<Value> &
  ToggleOwnProps;

/**
 * Toggles that belong together, one or several pressed. Its `variant` and `size` are those of every
 * toggle in it that doesn't set its own.
 */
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
        // By the state, not by a data-[orientation=vertical]: variant, which would beat a caller's w-full.
        className={(state) =>
          mergeClassName(
            state.orientation === "vertical"
              ? "flex w-fit shrink-0 flex-col gap-(--glowyx-toggle-group-gap,--spacing(1.5))"
              : "flex max-w-full shrink-0 flex-wrap items-center gap-(--glowyx-toggle-group-gap,--spacing(1.5))",
            className,
          )(state)
        }
        {...props}
      />
    </ToggleStyleContext.Provider>
  );
  // forwardRef drops the type parameter, which ties the values to what onValueChange is called with.
}) as <Value extends string = string>(
  props: ToggleGroupProps<Value> & RefAttributes<HTMLDivElement>,
) => ReactElement;
