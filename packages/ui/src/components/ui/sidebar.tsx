"use client";

import { cn } from "cn";
import { PanelLeftIcon, PanelRightIcon, XIcon } from "lucide-react";
import {
  type CSSProperties,
  createContext,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useHotkey } from "../../hooks/use-hotkey.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMediaQuery } from "../../hooks/use-media-query.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useRemembered } from "../../hooks/use-remembered.js";
import { useResizeHandle } from "../../hooks/use-resize-handle.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { NavCollapsedContext } from "../../lib/nav-collapsed.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { IconButton, type IconButtonProps } from "./icon-button.js";

type Below = "md" | "lg";
type Side = "start" | "end";
type Folds = "away" | "icons" | "never";

/** A width in px as a number, or in the unit that is written: "16rem", "256px". */
export type SidebarWidth = number | `${number}rem` | `${number}px`;

/** What `saveAs` keeps, by the names of the sidebars. */
export interface SidebarMemory {
  /** Which are open. One that nobody has touched isn't in it. */
  open: Record<string, boolean>;
  /** How wide people have made them, in px. */
  widths: Record<string, number>;
}

const nothing: SidebarMemory = { open: {}, widths: {} };

/** The entries of a stored object that have the right type: an older version may have stored it. */
function entriesOf<T>(raw: unknown, type: "boolean" | "number"): Record<string, T> {
  if (typeof raw !== "object" || raw === null) return {};
  return Object.fromEntries(Object.entries(raw).filter(([, each]) => typeof each === type));
}

function parseMemory(raw: unknown): SidebarMemory | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const { open, widths } = raw as Partial<Record<keyof SidebarMemory, unknown>>;
  return { open: entriesOf(open, "boolean"), widths: entriesOf(widths, "number") };
}

/** What the others have to know of a sidebar. */
interface Info {
  side: Side;
  folds: Folds;
  drawerBelow: Below;
}

interface Sidebars {
  /** The id of the panel with this name, for `aria-controls`. */
  panelId: (name: string) => string;
  isOpen: (name: string) => boolean;
  /** The width in px that somebody gave it, if anybody did. */
  widthOf: (name: string) => number | undefined;
  /** The one that is open as a drawer. */
  drawer: string | null;
  /** The sidebars there are, or `null` until they are known. */
  infos: Readonly<Record<string, Info>> | null;
  hotkey: string | null;
  /** The name of the one that the hotkey folds. */
  hotkeyFor: string | undefined;
  setOpen: (name: string, open: boolean) => void;
  setDrawer: (name: string | null) => void;
  setWidth: (name: string, width: number | null) => void;
  register: (name: string, info: Info) => () => void;
  /** The button that was pressed last, which has the focus again when the sidebar goes. */
  opener: RefObject<HTMLElement | null> & { current: HTMLElement | null };
}
const SidebarsContext = createContext<Sidebars | null>(null);

function useSidebars(part: string): Sidebars {
  const sidebars = useContext(SidebarsContext);
  if (!sidebars) throw new Error(`${part} goes inside a <SidebarProvider>.`);
  return sidebars;
}

/** What a sidebar tells its rail. */
interface Inside {
  name: string;
  side: Side;
  folds: Folds;
  resizable: boolean;
  /** In px. */
  size: number;
  min: number;
  max: number;
  folded: number;
  onDrag: (width: number | null) => void;
}
const InsideContext = createContext<Inside | null>(null);

/** Below these widths a sidebar is a drawer. The same as Tailwind's max-md and max-lg. */
const narrow = { md: "(width < 48rem)", lg: "(width < 64rem)" };

export interface UseSidebarReturn {
  /** Whether the column is open. On a phone it says nothing of the drawer. */
  open: boolean;
  /** Whether the window is so narrow that it is a drawer. `false` on a server. */
  drawer: boolean;
  /** Whether the drawer is open. */
  drawerOpen: boolean;
  /** Opens or closes what there is: the drawer in a narrow window, else the column. */
  setOpen: (open: boolean) => void;
  toggle: () => void;
}

/**
 * The state of a sidebar, for a button of your own or for what looks different beside a folded one.
 * Without a name it is the sidebar around the component, or else the one called "main".
 */
export function useSidebar(name?: string): UseSidebarReturn {
  const sidebars = useSidebars("What calls useSidebar");
  const around = useContext(InsideContext)?.name;
  const own = name ?? around ?? "main";
  const { isOpen, setOpen: setColumn, setDrawer } = sidebars;
  const open = isOpen(own);
  const drawer = useMediaQuery(narrow[sidebars.infos?.[own]?.drawerBelow ?? "md"]);
  const drawerOpen = drawer && sidebars.drawer === own;
  const setOpen = useCallback(
    (next: boolean) => (drawer ? setDrawer(next ? own : null) : setColumn(own, next)),
    [drawer, own, setDrawer, setColumn],
  );
  const now = drawer ? drawerOpen : open;
  const toggle = useCallback(() => setOpen(!now), [setOpen, now]);
  return { open, drawer, drawerOpen, setOpen, toggle };
}

/** One answer for all, or one for each name. */
type ByName = boolean | Readonly<Record<string, boolean>>;
const pick = (from: ByName | undefined, name: string) =>
  typeof from === "object" ? from[name] : from;

export interface SidebarProviderOwnProps {
  /** Whether the sidebar is open. With several, an object with one answer for each name. */
  open?: ByName | undefined;
  /** Whether it is open at first, in the same form. Default true. */
  defaultOpen?: ByName | undefined;
  /**
   * Called with the name of the sidebar that somebody opens or folds. The drawer of a phone isn't
   * told of: it is closed again after each page.
   */
  onOpenChange?: ((open: boolean, name: string) => void) | undefined;
  /** The widths in px that people gave them earlier, by name, such as from the cookie. */
  defaultWidths?: Readonly<Record<string, number>> | undefined;
  /**
   * The name of a cookie that remembers which sidebars are open, and their widths. Without it nothing is
   * stored. A server reads it with `readRemembered`.
   */
  saveAs?: string | undefined;
  /**
   * The keys that fold the sidebar called "main", or the first there is. `null` for none. Where people
   * write, they do what they do there. Default "mod+b".
   */
  hotkey?: string | null | undefined;
}
export type SidebarProviderProps = SidebarProviderOwnProps & PartProps<"div">;

