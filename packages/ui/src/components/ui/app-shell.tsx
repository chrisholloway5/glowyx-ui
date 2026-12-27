"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  createContext,
  type FocusEvent,
  forwardRef,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useEdgeInset } from "../../hooks/use-edge-inset.js";
import { useHotkey } from "../../hooks/use-hotkey.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useScrollRestore } from "../../hooks/use-scroll-restore.js";
import { useScrollState } from "../../hooks/use-scroll-state.js";
import { barFocusBottom, barFocusTop } from "../../lib/bar-focus.js";
import { layoutWriter, type Responsive, type Space, spaceSteps } from "../../lib/layout-props.js";
import { focusTarget } from "../../lib/skip-link-target.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { Container, type ContainerOwnProps } from "./container.js";
import { SidebarProvider, type SidebarProviderOwnProps } from "./sidebar.js";
import { SkipLink } from "./skip-link.js";

interface Shell {
  layout: "header-first" | "sidebar-first";
  scroll: "page" | "main";
  root: RefObject<HTMLElement | null>;
  main: RefObject<HTMLElement | null> & { current: HTMLElement | null };
  /** Whether it fills the window, and isn't a small one in a box. False until that is known. */
  isPage: boolean;
  setMainId: (id: string) => void;
}
const ShellContext = createContext<Shell | null>(null);

function useShell(part: string): Shell {
  const shell = useContext(ShellContext);
  if (!shell) throw new Error(`${part} goes inside an <AppShell>.`);
  return shell;
}

/** For what doesn't follow the scrolling: nothing to listen to. */
const nowhere = { current: null };

/** Whether an element is as tall as the window, in nothing that scrolls but the window. */
function fillsWindow(element: HTMLElement): boolean {
  if (element.offsetHeight < window.innerHeight - 1) return false;
  for (let at = element.parentElement; at && at !== document.body; at = at.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(at).overflowY)) return false;
  }
  return true;
}

const layoutClasses = {
  "header-first": "flex-col",
  // A sidebar takes all rows of a column of its own, and what stands beside it the middle one.
  "sidebar-first": "grid grid-cols-[auto_auto_minmax(0,1fr)_auto_auto]",
};

const rootClasses = [
  // The header as it is, and as far as what sticks below it is concerned: nothing once it has gone.
  "[--glowyx-app-shell-bar:var(--glowyx-app-shell-measured,var(--glowyx-app-shell-height))]",
  "[--glowyx-app-shell-header:var(--glowyx-app-shell-bar)] [&:not(:has(>[data-slot=app-shell-header][data-sticky]:not([data-away])))]:[--glowyx-app-shell-header:0px]",
  // An address with a hash is jumped to before any script runs. Later the scroll padding sees to it.
  "[&:not([data-cleared])_:target]:scroll-mt-[calc(var(--glowyx-app-shell-header)+0.5rem)]",
  // The sidebars go up and down with a header that leaves. With any other they are in place at once.
  "[&>[data-leaves][data-leaves]~*_[data-slot=sidebar-panel]:not([data-drawer-open])]:transition-[width,margin,top,max-height,translate,visibility]",
  "has-[>[data-slot=app-shell-body]>[data-slot=sidebar][data-variant=inset]]:bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))]",
].join(" ");

export interface AppShellOwnProps extends SidebarProviderOwnProps {
  /**
   * "sidebar-first" has the sidebars as tall as the window, with the header beside them. With
   * "header-first" the header runs over them. Default "sidebar-first".
   */
  layout?: "header-first" | "sidebar-first" | undefined;
  /**
   * What scrolls. "page" leaves it to the browser: a phone's address bar folds, and the whole page is
   * printed. With "main" all stands still but the page part, as in a tool. Default "page".
   */
  scroll?: "page" | "main" | undefined;
  /**
   * The height of the header, which the server's page is laid out by. When what is in it needs more,
   * everything follows. Default 14, which is 3.5rem.
   */
  headerHeight?: Responsive<Space> | undefined;
  /**
   * A key that takes the focus from one region to the next: header, sidebars, main and footer. With
   * Shift it goes back. "f6" is the usual one. Default `null`, for none.
   */
  regionKey?: string | null | undefined;
  /** The words of the link to the main part, the first stop of Tab. `null` leaves it out. Default "Skip to content". */
  skipLabel?: string | null | undefined;
}
export type AppShellProps = AppShellOwnProps & PartProps<"div">;

