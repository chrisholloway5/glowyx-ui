"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  createContext,
  forwardRef,
  isValidElement,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useEdgeInset } from "../../hooks/use-edge-inset.js";
import { useKeyboardInset } from "../../hooks/use-keyboard-inset.js";
import { useMediaQuery } from "../../hooks/use-media-query.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { barFocusBottom, barFocusTop } from "../../lib/bar-focus.js";
import { coverEdge } from "../../lib/cover-edge.js";
import { type Space, spaceSteps } from "../../lib/layout-props.js";
import { observeSize } from "../../lib/observe-size.js";
import { unwrapElement } from "../../lib/unwrap-element.js";
import { Heading, type HeadingProps } from "./heading.js";
import { Screen, type ScreenFrameProps, useScreen } from "./screen-parts.js";
import { ScrollBox } from "./scroll-box.js";
import { SkipLink } from "./skip-link.js";

/**
 * A window so low that a bar on top which stays would leave little of the rest: a phone on its side, or a
 * zoom of 300 %. The classes below ask the same.
 */
const LOW = "(max-height: 26rem)";

/** Whether the body is the page's main part. */
const LandmarkContext = createContext(true);

/** The words of the links that an AppScreen begins with. */
export interface AppScreenLabels {
  /** The name of the links together. Default `"Skip links"`. */
  skipLinks: string;
  /** One of them, with the name of its pane. Default `"Skip to Conversation"`. */
  skipTo: (pane: string) => string;
}

export interface AppScreenOwnProps {
  /**
   * `"screen"` is as high as the window, or as what a phone's keyboard leaves of it. `"fill"` is as high as
   * the place it stands in, such as an AppShellMain without padding. A number is a height in px, for a
   * preview. Default `"screen"`.
   */
  height?: "screen" | "fill" | number | undefined;
  /** Whether the body is the page's `<main>`. `false` in an app that has one already. Default `true`. */
  landmark?: boolean | undefined;
  /**
   * Whether it begins with a link to each pane, which people who use a keyboard see when they come to it.
   * The two regions of a ListDetail have one too. Default `true`.
   */
  showSkipLinks?: boolean | undefined;
  /** The words of these links, for another language. */
  labels?: Partial<AppScreenLabels> | undefined;
}
export type AppScreenProps = AppScreenOwnProps &
  Omit<ScreenFrameProps, keyof AppScreenOwnProps | "width">;

const PANES = "[data-slot=app-screen-pane],[data-slot^=list-detail][role=region]";

function nameOf(pane: HTMLElement): string {
  const by = pane.getAttribute("aria-labelledby");
  const heading = by && (pane.getRootNode() as Document | ShadowRoot).getElementById(by);
  return (heading ? heading.textContent : pane.getAttribute("aria-label")) ?? "";
}

/** The panes that can be reached now, in the order of the page. Read from the page, as any part may draw one. */
function usePanes(frame: RefObject<HTMLElement | null>, enabled: boolean) {
  const prefix = useId();
  // As a text, which is the same when nothing has changed.
  const [found, setFound] = useState("[]");
  useEffect(() => {
    const root = frame.current;
    if (!root || !enabled) return;
    const watched = new Map<Element, () => void>();
    let made = 0;
    let next = 0;
    const look = () => {
      next = 0;
      const panes = [...root.querySelectorAll<HTMLElement>(PANES)].filter((pane) => {
        // Its size tells when it is hidden, by whatever.
        if (!watched.has(pane)) watched.set(pane, observeSize(pane, soon));
        return !pane.closest("[inert]") && pane.checkVisibility?.() !== false;
      });
      setFound(
        JSON.stringify(
          panes.map((pane) => {
            pane.id ||= `${prefix}pane-${++made}`;
            return [pane.id, nameOf(pane)];
          }),
        ),
      );
    };
    const soon = () => {
      next ||= requestAnimationFrame(look);
    };
    look();
    const changes = new MutationObserver(soon);
    changes.observe(root, {
      subtree: true,
      childList: true,
      attributeFilter: ["inert", "aria-label"],
    });
    return () => {
      changes.disconnect();
      cancelAnimationFrame(next);
      for (const stop of watched.values()) stop();
      setFound("[]");
    };
  }, [frame, enabled, prefix]);
  return JSON.parse(found) as [id: string, name: string][];
}