const surface = "bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))]";

/** With an inset sidebar the page beside it is a sheet that lies on the sidebar's own ground. */
const sheetClasses = [
  "has-[>[data-slot=sidebar][data-variant=inset]]:bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))]",
  "md:[&>main:is([data-slot=sidebar][data-variant=inset]~:where(main),:has(~[data-slot=sidebar][data-variant=inset]))]:m-2 md:[&>main:is([data-slot=sidebar][data-variant=inset]~:where(main),:has(~[data-slot=sidebar][data-variant=inset]))]:rounded-xl md:[&>main:is([data-slot=sidebar][data-variant=inset]~:where(main),:has(~[data-slot=sidebar][data-variant=inset]))]:border md:[&>main:is([data-slot=sidebar][data-variant=inset]~:where(main),:has(~[data-slot=sidebar][data-variant=inset]))]:border-border md:[&>main:is([data-slot=sidebar][data-variant=inset]~:where(main),:has(~[data-slot=sidebar][data-variant=inset]))]:shadow-sm",
  "[&>main:is([data-slot=sidebar][data-variant=inset]~:where(main),:has(~[data-slot=sidebar][data-variant=inset]))]:bg-background",
].join(" ");

/**
 * Holds the state of the sidebars in it, and is the row they stand in beside your `main`. Put it round
 * the whole page. App Shell brings one along.
 */
export const SidebarProvider = forwardRef<HTMLElement, SidebarProviderProps>(
  function SidebarProvider(
    {
      open,
      defaultOpen = true,
      onOpenChange,
      defaultWidths,
      saveAs,
      hotkey = "mod+b",
      children,
      ...props
    },
    ref,
  ) {
    const id = useId();
    const { value: memory, setValue: remember } = useRemembered<SidebarMemory>(saveAs, {
      store: "cookie",
      defaultValue: nothing,
      parse: parseMemory,
    });
    const [infos, setInfos] = useState<Readonly<Record<string, Info>> | null>(null);
    const [drawer, setDrawer] = useState<string | null>(null);
    const opener = useRef<HTMLElement | null>(null);

    const isOpen = (name: string) =>
      infos?.[name]?.folds === "never" ||
      (pick(open, name) ?? memory.open[name] ?? pick(defaultOpen, name) ?? true);
    const setOpen = useStableCallback((name: string, next: boolean) => {
      if (isOpen(name) === next || infos?.[name]?.folds === "never") return;
      if (pick(open, name) === undefined) {
        remember((last) => ({ ...last, open: { ...last.open, [name]: next } }));
      }
      onOpenChange?.(next, name);
    });
    const setWidth = useStableCallback((name: string, width: number | null) =>
      remember((last) => {
        // eslint-disable-next-line -- it is only kept out of the rest
        const { [name]: _, ...widths } = last.widths;
        return { ...last, widths: width === null ? widths : { ...widths, [name]: width } };
      }),
    );
    const register = useCallback((name: string, info: Info) => {
      setInfos((last) => ({ ...last, [name]: info }));
      return () =>
        setInfos((last) => {
          if (last?.[name] !== info) return last;
          // eslint-disable-next-line -- it is only kept out of the rest
          const { [name]: _, ...rest } = last;
          return rest;
        });
    }, []);
    // The sidebars have told of themselves by now. If none did, there is none.
    useIsomorphicLayoutEffect(() => setInfos((last) => last ?? {}), []);

    const hotkeyFor = infos?.main ? "main" : Object.keys(infos ?? {})[0];
    const main = infos?.[hotkeyFor ?? "main"];
    const isDrawer = useMediaQuery(narrow[main?.drawerBelow ?? "md"]);
    useHotkey(
      hotkey,
      () => {
        if (hotkeyFor === undefined) return;
        if (isDrawer) setDrawer(drawer === hotkeyFor ? null : hotkeyFor);
        else setOpen(hotkeyFor, !isOpen(hotkeyFor));
      },
      {
        enabled: main !== undefined && (isDrawer || main.folds !== "never"),
        // The drawer is a dialog too, and has to close again.
        inDialogs: drawer !== null,
      },
    );

    // biome-ignore lint/correctness/useExhaustiveDependencies: isOpen reads what is listed.
    const sidebars = useMemo<Sidebars>(
      () => ({
        panelId: (name) => `${id}${name}`,
        isOpen,
        widthOf: (name) => memory.widths[name] ?? defaultWidths?.[name],
        drawer,
        infos,
        hotkey,
        hotkeyFor,
        setOpen,
        setDrawer,
        setWidth,
        register,
        opener,
      }),
      // eslint-disable-next-line -- what it depends on is chosen on purpose
      [id, open, defaultOpen, defaultWidths, memory, drawer, infos, hotkey, hotkeyFor],
    );
    const element = usePart(
      "div",
      "sidebar-provider",
      // What slides out at its edges mustn't make the page wider.
      cn("flex min-h-dvh w-full overflow-x-clip print:block", sheetClasses),
      { ...props, children },
      ref,
      { "data-sidebars": "" },
    );
    return <SidebarsContext.Provider value={sidebars}>{element}</SidebarsContext.Provider>;
  },
);

/** What stays in reach while a drawer is open: its backdrop, and what tells or opens over everything. */
const spared = "[data-slot=sidebar-backdrop],[data-base-ui-portal],[aria-live],script,style";

