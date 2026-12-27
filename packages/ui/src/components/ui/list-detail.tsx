"use client";

import { cn } from "cn";
import { ChevronLeftIcon } from "lucide-react";
import {
  createContext,
  type FocusEvent,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  version,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { type Space, spaceSteps } from "../../lib/layout-props.js";
import { observeSize } from "../../lib/observe-size.js";
import type { PanelSize } from "../../lib/panel-sizes.js";
import { isFocusable } from "../../lib/tabbable.js";
import { isLink } from "../../lib/unwrap-element.js";
import {
  ResizableHandle,
  type ResizableHandleLabels,
  ResizablePanel,
  ResizablePanels,
} from "./resizable-panels.js";
import { ScrollBox, type ScrollBoxProps } from "./scroll-box.js";

type Width = "sm" | "md" | "lg";
type Variant = "line" | "cards";

/** Why the entry was opened or closed, and the event behind it, if there was one. */
export interface ListDetailChangeDetails {
  reason: "back-press" | "escape-key" | "imperative-action";
  event: Event | undefined;
}

/** The words that a ListDetail writes itself. */
export interface ListDetailLabels extends ResizableHandleLabels {
  /** The name of the region that holds `aside`. Default "Details". */
  aside: string;
  /** The name of the line that people drag. Default "Resize the list". */
  resize: string;
}

export interface ListDetailOwnProps {
  /** Whether an entry is open. It matters where only one of the two has room. */
  open?: boolean | undefined;
  /** Whether an entry is open at first. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Called when people go back to the list, with the reason and the event. */
  onOpenChange?: ((open: boolean, details: ListDetailChangeDetails) => void) | undefined;
  /** How wide the list is beside the entry. A number counts quarter rems. Default `"20rem"`. */
  listWidth?: Space | undefined;
  /** Lets people drag the line between the two. Then `listWidth` is in rem, px or %. Default `false`. */
  resizable?: boolean | undefined;
  /** A name to remember the dragged width by, in this browser. */
  saveAs?: string | undefined;
  /**
   * The width of its own below which it shows one of the two at a time: `sm` is 36rem, `md` 44rem,
   * `lg` 56rem. Default `"md"`.
   */
  narrowBelow?: Width | undefined;
  /** A third column at the end, which shows from 72rem on. */
  aside?: ReactNode | undefined;
  /** A line between the two, or each on a card of its own. Default `"line"`. */
  variant?: Variant | undefined;
  /** The words it writes itself, for another language. */
  labels?: Partial<ListDetailLabels> | undefined;
}
export type ListDetailProps = ListDetailOwnProps & PartProps<"div">;

type SetOpen = (open: boolean, details: ListDetailChangeDetails) => void;

interface Context {
  open: boolean;
  /** Whether only one of the two has room. False on the server and until the page is measured. */
  narrow: boolean;
  /** Whether it has just been opened or closed, so that the change is shown and not a mere resize. */
  moving: boolean;
  setOpen: SetOpen;
  narrowBelow: Width;
  variant: Variant;
  resizable: boolean;
  width: string;
  panelSize: PanelSize;
  labels: Partial<ListDetailLabels> | undefined;
  list: RefObject<HTMLElement | null>;
  content: RefObject<HTMLElement | null>;
  /** The entry that people came from. */
  origin: { current: HTMLElement | null };
}
const ListDetailContext = createContext<Context | null>(null);
/** The one whose content is around a part, which with one inside another may not be the nearest. */
const BackContext = createContext<Context | null>(null);

function useParts(part: string): Context {
  const context = useContext(ListDetailContext);
  if (!context) throw new Error(`${part} goes inside a <ListDetail>.`);
  return context;
}

const activeIn = (element: Element) =>
  (element.getRootNode() as Document | ShadowRoot).activeElement ?? null;

const headings = "h1, h2, h3, h4, h5, h6, [role=heading]";

/**
 * Without scrolling: what comes in is still beside the frame, and the browser would pull it over.
 * False for what isn't drawn or is inert, which would leave the focus on nothing.
 */
function focusOn(element: HTMLElement) {
  if (!isFocusable(element)) element.tabIndex = -1;
  if (!isFocusable(element)) return false;
  element.focus({ preventScroll: true });
  return true;
}

/** The first heading of the entry that can be seen, or the whole region while there is none. */
function focusContent(region: HTMLElement) {
  const waits = region.getAttribute("aria-busy") === "true";
  if (!waits && [...region.querySelectorAll<HTMLElement>(headings)].some(focusOn)) return;
  focusOn(region);
}

/** The entry one came from, else the one that is marked, else the list. */
function focusList(region: HTMLElement, origin: HTMLElement | null) {
  const marked = "[aria-current]:not([aria-current=false]), [aria-selected=true], [data-selected]";
  const entry =
    origin && region.contains(origin) && isFocusable(origin)
      ? origin
      : [...region.querySelectorAll<HTMLElement>(marked)].find(isFocusable);
  focusOn(entry ?? region);
  // Only an entry that people never saw, as after a link straight to it, is out of sight.
  if (entry && entry !== origin) entry.scrollIntoView?.({ block: "nearest" });
}

/** What ResizablePanel takes: px, a share or nothing it knows, for which it is 20rem. */
function panelSizeOf(width: Space): PanelSize {
  const [, amount = "", unit = ""] = /^\s*([\d.]+)\s*(rem|px|%|)\s*$/.exec(String(width)) ?? [];
  const number = Number.parseFloat(amount);
  if (!Number.isFinite(number)) return 320;
  if (unit === "%") return `${number}%`;
  return number * (unit === "px" ? 1 : unit === "rem" ? 16 : 4);
}

// The frame says which form it has in a variable: a script that reads it can't differ from the styles.
const frameClasses: Record<Width, string> = {
  sm: "[--glowyx-list-detail-narrow:0] @max-[36rem]/list-detail:[--glowyx-list-detail-narrow:1] @max-[36rem]/list-detail:*:grid @max-[36rem]/list-detail:*:h-full @max-[36rem]/list-detail:*:grid-cols-[minmax(0,1fr)] @max-[36rem]/list-detail:*:grid-rows-[minmax(0,1fr)]",
  md: "[--glowyx-list-detail-narrow:0] @max-[44rem]/list-detail:[--glowyx-list-detail-narrow:1] @max-[44rem]/list-detail:*:grid @max-[44rem]/list-detail:*:h-full @max-[44rem]/list-detail:*:grid-cols-[minmax(0,1fr)] @max-[44rem]/list-detail:*:grid-rows-[minmax(0,1fr)]",
  lg: "[--glowyx-list-detail-narrow:0] @max-[56rem]/list-detail:[--glowyx-list-detail-narrow:1] @max-[56rem]/list-detail:*:grid @max-[56rem]/list-detail:*:h-full @max-[56rem]/list-detail:*:grid-cols-[minmax(0,1fr)] @max-[56rem]/list-detail:*:grid-rows-[minmax(0,1fr)]",
};

/**
 * A list beside the entry that is chosen in it. Where its own box has no room for both, it shows one
 * at a time, with a way back. Both stay in the page, so the list is as people left it.
 */
export const ListDetail = forwardRef<HTMLElement, ListDetailProps>(function ListDetail(
  {
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    listWidth = "20rem",
    resizable = false,
    saveAs,
    narrowBelow = "md",
    aside,
    variant = "line",
    labels,
    children,
    ...props
  },
  ref,
) {
  const [open, setOpen] = useControllableState<boolean, [ListDetailChangeDetails]>({
    value: openProp,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "open",
  });
  const frame = useRef<HTMLElement>(null);
  const list = useRef<HTMLElement>(null);
  const content = useRef<HTMLElement>(null);
  const origin = useRef<HTMLElement | null>(null);

  const [narrow, setNarrow] = useState(false);
  useIsomorphicLayoutEffect(() => {
    const element = frame.current;
    if (!element) return;
    const look = () =>
      setNarrow(
        getComputedStyle(element).getPropertyValue("--glowyx-list-detail-narrow").trim() === "1",
      );
    look();
    return observeSize(element, look);
  }, [narrowBelow, resizable]);

  const [shown, setShown] = useState(open);
  const [moving, setMoving] = useState(false);
  if (shown !== open) {
    setShown(open);
    setMoving(true);
  }
  useEffect(() => {
    if (!moving) return;
    const timer = setTimeout(() => setMoving(false), 300);
    return () => clearTimeout(timer);
  }, [moving]);

  /** What has the focus, or lost it because it was hidden: the browser does that before we hear of it. */
  const focused = useRef<Element | null>(null);
  const before = useRef({ open, narrow });
  useEffect(() => {
    const last = before.current;
    before.current = { open, narrow };
    if (!narrow || !list.current || !content.current) return;
    if (last.open === open && last.narrow === narrow) return;
    const [from, to] = open ? [list.current, content.current] : [content.current, list.current];
    const active = activeIn(to);
    // The browser may have taken the focus away already, from what can't be reached any more.
    const lost = !active || active === to.ownerDocument.body;
    const hidden = lost && (last.open !== open || from.contains(focused.current));
    if (!from.contains(active) && !hidden) return;
    if (open) focusContent(to);
    else focusList(to, origin.current);
  }, [open, narrow]);

  const width = spaceSteps(listWidth).base ?? "20rem";
  const context = useMemo<Context>(
    () => ({
      open,
      narrow,
      moving,
      setOpen,
      narrowBelow,
      variant,
      resizable,
      width,
      panelSize: panelSizeOf(listWidth),
      labels,
      list,
      content,
      origin,
    }),
    [open, narrow, moving, setOpen, narrowBelow, variant, resizable, width, listWidth, labels],
  );

  const inner = cn("h-full min-h-0 w-full min-w-0 flex-1 overflow-clip", frameClasses[narrowBelow]);
  return usePart(
    "div",
    "list-detail",
    "@container/list-detail relative flex h-full min-h-0 w-full min-w-0",
    {
      ...props,
      children: (
        <ListDetailContext.Provider value={context}>
          {resizable ? (
            <ResizablePanels ref={frame} stackBelow={narrowBelow} saveAs={saveAs} className={inner}>
              {children}
            </ResizablePanels>
          ) : (
            <div
              ref={frame as RefObject<HTMLDivElement>}
              data-slot="list-detail-frame"
              className={inner}
            >
              <div
                data-slot="list-detail-track"
                className={cn(
                  "flex size-full",
                  variant === "cards" && "gap-(--glowyx-list-detail-gap,--spacing(2))",
                )}
              >
                {children}
              </div>
            </div>
          )}
          {aside != null && aside !== false && (
            <ScrollBox
              axis="y"
              role="region"
              label={labels?.aside ?? "Details"}
              data-slot="list-detail-aside"
              className={cn(
                "hidden w-(--glowyx-list-detail-aside-width,--spacing(72)) shrink-0 @min-[72rem]/list-detail:block",
                variant === "cards"
                  ? "ms-(--glowyx-list-detail-gap,--spacing(2)) rounded-(--glowyx-list-detail-radius,var(--glowyx-radius-card,--theme(--radius-xl))) border-(length:--glowyx-line,1px) border-border bg-card text-card-foreground"
                  : "border-border border-s",
              )}
            >
              {aside}
            </ScrollBox>
          )}
        </ListDetailContext.Provider>
      ),
    },
    ref,
    {
      "data-open": open ? "" : undefined,
      "data-closed": open ? undefined : "",
      "data-narrow": narrow ? "" : undefined,
      "data-variant": variant,
      onFocus: (event: FocusEvent) => {
        focused.current = event.target;
      },
      onBlur: (event: FocusEvent) => {
        if (isFocusable(event.target)) focused.current = null;
      },
    },
  );
});

const paneClasses: Record<Variant, { list: string; content: string }> = {
  line: { list: "bg-background", content: "bg-card text-card-foreground" },
  cards: {
    list: "rounded-(--glowyx-list-detail-radius,var(--glowyx-radius-card,--theme(--radius-xl))) border-(length:--glowyx-line,1px) border-border bg-card text-card-foreground",
    content:
      "rounded-(--glowyx-list-detail-radius,var(--glowyx-radius-card,--theme(--radius-xl))) border-(length:--glowyx-line,1px) border-border bg-card text-card-foreground",
  },
};

// Where there is room for one, both lie in the same cell, and the one that isn't shown stands beside it.
const awayClasses: Record<Width, { list: string; content: string }> = {
  sm: {
    list: "@max-[36rem]/list-detail:[grid-area:1/1] @max-[36rem]/list-detail:max-w-none! @max-[36rem]/list-detail:w-full! @max-[36rem]/list-detail:data-[variant=line]:border-e-0 @max-[36rem]/list-detail:data-away:invisible! @max-[36rem]/list-detail:data-away:-translate-x-1/4 @max-[36rem]/list-detail:rtl:data-away:translate-x-1/4",
    content:
      "[--glowyx-list-detail-back:none] @max-[36rem]/list-detail:[--glowyx-list-detail-back:inline-flex] @max-[36rem]/list-detail:[grid-area:1/1] @max-[36rem]/list-detail:shadow-[0_0_24px_rgb(0_0_0/0.18)] @max-[36rem]/list-detail:data-away:invisible! @max-[36rem]/list-detail:data-away:translate-x-full @max-[36rem]/list-detail:rtl:data-away:-translate-x-full",
  },
  md: {
    list: "@max-[44rem]/list-detail:[grid-area:1/1] @max-[44rem]/list-detail:max-w-none! @max-[44rem]/list-detail:w-full! @max-[44rem]/list-detail:data-[variant=line]:border-e-0 @max-[44rem]/list-detail:data-away:invisible! @max-[44rem]/list-detail:data-away:-translate-x-1/4 @max-[44rem]/list-detail:rtl:data-away:translate-x-1/4",
    content:
      "[--glowyx-list-detail-back:none] @max-[44rem]/list-detail:[--glowyx-list-detail-back:inline-flex] @max-[44rem]/list-detail:[grid-area:1/1] @max-[44rem]/list-detail:shadow-[0_0_24px_rgb(0_0_0/0.18)] @max-[44rem]/list-detail:data-away:invisible! @max-[44rem]/list-detail:data-away:translate-x-full @max-[44rem]/list-detail:rtl:data-away:-translate-x-full",
  },
  lg: {
    list: "@max-[56rem]/list-detail:[grid-area:1/1] @max-[56rem]/list-detail:max-w-none! @max-[56rem]/list-detail:w-full! @max-[56rem]/list-detail:data-[variant=line]:border-e-0 @max-[56rem]/list-detail:data-away:invisible! @max-[56rem]/list-detail:data-away:-translate-x-1/4 @max-[56rem]/list-detail:rtl:data-away:translate-x-1/4",
    content:
      "[--glowyx-list-detail-back:none] @max-[56rem]/list-detail:[--glowyx-list-detail-back:inline-flex] @max-[56rem]/list-detail:[grid-area:1/1] @max-[56rem]/list-detail:shadow-[0_0_24px_rgb(0_0_0/0.18)] @max-[56rem]/list-detail:data-away:invisible! @max-[56rem]/list-detail:data-away:translate-x-full @max-[56rem]/list-detail:rtl:data-away:-translate-x-full",
  },
};
const handleClasses: Record<Width, string> = {
  sm: "@max-[36rem]/list-detail:hidden",
  md: "@max-[44rem]/list-detail:hidden",
  lg: "@max-[56rem]/list-detail:hidden",
};

/** The box round a region, which slides, and which can't be reached while the other one is shown. */
function usePane(part: "list" | "content") {
  const { open, narrow, moving, narrowBelow, variant } = useParts("This part");
  const away = part === "list" ? open : !open;
  return {
    "data-slot": `list-detail-${part}-pane`,
    "data-variant": variant,
    "data-away": away ? "" : undefined,
    // React 18 writes the attribute only for a text, React 19 only for a boolean.
    ...(away && narrow && { inert: (Number.parseInt(version, 10) < 19 ? "" : true) as boolean }),
    className: cn(
      "relative flex min-h-0 min-w-0 flex-col overflow-hidden",
      paneClasses[variant][part],
      awayClasses[narrowBelow][part],
      // What comes in is there at once, or it couldn't take the focus. What leaves stays till the end.
      moving &&
        (away
          ? "transition-[translate,visibility] duration-200 ease-out motion-reduce:transition-none"
          : "transition-[translate] duration-200 ease-out motion-reduce:transition-none"),
    ),
  };
}

/** For each way to name a ScrollBox by itself, or neither would be required. */
type RegionProps<Props = ScrollBoxProps> = Props extends unknown
  ? Omit<Props, "axis" | "restoreKey">
  : never;

export type ListDetailListProps = RegionProps;

/** The region with the list, which scrolls by itself. It needs a `label`, such as "Messages". */
export const ListDetailList = forwardRef<HTMLElement, ListDetailListProps>(function ListDetailList(
  { onFocus, onClick, className, children, ...props },
  ref,
) {
  const context = useParts("A ListDetailList");
  const { list, origin, resizable, variant, width, panelSize, labels, narrowBelow } = context;
  const pane = usePane("list");
  const outer = useContext(BackContext);
  const note = (target: EventTarget) => {
    // Safari doesn't focus a button that is pressed, so a press counts as well.
    const entry = (target as Element).closest<HTMLElement>("a, button, [tabindex]");
    // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
    if (entry && entry !== list.current) origin.current = entry;
  };
  const region = (
    <ScrollBox
      {...(props as ScrollBoxProps)}
      ref={useMergedRefs(list as RefObject<HTMLElement>, ref)}
      axis="y"
      role="region"
      data-slot="list-detail-list"
      className={cn("min-h-0 flex-1", className)}
      onFocus={(event: FocusEvent<HTMLDivElement>) => {
        note(event.target);
        onFocus?.(event);
      }}
      onClick={(event: MouseEvent<HTMLDivElement>) => {
        note(event.target);
        onClick?.(event);
      }}
    >
      <BackContext.Provider value={outer}>{children}</BackContext.Provider>
    </ScrollBox>
  );
  if (!resizable) {
    return (
      <div
        {...pane}
        className={cn(
          "shrink-0",
          variant === "line" && "border-border border-e",
          // Never so wide that nothing is left for the entry.
          "w-(--glowyx-list-detail-width) max-w-[70%]",
          pane.className,
        )}
        style={{ "--glowyx-list-detail-width": width } as object}
      >
        {region}
      </div>
    );
  }
  // eslint-disable-next-line -- it is only kept out of the rest
  const { resize, aside: _, ...words } = labels ?? {};
  return (
    <>
      <ResizablePanel id="list" defaultSize={panelSize} minSize={160} maxSize="60%" {...pane}>
        {region}
      </ResizablePanel>
      <ResizableHandle
        label={resize ?? "Resize the list"}
        labels={words}
        variant={variant === "cards" ? "gap" : "line"}
        className={handleClasses[narrowBelow]}
      />
    </>
  );
});

export interface ListDetailContentOwnProps {
  /**
   * Which entry it shows, such as its id. Each entry then begins at its top, and one that people come
   * back to is where they left it.
   */
  restoreKey?: string | undefined;
  /**
   * Whether the entry is still on its way. Draw a Skeleton in its place, below the Back button. Until
   * the entry is there, its heading waits for the focus. Default `false`.
   */
  loading?: boolean | undefined;
}
export type ListDetailContentProps = ListDetailContentOwnProps & RegionProps;

/** Whether Escape means something else here: a field takes it, and so does a list that is open. */
const keepsEscape = (target: Element) =>
  target.closest(
    "input, textarea, select, [contenteditable]:not([contenteditable=false]), [aria-haspopup][aria-expanded=true]",
  ) !== null;

/** The region with the chosen entry, which scrolls by itself. It needs a `label`, such as "Message". */
export const ListDetailContent = forwardRef<HTMLElement, ListDetailContentProps>(
  function ListDetailContent(
    { restoreKey, loading = false, onKeyDown, className, children, ...props },
    ref,
  ) {
    const context = useParts("A ListDetailContent");
    const { content, resizable, narrow, open, setOpen } = context;
    const pane = usePane("content");

    useIsomorphicLayoutEffect(() => {
      // Without a key nobody can tell whether it is the same entry, so it begins at its top.
      if (open && narrow && restoreKey === undefined && content.current) {
        // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
        content.current.scrollTop = 0;
      }
    }, [open]);

    const waited = useRef(loading);
    useEffect(() => {
      const region = content.current;
      const arrived = waited.current && !loading;
      waited.current = loading;
      if (arrived && narrow && region && activeIn(region) === region) focusContent(region);
    }, [loading, narrow, content]);

    const region = (
      <ScrollBox
        {...(props as ScrollBoxProps)}
        ref={useMergedRefs(content as RefObject<HTMLElement>, ref)}
        axis="y"
        role="region"
        // Its place is found again once it is there: a skeleton may be shorter.
        restoreKey={loading ? undefined : restoreKey}
        aria-busy={loading || undefined}
        data-slot="list-detail-content"
        className={cn(
          "min-h-0 flex-1",
          // The heading that takes the focus has our ring, clear of its letters, and not the browser's.
          "[&_:is(h1,h2,h3,h4,h5,h6,[role=heading]):focus-visible]:rounded-sm [&_:is(h1,h2,h3,h4,h5,h6,[role=heading]):focus-visible]:outline-2 [&_:is(h1,h2,h3,h4,h5,h6,[role=heading]):focus-visible]:outline-ring [&_:is(h1,h2,h3,h4,h5,h6,[role=heading]):focus-visible]:outline-offset-4",
          className,
        )}
        onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
          onKeyDown?.(event);
          if (event.key !== "Escape" || event.defaultPrevented || !narrow || !open) return;
          const target = event.target as Element;
          // A dialog that was opened from here reports its keys here too, though it is elsewhere.
          if (event.nativeEvent.isComposing || !event.currentTarget.contains(target)) return;
          if (keepsEscape(target)) return;
          event.preventDefault();
          // It closes the entry, not the dialog around it.
          event.stopPropagation();
          setOpen(false, { reason: "escape-key", event: event.nativeEvent });
        }}
      >
        <BackContext.Provider value={context}>{children}</BackContext.Provider>
      </ScrollBox>
    );
    return resizable ? (
      <ResizablePanel id="content" minSize={240} {...pane}>
        {region}
      </ResizablePanel>
    ) : (
      <div {...pane} className={cn("flex-1", pane.className)}>
        {region}
      </div>
    );
  },
);