/** The regions of a shell in the order of the page, without those of a shell in it. */
function regionsOf(root: HTMLElement): HTMLElement[] {
  const slots = ["app-shell-header", "sidebar-panel", "app-shell-main", "app-shell-footer"];
  const found = root.querySelectorAll<HTMLElement>(
    slots.map((slot) => `[data-slot=${slot}]`).join(),
  );
  return [...found].filter((region) => region.closest("[data-shell]") === root);
}

/** Gives the focus to a region, or says that it is folded away. */
function enter(region: HTMLElement): boolean {
  // The edge of a folded sidebar can still be dragged, and isn't what somebody looks for here.
  if (getComputedStyle(region).visibility === "hidden") return false;
  const first = region.dataset.slot === "app-shell-main" ? undefined : tabbableIn(region)[0];
  if (!first) return focusTarget(region);
  first.focus();
  return true;
}

/**
 * The frame of an app: an `AppShellHeader`, an `AppShellBody` with the Sidebars and the
 * `AppShellMain`, and an `AppShellFooter`. Any of them can be left out. It holds the state of the
 * sidebars, so it needs no SidebarProvider around it.
 */
export const AppShell = forwardRef<HTMLElement, AppShellProps>(function AppShell(
  {
    layout = "sidebar-first",
    scroll = "page",
    headerHeight = 14,
    regionKey = null,
    skipLabel = "Skip to content",
    className,
    style,
    children,
    ...props
  },
  ref,
) {
  const root = useRef<HTMLElement | null>(null);
  const main = useRef<HTMLElement | null>(null);
  const both = useMergedRefs(root, ref);
  const [isPage, setIsPage] = useState(false);
  const [mainId, setMainId] = useState("main");
  useIsomorphicLayoutEffect(() => {
    if (root.current) setIsPage(fillsWindow(root.current));
  }, []);

  useHotkey(regionKey === null ? null : [regionKey, `shift+${regionKey}`], (event) => {
    if (!root.current) return;
    const regions = regionsOf(root.current);
    if (event.shiftKey) regions.reverse();
    const at = regions.findIndex((region) => region.contains(document.activeElement));
    [...regions.slice(at + 1), ...regions.slice(0, Math.max(at, 0))].some(enter);
  });

  const { classes, style: height, write } = layoutWriter();
  write("app-shell-height", "", spaceSteps(headerHeight), "3.5rem");
  const shell = useMemo<Shell>(
    () => ({ layout, scroll, root, main, isPage, setMainId }),
    [layout, scroll, isPage],
  );
  return (
    <ShellContext.Provider value={shell}>
      <SidebarProvider
        ref={both}
        data-slot="app-shell"
        data-shell=""
        data-layout={layout}
        data-scroll={scroll}
        {...props}
        style={{ ...height, ...style }}
        className={cn(
          layoutClasses[layout],
          layout === "sidebar-first" &&
            (scroll === "page"
              ? "grid-rows-[auto_1fr_auto]"
              : "grid-rows-[auto_minmax(0,1fr)_auto]"),
          scroll === "main" && "h-dvh min-h-0 overflow-clip print:h-auto print:overflow-visible",
          rootClasses,
          classes,
          className,
        )}
      >
        {skipLabel !== null && <SkipLink href={`#${mainId}`}>{skipLabel}</SkipLink>}
        {children}
      </SidebarProvider>
    </ShellContext.Provider>
  );
});

/**
 * Beside an inset sidebar the header and the footer lie on its ground, as the page's sheet does. The
 * header looks at what comes after it, and not at what the shell holds: a `:has()` on the shell makes a
 * browser look at the whole page again whenever anything in it comes or goes. A footer can't look back.
 */