/** Puts the page behind an open drawer out of reach, and keeps it from scrolling. Returns the undoing. */
function holdPage(panel: HTMLElement): () => void {
  const held: Element[] = [];
  let at: Element = panel;
  while (at !== panel.ownerDocument.body) {
    const parent = at.parentNode as Element | ShadowRoot | null;
    if (!parent) break;
    for (const other of parent.children) {
      if (other === at || other.hasAttribute("inert") || other.matches(spared)) continue;
      other.setAttribute("inert", "");
      held.push(other);
    }
    at = "host" in parent ? parent.host : parent;
  }
  const { style } = panel.ownerDocument.documentElement;
  const { overflow, scrollbarGutter } = style;
  // With the room of the scrollbar kept, so that the page doesn't move.
  if (window.innerWidth > panel.ownerDocument.documentElement.clientWidth) {
    style.scrollbarGutter = "stable";
  }
  style.overflow = "hidden";
  return () => {
    for (const other of held) other.removeAttribute("inert");
    style.overflow = overflow;
    style.scrollbarGutter = scrollbarGutter;
  };
}

/** A press on a link that takes this page elsewhere, and not one that opens a tab beside it. */
function isLeaving(event: MouseEvent<HTMLElement>): boolean {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  const link = (event.target as Element).closest?.<HTMLAnchorElement>("a[href]");
  return Boolean(link && !link.hasAttribute("download") && !/^_blank$/i.test(link.target));
}

/** Calls back when the page has another path, whoever changed it. */
function onOtherPage(callback: () => void): () => void {
  const { pathname } = window.location;
  const look = () => {
    if (window.location.pathname !== pathname) callback();
  };
  // A router's own steps are told by the Navigation API alone.
  const entries = (window as { navigation?: EventTarget }).navigation;
  entries?.addEventListener("currententrychange", look);
  window.addEventListener("popstate", look);
  return () => {
    entries?.removeEventListener("currententrychange", look);
    window.removeEventListener("popstate", look);
  };
}

const EDGE = 10;

/** Lets a finger push an open drawer out. The panel follows it through a variable, without a render. */
function useSwipeAway(
  side: Side,
  enabled: boolean,
  target: RefObject<HTMLElement | null>,
  onAway: () => void,
) {
  const swipe = useRef<{ id: number; x: number; time: number; sign: number; out: number } | null>(
    null,
  );
  const letGo = (panel: HTMLElement) => {
    swipe.current = null;
    panel.removeAttribute("data-swiping");
    panel.style.removeProperty("--glowyx-sidebar-swipe");
  };
  // Escape or another page may close it under the finger, which nobody hears of any more then.
  // biome-ignore lint/correctness/useExhaustiveDependencies: letGo reads nothing that changes.
  useEffect(() => {
    if (!enabled && target.current) letGo(target.current);
  }, [enabled, target]);
  const end = (event: PointerEvent<HTMLElement>, keep: boolean) => {
    const held = swipe.current;
    if (held?.id !== event.pointerId) return;
    const panel = event.currentTarget;
    letGo(panel);
    const speed = held.out / Math.max(1, event.timeStamp - held.time);
    if (keep && held.out > EDGE && (held.out > panel.offsetWidth / 3 || speed > 0.5)) onAway();
  };
  if (!enabled) return {};
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse" || !event.isPrimary) return;
      const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
      swipe.current = {
        id: event.pointerId,
        x: event.clientX,
        time: event.timeStamp,
        sign: (side === "start") === rtl ? 1 : -1,
        out: 0,
      };
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const held = swipe.current;
      if (held?.id !== event.pointerId) return;
      const panel = event.currentTarget;
      const out = (event.clientX - held.x) * held.sign;
      if (held.out === 0) {
        if (out < EDGE) return;
        panel.setPointerCapture?.(event.pointerId);
        panel.setAttribute("data-swiping", "");
      }
      held.out = Math.max(1, out);
      panel.style.setProperty("--glowyx-sidebar-swipe", `${held.out * held.sign}px`);
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => end(event, true),
    onPointerCancel: (event: PointerEvent<HTMLElement>) => end(event, false),
  };
}

const PEEK_AFTER = 150;
const PEEK_UNTIL = 300;

/** Whether the pointer has rested at a folded sidebar. It stays while something in it is in use. */
function usePeek(
  enabled: boolean,
  aside: RefObject<HTMLElement | null>,
  panel: RefObject<HTMLElement | null>,
) {
  const [peeking, setPeeking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    // eslint-disable-next-line -- only an effect knows it
    if (!enabled) setPeeking(false);
    return () => clearTimeout(timer.current);
  }, [enabled]);
  const later = (next: boolean) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () => {
        const inUse = "[data-popup-open],:focus:is(input,textarea,select)";
        if (next || !panel.current?.querySelector(inUse)) setPeeking(next);
        // The pointer has left already and won't say so again, so look until it isn't in use.
        else later(false);
      },
      next ? PEEK_AFTER : PEEK_UNTIL,
    );
  };
  const leave = useStableCallback(() => later(false));
  // Rows take the place of the icons, also of the one under the pointer. For what has gone a browser may
  // send no pointerout, and React calls onPointerLeave only after one. The sidebar itself is still told.
  // After a pointerout React knows better: a menu of the sidebar's is drawn elsewhere in the page.
  useEffect(() => {
    const sidebar = aside.current;
    if (!enabled || !sidebar) return;
    const types = ["pointerover", "pointerout", "pointerleave"] as const;
    let isOut = true;
    const hear = ({ type }: Event) => {
      if (type === "pointerleave" && !isOut) leave();
      isOut = type !== "pointerover";
    };
    for (const type of types) sidebar.addEventListener(type, hear);
    return () => {
      for (const type of types) sidebar.removeEventListener(type, hear);
    };
  }, [enabled, aside, leave]);
  const now = enabled && peeking;
  // To React a dialog that was opened from the sidebar is a part of it. When it closes under the pointer, there
  // is nothing left that the pointer could leave, so whatever it comes to next is asked whether it belongs here.
  const inside = useRef<Event | undefined>(undefined);
  useEffect(() => {
    if (!now) return;
    let isOut = false;
    const look = (event: Event) => {
      const out = event !== inside.current;
      if (out && !isOut) leave();
      isOut = out;
    };
    document.addEventListener("pointerover", look);
    return () => document.removeEventListener("pointerover", look);
  }, [now, leave]);
  // What a pointer brings up has to go without moving it.
  useHotkey("escape", () => setPeeking(false), { enabled: now });
  return {
    peeking: now,
    over: {
      onPointerEnter: (event: PointerEvent) => {
        if (enabled && event.pointerType !== "touch") later(true);
      },
      onPointerLeave: () => {
        if (enabled) later(false);
      },
      onPointerOver: (event: PointerEvent) => {
        inside.current = event.nativeEvent;
      },
    },
  };
}