export interface ListDetailBackOwnProps {
  /** What it says: where it leads to, such as "All messages". Default `"Back"`. */
  label?: string | undefined;
}
export type ListDetailBackProps = ListDetailBackOwnProps & Omit<PartProps<"button">, "children">;

/**
 * Leads back to the list. It stands in the content and shows only where the list has no room beside it.
 * With a router, `render` makes it a link: then the address closes the entry.
 */
export const ListDetailBack = forwardRef<HTMLElement, ListDetailBackProps>(function ListDetailBack(
  { label = "Back", onClick, ...props },
  ref,
) {
  const context = useContext(BackContext);
  if (!context) throw new Error("A ListDetailBack goes inside a <ListDetailContent>.");
  const link = isLink(props.render);
  return usePart(
    "button",
    "list-detail-back",
    cn(
      buttonVariants({ variant: "ghost", size: "sm" }),
      // The content around it says whether it shows, by its own width.
      "[display:var(--glowyx-list-detail-back,none)]! w-fit min-w-0 max-w-full ps-2",
    ),
    {
      ...props,
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (link || event.defaultPrevented) return;
        context.setOpen(false, { reason: "back-press", event: event.nativeEvent });
      },
      children: (
        <>
          <ChevronLeftIcon
            aria-hidden="true"
            data-slot="list-detail-back-icon"
            className="rtl:rotate-180"
          />
          <span data-slot="list-detail-back-label" className="truncate">
            {label}
          </span>
        </>
      ),
    },
    ref,
    link ? undefined : { type: "button" },
  );
});