const frameClasses = [
  // The room that Screen keeps around its content would keep the bars and the panes off the edge.
  "[&>[data-slot=screen-body]]:contents",
  // It scrolls in a low window, and when the bars alone are higher than it is.
  "relative isolate flex flex-col overflow-y-auto overflow-x-hidden overscroll-contain bg-background [scrollbar-color:var(--input)_transparent] [scrollbar-width:thin]",
  // What a bar in a box that scrolls lies on, so that it has the same ground.
  "[--glowyx-app-screen-ground:var(--background)] [&_:is([data-slot=list-detail-content-pane],[data-slot=list-detail-list-pane][data-variant=cards])]:[--glowyx-app-screen-ground:var(--card)]",
  "print:h-auto print:overflow-visible",
].join(" ");

const heights = {
  // Physical sides: pr-[env(safe-area-inset-right,0px)] pl-[env(safe-area-inset-left,0px)]. A phone's notch stays where it is in any language.
  screen: [
    "h-[calc(100dvh-var(--glowyx-keyboard-inset,0px))] pt-[env(safe-area-inset-top,0px)] pr-[env(safe-area-inset-right,0px)] pl-[env(safe-area-inset-left,0px)]",
    // The bar that one swipes up by, which the keyboard covers. What is at the lower edge keeps clear of it.
    "[--glowyx-app-screen-safe:max(0px,calc(env(safe-area-inset-bottom,0px)-var(--glowyx-keyboard-inset,0px)))]",
  ].join(" "),
  fill: "h-full min-h-0 flex-1",
  fixed: "h-(--glowyx-app-screen-height)",
};

/**
 * The frame of an app: bars that stay, and between them a body or panes that scroll, so that the page itself
 * never does. It is a Screen with a height, and takes and hands on the same settings: ScreenContent, useScreen
 * and the container `screen`, by which its parts are laid out, work in it.
 */
export const AppScreen = forwardRef<HTMLElement, AppScreenProps>(function AppScreen(
  {
    height = "screen",
    landmark = true,
    showSkipLinks = true,
    labels,
    className,
    style,
    children,
    ...props
  },
  ref,
) {
  const frame = useRef<HTMLElement>(null);
  const keyboard = useKeyboardInset({ enabled: height === "screen" });
  const panes = usePanes(frame, showSkipLinks);
  const { skipLinks = "Skip links", skipTo = (pane: string) => `Skip to ${pane}` } = labels ?? {};
  const isFixed = typeof height === "number";
  return (
    <Screen
      ref={useMergedRefs<HTMLElement>(frame, keyboard.ref, ref)}
      data-slot="app-screen"
      {...props}
      className={cn(frameClasses, heights[isFixed ? "fixed" : height], className)}
      style={
        {
          ...(isFixed && { "--glowyx-app-screen-height": `${height}px` }),
          ...style,
        } as CSSProperties
      }
    >
      <SkipLink
        // In the frame, which need not be all of the window.
        className="absolute"
        label={skipLinks}
        links={panes.map(([id, name]) => ({ href: `#${id}`, label: skipTo(name) }))}
      />
      <LandmarkContext.Provider value={landmark}>{children}</LandmarkContext.Provider>
    </Screen>
  );
});