/** The size of the page's text, which a rem is. */
function useRootSize(enabled: boolean): number {
  const [size, setSize] = useState(16);
  useIsomorphicLayoutEffect(() => {
    if (enabled) {
      setSize(Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
    }
  }, [enabled]);
  return size;
}
const toPx = (width: SidebarWidth, rem: number) =>
  typeof width === "number" ? width : Number.parseFloat(width) * (width.endsWith("rem") ? rem : 1);
const toCss = (width: SidebarWidth) => (typeof width === "number" ? `${width}px` : width);

/** What a folded one is wide: a row of the Nav List and the room beside it. */
const ICONS = 52;

/*
 * How it works. One and the same panel is the column and the drawer, by CSS alone, so a phone gets its
 * page right before any script runs, and what is open, typed or scrolled in there stays when a tablet
 * is turned. That is also why it isn't a Drawer: Base UI draws one in another place, and only in the
 * browser.
 *
 * The aside is the room that the column takes in the row, --glowyx-sidebar-room, and the panel stands in
 * it with a width of its own, --glowyx-sidebar-panel, pushed over the edge by --glowyx-sidebar-shift
 * while it is away. So nothing in it wraps anew while it slides.
 */
const roomClasses: Record<Below, string> = {
  md: "max-md:contents md:relative md:z-30 md:w-(--glowyx-sidebar-room) md:shrink-0 md:self-stretch md:data-peek:z-45 md:transition-[width]",
  lg: "max-lg:contents lg:relative lg:z-30 lg:w-(--glowyx-sidebar-room) lg:shrink-0 lg:self-stretch lg:data-peek:z-45 lg:transition-[width]",
};

const columnClasses: Record<Below, string> = {
  md: "md:sticky md:top-[calc(var(--glowyx-sidebar-top)+var(--glowyx-sidebar-gap))] md:my-(--glowyx-sidebar-gap) md:ms-(--glowyx-sidebar-shift) md:h-[calc(100%-2*var(--glowyx-sidebar-gap))] md:max-h-[calc(100dvh-var(--glowyx-sidebar-top)-var(--glowyx-inset-bottom,0px)-2*var(--glowyx-sidebar-gap))] md:w-(--glowyx-sidebar-panel) md:transition-[width,margin,visibility]",
  lg: "lg:sticky lg:top-[calc(var(--glowyx-sidebar-top)+var(--glowyx-sidebar-gap))] lg:my-(--glowyx-sidebar-gap) lg:ms-(--glowyx-sidebar-shift) lg:h-[calc(100%-2*var(--glowyx-sidebar-gap))] lg:max-h-[calc(100dvh-var(--glowyx-sidebar-top)-var(--glowyx-inset-bottom,0px)-2*var(--glowyx-sidebar-gap))] lg:w-(--glowyx-sidebar-panel) lg:transition-[width,margin,visibility]",
};

const awayClasses: Record<Below, string> = { md: "md:invisible", lg: "lg:invisible" };

const drawerClasses: Record<Below, string> = {
  md: "max-md:fixed max-md:inset-y-0 max-md:z-50 max-md:w-[min(var(--glowyx-sidebar-drawer),calc(100vw-4rem))] max-md:forced-colors:border max-md:before:hidden max-md:after:hidden max-md:pt-[env(safe-area-inset-top,0px)] max-md:pb-[env(safe-area-inset-bottom,0px)] max-md:shadow-[shadow:var(--popup-shadow,0_12px_32px_oklch(0.18_0.02_265_/_0.2))]",
  lg: "max-lg:fixed max-lg:inset-y-0 max-lg:z-50 max-lg:w-[min(var(--glowyx-sidebar-drawer),calc(100vw-4rem))] max-lg:forced-colors:border max-lg:before:hidden max-lg:after:hidden max-lg:pt-[env(safe-area-inset-top,0px)] max-lg:pb-[env(safe-area-inset-bottom,0px)] max-lg:shadow-[shadow:var(--popup-shadow,0_12px_32px_oklch(0.18_0.02_265_/_0.2))]",
};
const drawerSides: Record<Below, Record<Side, string>> = {
  md: { start: "max-md:start-0 max-md:rounded-e-xl", end: "max-md:end-0 max-md:rounded-s-xl" },
  lg: { start: "max-lg:start-0 max-lg:rounded-e-xl", end: "max-lg:end-0 max-lg:rounded-s-xl" },
};
const drawerShut: Record<Below, Record<Side, string>> = {
  md: {
    start: "max-md:invisible max-md:-translate-x-full max-md:rtl:translate-x-full",
    end: "max-md:invisible max-md:translate-x-full max-md:rtl:-translate-x-full",
  },
  lg: {
    start: "max-lg:invisible max-lg:-translate-x-full max-lg:rtl:translate-x-full",
    end: "max-lg:invisible max-lg:translate-x-full max-lg:rtl:-translate-x-full",
  },
};
const drawerShown: Record<Below, string> = {
  md: "max-md:translate-x-[var(--glowyx-sidebar-swipe,0px)]",
  lg: "max-lg:translate-x-[var(--glowyx-sidebar-swipe,0px)]",
};
/** Not before it was opened once: a window that is made narrow would show a drawer sliding out. */
const drawerMoves: Record<Below, Record<"in" | "out", string>> = {
  // Without the visibility on the way in, or the panel couldn't take the focus at once.
  md: { in: "max-md:transition-[translate]", out: "max-md:transition-[translate,visibility]" },
  lg: { in: "max-lg:transition-[translate]", out: "max-lg:transition-[translate,visibility]" },
};
const backdropClasses: Record<Below, string> = { md: "md:hidden", lg: "lg:hidden" };

/** How it all moves. A duration of 0 also holds for what a wider window sets in motion. */
const pace = "duration-200 ease-out motion-reduce:duration-0 in-data-restoring:duration-0";

/** The line at the inner edge, and the light on it in dark mode. */
const edgeClasses: Record<Side, string> = {
  start:
    "before:pointer-events-none before:absolute before:inset-y-0 before:end-0 before:border-border before:border-e after:pointer-events-none after:absolute after:inset-y-0 after:end-0 after:w-px after:bg-[linear-gradient(to_bottom,transparent,var(--glow-1,transparent)_35%,transparent)] after:opacity-[calc(var(--glow-dark,0)*0.7)] forced-colors:after:hidden",
  end: "before:pointer-events-none before:absolute before:inset-y-0 before:start-0 before:border-border before:border-s after:pointer-events-none after:absolute after:inset-y-0 after:start-0 after:w-px after:bg-[linear-gradient(to_bottom,transparent,var(--glow-1,transparent)_35%,transparent)] after:opacity-[calc(var(--glow-dark,0)*0.7)] forced-colors:after:hidden",
};
const floatingClasses: Record<Below, string> = {
  md: "md:rounded-xl md:border md:border-border md:shadow-[shadow:var(--popup-shadow,0_12px_32px_oklch(0.18_0.02_265_/_0.2))]",
  lg: "lg:rounded-xl lg:border lg:border-border lg:shadow-[shadow:var(--popup-shadow,0_12px_32px_oklch(0.18_0.02_265_/_0.2))]",
};

export interface SidebarOwnProps {
  /** Tells several sidebars of one page apart. Default "main". */
  name?: string | undefined;
  /** What screen readers call it. Give two sidebars two names. Default "Sidebar". */
  label?: string | undefined;
  /** The side of the page it stands at. Default "start". */
  side?: Side | undefined;
  /**
   * "flush" goes from edge to edge with a line beside the page, "floating" is a rounded panel, and
   * "inset" lets the page lie on it as a sheet. Default "flush".
   */
  variant?: "flush" | "floating" | "inset" | undefined;
  /**
   * What is left of it when it is closed: nothing with "away", a strip of icons with "icons". "never"
   * keeps it open. Default "away".
   */
  folds?: Folds | undefined;
  /** Its width, and that of the drawer. Default "16rem". */
  width?: SidebarWidth | undefined;
  /** Whether people can drag its edge. It then needs a `SidebarRail`. Default false. */
  resizable?: boolean | undefined;
  /** The least width by dragging. Below half of it, it folds. Default "12rem". */
  minWidth?: SidebarWidth | undefined;
  /** The greatest width by dragging. Default "24rem". */
  maxWidth?: SidebarWidth | undefined;
  /** Whether it opens over the page while the pointer rests at a closed one. Default false. */
  peek?: boolean | undefined;
  /** Below which width of the window it is a drawer: "md" is 48rem, "lg" 64rem. Default "md". */
  drawerBelow?: Below | undefined;
  /** Leaves the drawer open when somebody follows a link in it. Default false. */
  keepOpenOnLink?: boolean | undefined;
  /** The name of the button that closes the drawer. Default "Close". */
  closeLabel?: string | undefined;
}
export type SidebarProps = SidebarOwnProps & PartProps<"aside">;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnOfNoRail(panel: HTMLElement | null) {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  if (!panel?.querySelector("[data-slot=sidebar-rail]")) {
    console.warn("Sidebar: a `resizable` one needs a <SidebarRail /> in it, which people drag.");
  }
}

/**
 * A column at the side of the page. It folds, and in a narrow window it is a drawer that a
 * `SidebarTrigger` opens. Put a `SidebarHeader`, a `SidebarContent` with a Nav List and a
 * `SidebarFooter` in it.
 */
export const Sidebar = forwardRef<HTMLElement, SidebarProps>(function Sidebar(
  {
    name = "main",
    label = "Sidebar",
    side = "start",
    variant = "flush",
    folds = "away",
    width = "16rem",
    resizable = false,
    minWidth = "12rem",
    maxWidth = "24rem",
    peek = false,
    drawerBelow = "md",
    keepOpenOnLink = false,
    closeLabel = "Close",
    children,
    ...props
  },
  ref,
) {
  const sidebars = useSidebars("A Sidebar");
  const { register, setDrawer, opener } = sidebars;
  const panelId = sidebars.panelId(name);
  const aside = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement | null>(null);
  useIsomorphicLayoutEffect(
    () => register(name, { side, folds, drawerBelow }),
    [register, name, side, folds, drawerBelow],
  );

  const open = folds === "never" || sidebars.isOpen(name);
  const drawer = useMediaQuery(narrow[drawerBelow]);
  const drawerOpen = drawer && sidebars.drawer === name;
  const { peeking, over } = usePeek(peek && !open && !drawer, aside, panel);
  const icons = !open && !drawer && folds === "icons";

  // The drawer
  const close = useStableCallback(() => setDrawer(null));
  const [moved, setMoved] = useState(false);
  if (drawerOpen && !moved) setMoved(true);
  if (!drawer && moved) setMoved(false);
  useEffect(() => {
    // A window that has become wide again. The next narrow one starts with a closed drawer.
    if (!drawer && sidebars.drawer === name) setDrawer(null);
  }, [drawer, sidebars.drawer, name, setDrawer]);
  // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
  useEffect(() => {
    const element = panel.current;
    if (!drawerOpen || !element) return;
    const active = element.ownerDocument.activeElement as HTMLElement | null;
    // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
    if (!opener.current && !element.contains(active)) opener.current = active;
    const release = holdPage(element);
    if (!element.contains(active)) element.focus({ preventScroll: true });
    return release;
  }, [drawerOpen, opener]);
  useEffect(() => {
    if (drawerOpen && !keepOpenOnLink) return onOtherPage(close);
  }, [drawerOpen, keepOpenOnLink, close]);

  // Where the focus goes when what it was in is gone.
  const shown = drawer ? drawerOpen : open || folds === "icons";
  const before = useRef({ shown, drawer });
  // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
  useEffect(() => {
    const last = before.current;
    before.current = { shown, drawer };
    // What folded the column hasn't opened the drawer that is there after the window changed.
    // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
    if ((shown && !drawer) || last.drawer !== drawer) opener.current = null;
    if (shown || !last.shown || last.drawer !== drawer) return;
    const root = panel.current?.getRootNode() as Document | ShadowRoot;
    const active = root.activeElement;
    const lost = !active || active === panel.current?.ownerDocument.body;
    const to =
      opener.current ??
      root.querySelector<HTMLElement>(
        `[data-slot=sidebar-trigger][aria-controls="${CSS.escape(panelId)}"]`,
      );
    opener.current = null;
    if (lost || panel.current?.contains(active)) to?.focus({ preventScroll: true });
  }, [shown, drawer, opener, panelId]);

  const swipe = useSwipeAway(side, drawerOpen, panel, close);

  // The width
  const rem = useRootSize(resizable);
  const min = toPx(minWidth, rem);
  const max = toPx(maxWidth, rem);
  const [dragged, setDragged] = useState<number | null>(null);
  const saved = resizable ? sidebars.widthOf(name) : undefined;
  const size =
    dragged ?? (saved === undefined ? toPx(width, rem) : Math.min(max, Math.max(min, saved)));
  const full = dragged === null && saved === undefined ? toCss(width) : `${size}px`;
  const inside = useMemo<Inside>(
    () => ({
      name,
      side,
      folds,
      resizable,
      size,
      min,
      max,
      folded: folds === "icons" ? ICONS : 0,
      onDrag: setDragged,
    }),
    [name, side, folds, resizable, size, min, max],
  );
  useEffect(() => {
    if (resizable) warnOfNoRail(panel.current);
  }, [resizable]);

  const gap = "var(--glowyx-sidebar-gap)";
  // Outside of its icons a floating one has a line around it.
  const strip = `calc(var(--glowyx-sidebar-icons) + ${variant === "floating" ? "2px" : "0px"})`;
  const room = open ? full : folds === "icons" ? `calc(${strip} + 2 * ${gap})` : "0px";
  const wide = open || peeking || folds === "away";
  let shift = gap;
  if (folds === "away" && !open && !peeking) {
    shift = side === "start" ? `calc(2 * ${gap} - ${full})` : "0px";
  } else if (peeking && side === "end") shift = `calc(${gap} + ${room} - ${full})`;
  const vars = {
    "--glowyx-sidebar-room": room,
    "--glowyx-sidebar-panel": wide ? `calc(${full} - 2 * ${gap})` : strip,
    "--glowyx-sidebar-shift": shift,
    "--glowyx-sidebar-drawer": toCss(width),
  } as CSSProperties;

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing) return;
    const target = event.target as Element;
    // What is open over the drawer closes first: it is elsewhere in the page, or says so here.
    if (!drawerOpen || !panel.current?.contains(target)) return;
    if (target.matches("[aria-haspopup][aria-expanded=true]")) return;
    event.preventDefault();
    event.stopPropagation();
    close();
  };

  return usePart(
    "aside",
    "sidebar",
    cn(
      "group/sidebar print:hidden",
      "[--glowyx-sidebar-icons:3.25rem] has-[[data-slot=nav-list][data-size=sm]]:[--glowyx-sidebar-icons:3rem] has-[[data-slot=nav-list][data-size=lg]]:[--glowyx-sidebar-icons:3.5rem] pointer-coarse:[--glowyx-sidebar-icons:3.75rem]",
      "[--glowyx-sidebar-top:var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))]",
      variant === "floating" ? "[--glowyx-sidebar-gap:0.5rem]" : "[--glowyx-sidebar-gap:0px]",
      roomClasses[drawerBelow],
      pace,
      dragged !== null && "duration-0",
    ),
    {
      ...props,
      style: { ...vars, ...props.style },
      children: (
        <InsideContext.Provider value={inside}>
          <NavCollapsedContext.Provider value={icons && !peeking}>
            {peek && !open && folds === "away" && (
              // What the pointer finds at the edge of the page.
              <div
                aria-hidden="true"
                data-slot="sidebar-edge"
                className={cn(
                  "absolute inset-y-0 w-2",
                  side === "start" ? "start-0" : "end-0",
                  drawerBelow === "md" ? "max-md:hidden" : "max-lg:hidden",
                )}
              />
            )}
            {/* biome-ignore lint/a11y/noStaticElementInteractions: a shortcut for a pointer. Escape and a button do the same. */}
            {/* biome-ignore lint/a11y/useKeyWithClickEvents: as above. */}
            <div
              data-slot="sidebar-backdrop"
              onClick={close}
              className={cn(
                "fixed inset-0 z-50 bg-[var(--overlay,oklch(0.18_0.02_265_/_0.22))] transition-opacity",
                pace,
                !drawerOpen && "pointer-events-none opacity-0",
                backdropClasses[drawerBelow],
              )}
            />
            {/* biome-ignore lint/a11y/noStaticElementInteractions: it hears of what is pressed in it. */}
            <div
              ref={panel}
              id={panelId}
              data-slot="sidebar-panel"
              data-drawer-open={drawerOpen ? "" : undefined}
              {...(drawerOpen
                ? { role: "dialog", "aria-modal": true, "aria-label": label, tabIndex: -1 }
                : undefined)}
              onKeyDown={onKeyDown}
              onClick={(event) => {
                if (drawerOpen && !keepOpenOnLink && isLeaving(event)) close();
              }}
              {...swipe}
              className={cn(
                "flex flex-col text-foreground outline-none transition-none",
                variant === "floating" ? "bg-card" : surface,
                columnClasses[drawerBelow],
                variant === "flush" && edgeClasses[side],
                variant === "floating" && floatingClasses[drawerBelow],
                !shownAsColumn(open, folds, peeking) && awayClasses[drawerBelow],
                peeking && popupClasses.shadow,
                drawerClasses[drawerBelow],
                drawerSides[drawerBelow][side],
                drawerOpen ? drawerShown[drawerBelow] : drawerShut[drawerBelow][side],
                moved && drawerMoves[drawerBelow][drawerOpen ? "in" : "out"],
                pace,
                "[touch-action:pan-y_pinch-zoom] data-swiping:duration-0",
                dragged !== null && "duration-0",
              )}
            >
              {children}
              {drawer && (
                <IconButton
                  label={closeLabel}
                  variant="secondary"
                  tooltip={false}
                  data-slot="sidebar-close"
                  onClick={close}
                  className={cn(
                    "absolute top-[calc(env(safe-area-inset-top,0px)+0.5rem)]",
                    side === "start" ? "start-full ms-2" : "end-full me-2",
                  )}
                >
                  <XIcon aria-hidden="true" />
                </IconButton>
              )}
            </div>
          </NavCollapsedContext.Provider>
        </InsideContext.Provider>
      ),
    },
    useMergedRefs<HTMLElement>(aside, ref),
    {
      // The drawer says itself what it is, and a landmark with nothing to be found in it leads nowhere.
      ...(!drawer && shownAsColumn(open, folds, peeking)
        ? { "aria-label": label }
        : { role: "presentation" }),
      ...over,
      "data-name": name,
      "data-side": side,
      "data-variant": variant,
      "data-folds": folds,
      "data-drawer-below": drawerBelow,
      "data-open": open ? "" : undefined,
      "data-closed": open ? undefined : "",
      "data-folded": icons && !peeking ? "" : undefined,
      "data-peek": peeking ? "" : undefined,
    },
  );
});