export type ListDetailEmptyProps = PartProps<"div">;

/** Stands in the content while nothing is chosen: a short text, with an icon above it if you like. */
export const ListDetailEmpty = forwardRef<HTMLElement, ListDetailEmptyProps>(
  function ListDetailEmpty(props, ref) {
    return usePart(
      "div",
      "list-detail-empty",
      "flex h-full min-h-40 flex-col items-center justify-center gap-3 p-6 text-center text-muted-foreground text-sm wrap-break-word [&>svg:not([class*=size-])]:size-8 [&>svg]:shrink-0",
      props,
      ref,
    );
  },
);

export interface UseListDetailReturn {
  /** Whether an entry is open. */
  open: boolean;
  /** Whether only one of the two has room. It is `false` until the page has been measured. */
  narrow: boolean;
  /** Opens the entry, or goes back to the list. */
  setOpen: (open: boolean) => void;
}

/** What the ListDetail around a component is doing, for entries and buttons of your own. */
export function useListDetail(): UseListDetailReturn {
  const { open, narrow, setOpen } = useParts("What calls useListDetail");
  return useMemo(
    () => ({
      open,
      narrow,
      setOpen: (next) => setOpen(next, { reason: "imperative-action", event: undefined }),
    }),
    [open, narrow, setOpen],
  );
}
