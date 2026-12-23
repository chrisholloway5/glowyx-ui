"use client";

import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import { forwardRef, type ReactElement, type RefAttributes, useMemo } from "react";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { type ToggleOwnProps, ToggleStyleContext } from "../../lib/toggle-style.js";

export type ToggleGroupProps<Value extends string = string> = Omit<
  BaseToggleGroup.Props<Value>,
  "defaultValue"
> &
  ToggleOwnProps & {
    // NoInfer, or `defaultValue={["left"]}` alone would make "left" the only value onValueChange gets.
    /** The values of the toggles that start pressed, when you do not control the group. */
    defaultValue?: readonly NoInfer<Value>[] | undefined;
  };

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
        className={mergeClassName(
          "flex flex-wrap items-center gap-1 data-[orientation=vertical]:flex-col data-[orientation=vertical]:flex-nowrap",
          className,
        )}
        {...props}
      />
    </ToggleStyleContext.Provider>
  );
  // forwardRef drops the type parameter, which ties `value` to what onValueChange is called with.
}) as <Value extends string = string>(
  props: ToggleGroupProps<Value> & RefAttributes<HTMLDivElement>,
) => ReactElement;