const shownAsColumn = (open: boolean, folds: Folds, peeking: boolean) =>
  open || peeking || folds !== "away";

export type SidebarHeaderProps = PartProps<"div">;

/** Stays above the part that scrolls: a name, a switch between workspaces, a search. */
export const SidebarHeader = forwardRef<HTMLElement, SidebarHeaderProps>(
  function SidebarHeader(props, ref) {
    return usePart(
      "div",
      "sidebar-header",
      "flex min-w-0 shrink-0 flex-col gap-2 overflow-x-clip p-2 group-data-folded/sidebar:items-start",
      props,
      ref,
    );
  },
);

export type SidebarContentProps = PartProps<"div">;

/** The part that scrolls, for a Nav List. */
export const SidebarContent = forwardRef<HTMLElement, SidebarContentProps>(
  function SidebarContent(props, ref) {
    return usePart(
      "div",
      "sidebar-content",
      cn(
        "flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-y-auto overflow-x-hidden overscroll-contain p-2 [touch-action:pan-y_pinch-zoom]",
        // While the column opens, the rows are as wide already as they are going to be.
        "group-data-[drawer-below=md]/sidebar:md:*:data-[slot=nav-list]:min-w-[calc(var(--glowyx-sidebar-panel)-1rem-2px)] group-data-[drawer-below=lg]/sidebar:lg:*:data-[slot=nav-list]:min-w-[calc(var(--glowyx-sidebar-panel)-1rem-2px)]",
        // A scrollbar would push the icons aside.
        "group-data-folded/sidebar:items-start group-data-folded/sidebar:[scrollbar-width:none]",
      ),
      props,
      ref,
    );
  },
);

