import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import type { ForwardedRef, JSX, ReactElement } from "react";
import { withoutScript } from "../lib/script-address.js";

/** Props of a part on a plain element: the element's props plus Base UI's `render` prop. */
export type PartProps<Tag extends keyof JSX.IntrinsicElements> = Omit<
  useRender.ComponentProps<Tag>,
  "ref"
>;

/**
 * A part on a plain element: its data-slot, our classes then the caller's className, our
 * attributes then the caller's props. A part that adds children of its own passes them in props.
 */
export function usePart<Tag extends keyof JSX.IntrinsicElements>(
  tag: Tag,
  slot: string,
  classes: string,
  { className, ...props }: PartProps<Tag>,
  ref: ForwardedRef<HTMLElement>,
  own?: Record<string, unknown>,
): ReactElement {
  const ours: Record<string, unknown> = {
    "data-slot": slot,
    ...own,
    className: cn(classes, className),
  };
  // `mergeProps` passes `render` on like any other prop.
  const { render, ...rest } = withoutScript(mergeProps(ours, props) as PartProps<Tag>);
  return useRender({ defaultTagName: tag, render, ref, props: rest });
}