const groundClasses = {
  header:
    "[[data-shell]>&:has(~[data-slot=app-shell-body]>[data-slot=sidebar][data-variant=inset])]:border-transparent [[data-shell]>&:has(~[data-slot=app-shell-body]>[data-slot=sidebar][data-variant=inset])]:bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))]",
  footer:
    "[[data-shell]:has(>[data-slot=app-shell-body]>[data-slot=sidebar][data-variant=inset])>&]:border-transparent [[data-shell]:has(>[data-slot=app-shell-body]>[data-slot=sidebar][data-variant=inset])>&]:bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))]",
};

/** Follows the real height of the header, and says when it is too much of a low window to stay. */
function useBar(root: RefObject<HTMLElement | null>) {
  const bar = useRef<HTMLElement | null>(null);
  const [tooTall, setTooTall] = useState(false);
  useIsomorphicLayoutEffect(() => {
    const element = bar.current;
    const shell = root.current ?? element?.closest<HTMLElement>("[data-shell]");
    if (!element || !shell) return;
    const look = () => {
      const height = element.getBoundingClientRect().height;
      const planned = Number.parseFloat(getComputedStyle(element).minHeight) || 0;
      // Without ours the planned height holds, which may differ from one width to the next.
      if (Math.abs(height - planned) < 1) shell.style.removeProperty("--glowyx-app-shell-measured");
      else shell.style.setProperty("--glowyx-app-shell-measured", `${height}px`);
      setTooTall(height > window.innerHeight / 3);
    };
    look();
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(look);
    observer?.observe(element, { box: "border-box" });
    window.addEventListener("resize", look);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", look);
      shell.style.removeProperty("--glowyx-app-shell-measured");
    };
  }, [root]);
  return { bar, tooTall };
}

export interface AppShellHeaderOwnProps {
  /**
   * Whether it stays in view while the page scrolls. It lets go by itself when it would take more
   * than a third of a low window, such as at 400% zoom. Default true.
   */
  sticky?: boolean | undefined;
  /** Leaves while people scroll down, and comes back when they turn round. Default false. */
  hideOnScroll?: boolean | undefined;
}
export type AppShellHeaderProps = AppShellHeaderOwnProps & PartProps<"header">;

/** The bar on top, for a `SidebarTrigger`, a title and what belongs to all pages. */
export const AppShellHeader = forwardRef<HTMLElement, AppShellHeaderProps>(function AppShellHeader(
  { sticky = true, hideOnScroll = false, onFocus, onBlur, ...props },
  ref,
) {
  const { layout, scroll, root, main, isPage } = useShell("An AppShellHeader");
  const { bar, tooTall } = useBar(root);
  const { direction, atStart } = useScrollState(
    hideOnScroll ? (scroll === "main" ? { target: main } : {}) : { target: nowhere },
  );
  // Somebody goes through it with the keys. A press leaves the focus behind too, and doesn't count.
  const [focused, setFocused] = useState(false);
  const holds = scroll === "main" || (sticky && !tooTall);
  const away = hideOnScroll && holds && direction === "forward" && !atStart && !focused;
  const clears = isPage && scroll === "page" && holds;
  const edge = useEdgeInset("top", { active: clears && !away });
  useIsomorphicLayoutEffect(() => {
    root.current?.toggleAttribute("data-cleared", clears);
  }, [root, clears]);

  return usePart(
    "header",
    "app-shell-header",
    cn(
      "z-40 box-border flex min-h-(--glowyx-app-shell-height) min-w-0 shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-border border-b bg-background/85 px-4 py-1.5 backdrop-blur-md md:px-6 print:hidden",
      "[@media(prefers-reduced-transparency:reduce)]:bg-background forced-colors:bg-[Canvas]",
      // Its icon, and not the edge of the button that nobody sees, stands where the page's text begins, or ends.
      "[&>[data-slot=sidebar-trigger]:first-child]:-ms-2.5 [&>[data-slot=sidebar-trigger]:last-child:not(:first-child)]:-me-2.5",
      groundClasses.header,
      layout === "sidebar-first" && "col-start-3 row-start-1",
      scroll === "page"
        ? [
            holds ? cn("sticky", barFocusTop) : "relative",
            away
              ? "-top-[calc(var(--glowyx-app-shell-bar)+1px)]"
              : "top-[var(--glowyx-inset-before,0px)]",
          ]
        : ["relative", away && "-mt-(--glowyx-app-shell-bar)"],
      "transition-[top,margin] duration-200 ease-out motion-reduce:transition-none",
    ),
    {
      ...props,
      onFocus: (event: FocusEvent<HTMLElement>) => {
        setFocused(event.target.matches(":focus-visible"));
        onFocus?.(event);
      },
      onBlur: (event: FocusEvent<HTMLElement>) => {
        setFocused(false);
        onBlur?.(event);
      },
    },
    useMergedRefs<HTMLElement>(bar, edge, ref),
    {
      "data-sticky": holds ? "" : undefined,
      "data-leaves": hideOnScroll ? "" : undefined,
      "data-away": away ? "" : undefined,
    },
  );
});