export type SidebarFooterProps = PartProps<"div">;

/** Stays below the part that scrolls, such as for the person's account. */
export const SidebarFooter = forwardRef<HTMLElement, SidebarFooterProps>(
  function SidebarFooter(props, ref) {
    return usePart(
      "div",
      "sidebar-footer",
      "mt-auto flex min-w-0 shrink-0 flex-col gap-2 overflow-x-clip p-2 group-data-folded/sidebar:items-start",
      props,
      ref,
    );
  },
);

export interface SidebarTriggerOwnProps {
  /** The name of the sidebar it opens and folds. Default "main", or the sidebar it stands in. */
  sidebar?: string | undefined;
  /** What it does, for screen readers and its tooltip. Default "Toggle sidebar". */
  label?: string | undefined;
}
export type SidebarTriggerProps = SidebarTriggerOwnProps &
  Omit<IconButtonProps, keyof SidebarTriggerOwnProps>;

/*
 * What the button goes by on a server's page, where it can't know the sidebars yet. A browser that has
 * once asked the provider with `:has()` asks again at every change in it, for as long as the page is
 * open. So this first looks for the sidebar beside what the button stands in, and asks only without one.
 */
const withoutSidebar =
  "[[data-sidebars]:not(:has([data-slot=sidebar]))_&:where(:not(:is([data-folds],[data-folds]~*,:where([data-sidebars]>*):has(~*>[data-folds]))_:where(&)),[data-sidebars]_[data-sidebars]_:where(&))]:hidden";
