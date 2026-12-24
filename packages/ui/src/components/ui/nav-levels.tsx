"use client";

import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import {
  createContext,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  version,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import {
  type CurrentLinks,
  useCurrentLink,
  useCurrentLinks,
} from "../../hooks/use-current-link.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { isCurrentPath, navItemClasses } from "../../lib/nav-item-classes.js";
import { observeSize } from "../../lib/observe-size.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { ScrollFade } from "./scroll-fade.js";

/** What `onValueChange` hears beside the way. */
export interface NavLevelsChangeDetails {
  reason: "trigger-press" | "back-press" | "escape-key";
  event: Event;
}

export interface NavLevelsOwnProps {
  /** The name of the landmark, such as "Shop". Screen readers list it beside the page's others. */
  label: string;
  /** The way to the open level: the values of the panels one after the other. `[]` is the first level. */
  value?: readonly string[] | undefined;
  /** The way to the level that is open at first. Default `[]`. */
  defaultValue?: readonly string[] | undefined;
  /** Called with the new way when somebody goes down a level or back. */
  onValueChange?: ((value: string[], details: NavLevelsChangeDetails) => void) | undefined;
  /** The address of the page people are on. Each link finds out from it whether it is the current one. */
  path?: string | null | undefined;
  /** The smallest height of a row: sm 32px, md 36px, lg 40px, and 44px under a finger. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** `divided` draws a hairline between the rows. Default `"plain"`. */
  variant?: "plain" | "divided" | undefined;
  /**
   * `fill` takes the height of the element around it, `auto` is as high as the open level and grows or
   * shrinks with it. Either scrolls when it has less room. Default `"fill"`.
   */
  height?: "fill" | "auto" | undefined;
  /** What a back button says, from the name of the level above. Default: "Back to Shop". */
  backLabel?: ((title: string) => string) | undefined;
}
export type NavLevelsProps = NavLevelsOwnProps & Omit<PartProps<"nav">, "defaultValue">;

interface Levels {
  id: string;
  /** The name of the landmark, which the first level has too unless it has a title. */
  label: string;
  size: "sm" | "md" | "lg";
  variant: "plain" | "divided";
  /** The way to the level that is in sight. */
  shown: readonly string[];
  /** Whether the levels move there, or are there at once. */
  slides: boolean;
  links: CurrentLinks;
  /** The names of the levels by their value. The first level is "". */
  titles: ReadonlyMap<string, string>;
  setTitle: (level: string, title: string | null) => void;
  addPanel: (level: string) => () => void;
  backLabel: (title: string) => string;
  down: (level: string, event: MouseEvent) => void;
  back: (event: MouseEvent | KeyboardEvent, reason: "back-press" | "escape-key") => void;
}
const LevelsContext = createContext<Levels | null>(null);

function useLevels(): Levels {
  const levels = useContext(LevelsContext);
  if (!levels) throw new Error("The parts of NavLevels go inside a <NavLevels>.");
  return levels;
}

/** The panel a part is in. */
interface Panel {
  /** Its value, "" for the first level. */
  level: string;
  titleId: string;
}
const PanelContext = createContext<Panel>({ level: "", titleId: "" });
const InListContext = createContext(false);

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnOfMissing(level: string) {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  console.warn(
    `NavLevels: there is no <NavLevelsPanel value="${level}">, so its NavLevelsTrigger does nothing.`,
  );
}

const sameWay = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((level, at) => level === b[at]);

/** An address can hold what an id can't: a space would end it in `aria-controls`. */
const panelId = (id: string, level: string) => `${id}-${encodeURIComponent(level)}`;

const defaultBackLabel = (title: string) => (title ? `Back to ${title}` : "Back");

const partsIn = (element: Element, part: string) => [
  ...element.querySelectorAll<HTMLElement>(`[data-slot=nav-levels-${part}]`),
];

const SLIDE = { duration: 200, easing: "cubic-bezier(0.2, 0, 0, 1)" };

/**
 * A navigation of several levels, of which one is in sight. Put a `NavLevelsPanel` in it for each
 * level. All of them stay in the page, so that a search engine finds every link and each level keeps
 * how far it was scrolled.
 */
export const NavLevels = forwardRef<HTMLElement, NavLevelsProps>(function NavLevels(
  {
    label,
    value,
    defaultValue = [],
    onValueChange,
    path,
    size = "md",
    variant = "plain",
    height = "fill",
    backLabel = defaultBackLabel,
    children,
    ...props
  },
  forwardedRef,
) {
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs<HTMLElement>(root, forwardedRef);
  const links = useCurrentLinks(path, children);
  const still = useReducedMotion();

  const [way, setWay] = useControllableState<readonly string[], [NavLevelsChangeDetails]>({
    value,
    defaultValue,
    onValueChange: (next, details) => onValueChange?.([...next], details),
  });

  // Which levels there are. A server doesn't know yet, and believes the value.
  const known = useRef(new Set<string>());
  const [levels, setLevels] = useState<ReadonlySet<string> | null>(null);
  const addPanel = useCallback((level: string) => {
    known.current.add(level);
    setLevels(new Set(known.current));
    return () => {
      known.current.delete(level);
      setLevels(new Set(known.current));
    };
  }, []);
  const gone = levels ? way.findIndex((level) => !levels.has(level)) : -1;
  const next = gone < 0 ? way : way.slice(0, gone);
  // The same array for the same way: an owner may write it anew in each render.
  const [last, setLast] = useState({ way: next, slides: false });
  let { way: shown, slides } = last;
  if (!sameWay(shown, next)) {
    const depth = Math.min(shown.length, next.length);
    // To a level that is neither above nor below there is no way to slide.
    slides = sameWay(shown.slice(0, depth), next.slice(0, depth));
    shown = next;
    setLast({ way: shown, slides });
  }
  // What changes while the page starts, such as a level that is found to be missing, isn't a move.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  slides &&= settled;

  const [titles, setTitles] = useState<ReadonlyMap<string, string>>(() => new Map());
  const setTitle = useCallback((level: string, title: string | null) => {
    setTitles((now) => {
      if ((now.get(level) ?? null) === title) return now;
      const changed = new Map(now);
      if (title === null) changed.delete(level);
      else changed.set(level, title);
      return changed;
    });
  }, []);

  /** The way somebody asked for. Then the focus goes along, wherever it is. */
  const asked = useRef<readonly string[] | null>(null);
  const go = (to: readonly string[], details: NavLevelsChangeDetails) => {
    asked.current = to;
    setWay(to, details);
  };
  const down = useStableCallback((level: string, event: MouseEvent) => {
    if (!known.current.has(level)) warnOfMissing(level);
    else go([...shown, level], { reason: "trigger-press", event: event.nativeEvent });
  });
  const back = useStableCallback<[MouseEvent | KeyboardEvent, "back-press" | "escape-key"], void>(
    (event, reason) => {
      if (shown.length > 0) go(shown.slice(0, -1), { reason, event: event.nativeEvent });
    },
  );

  // How high it is, for the way from there: when a level comes, the one before has let go already.
  const lastHeight = useRef(0);
  useEffect(() => {
    if (height !== "auto" || !root.current) return;
    return observeSize(root.current, (box) => {
      lastHeight.current = box.height;
    });
  }, [height]);

  const before = useRef(shown);
  useIsomorphicLayoutEffect(() => {
    const [box, from] = [root.current, before.current];
    before.current = shown;
    if (!box || from === shown) return;
    const wasAsked = asked.current !== null && sameWay(asked.current, shown);
    asked.current = null;
    const panel = partsIn(box, "panel").find((each) => each.dataset.open !== undefined);
    if (!panel) return;

    if (height === "auto" && slides && !still && lastHeight.current > 0) {
      for (const animation of box.getAnimations?.() ?? []) animation.cancel();
      const to = box.offsetHeight;
      if (Math.abs(to - lastHeight.current) >= 1) {
        box.animate?.([{ height: `${lastHeight.current}px` }, { height: `${to}px` }], SLIDE);
      }
    }

    // It is taken along from a level that goes. After a press it may be nowhere: Safari gives a
    // button none. An owner may also have answered late, and somebody is busy elsewhere by now.
    const active = (box.getRootNode() as Document | ShadowRoot).activeElement;
    const isNowhere = !active || active === box.ownerDocument.body;
    if (isNowhere ? !wasAsked : !box.contains(active) || panel.contains(active)) return;
    const cameFrom = from[shown.length];
    const target =
      (from.length > shown.length &&
        partsIn(panel, "trigger").find((each) => each.dataset.value === cameFrom)) ||
      partsIn(panel, "back")[0] ||
      tabbableIn(panel)[0] ||
      panel;
    // The browser would scroll everything around it sideways to where the panel still is.
    target.focus({ preventScroll: true });
    let current = true;
    const moving = panel.getAnimations?.() ?? [];
    Promise.allSettled(moving.map(({ finished }) => finished)).then(() => {
      if (current && target.matches(":focus")) {
        target.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      }
    });
    return () => {
      current = false;
    };
  }, [shown, slides, height, still]);

  const context = useMemo<Levels>(
    () => ({
      id,
      label,
      size,
      variant,
      shown,
      slides,
      links,
      titles,
      setTitle,
      addPanel,
      backLabel,
      down,
      back,
    }),
    [
      id,
      label,
      size,
      variant,
      shown,
      slides,
      links,
      titles,
      setTitle,
      addPanel,
      backLabel,
      down,
      back,
    ],
  );

  return usePart(
    "nav",
    "nav-levels",
    cn(
      // Clip and not hidden: what waits at the side can't be scrolled to.
      "relative flex min-h-0 w-full min-w-0 flex-col overflow-clip",
      height === "fill" && "h-full",
    ),
    {
      ...props,
      onKeyDown: (event) => {
        props.onKeyDown?.(event);
        if (event.key !== "Escape" || event.defaultPrevented || shown.length === 0) return;
        // An input method takes back what it suggests by it, in a search for instance.
        if (event.nativeEvent.isComposing) return;
        // In a popup it closes that.
        if (event.currentTarget.closest("dialog,[role=dialog],[role=alertdialog],[popover]"))
          return;
        event.preventDefault();
        back(event, "escape-key");
      },
      children: <LevelsContext.Provider value={context}>{children}</LevelsContext.Provider>,
    },
    ref,
    {
      "aria-label": label,
      "data-variant": variant,
      "data-size": size,
      "data-height": height,
    },
  );
});

/** React 18 writes the attribute only for a text, React 19 only for a boolean. */
const isInert = Number.parseInt(version, 10) < 19 ? "" : true;

/*
 * Where a level is: in sight, above it, or not on the way there. One that comes can be seen at once,
 * for the focus; one that leaves until it is out.
 */
const places = {
  open: "relative min-h-0 flex-auto",
  above:
    "invisible absolute inset-x-0 top-0 max-h-full -translate-x-full opacity-40 rtl:translate-x-full",
  below: "invisible absolute inset-x-0 top-0 max-h-full translate-x-full rtl:-translate-x-full",
};
const leaves =
  "[transition-property:translate,opacity,visibility] [transition-delay:0s,0s,200ms] [transition-duration:200ms,200ms,0s]";

export interface NavLevelsPanelOwnProps {
  /**
   * Its name in the `value` of NavLevels, and the `value` of the trigger that opens it. The first level
   * has none. Best the address that its pages share, such as "/shop/lamps": its trigger is then marked
   * when `path` is under it.
   */
  value?: string | undefined;
}
export type NavLevelsPanelProps = NavLevelsPanelOwnProps & PartProps<"div">;

/** One level: a `NavLevelsBack` and a `NavLevelsTitle`, then a `NavLevelsList` or anything else. */
export const NavLevelsPanel = forwardRef<HTMLElement, NavLevelsPanelProps>(function NavLevelsPanel(
  { value = "", children, ...props },
  ref,
) {
  const { id, shown, slides, addPanel } = useLevels();
  useIsomorphicLayoutEffect(() => (value === "" ? undefined : addPanel(value)), [value, addPanel]);
  const at = value === "" ? -1 : shown.indexOf(value);
  const isOpen = at === shown.length - 1 && (at >= 0 || value === "");
  const place = isOpen ? "open" : at >= 0 || value === "" ? "above" : "below";
  const panel = useMemo<Panel>(
    () => ({ level: value, titleId: `${panelId(id, value)}-title` }),
    [id, value],
  );
  return usePart(
    "div",
    "nav-levels-panel",
    cn(
      "flex w-full min-w-0 flex-col overflow-y-auto overscroll-contain focus-visible:outline-hidden forced-colors:focus-visible:-outline-offset-2",
      places[place],
      slides &&
        cn(
          "ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
          isOpen ? "transition-[translate,opacity] duration-200" : leaves,
        ),
    ),
    {
      ...props,
      children: <PanelContext.Provider value={panel}>{children}</PanelContext.Provider>,
    },
    ref,
    {
      id: panelId(id, value),
      tabIndex: -1,
      "data-open": isOpen ? "" : undefined,
      "data-closed": isOpen ? undefined : "",
      inert: isOpen ? undefined : isInert,
    },
  );
});

const paddings = { sm: "px-2.5", md: "px-3", lg: "px-3.5" };

export type NavLevelsBackProps = PartProps<"button">;

/** Goes back to the level above. Without children it says where that is: "Back to Shop". */
export const NavLevelsBack = forwardRef<HTMLElement, NavLevelsBackProps>(function NavLevelsBack(
  { children, ...props },
  ref,
) {
  const { label, size, shown, titles, backLabel, back } = useLevels();
  const { level, titleId } = useContext(PanelContext);
  const at = shown.indexOf(level);
  // Kept while the level leaves: it isn't on the way any more, and the words must not change yet.
  const [above, setAbove] = useState("");
  const now = at > 0 ? (shown[at - 1] ?? "") : at === 0 ? "" : above;
  if (now !== above) setAbove(now);
  const title = titles.get(now) ?? (now === "" ? label : "");
  return usePart(
    "button",
    "nav-levels-back",
    cn(
      "relative box-border flex min-h-8 w-full shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center gap-1.5 rounded-sm text-start text-muted-foreground text-xs/5 wrap-anywhere pointer-coarse:min-h-11",
      "transition-[color,background-color] duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-inset focus-visible:ring-ring forced-colors:focus-visible:-outline-offset-2 motion-reduce:transition-none",
      paddings[size],
    ),
    {
      ...props,
      children: (
        <>
          <ChevronLeftIcon
            aria-hidden="true"
            data-slot="nav-levels-back-icon"
            className="-ms-1 size-4 shrink-0 rtl:rotate-180"
          />
          <span data-slot="nav-levels-back-text" className="min-w-0">
            {children ?? backLabel(title)}
          </span>
        </>
      ),
    },
    ref,
    {
      type: "button",
      // It gets the focus when the level opens, and this says which one that is.
      "aria-describedby": titles.has(level) ? titleId : undefined,
      onClick: (event: MouseEvent) => back(event, "back-press"),
    },
  );
});

export interface NavLevelsTitleOwnProps {
  /** The address of the level's own page, if it has one. The title is then a link. */
  href?: string | undefined;
}
export type NavLevelsTitleProps = NavLevelsTitleOwnProps & PartProps<"a">;

/** The name of a level. It names its list, and the back buttons of the levels below. */
export const NavLevelsTitle = forwardRef<HTMLElement, NavLevelsTitleProps>(function NavLevelsTitle(
  { children, ...props },
  forwardedRef,
) {
  const { size, links, setTitle } = useLevels();
  const { level, titleId } = useContext(PanelContext);
  const own = useRef<HTMLElement>(null);
  const ref = useMergedRefs<HTMLElement>(own, forwardedRef);
  const isLink = props.href !== undefined;
  const { isCurrent } = useCurrentLink(links, { href: props.href, match: "exact" });
  useIsomorphicLayoutEffect(() => {
    setTitle(level, own.current?.textContent?.trim() || null);
  });
  useIsomorphicLayoutEffect(() => () => setTitle(level, null), [level, setTitle]);
  return usePart(
    isLink ? "a" : ("p" as "a"),
    "nav-levels-title",
    cn(
      "box-border w-full shrink-0 rounded-sm py-1.5 font-medium text-foreground no-underline wrap-anywhere",
      size === "sm" ? "text-[0.8125rem]/5" : size === "md" ? "text-sm/5" : "text-base/6",
      paddings[size],
      isLink &&
        "underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-inset focus-visible:ring-ring forced-colors:focus-visible:-outline-offset-2 pointer-coarse:min-h-11 pointer-coarse:py-3",
    ),
    { ...props, children },
    ref,
    { id: titleId, "aria-current": isLink && isCurrent ? "page" : undefined },
  );
});

export type NavLevelsListProps = PartProps<"ul">;

/**
 * The rows of a level: `NavLevelsLink`s, `NavLevelsTrigger`s, or list items of your own. It scrolls
 * under the title when there are more than fit. With several in a level, the level scrolls as a whole.
 */
export const NavLevelsList = forwardRef<HTMLElement, NavLevelsListProps>(function NavLevelsList(
  { className, children, render, ...props },
  ref,
) {
  const { variant, titles } = useLevels();
  const { level, titleId } = useContext(PanelContext);
  return (
    <ScrollFade
      {...(props as PartProps<"div">)}
      ref={ref}
      render={(render as PartProps<"div">["render"]) ?? <ul />}
      size={5}
      data-slot="nav-levels-list"
      aria-labelledby={
        props["aria-labelledby"] ??
        (props["aria-label"] === undefined && titles.has(level) ? titleId : undefined)
      }
      className={cn(
        "m-0 flex min-h-11 flex-[0_1_auto] list-none flex-col p-0 not-only-of-type:flex-none",
        variant === "plain" && "gap-0.5",
        className,
      )}
    >
      <InListContext.Provider value={true}>{children}</InListContext.Provider>
    </ScrollFade>
  );
});

/** A row in an item of its list. One that stands elsewhere, such as in a list item of yours, is bare. */
function Item({ children }: { children: ReactNode }) {
  const { variant } = useLevels();
  if (!useContext(InListContext)) return children;
  return (
    <li
      data-slot="nav-levels-item"
      className={cn(
        "shrink-0 list-none",
        variant === "divided" && "border-border border-t first:border-t-0",
      )}
    >
      {children}
    </li>
  );
}

function useRowClasses() {
  const { size, variant } = useLevels();
  return cn(
    navItemClasses({ size, variant: variant === "divided" ? "plain" : "soft" }),
    // Icon and arrow stay on the first line of a long name. The list cuts off an outline around a row.
    "items-start forced-colors:focus-visible:-outline-offset-2",
    variant === "divided" &&
      // In forced colours the current row has a ::before, and in the row it would push the text in.
      "forced-colors:before:absolute rounded-none py-3 [:where(&:not(:disabled,[data-disabled]))]:hover:bg-muted/60",
  );
}

const content = (icon: ReactNode, children: ReactNode) => (
  <>
    {icon != null && icon !== false && (
      <span
        aria-hidden="true"
        data-slot="nav-levels-icon"
        className="inline-flex h-lh shrink-0 items-center"
      >
        {icon}
      </span>
    )}
    <span data-slot="nav-levels-text" className="min-w-0 flex-1">
      {children}
    </span>
  </>
);

export interface NavLevelsLinkOwnProps {
  /** Whether it is the current page. It wins over the `path` of NavLevels. */
  current?: boolean | undefined;
  /**
   * Which pages it is current on: "prefix" takes those under its address too, "exact" only itself.
   * Default `"prefix"`.
   */
  match?: "exact" | "prefix" | undefined;
  /** Stands before the text, hidden from screen readers. */
  icon?: ReactNode | undefined;
}
export type NavLevelsLinkProps = NavLevelsLinkOwnProps & PartProps<"a">;

/** A link to a page. Pass `render` to use your router's link, and `href` beside it. */
export const NavLevelsLink = forwardRef<HTMLElement, NavLevelsLinkProps>(function NavLevelsLink(
  { current, match, icon, children, ...props },
  ref,
) {
  const { links } = useLevels();
  const { isCurrent } = useCurrentLink(links, { href: props.href, current, match });
  const link = usePart(
    "a",
    "nav-levels-link",
    useRowClasses(),
    { ...props, children: content(icon, children) },
    ref,
    { "aria-current": isCurrent ? "page" : undefined },
  );
  return <Item>{link}</Item>;
});

export interface NavLevelsTriggerOwnProps {
  /** The `value` of the `NavLevelsPanel` it opens. */
  value: string;
  /**
   * Whether the current page is somewhere under it. Default: whether `path` is under its `value`, when
   * that is an address.
   */
  current?: boolean | undefined;
  /** Stands before the text, hidden from screen readers. */
  icon?: ReactNode | undefined;
}
export type NavLevelsTriggerProps = NavLevelsTriggerOwnProps & Omit<PartProps<"button">, "value">;

/** A row that opens the level below. */
export const NavLevelsTrigger = forwardRef<HTMLElement, NavLevelsTriggerProps>(
  function NavLevelsTrigger({ value, current, icon, children, ...props }, ref) {
    const { id, shown, links, down } = useLevels();
    const holds = current ?? (value.startsWith("/") && isCurrentPath(value, links.path));
    const button = usePart(
      "button",
      "nav-levels-trigger",
      useRowClasses(),
      {
        ...props,
        children: (
          <>
            {content(icon, children)}
            <ChevronRightIcon
              aria-hidden="true"
              data-slot="nav-levels-arrow"
              className="-me-1 h-lh! w-4! text-muted-foreground rtl:rotate-180"
            />
          </>
        ),
      },
      ref,
      {
        type: "button",
        "data-value": value,
        "aria-current": holds ? "true" : undefined,
        "aria-expanded": shown.includes(value),
        "aria-controls": panelId(id, value),
        onClick: (event: MouseEvent) => down(value, event),
      },
    );
    return <Item>{button}</Item>;
  },
);