/** The nearest box around a bar that scrolls. */
function scrollerOf(bar: HTMLElement): HTMLElement | null {
  let box = bar.parentElement;
  while (box && !/auto|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
  return box;
}

/** Tells the box that a bar stays in how much it covers, so that what gets the focus stops clear of it. */
function useBar(edge: "top" | "bottom", active: boolean) {
  const box = useRef<HTMLElement | null>(null);
  const own = useRef<HTMLElement | null>(null);
  const find = useCallback((bar: HTMLElement | null) => {
    own.current = bar;
    box.current = bar && scrollerOf(bar);
  }, []);
  // Toasts are beside the box, so they hear of it from the page.
  useEffect(() => {
    if (active && edge === "bottom" && own.current) return coverEdge(own.current);
  }, [active, edge]);
  // The first comes first: the box has to be known when the other one measures.
  return useMergedRefs<HTMLElement>(find, useEdgeInset(edge, { active, container: box }));
}

const barClasses =
  "sticky z-20 box-border flex min-w-0 shrink-0 flex-wrap items-center border-border bg-[color-mix(in_oklab,var(--glowyx-app-screen-ground)_85%,transparent)] px-4 backdrop-blur-md [@media(prefers-reduced-transparency:reduce)]:bg-(--glowyx-app-screen-ground) forced-colors:bg-[Canvas] print:static";

export interface AppScreenHeaderOwnProps {
  /** Before the title: a button back, or a SidebarTrigger. */
  start?: ReactNode | undefined;
  /** At the end: buttons, an Avatar. Where they have no room beside the title they go below it. */
  end?: ReactNode | undefined;
}
export type AppScreenHeaderProps = AppScreenHeaderOwnProps & PartProps<"header">;

// The icon, and not the edge of the button that nobody sees, stands where the text below begins or ends.
const pullStart =
  "[&>:is([data-slot=icon-button][data-variant=ghost],[data-slot=sidebar-trigger],[data-slot=list-detail-back]):first-child]:-ms-2";
const pullEnd = "[&>[data-slot=icon-button][data-variant=ghost]:last-child]:-me-2";

/**
 * A bar 3.5rem high, and higher when what is in it needs more. In a pane, or another box that scrolls, it
 * stays at the top. In a window as low as a phone's on its side it scrolls away with the rest. Children are
 * an AppScreenTitle, or an AppScreenSubtitle in a pane.
 */
export const AppScreenHeader = forwardRef<HTMLElement, AppScreenHeaderProps>(
  function AppScreenHeader({ start, end, children, ...props }, ref) {
    const low = useMediaQuery(LOW);
    return usePart(
      "header",
      "app-screen-header",
      cn(
        barClasses,
        barFocusTop,
        "top-0 min-h-14 gap-y-1 border-b py-1.5 [@media(max-height:26rem)]:static",
      ),
      {
        ...props,
        children: (
          <>
            {start != null && (
              <div
                data-slot="app-screen-header-start"
                // As margins, which go with a button that isn't shown, such as a ListDetailBack beside its list.
                className={cn("flex min-w-0 items-center *:me-2 *:last:me-3", pullStart)}
              >
                {start}
              </div>
            )}
            <div
              data-slot="app-screen-header-middle"
              className="min-w-0 flex-1 basis-[min(8rem,50%)]"
            >
              {children}
            </div>
            {end != null && (
              <div
                data-slot="app-screen-header-end"
                className={cn(
                  "ms-auto flex min-w-0 flex-wrap items-center justify-end gap-2 ps-3",
                  pullEnd,
                )}
              >
                {end}
              </div>
            )}
          </>
        ),
      },
      useMergedRefs<HTMLElement>(useBar("top", !low), ref),
    );
  },
);

export type AppScreenTitleProps = Omit<HeadingProps, "level">;

/** The name of the screen: a heading at the level that the frame's `headingLevel` says. */
export const AppScreenTitle = forwardRef<HTMLElement, AppScreenTitleProps>(
  function AppScreenTitle(props, ref) {
    const { headingLevel } = useScreen();
    return (
      <Heading
        ref={ref}
        level={headingLevel}
        size="title-sm"
        data-slot="app-screen-title"
        {...props}
      />
    );
  },
);

export type AppScreenSubtitleProps = AppScreenTitleProps;

/** The name of a pane or of a part of the body: a heading one level below the title. */
export const AppScreenSubtitle = forwardRef<HTMLElement, AppScreenSubtitleProps>(
  function AppScreenSubtitle(props, ref) {
    const { contentLevel } = useScreen();
    return (
      <Heading
        ref={ref}
        level={contentLevel}
        size="title-sm"
        data-slot="app-screen-subtitle"
        {...props}
      />
    );
  },
);

const Plain = forwardRef<HTMLElement, PartProps<"div">>(function Plain(props, ref) {
  return usePart("div", "app-screen-region", "", props, ref);
});

interface RegionProps extends PartProps<"div"> {
  scroll: boolean;
  label: string;
  restoreKey: string | undefined;
}

/** A box that scrolls by itself, or one that leaves it to what it holds. */
const Region = forwardRef<HTMLElement, RegionProps>(function Region(
  { scroll, label, restoreKey, ...props },
  ref,
) {
  return scroll ? (
    <ScrollBox ref={ref} axis="y" label={label} restoreKey={restoreKey} {...props} />
  ) : (
    <Plain ref={ref} aria-label={props.role && label} {...props} />
  );
});

/** What sticks inside counts from this box, and not from the page around it. */
const boxClasses =
  "min-h-0 min-w-0 [--glowyx-inset-bottom:0px] [--glowyx-inset-top:0px] [--glowyx-sticky-top:var(--glowyx-inset-top)]";

export interface AppScreenBodyOwnProps {
  /**
   * Whether it scrolls. `false` puts what it holds side by side, and leaves the scrolling to that:
   * AppScreenPanes, a ListDetail or ResizablePanels. Default `true`.
   */
  scroll?: boolean | undefined;
  /** Its name for a screen reader. Default `"Content"`. */
  label?: string | undefined;
  /**
   * Which of several contents it shows, such as the address. Each is then found again where people left
   * it, and a new one begins at its top.
   */
  restoreKey?: string | undefined;
}
export type AppScreenBodyProps = AppScreenBodyOwnProps & PartProps<"div">;

/** What is between the bars: the page's `<main>`, unless the frame's `landmark` is `false`. Once in a frame. */
export const AppScreenBody = forwardRef<HTMLElement, AppScreenBodyProps>(function AppScreenBody(
  { scroll = true, label = "Content", restoreKey, className, ...props },
  ref,
) {
  const landmark = useContext(LandmarkContext);
  const low = useMediaQuery(LOW);
  return (
    <Region
      ref={ref}
      data-slot="app-screen-body"
      scroll={scroll}
      label={label}
      restoreKey={restoreKey}
      {...(landmark && { role: "main", render: <main /> })}
      // Then the frame scrolls, by the keys as well when this has the focus.
      {...(scroll && low && { tabIndex: 0 })}
      {...props}
      className={cn(
        boxClasses,
        "flex-1 [&:has(~[data-slot=app-screen-footer])]:[--glowyx-app-screen-safe:0px]",
        scroll
          ? "overscroll-contain pb-(--glowyx-app-screen-safe,0px) [@media(max-height:26rem)]:flex-none [@media(max-height:26rem)]:overflow-visible [@media(max-height:26rem)]:[--glowyx-inset-bottom:inherit]"
          : "flex overflow-clip print:overflow-visible",
        className,
      )}
    />
  );
});

export interface AppScreenPaneOwnProps {
  /** Its name, such as "Chats". The link that leads to it has it too. */
  label: string;
  /** How wide it is. A number counts quarter rems. Default: it takes the room that the others leave. */
  width?: Space | undefined;
  /**
   * Whether it scrolls. `false` leaves that to a part of it, such as a Conversation between its bars.
   * Default `true`.
   */
  scroll?: boolean | undefined;
  /**
   * Which of several contents it shows, such as the id of a chat. Each is then found again where people
   * left it, and a new one begins at its top.
   */
  restoreKey?: string | undefined;
}
export type AppScreenPaneProps = AppScreenPaneOwnProps & Omit<PartProps<"div">, "aria-label">;

const landmarks: Record<string, string> = { nav: "navigation", aside: "complementary" };

/** A name needs a role beside it, and a role of ours would hide the one that the element has. */
function roleOf(render: unknown): string {
  const element = unwrapElement(render);
  return (isValidElement(element) && landmarks[String(element.type)]) || "region";
}

/**
 * One of several parts side by side, in an AppScreenBody with `scroll={false}`: a region with a name, which
 * scrolls by itself and can have an AppScreenHeader and an AppScreenFooter of its own. One that is hidden, as
 * in a narrow frame, is found where it was left. `render={<nav />}` or `<aside />` makes it that landmark.
 */
export const AppScreenPane = forwardRef<HTMLElement, AppScreenPaneProps>(function AppScreenPane(
  { label, width, scroll = true, restoreKey, className, style, ...props },
  ref,
) {
  const id = useId();
  const size = spaceSteps(width).base;
  return (
    <Region
      ref={ref}
      id={id}
      role={roleOf(props.render)}
      render={<section />}
      data-slot="app-screen-pane"
      scroll={scroll}
      label={label}
      restoreKey={restoreKey}
      {...props}
      className={cn(
        boxClasses,
        // The line of the first one lies outside the body, which cuts it off.
        "-ms-px flex flex-col border-border border-s bg-(--glowyx-app-screen-ground) pb-(--glowyx-app-screen-safe,0px) has-[>[data-slot=app-screen-footer]]:pb-0",
        // In a dark theme what is in the middle is a little lighter.
        size === undefined
          ? "flex-1 text-card-foreground [--glowyx-app-screen-ground:var(--card)]"
          : "w-(--glowyx-app-screen-pane-width) max-w-full shrink-0 [--glowyx-app-screen-ground:var(--background)]",
        scroll
          ? "overscroll-contain [:where(&)>*]:shrink-0"
          : "overflow-clip print:overflow-visible",
        className,
      )}
      style={
        {
          ...(size !== undefined && { "--glowyx-app-screen-pane-width": size }),
          ...style,
        } as CSSProperties
      }
    />
  );
});

export type AppScreenFooterProps = PartProps<"footer">;

/**
 * A bar at the lower edge, such as for a message box. It stays there while a pane scrolls, and keeps clear
 * of what a phone has at that edge.
 */
export const AppScreenFooter = forwardRef<HTMLElement, AppScreenFooterProps>(
  function AppScreenFooter(props, ref) {
    return usePart(
      "footer",
      "app-screen-footer",
      cn(
        barClasses,
        barFocusBottom,
        "bottom-0 mt-auto gap-x-3 gap-y-2 border-t pt-3 pb-[max(0.75rem,var(--glowyx-app-screen-safe,0px))]",
      ),
      props,
      useMergedRefs<HTMLElement>(useBar("bottom", true), ref),
    );
  },
);