const besideFixedMain =
  "md:[[data-sidebars]:has([data-name=main][data-folds=never][data-drawer-below=md])_&:where(:not(:is([data-name=main]:is([data-folds=away],[data-folds=icons]),[data-name=main]:is([data-folds=away],[data-folds=icons])~*,:where([data-sidebars]>*):has(~*>[data-name=main]:is([data-folds=away],[data-folds=icons])))_:where(&)),[data-sidebars]_[data-sidebars]_:where(&))]:hidden lg:[[data-sidebars]:has([data-name=main][data-folds=never])_&:where(:not(:is([data-name=main]:is([data-folds=away],[data-folds=icons]),[data-name=main]:is([data-folds=away],[data-folds=icons])~*,:where([data-sidebars]>*):has(~*>[data-name=main]:is([data-folds=away],[data-folds=icons])))_:where(&)),[data-sidebars]_[data-sidebars]_:where(&))]:hidden";

/**
 * A button that opens and folds a sidebar, and opens it as a drawer in a narrow window. It isn't there
 * when there is no such sidebar, nor beside one that never folds. Its icon is replaced by its children.
 */
export const SidebarTrigger = forwardRef<HTMLElement, SidebarTriggerProps>(function SidebarTrigger(
  { sidebar, label = "Toggle sidebar", onClick, className, children, ...props },
  ref,
) {
  const sidebars = useSidebars("A SidebarTrigger");
  const around = useContext(InsideContext)?.name;
  const name = sidebar ?? around ?? "main";
  const { open, drawer, drawerOpen, toggle } = useSidebar(name);
  const button = useRef<HTMLElement | null>(null);
  const both = useMergedRefs(button, ref);
  const info = sidebars.infos?.[name];
  if (sidebars.infos && !info) return null;
  const Icon = info?.side === "end" ? PanelRightIcon : PanelLeftIcon;
  return (
    <IconButton
      ref={both}
      label={label}
      shortcut={
        sidebars.hotkey !== null && sidebars.hotkeyFor === name ? sidebars.hotkey : undefined
      }
      aria-expanded={drawer ? drawerOpen : open}
      aria-controls={sidebars.panelId(name)}
      data-slot="sidebar-trigger"
      // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        // Safari gives a button that is pressed no focus, so nothing else says which it was.
        // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
        if (!around) sidebars.opener.current = button.current;
        toggle();
      }}
      className={cn(
        "shrink-0",
        !info && withoutSidebar,
        info?.folds === "never" && (info.drawerBelow === "md" ? "md:hidden" : "lg:hidden"),
        !info && name === "main" && besideFixedMain,
        className as string,
      )}
      {...props}
    >
      {children ?? (
        <Icon aria-hidden="true" data-slot="sidebar-trigger-icon" className="rtl:-scale-x-100" />
      )}
    </IconButton>
  );
});

