"use client";

import { cn } from "cn";
import { XIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { type UseDismissedOptions, useDismissed } from "../../hooks/use-dismissed.js";
import { useEdgeInset } from "../../hooks/use-edge-inset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { statusChip, statusIcons } from "../../lib/status-styles.js";
import { tabbableIn } from "../../lib/tabbable.js";
import {
  quietButtonsOnSolid,
  type Tone,
  toneChip,
  toneChipOnSolid,
  toneSurfaces,
} from "../../lib/tone-styles.js";
import { Button, type ButtonProps } from "./button.js";

/** What `onOpenChange` hears beside the new state. */
export interface BannerOpenChangeDetails {
  reason: "close-press";
  /** The press on the close button. */
  event: globalThis.MouseEvent;
  /** Keeps the banner open. */
  cancel(): void;
  isCanceled: boolean;
}

export interface BannerOwnProps {
  /** What it is about, which sets the colour and the icon. Default `"brand"`. */
  tone?: Tone | undefined;
  /** How much it stands out: filled, tinted, or only a line at its edge. Default `"solid"`. */
  variant?: "solid" | "soft" | "outline" | undefined;
  /** How high it is with one line of text: 40 or 48px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /**
   * `"static"` scrolls away with the page and `"sticky"` stays at the top once it gets there. `"top"` and
   * `"bottom"` are fixed to that edge of the window, over the page. Default `"static"`.
   */
  position?: "static" | "sticky" | "top" | "bottom" | undefined;
  /**
   * Where the text and the actions stand from 40rem of width on: together at the start, together in the
   * middle, or at both ends. Default `"between"`.
   */
  align?: "start" | "center" | "between" | undefined;
  /** Once it is closed it stays closed at the next visits, under this name. */
  rememberAs?: string | undefined;
  /** Another one than when it was closed shows it again. */
  version?: string | number | undefined;
  /**
   * Where that is remembered: `"local"` for good, `"session"` until the tab is closed, `"cookie"` where a
   * server can read it, or a store of your own. Default `"local"`.
   */
  store?: UseDismissedOptions["store"] | undefined;
  /** Whether it shows, when you hold that state yourself. */
  open?: boolean | undefined;
  /**
   * Whether it shows at first. Default `true`. With `rememberAs` it is what your server has read: without
   * it nothing is drawn before the browser knows whether it was closed.
   */
  defaultOpen?: boolean | undefined;
  /** Called when the close button is pressed. `details.cancel()` keeps it open. */
  onOpenChange?: ((open: boolean, details: BannerOpenChangeDetails) => void) | undefined;
  /** The icon before the text. The status tones bring their own; `null` shows none. */
  icon?: ReactNode | undefined;
  /** Its name in a screen reader's list of regions. Default `"Announcement"`. */
  label?: string | undefined;
  /**
   * The word that a screen reader reads before the text, since it can't see the colour. Default
   * `"Warning:"` for a warning, `"Error:"` for an error, and none for the other tones. `null` reads none.
   */
  toneLabel?: string | null | undefined;
  /** The element that scrolls, when it isn't the page. For a banner that isn't `"static"`. */
  target?: RefObject<HTMLElement | null> | undefined;
}

export type BannerProps = BannerOwnProps & PartProps<"section">;

interface Look {
  close: (event: globalThis.MouseEvent) => void;
  small: boolean;
  solid: boolean;
  align: NonNullable<BannerOwnProps["align"]>;
  tone: Tone;
  icon: ReactNode;
  word: string | null | undefined;
}

const LookContext = createContext<Look | null>(null);

function useLook(part: string): Look {
  const look = useContext(LookContext);
  if (!look) throw new Error(`Glowyx UI: ${part} must be inside a Banner.`);
  return look;
}

const toneLabels: Partial<Record<Tone, string>> = { warning: "Warning:", error: "Error:" };

/** The colour at the end of a filled brand banner. At its strongest the text keeps 4.5:1 on it, light and dark. */
const glow =
  "bg-[radial-gradient(24rem_8rem_at_100%_100%,color-mix(in_oklab,var(--glow-2,transparent)_30%,transparent),transparent)] rtl:bg-[radial-gradient(24rem_8rem_at_0%_100%,color-mix(in_oklab,var(--glow-2,transparent)_30%,transparent),transparent)]";

const positions = {
  static: "relative",
  // `position:`, because styles.css leaves the bare word out: it stands in too many comments. The page's
  // scroll-padding is for what is under the bar: taken off what is in it, or a focus there moves the page.
  sticky:
    "[position:sticky] top-[var(--glowyx-inset-before,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px)))] z-40 print:static **:scroll-mt-[calc(-1rem-var(--glowyx-inset-top,0px))]",
  // The one at the edge covers the strip that a phone keeps for itself.
  top: "fixed inset-x-0 top-[var(--glowyx-inset-before,0px)] z-40 pt-[max(0px,calc(env(safe-area-inset-top,0px)-var(--glowyx-inset-before,0px)))] print:static",
  bottom:
    "fixed inset-x-0 bottom-[var(--glowyx-inset-before,0px)] z-40 pb-[max(0px,calc(env(safe-area-inset-bottom,0px)-var(--glowyx-inset-before,0px)))] print:static",
};

/** Hands the focus on when the banner that holds it goes away, or the next Tab would start at the top. */
function handFocusOn(banner: HTMLElement): void {
  const root = banner.getRootNode() as Document | ShadowRoot;
  const active = root.activeElement;
  // Only a focus that shows, as the keyboard's does: after a tap it could open a phone's keyboard.
  if (!active || !banner.contains(active) || !active.matches(":focus-visible")) return;
  const scope =
    banner.closest("dialog,[role=dialog],[role=alertdialog]") ?? banner.ownerDocument.body;
  const others = tabbableIn(scope).filter((element) => !banner.contains(element));
  const after = others.filter(
    (element) =>
      banner.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING &&
      !element.contains(banner),
  );
  // The first control of the page may be far above, when the banner went along with the reader. So one
  // that is whole in view comes first, and then the page doesn't move.
  const own = banner.getBoundingClientRect();
  const isInView = (element: HTMLElement) => {
    const { top, bottom } = element.getBoundingClientRect();
    return (top >= 0 && bottom <= own.top) || (top >= own.bottom && bottom <= window.innerHeight);
  };
  const near = after.find(isInView);
  if (near) near.focus({ preventScroll: true });
  else (after[0] ?? others.at(-1))?.focus();
}

/** Folds its height, and the gap that a column leaves around it. */
function fold(banner: HTMLElement): Animation {
  const { height } = getComputedStyle(banner);
  const column = banner.parentElement && getComputedStyle(banner.parentElement);
  const gap =
    column?.display.endsWith("flex") && column.flexDirection.startsWith("column")
      ? Number.parseFloat(column.rowGap) || 0
      : 0;
  const none = "0px";
  return banner.animate(
    [
      { height },
      {
        height: none,
        paddingTop: none,
        paddingBottom: none,
        borderTopWidth: none,
        borderBottomWidth: none,
        marginTop: none,
        marginBottom: `${-gap}px`,
      },
    ],
    // It keeps its last frame until React has taken it out.
    { duration: 150, easing: "cubic-bezier(0,0,0.2,1)", fill: "forwards" },
  );
}

/**
 * A message for everybody who uses the app or reads the page, across its full width. Put it first in the
 * page, before the header and `main`. It holds its own state, or takes yours with `open`.
 */
export const Banner = forwardRef<HTMLElement, BannerProps>(function Banner(
  {
    tone = "brand",
    variant = "solid",
    size = "md",
    position = "static",
    align = "between",
    rememberAs,
    version,
    store,
    open: openProp,
    defaultOpen,
    onOpenChange,
    icon,
    label = "Announcement",
    toneLabel,
    target,
    children,
    ...props
  },
  ref,
) {
  const { dismissed, known, dismiss } = useDismissed(rememberAs, {
    version,
    store,
    // What the server has read. Without an answer nothing is drawn until the browser has one.
    serverValue: defaultOpen === undefined ? undefined : !defaultOpen,
  });
  const wanted = openProp ?? defaultOpen ?? true;
  const open = wanted && known && !dismissed;

  /** Closed, and done with folding. */
  const [gone, setGone] = useState(!open);
  if (open && gone) setGone(false);
  /** Somebody has closed it. One that turns out to have been closed long ago goes without a movement. */
  const pressed = useRef(false);
  const reducedMotion = useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const edge = useEdgeInset(position === "bottom" ? "bottom" : "top", {
    active: open && position !== "static",
    // Above a header that sticks to the same edge, and over a bar for the thumb.
    order: position === "bottom" ? 1 : -1,
    container: target,
  });
  const setRoot = useMergedRefs(ref, root, edge);

  const folds = !reducedMotion && (openProp !== undefined || pressed.current);
  // Before the next paint: one that was closed yesterday must not flash.
  useIsomorphicLayoutEffect(() => {
    const banner = root.current;
    if (open || gone || !banner) return;
    pressed.current = false;
    handFocusOn(banner);
    if (!folds || !banner.animate) {
      setGone(true);
      return;
    }
    const { overflow, pointerEvents } = banner.style;
    Object.assign(banner.style, { overflow: "hidden", pointerEvents: "none" });
    const folding = fold(banner);
    folding.onfinish = () => setGone(true);
    return () => {
      folding.cancel();
      Object.assign(banner.style, { overflow, pointerEvents });
    };
    // Whether it folds is settled as it closes.
  }, [open, gone]);

  const { announce, region } = useAnnounce();
  const word = toneLabel === undefined ? toneLabels[tone] : toneLabel;
  const before = useRef(openProp);
  useEffect(() => {
    const comesUp = openProp && before.current === false && open;
    before.current = openProp;
    if (!comesUp) return;
    announce(root.current?.querySelector("[data-slot=banner-content]")?.textContent ?? "");
  }, [openProp, open, announce]);

  const close = (event: globalThis.MouseEvent) => {
    if (!open) return;
    const details: BannerOpenChangeDetails = {
      reason: "close-press",
      event,
      isCanceled: false,
      cancel() {
        details.isCanceled = true;
      },
    };
    onOpenChange?.(false, details);
    if (details.isCanceled) return;
    pressed.current = true;
    // Whoever holds the state closes it, and it is noted all the same when it has a name.
    if (openProp === undefined || rememberAs) dismiss();
  };

  const solid = variant === "solid";
  const small = size === "sm";
  const ToneIcon = tone === "default" || tone === "brand" ? undefined : statusIcons[tone];
  const banner = usePart(
    "section",
    "banner",
    cn(
      "@container/banner box-border w-full min-w-0 text-sm",
      toneSurfaces[variant][tone],
      // Edge to edge, with a line only towards the page.
      position === "bottom" ? "border-x-0 border-b-0" : "border-x-0 border-t-0",
      positions[position],
      // The primary colour on a tint can be hard to read, so a link has the text's colour and a line.
      "[:where(&)_:where(a:not([data-slot],.glowyx))]:text-inherit [:where(&)_:where(a:not([data-slot],.glowyx))]:underline [:where(&)_:where(a:not([data-slot],.glowyx))]:underline-offset-4",
      solid && quietButtonsOnSolid,
      solid && tone === "brand" && glow,
    ),
    {
      "aria-label": label,
      ...props,
      children: (
        <div
          data-slot="banner-row"
          className={cn(
            // relative holds the close button and the hidden word.
            "relative flex flex-wrap items-start gap-x-4 gap-y-1 @min-[40rem]/banner:flex-nowrap",
            // Clear of a phone's camera when it is held sideways.
            "px-[max(1rem,env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))]",
            small ? "py-1" : "py-2",
            // The line is part of the height.
            position === "bottom" ? "-mt-px" : "-mb-px",
            align === "between" && "justify-between",
            align === "center" &&
              "justify-center @min-[40rem]/banner:has-[[data-banner-close]]:ps-[max(3rem,env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))]",
            "has-[[data-banner-close]]:pe-[max(3rem,env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))]",
          )}
        >
          {children}
        </div>
      ),
    },
    setRoot,
    { "data-tone": tone, "data-variant": variant, "data-size": size, "data-position": position },
  );
  return (
    <LookContext.Provider
      value={{
        close,
        small,
        solid,
        align,
        tone,
        icon: icon === undefined && ToneIcon ? <ToneIcon /> : icon,
        word,
      }}
    >
      {/* Before the banner comes, or a screen reader would miss it. */}
      {openProp !== undefined && region}
      {(open || !gone) && banner}
    </LookContext.Provider>
  );
});

export type BannerContentProps = PartProps<"div">;

/** The text, with the icon before it. It takes as many lines as it needs. */
export const BannerContent = forwardRef<HTMLDivElement, BannerContentProps>(function BannerContent(
  { children, ...props },
  ref,
) {
  const { icon, word, small, solid, tone, align } = useLook("BannerContent");
  const hasIcon = icon != null && icon !== false;
  return usePart(
    "div",
    "banner-content",
    cn(
      "flex min-w-0 gap-2.5 wrap-break-word @max-[40rem]/banner:basis-full",
      small ? "py-1.5 leading-5" : "py-1 leading-6",
      align === "between" && "flex-1",
      // On a narrow one, text of several lines centred beside an icon would look out of place.
      align === "center" &&
        (hasIcon ? "@min-[40rem]/banner:justify-center" : "justify-center text-center"),
    ),
    {
      ...props,
      children: (
        <>
          {hasIcon && (
            <span
              data-slot="banner-icon"
              aria-hidden="true"
              className={cn(
                statusChip,
                (solid ? toneChipOnSolid : toneChip)[tone],
                "size-5 [&>svg]:size-3",
                !small && "mt-0.5",
              )}
            >
              {icon}
            </span>
          )}
          <div data-slot="banner-text" className="min-w-0">
            {word && (
              <span data-slot="banner-tone" className="sr-only">
                {`${word} `}
              </span>
            )}
            {children}
          </div>
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-icon": hasIcon ? "" : undefined },
  );
});

export type BannerActionsProps = PartProps<"div">;

/** One or two small Buttons or links. On a narrow banner they stand under the text. */
export const BannerActions = forwardRef<HTMLDivElement, BannerActionsProps>(
  function BannerActions(props, ref) {
    const { align } = useLook("BannerActions");
    return usePart(
      "div",
      "banner-actions",
      cn(
        "flex min-h-8 flex-wrap items-center gap-x-3 gap-y-2 empty:hidden @min-[40rem]/banner:shrink-0",
        "min-w-0 @max-[40rem]/banner:basis-full @max-[40rem]/banner:pb-1",
        // Large or long words of a button take a second line there, instead of leaving the banner.
        "@max-[40rem]/banner:[&>.glowyx]:h-auto @max-[40rem]/banner:[&>.glowyx]:min-h-8 @max-[40rem]/banner:[&>.glowyx]:max-w-full @max-[40rem]/banner:[&>.glowyx]:whitespace-normal @max-[40rem]/banner:[&>.glowyx]:py-1 @max-[40rem]/banner:[&>.glowyx]:wrap-anywhere",
        align === "center" && "justify-center @max-[40rem]/banner:[[data-icon]+&]:justify-start",
        // Level with the text, and not with the icon.
        "@max-[40rem]/banner:[[data-icon]+&]:ps-7.5",
      ),
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export interface BannerCloseOwnProps {
  /** Its name for a screen reader. Default `"Dismiss"`. */
  label?: string | undefined;
}

export type BannerCloseProps = BannerCloseOwnProps & Omit<ButtonProps, "size" | "loading">;

/**
 * The button in the corner that closes the banner. Put it last, so that it is read after the text and the
 * actions. A press whose `onClick` calls `preventDefault()` doesn't close.
 */
export const BannerClose = forwardRef<HTMLElement, BannerCloseProps>(function BannerClose(
  { label = "Dismiss", className, onClick, children, ...props },
  ref,
) {
  const { close, small, solid } = useLook("BannerClose");
  return (
    <Button
      ref={ref}
      data-slot="banner-close"
      data-banner-close=""
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      onClick={(event: Parameters<NonNullable<ButtonProps["onClick"]>>[0]) => {
        onClick?.(event);
        if (!event.defaultPrevented) close((event as MouseEvent).nativeEvent);
      }}
      className={mergeClassName(
        cn(
          // Level with the first line of the text.
          "absolute end-[max(0.5rem,env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))]",
          small ? "top-1" : "top-2",
          !solid && "text-muted-foreground hover:text-foreground",
        ),
        className,
      )}
      {...props}
    >
      {children ?? <XIcon aria-hidden="true" />}
    </Button>
  );
});