export type AppShellBodyProps = PartProps<"div">;

/** Holds the Sidebars and the `AppShellMain`, a sidebar at the start before it and one at the end after it. */
export const AppShellBody = forwardRef<HTMLElement, AppShellBodyProps>(
  function AppShellBody(props, ref) {
    const { layout, scroll } = useShell("An AppShellBody");
    return usePart(
      "div",
      "app-shell-body",
      layout === "header-first"
        ? cn(
            "flex min-h-0 min-w-0 flex-1 print:block",
            scroll === "page"
              ? "[--glowyx-sticky-top:max(var(--glowyx-app-shell-header),var(--glowyx-inset-top,0px))]"
              : "[--glowyx-sticky-top:0px]",
          )
        : [
            "contents [&>:not([data-slot=app-shell-main])]:row-span-full",
            // What is at the end has its columns after the page. All else finds its own before it.
            "*:data-[side=end]:col-start-4 [&>[data-side=end]~[data-side=end]]:col-start-5",
            // Beside our own header and footer, but still below a bar over the whole window.
            "*:data-[slot=sidebar]:[--glowyx-sticky-top:max(0px,var(--glowyx-inset-top,0px)-var(--glowyx-app-shell-header))] *:data-[slot=sidebar]:[--glowyx-inset-bottom:0px]",
          ].join(" "),
      props,
      ref,
    );
  },
);

export interface AppShellMainOwnProps {
  /** The room around the page's content. Default 4, and 6 from md on. */
  padding?: Responsive<Space> | undefined;
  /** The most room the content takes, as Container has it: "prose", "sm", "md", "lg", "xl". Default all there is. */
  width?: ContainerOwnProps["size"] | undefined;
  /** Its id, which the link to it needs. Default "main". */
  id?: string | undefined;
  /** What it is called as a stop of Tab, while it scrolls by itself. Default "Page". */
  label?: string | undefined;
  /**
   * With `scroll="main"`: your router's key of the visit, for the place to go back to. Default the
   * browser's own, which does unless the address changes before the page does.
   */
  scrollEntry?: string | undefined;
}
export type AppShellMainProps = AppShellMainOwnProps & PartProps<"main">;

const sheetClasses = [
  "[[data-slot=app-shell-body]>&:is([data-slot=sidebar][data-variant=inset]~:where(&),:has(~[data-slot=sidebar][data-variant=inset]))]:bg-background",
  "md:[[data-slot=app-shell-body]>&:is([data-slot=sidebar][data-variant=inset]~:where(&),:has(~[data-slot=sidebar][data-variant=inset]))]:m-2 md:[[data-slot=app-shell-body]>&:is([data-slot=sidebar][data-variant=inset]~:where(&),:has(~[data-slot=sidebar][data-variant=inset]))]:rounded-xl md:[[data-slot=app-shell-body]>&:is([data-slot=sidebar][data-variant=inset]~:where(&),:has(~[data-slot=sidebar][data-variant=inset]))]:border md:[[data-slot=app-shell-body]>&:is([data-slot=sidebar][data-variant=inset]~:where(&),:has(~[data-slot=sidebar][data-variant=inset]))]:border-border md:[[data-slot=app-shell-body]>&:is([data-slot=sidebar][data-variant=inset]~:where(&),:has(~[data-slot=sidebar][data-variant=inset]))]:shadow-sm",
].join(" ");

