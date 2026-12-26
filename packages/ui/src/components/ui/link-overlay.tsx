"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, useCallback, useEffect, useRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { Link, type LinkProps } from "./link.js";

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function inDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

/**
 * Everything else that can be pressed lies above the link's surface, so that nobody has to remember a
 * z-index. Without weight: a class such as `absolute` on such an element wins. What only shows a tooltip
 * on focus is left out, or it would be a hole in the surface. What stands in the link itself is lifted too:
 * a press on it is one on the link, and a Truncate there can show its tooltip.
 */
const lifted = [
  "[:where(&)_:where(:is(a,button,input,select,textarea,summary,label,audio,video[controls],iframe,[role=button],[role=link],[role=checkbox],[role=switch],[role=radio],[role=slider],[role=combobox],[data-slot=link-overlay]>*):not([data-slot=link-overlay]))]:relative",
  "[:where(&)_:where(:is(a,button,input,select,textarea,summary,label,audio,video[controls],iframe,[role=button],[role=link],[role=checkbox],[role=switch],[role=radio],[role=slider],[role=combobox],[data-slot=link-overlay]>*):not([data-slot=link-overlay]))]:z-2",
].join(" ");

export interface LinkAreaOwnProps {
  /** Brings a soft glow, and some of the primary colour to a border, under the pointer and with focus. Default `false`. */
  lift?: boolean | undefined;
  /** Lets people select the text of paragraphs. A press on one then doesn't open the link. Default `false`. */
  selectable?: boolean | undefined;
}

export type LinkAreaProps = LinkAreaOwnProps & PartProps<"div">;

/**
 * The card or row whose whole surface opens the `LinkOverlay` in it. Pass the element that it is in
 * `render`: `<Card />`, `<li />`.
 */
export const LinkArea = forwardRef<HTMLElement, LinkAreaProps>(function LinkArea(
  { lift = false, selectable = false, ...props },
  ref,
) {
  return usePart(
    "div",
    "link-area",
    cn(
      "relative isolate outline-ring has-[[data-slot=link-overlay]:focus-visible]:outline-(length:--glowyx-ring-width,3px) has-[[data-slot=link-overlay]:focus-visible]:outline-offset-2",
      lifted,
      selectable && [
        // Not the paragraph with the link itself: the surface would shrink to it.
        "[:where(&)_:where(p:not(:has([data-slot=link-overlay])))]:relative [:where(&)_:where(p:not(:has([data-slot=link-overlay])))]:z-2",
      ],
      lift && [
        "transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none",
        "[--link-overlay-glow:var(--glowyx-link-overlay-shadow,0_0.5rem_2rem_-0.5rem_color-mix(in_oklab,var(--glow-1,--theme(--color-primary))_calc(30%_+_25%_*_var(--glow-dark,0)),transparent))]",
        // Tailwind's hover, which leaves out touch: a card would stay lit after a tap on a button in it.
        "has-[[data-slot=link-overlay]:not([aria-disabled])]:hover:border-(color:--glowyx-link-overlay-fill,--theme(--color-primary))/50 has-[[data-slot=link-overlay]:not([aria-disabled])]:hover:shadow-(--link-overlay-glow)",
        "has-[[data-slot=link-overlay]:focus-visible]:border-(color:--glowyx-link-overlay-fill,--theme(--color-primary))/50 has-[[data-slot=link-overlay]:focus-visible]:shadow-(--link-overlay-glow)",
      ],
    ),
    props,
    ref,
    {
      "data-link-area": "",
      "data-lift": lift ? "" : undefined,
      "data-selectable": selectable ? "" : undefined,
    },
  );
});

/** Once for each fault, and not for each card in a list of them. */
const warned = new Set<"two" | "held">();
function warnOnce(fault: "two" | "held", message: string) {
  if (warned.has(fault)) return;
  warned.add(fault);
  console.warn(message);
}

/** Says in development why a press on the area would miss the link. */
function check(link: HTMLElement) {
  const area = link.closest<HTMLElement>("[data-link-area]");
  if (!area) return;
  const links = [...area.querySelectorAll("[data-slot=link-overlay]")].filter(
    (each) => each.closest("[data-link-area]") === area,
  );
  if (links.length > 1) {
    warnOnce(
      "two",
      "LinkOverlay: there are two in one LinkArea, and only one of them can have its surface. Make the others a Link.",
    );
  }
  // As a table's row does, whose link lies in a cell that stays while the others scroll.
  if (area.hasAttribute("data-hands-on")) return;
  const { width, height } = getComputedStyle(link, "::after");
  const [wide, high] = [Number.parseFloat(width), Number.parseFloat(height)];
  // Not laid out, as in a tab that isn't open.
  if (!(wide >= 0 && high >= 0) || area.clientWidth === 0) return;
  if (Math.abs(wide - area.clientWidth) > 2 || Math.abs(high - area.clientHeight) > 2) {
    warnOnce(
      "held",
      `LinkOverlay: its surface is ${Math.round(wide)} by ${Math.round(high)}px and its LinkArea ${area.clientWidth} by ${area.clientHeight}px. An element between the two holds it, by a position, a transform, a filter or a container type: take that off, or put the LinkOverlay outside.`,
    );
  }
}

export type LinkOverlayProps = LinkProps;

/**
 * The one link that a `LinkArea` opens, with its name, wherever the area is pressed. It is a `Link` with
 * all its props. Outside an area it is only that.
 */
export const LinkOverlay = forwardRef<HTMLElement, LinkOverlayProps>(function LinkOverlay(
  { variant = "plain", className, ...props },
  ref: ForwardedRef<HTMLElement>,
) {
  const link = useRef<HTMLElement | null>(null);
  const setLink = useCallback(
    (element: HTMLElement | null) => {
      link.current = element;
      if (typeof ref === "function") return ref(element);
      if (ref) ref.current = element;
    },
    [ref],
  );

  useEffect(() => {
    if (link.current && inDevelopment()) check(link.current);
  }, []);

  return (
    <Link
      ref={setLink}
      data-slot="link-overlay"
      variant={variant}
      className={cn(
        // A pseudo-element of the link itself: a middle click, a drag and the context menu are the link's.
        "in-data-link-area:static in-data-link-area:after:absolute in-data-link-area:after:inset-0 in-data-link-area:after:z-1 in-data-link-area:after:content-['']",
        // The area draws the focus, and the line under the words says that it is theirs and no button's.
        "in-data-link-area:focus-visible:underline in-data-link-area:focus-visible:outline-0",
        className,
      )}
      {...props}
    />
  );
});