export interface SidebarRailOwnProps {
  /** What dragging it does, for screen readers, where the sidebar is `resizable`. Default "Resize sidebar". */
  label?: string | undefined;
}
export type SidebarRailProps = SidebarRailOwnProps & Omit<PartProps<"div">, "children">;

const railClasses = [
  "visible absolute inset-y-0 z-10 w-[9px] cursor-(--glowyx-cursor-action,pointer) pointer-coarse:w-[25px]",
  "group-data-[drawer-below=md]/sidebar:max-md:hidden group-data-[drawer-below=lg]/sidebar:max-lg:hidden",
  "before:absolute before:inset-y-0 before:inset-x-0 before:mx-auto before:w-[3px] before:rounded-full before:transition-colors before:duration-150 motion-reduce:before:transition-none",
  "focus-visible:outline-hidden hover:before:bg-primary/60 focus-visible:before:w-1 focus-visible:before:bg-ring focus-visible:before:shadow-[0_0_10px_color-mix(in_oklch,var(--ring)_60%,transparent)] data-dragging:before:bg-primary data-dragging:before:shadow-[0_0_10px_color-mix(in_oklch,var(--primary)_60%,transparent)]",
  "forced-colors:hover:before:bg-[Highlight] forced-colors:focus-visible:before:bg-[Highlight] forced-colors:data-dragging:before:bg-[Highlight]",
].join(" ");
const railSides: Record<Side, string> = {
  start: "-end-1 pointer-coarse:-end-3",
  end: "-start-1 pointer-coarse:-start-3",
};

/**
 * The inner edge of the Sidebar it stands in. A click folds and opens it. In a `resizable` one it is
 * dragged, or moved with the arrow keys, and a double click gives the first width back.
 */
export const SidebarRail = forwardRef<HTMLElement, SidebarRailProps>(function SidebarRail(
  { label = "Resize sidebar", ...props },
  ref,
) {
  const inside = useContext(InsideContext);
  if (!inside) throw new Error("A SidebarRail goes inside a <Sidebar>.");
  const { name, side, folds, resizable, size, min, max, folded, onDrag } = inside;
  const { isOpen, setOpen, setWidth, panelId } = useSidebars("A SidebarRail");
  const open = folds === "never" || isOpen(name);
  const toggle = () => setOpen(name, !isOpen(name));
  const isFold = (next: number) => folds !== "never" && next <= folded;

  const { handleProps, dragging } = useResizeHandle({
    size: open ? size : folded,
    min,
    max,
    side,
    collapsible: folds !== "never",
    collapsedSize: folded,
    controls: panelId(name),
    disabled: !resizable,
    onResize: (next) => {
      setOpen(name, !isFold(next));
      if (!isFold(next)) onDrag(next);
    },
    onResizeEnd: (next) => {
      if (!isFold(next)) setWidth(name, Math.round(next));
    },
    onReset: () => {
      setWidth(name, null);
      setOpen(name, true);
    },
    ...(folds === "never" ? {} : { onPress: toggle }),
  });
  // A key moves it in one step, and there is no drag to end.
  useIsomorphicLayoutEffect(() => {
    if (!dragging) onDrag(null);
  });

  const own = resizable
    ? { ...handleProps, "aria-label": label }
    : { "aria-hidden": true, onClick: toggle };
  const rail = usePart("div", "sidebar-rail", cn(railClasses, railSides[side]), props, ref, own);
  return folds === "never" && !resizable ? null : rail;
});