/** The page itself. */
export const AppShellMain = forwardRef<HTMLElement, AppShellMainProps>(function AppShellMain(
  { padding, width, id = "main", label = "Page", scrollEntry, children, ...props },
  ref,
) {
  const { layout, scroll, main, isPage, setMainId } = useShell("An AppShellMain");
  const scrolls = scroll === "main";
  useIsomorphicLayoutEffect(() => setMainId(id), [setMainId, id]);
  const { overflowing } = useScrollState({ target: scrolls ? main : nowhere });
  useScrollRestore(main, { id, entry: scrollEntry, enabled: scrolls });

  // Space and Page Down go to what has the focus, and at first that is nothing.
  useEffect(() => {
    const element = main.current;
    if (!scrolls || !isPage || !element || window.location.hash) return;
    if (document.activeElement && document.activeElement !== document.body) return;
    element.setAttribute("data-quiet", "");
    element.addEventListener("blur", () => element.removeAttribute("data-quiet"), { once: true });
    element.focus({ preventScroll: true });
  }, [scrolls, isPage, main]);

  const { classes, style, write } = layoutWriter();
  const padded = write("app-shell-padding", "p-(--glowyx-app-shell-padding)", spaceSteps(padding));
  return usePart(
    "main",
    "app-shell-main",
    cn(
      "relative box-border min-w-0 flex-1",
      layout === "sidebar-first" && "col-start-3 row-start-2",
      scrolls
        ? "min-h-0 scroll-py-2 overflow-y-auto overscroll-contain [--glowyx-sticky-top:0px] focus-visible:outline-hidden not-data-quiet:focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset forced-colors:focus-visible:-outline-offset-2 print:overflow-visible"
        : "[--glowyx-sticky-top:max(var(--glowyx-app-shell-header),var(--glowyx-inset-top,0px))]",
      !padded && "p-4 md:p-6",
      classes,
      sheetClasses,
      "print:m-0 print:border-0 print:p-0 print:shadow-none",
    ),
    {
      ...props,
      children:
        width === undefined ? (
          children
        ) : (
          <Container size={width} gutter={0}>
            {children}
          </Container>
        ),
    },
    useMergedRefs<HTMLElement>(main, ref),
    {
      id,
      // -1 lets a press in it give it the focus, and the keys that scroll with it.
      ...(scrolls ? { tabIndex: overflowing ? 0 : -1 } : undefined),
      "aria-label": scrolls && overflowing ? label : undefined,
      ...(padded ? { style: style as CSSProperties } : undefined),
    },
  );
});

export interface AppShellFooterOwnProps {
  /** Whether it stays at the bottom of the window, such as for a row of actions. Default false. */
  sticky?: boolean | undefined;
}
export type AppShellFooterProps = AppShellFooterOwnProps & PartProps<"footer">;

/** The bar at the end: below the page, or always in view with `sticky`. */
export const AppShellFooter = forwardRef<HTMLElement, AppShellFooterProps>(function AppShellFooter(
  { sticky = false, ...props },
  ref,
) {
  const { layout, scroll, isPage } = useShell("An AppShellFooter");
  const holds = sticky && scroll === "page";
  const edge = useEdgeInset("bottom", { active: holds && isPage });
  return usePart(
    "footer",
    "app-shell-footer",
    cn(
      "box-border min-w-0 shrink-0 border-border border-t bg-background px-4 py-3 md:px-6 print:hidden",
      groundClasses.footer,
      layout === "sidebar-first" && "col-start-3 row-start-3",
      holds && [
        "sticky bottom-[var(--glowyx-inset-before,0px)] z-40 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]",
        barFocusBottom,
      ],
    ),
    props,
    useMergedRefs<HTMLElement>(edge, ref),
    { "data-sticky": holds ? "" : undefined },
  );
});
