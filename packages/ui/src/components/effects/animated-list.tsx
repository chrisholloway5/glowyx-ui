"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  Children,
  type CSSProperties,
  cloneElement,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useRef,
} from "react";
import { useReveal } from "../../hooks/use-reveal.js";
import { seconds } from "../../lib/effect-numbers.js";
import { cobalt } from "../../lib/glow.js";

const ORDER = "--glowyx-animated-list-order";

/** The last item of a list of any length starts within this many staggers. */
const maxOrder = 8;

type ItemProps = { style?: CSSProperties | undefined; children?: ReactNode };

/** When the item at `index` starts, in staggers: 0, 1, 1.875, 2.641… and never past `maxOrder`. */
function orderOf(index: number): string {
  return String(Number((maxOrder * (1 - (1 - 1 / maxOrder) ** index)).toFixed(3)));
}

/** Marks each item, looking inside fragments. Text and other loose nodes pass through. */
function markItems(children: ReactNode, counter: { index: number }): ReactNode {
  return Children.map(children, (child) => {
    if (!isValidElement(child)) return child;
    const element = child as ReactElement<ItemProps>;
    if (element.type === Fragment) {
      return cloneElement(element, undefined, markItems(element.props.children, counter));
    }
    return cloneElement(element, {
      "data-animated-list-item": "",
      style: { [ORDER]: orderOf(counter.index++), ...element.props.style },
    } as Partial<ItemProps>);
  });
}

/** Safari drops the role from a list without markers. Any other element says itself what it is. */
function isList(render: AnimatedListProps["render"]): boolean {
  const type = isValidElement(render) ? render.type : render ? undefined : "ul";
  return type === "ul" || type === "ol";
}

export interface AnimatedListOwnProps {
  /** The items: an `<li>` each, or a component that passes `style` and its other props to one. Give them keys. */
  children?: ReactNode | undefined;
  /** The light each item arrives in. It shows round items that have a background, such as cards. Default: the theme's cobalt glow. */
  color?: string | undefined;
  /** Seconds each item takes to settle. Default `0.7`. */
  duration?: number | undefined;
  /**
   * Seconds between the first item and the second. The gaps shrink down the list, so the last item
   * starts within eight of them. Default `0.08`.
   */
  stagger?: number | undefined;
  /** Seconds to wait before the first item. Items added later don't wait. Default `0`. */
  delay?: number | undefined;
  /** Play again each time the list comes back into view. Default `false`: once. */
  replay?: boolean | undefined;
}

export type AnimatedListProps = Omit<useRender.ComponentProps<"ul">, "ref" | "children"> &
  AnimatedListOwnProps;

/**
 * A list whose items arrive one by one, each lit from behind. Items added later arrive the same way,
 * and the others move over to make room. The items are your own `<li>`s: give them keys.
 */
export const AnimatedList = forwardRef<HTMLElement, AnimatedListProps>(function AnimatedList(
  {
    children,
    color = cobalt,
    duration = 0.7,
    stagger = 0.08,
    delay = 0,
    replay = false,
    render,
    className,
    style,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const [state] = useReveal(ref, { replay });

  const own: Record<string, unknown> = {
    "data-glowyx-animated-list": "",
    "data-reveal": state === "auto" ? undefined : state,
    // relative makes the list what its items' offsets are measured from. Without it, something above
    // the list that changes height would make every item slide.
    className: cn("glowyx relative", className),
    style: {
      "--glowyx-animated-list-color": color,
      "--glowyx-animated-list-duration": seconds(duration),
      "--glowyx-animated-list-stagger": seconds(stagger),
      "--glowyx-animated-list-delay": seconds(delay),
      ...style,
    } as CSSProperties,
    children: markItems(children, { index: 0 }),
  };
  // Left out, not undefined: own props come last, and a caller's own role stays.
  if (props.role === undefined && isList(render)) own.role = "list";

  return useRender({
    defaultTagName: "ul",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"ul">(props, own),
  });
});
