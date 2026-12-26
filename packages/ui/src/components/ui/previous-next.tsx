"use client";

import { cn } from "cn";
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import {
  Children,
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { useHotkey } from "../../hooks/use-hotkey.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";

export interface PreviousNextOwnProps {
  /** The name of the landmark. Screen readers list it beside the page's others. Default "More pages". */
  label?: string | undefined;
  /** "card" draws a box round each link, "plain" a line above both. Default "card". */
  variant?: "card" | "plain" | undefined;
  /** How large the links are. Default "md". */
  size?: "sm" | "md" | undefined;
  /**
   * Lets the left and the right arrow key turn the page, unless the key is needed where the focus is.
   * Default false.
   */
  shortcuts?: boolean | undefined;
}
export type PreviousNextProps = PreviousNextOwnProps & PartProps<"nav">;

interface Look {
  variant: "card" | "plain";
  size: "sm" | "md";
  /** The keys that follow the link before and the one after, as `aria-keyshortcuts` names them. */
  keys: { previous: string; next: string } | undefined;
}
const LookContext = createContext<Look>({ variant: "card", size: "md", keys: undefined });

const leftToRight = { previous: "ArrowLeft", next: "ArrowRight" };
const rightToLeft = { previous: "ArrowRight", next: "ArrowLeft" };

/** What does something of its own with the arrow keys. Also when it does nothing at its last step. */
const USES_ARROWS =
  'input,select,textarea,audio,video,[contenteditable]:not([contenteditable="false"]),[role="slider"],[role="spinbutton"],[role="separator"][tabindex],[role="scrollbar"],[role="tab"],[role="radio"],[role="option"],[role="listbox"],[role="combobox"],[role="textbox"],[role="searchbox"],[role="grid"],[role="treegrid"],[role="tree"],[role="menubar"],[role="menu"],[role="toolbar"],[role="application"]';

/** Whether somebody needs the arrow keys where the event came from. */
function isNeeded(event: KeyboardEvent): boolean {
  const { scale = 1 } = window.visualViewport ?? {};
  // Magnified, the arrows move the part of the page that is seen.
  if (scale > 1) return true;
  return event.composedPath().some((at) => {
    if (!(at instanceof Element)) return false;
    if (at.matches(USES_ARROWS)) return true;
    if (at.scrollWidth <= at.clientWidth + 1) return false;
    const { body, documentElement } = at.ownerDocument;
    const overflow = getComputedStyle(at).overflowX;
    if (at !== documentElement) return /^(auto|scroll)$/.test(overflow);
    // The page scrolls unless it is told not to, by itself or by its body.
    return ![overflow, getComputedStyle(body).overflowX].some((each) =>
      /^(hidden|clip)$/.test(each),
    );
  });
}

/**
 * Links to the page before and the page after, for the end of an article. Put a `PreviousLink` and a
 * `NextLink` in it, or one of them. With neither it draws nothing.
 */
export const PreviousNext = forwardRef<HTMLElement, PreviousNextProps>(function PreviousNext(
  { label = "More pages", variant = "card", size = "md", shortcuts = false, children, ...props },
  forwardedRef,
) {
  const nav = useRef<HTMLElement>(null);
  const ref = useMergedRefs<HTMLElement>(nav, forwardedRef);
  const [rtl, setRtl] = useState(false);
  // Read from the page: the text may turn round with a `dir` that no script knows of.
  useIsomorphicLayoutEffect(() => {
    if (shortcuts && nav.current) setRtl(getComputedStyle(nav.current).direction === "rtl");
  });

  const turn = (which: "previous" | "next", event: KeyboardEvent) => {
    if (isNeeded(event)) return;
    const link = nav.current?.querySelector<HTMLElement>(`[data-slot=${which}-link]`);
    if (!link) return;
    event.preventDefault();
    // A click, so that a router's link does what it does.
    link.click();
  };
  const options = { enabled: shortcuts, inFields: false, preventDefault: false };
  useHotkey(rtl ? "right" : "left", (event) => turn("previous", event), options);
  useHotkey(rtl ? "left" : "right", (event) => turn("next", event), options);

  const look = useMemo<Look>(
    () => ({ variant, size, keys: shortcuts ? (rtl ? rightToLeft : leftToRight) : undefined }),
    [variant, size, shortcuts, rtl],
  );
  const element = usePart(
    "nav",
    "previous-next",
    cn(
      // The second is for a link of the caller's own that turns out to be none.
      "@container w-full min-w-0 not-has-[a]:hidden print:hidden",
      variant === "plain" &&
        (size === "sm" ? "border-border border-t pt-4" : "border-border border-t pt-6"),
    ),
    {
      ...props,
      children: (
        <LookContext.Provider value={look}>
          <div
            data-slot="previous-next-links"
            // Side by side both are as high as the higher one.
            className={cn(
              "grid grid-cols-1 @md:grid-cols-2",
              variant === "card" ? "gap-3 @md:gap-4" : "gap-4 @md:gap-8",
            )}
          >
            {children}
          </div>
        </LookContext.Provider>
      ),
    },
    ref,
    { "aria-label": label, "data-variant": variant, "data-size": size },
  );
  return Children.toArray(children).length > 0 ? element : null;
});

interface LinkBaseProps {
  /** The name of the page it leads to. It wraps, and is cut after three lines. */
  title: string;
  /** The part of the book or the group of pages it is in, in small print below the title. */
  section?: ReactNode | undefined;
  /** A small picture at the outer side. Give it an empty `alt`: the title names the page already. */
  image?: ReactNode | undefined;
}
export interface PreviousLinkOwnProps extends LinkBaseProps {
  /** The words before the title. Default "Previous". */
  label?: string | undefined;
}
export type PreviousLinkProps = PreviousLinkOwnProps & Omit<PartProps<"a">, "title" | "children">;
export interface NextLinkOwnProps extends LinkBaseProps {
  /** The words before the title. Default "Next". */
  label?: string | undefined;
}
export type NextLinkProps = NextLinkOwnProps & Omit<PartProps<"a">, "title" | "children">;

const linkClasses = cn(
  // relative holds the hidden text.
  "group/page-link relative box-border flex min-h-11 min-w-0 items-center text-foreground no-underline",
  "focus-visible:outline-hidden transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
);
const variants = {
  card: "rounded-(--glowyx-previous-next-radius,--theme(--radius-lg)) border border-border bg-card text-card-foreground hover:border-primary hover:shadow-[0_0_1.25rem_-0.5rem_color-mix(in_oklab,var(--glow-1,transparent)_calc(var(--glow-dark,0)*70%),transparent)] forced-colors:hover:border-[Highlight]",
  plain: "rounded-sm",
};
const sizes = {
  card: {
    sm: "gap-3 px-(--glowyx-previous-next-pad,--spacing(3)) py-(--glowyx-previous-next-pad,--spacing(2.5))",
    md: "gap-4 p-(--glowyx-previous-next-pad,--spacing(4))",
  },
  plain: { sm: "gap-3", md: "gap-4" },
};

const ends = {
  previous: {
    link: "justify-start text-start",
    arrow: "group-hover/page-link:-translate-x-0.5 rtl:group-hover/page-link:translate-x-0.5",
  },
  next: {
    link: "justify-end text-end @md:col-start-2",
    arrow: "group-hover/page-link:translate-x-0.5 rtl:group-hover/page-link:-translate-x-0.5",
  },
};

function usePageLink(
  which: "previous" | "next",
  { title, label, section, image, ...props }: PreviousLinkProps & { label: string },
  ref: ForwardedRef<HTMLElement>,
): ReactElement {
  const { variant, size, keys } = useContext(LookContext);
  const Arrow = which === "previous" ? ArrowLeftIcon : ArrowRightIcon;
  const arrow = (
    <Arrow
      aria-hidden="true"
      data-slot="page-link-arrow"
      className={cn(
        "size-3.5 shrink-0 transition-[translate] duration-150 motion-reduce:translate-none! motion-reduce:transition-none rtl:rotate-180",
        ends[which].arrow,
      )}
    />
  );
  const picture = image != null && image !== false && (
    <span
      data-slot="page-link-image"
      className={cn(
        "flex shrink-0 overflow-hidden rounded-md [&>:is(img,picture,svg)]:size-full [&_img]:object-cover",
        size === "sm" ? "size-10" : "size-14",
      )}
    >
      {image}
    </span>
  );
  return usePart(
    "a",
    `${which}-link`,
    cn(linkClasses, variants[variant], sizes[variant][size], ends[which].link),
    {
      ...props,
      children: (
        <>
          {which === "previous" && picture}
          <span data-slot="page-link-text" className="min-w-0">
            <span
              data-slot="page-link-label"
              className={cn(
                "flex items-center gap-1.5 text-muted-foreground text-xs/5",
                which === "next" && "justify-end",
              )}
            >
              {which === "previous" && arrow}
              <span data-slot="page-link-word" className="min-w-0 wrap-anywhere">
                <span aria-hidden="true">{label}</span>
                <span data-slot="page-link-name" className="sr-only">{`${label}: `}</span>
              </span>
              {which === "next" && arrow}
            </span>
            <span
              data-slot="page-link-title"
              className={cn(
                "line-clamp-3 font-medium wrap-anywhere",
                size === "sm" ? "text-sm/5" : "text-base/6",
                variant === "plain" &&
                  "underline-offset-4 group-hover/page-link:underline group-hover/page-link:decoration-1",
              )}
            >
              {title}
            </span>
            {section != null && section !== "" && (
              <span
                data-slot="page-link-section"
                className="block text-muted-foreground text-xs/5 wrap-anywhere"
              >
                {section}
              </span>
            )}
          </span>
          {which === "next" && picture}
        </>
      ),
    },
    ref,
    { rel: which === "previous" ? "prev" : "next", "aria-keyshortcuts": keys?.[which] },
  );
}

/** The link to the page before. It stands at the start side, also when it is alone. */
export const PreviousLink = forwardRef<HTMLElement, PreviousLinkProps>(function PreviousLink(
  { label = "Previous", ...props },
  ref,
) {
  return usePageLink("previous", { label, ...props }, ref);
});

/** The link to the page after. It stands at the end side, also when it is alone. */
export const NextLink = forwardRef<HTMLElement, NextLinkProps>(function NextLink(
  { label = "Next", ...props },
  ref,
) {
  return usePageLink("next", { label, ...props }, ref);
});
