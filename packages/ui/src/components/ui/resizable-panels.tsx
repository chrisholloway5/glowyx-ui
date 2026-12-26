"use client";

import { cn } from "cn";
import { GripHorizontalIcon, GripVerticalIcon } from "lucide-react";
import {
  type CSSProperties,
  createContext,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useRemembered } from "../../hooks/use-remembered.js";
import { useResizeHandle } from "../../hooks/use-resize-handle.js";
import { observeSize } from "../../lib/observe-size.js";
import {
  changedSizes,
  fillOf,
  flexOf,
  isPanelSize,
  lineLimits,
  movePanels,
  type PanelBox,
  type PanelSize,
  squeeze,
  toPixels,
} from "../../lib/panel-sizes.js";
import { Menu, MenuContent, MenuItem, MenuSeparator } from "./menu.js";

export type { PanelSize } from "../../lib/panel-sizes.js";

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

type Orientation = "horizontal" | "vertical";
type Width = "sm" | "md" | "lg";
/** The sizes of panels, by their `id`. */
export type PanelSizes = Readonly<Record<string, PanelSize>>;

export interface ResizablePanelsOwnProps {
  /** `"horizontal"` puts the panels beside each other, `"vertical"` above each other. Default `"horizontal"`. */
  orientation?: Orientation | undefined;
  /** The sizes, by the panels' ids, when you hold them yourself. */
  sizes?: PanelSizes | undefined;
  /** The sizes at first. They win over each panel's own `defaultSize`. */
  defaultSizes?: PanelSizes | undefined;
  /** Called with all sizes, once a frame while a border is dragged and at every key. */
  onSizesChange?: ((sizes: PanelSizes) => void) | undefined;
  /** Called with all sizes at the end of a drag, and at every key. */
  onSizesCommitted?: ((sizes: PanelSizes) => void) | undefined;
  /** A name to remember the sizes by, and what is closed, in this browser. The panels then need ids. */
  saveAs?: string | undefined;
  /**
   * Puts the panels under each other, whole and without handles, where the group is narrower than this:
   * sm is 36rem, md 44rem, lg 56rem. For horizontal ones. Default: never.
   */
  stackBelow?: Width | undefined;
  /** Keeps all borders where they are. Default `false`. */
  disabled?: boolean | undefined;
}
export type ResizablePanelsProps = ResizablePanelsOwnProps & PartProps<"div">;

/** What people have made of the panels. */
interface Saved {
  sizes: PanelSizes;
  closed: Readonly<Record<string, boolean>>;
}
const nothingSaved: Saved = { sizes: {}, closed: {} };

/** Only what is ours of what is stored: another version of the app may have written it. */
function parseSaved(raw: unknown): Saved | undefined {
  const { sizes, closed } = (raw ?? {}) as { sizes?: unknown; closed?: unknown };
  if (typeof sizes !== "object" || typeof closed !== "object") return undefined;
  const only = <T,>(record: object | null, fits: (value: unknown) => value is T) =>
    Object.fromEntries(
      Object.entries(record ?? {}).filter((entry): entry is [string, T] => fits(entry[1])),
    );
  return {
    sizes: only(sizes, isPanelSize),
    closed: only(closed, (value): value is boolean => typeof value === "boolean"),
  };
}

interface PanelInfo {
  kind: "panel";
  id: string;
  domId: string;
  defaultSize: PanelSize;
  minSize: number | `${number}%`;
  maxSize: number | `${number}%` | undefined;
  collapsible: boolean;
  collapsedSize: number;
  open: boolean;
  defaultOpen: boolean;
  onOpenChange: ((open: boolean) => void) | undefined;
}
interface HandleInfo {
  kind: "handle";
  id: string;
  /** How much room it takes between the panels, in px. */
  room: number;
}

/** What a handle needs to know of the panels beside it, once they have been measured. */
interface HandleView {
  /** The size of the panel before it, and how far it can go, in px. `min` counts it closed. */
  now: number;
  min: number;
  /** How small it gets while it is open. */
  least: number;
  max: number;
  controls: string;
  /** The panel beside it that can be closed, and whether it is open. */
  folds: string | undefined;
  foldsOpen: boolean;
}

/** What only a measured page knows. */
interface View {
  handles: Readonly<Record<string, HandleView>>;
  /** Smallest sizes in px that hold while there is too little room for the real ones. */
  mins: Readonly<Record<string, number>> | null;
  /** The panel that takes what is left, when none of those that are open fills. */
  grows: string | undefined;
}
const emptyView: View = { handles: {}, mins: null, grows: undefined };

/** The group as it was when a border was taken up. */
interface Held {
  line: number;
  total: number;
  panels: { id: string; size: PanelSize; box: PanelBox; info: PanelInfo }[];
  /** All sizes, and only those that people have chosen. */
  sizes: PanelSizes;
  saved: PanelSizes;
}

interface Group {
  orientation: Orientation;
  stackBelow: Width | undefined;
  disabled: boolean;
  sizes: PanelSizes;
  closed: Saved["closed"];
  view: View;
  register: (element: Element, info: PanelInfo | HandleInfo) => () => void;
  /** Takes up the border of a handle. */
  hold: (handle: string) => Held | null;
  /** Moves it by so many px from where it was taken up. With `fold` it closes a panel on its way. */
  move: (held: Held, by: number, fold: boolean) => void;
  commit: () => void;
  /** Gives the two panels beside a handle their first sizes. */
  resetBeside: (handle: string) => void;
  toggle: (id: string, open?: boolean) => void;
  reset: () => void;
}
const GroupContext = createContext<Group | null>(null);

function useGroup(part: string): Group {
  const group = useContext(GroupContext);
  if (!group) throw new Error(`${part} goes inside <ResizablePanels>.`);
  return group;
}

/** One ref that fills two. */
function useBoth<E>(own: { current: E | null }, given: ForwardedRef<E>) {
  // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
  return useMemo(
    () => (element: E | null) => {
      // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
      own.current = element;
      if (typeof given === "function") given(element);
      // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
      else if (given) given.current = element;
    },
    [own, given],
  );
}

const trackStack: Record<Width, string> = {
  sm: "@max-[36rem]:h-auto @max-[36rem]:min-h-full @max-[36rem]:flex-col",
  md: "@max-[44rem]:h-auto @max-[44rem]:min-h-full @max-[44rem]:flex-col",
  lg: "@max-[56rem]:h-auto @max-[56rem]:min-h-full @max-[56rem]:flex-col",
};

/** Panels beside or above each other, with a ResizableHandle between each two. */
export const ResizablePanels = forwardRef<HTMLElement, ResizablePanelsProps>(
  function ResizablePanels(
    {
      orientation = "horizontal",
      sizes: sizesProp,
      defaultSizes,
      onSizesChange,
      onSizesCommitted,
      saveAs,
      stackBelow,
      disabled = false,
      children,
      ...props
    },
    ref,
  ) {
    const track = useRef<HTMLDivElement>(null);
    const parts = useRef(new Map<Element, PanelInfo | HandleInfo>());
    const [view, setView] = useState(emptyView);
    const [, redraw] = useState(0);
    const { value: saved, setValue: save } = useRemembered<Saved>(saveAs, {
      defaultValue: nothingSaved,
      parse: parseSaved,
    });
    const sizes = sizesProp ?? { ...defaultSizes, ...saved.sizes };
    const { closed } = saved;
    const stack = orientation === "horizontal" ? stackBelow : undefined;

    const sizeOf = (info: PanelInfo, from: PanelSizes = sizes) => from[info.id] ?? info.defaultSize;
    const sideOf = (element: Element) => {
      const { width, height } = element.getBoundingClientRect();
      return orientation === "horizontal" ? width : height;
    };

    /** The panels and handles in the order they stand in. */
    const read = () => {
      const row = Array.from(track.current?.children ?? []).flatMap((element) => {
        const info = parts.current.get(element);
        return info ? [{ element, info }] : [];
      });
      const total = track.current ? sideOf(track.current) : 0;
      const panels = row.flatMap(({ element, info }) => {
        if (info.kind === "handle") return [];
        const box: PanelBox = {
          size: sideOf(element),
          min: toPixels(info.minSize, total) ?? 0,
          max: toPixels(info.maxSize ?? Number.POSITIVE_INFINITY, total) ?? 0,
          open: info.open,
          collapsible: info.collapsible,
          collapsedSize: info.collapsedSize,
        };
        return [{ id: info.id, size: sizeOf(info), box, info }];
      });
      const handles = row.flatMap(({ info }, i) => {
        if (info.kind === "panel") return [];
        const line = row.slice(0, i).filter((other) => other.info.kind === "panel").length - 1;
        return panels[line] && panels[line + 1] ? [{ ...info, line }] : [];
      });
      return { total, panels, handles };
    };

    /** Measures, and draws again only when that has told something new. */
    const measure = () => {
      const element = track.current;
      if (!element) return;
      const { total, panels, handles } = read();
      // Not shown yet, or under each other: there is nothing to tell the handles.
      if (total === 0 || (stack && getComputedStyle(element).flexDirection === "column")) return;
      const boxes = panels.map(({ box }) => box);
      const room = total - handles.reduce((sum, handle) => sum + handle.room, 0);
      const small = squeeze(
        boxes.map(({ open, min, collapsedSize }) => (open ? min : collapsedSize)),
        room,
      );
      const open = panels.filter(({ box }) => box.open);
      const next: View = {
        handles: Object.fromEntries(
          handles.map(({ id, line }): [string, HandleView] => {
            const before = panels[line] as (typeof panels)[number];
            const after = panels[line + 1] as (typeof panels)[number];
            const { min, max } = lineLimits(boxes, line);
            const closing = [before, after].filter(({ box }) => box.collapsible);
            // Where both can close, the one that is closed: or Enter would close the other as well.
            const folds = closing.find(({ box }) => !box.open) ?? closing[0];
            return [
              id,
              {
                now: Math.round(before.box.size),
                min: Math.round(before.box.collapsible ? before.box.collapsedSize : min),
                least: Math.round(min),
                max: Math.round(max),
                controls: before.info.domId,
                folds: folds?.id,
                foldsOpen: folds?.box.open ?? true,
              },
            ];
          }),
        ),
        mins: small && Object.fromEntries(panels.map(({ id }, i) => [id, small[i] ?? 0])),
        grows: open.some(({ size }) => fillOf(size) !== undefined) ? undefined : open.at(-1)?.id,
      };
      setView((last) => (JSON.stringify(last) === JSON.stringify(next) ? last : next));
    };

    const latest = useRef({ measure, sizes });
    useBrowserLayoutEffect(() => {
      latest.current = { measure, sizes };
      measure();
    });
    useEffect(() => {
      if (track.current) return observeSize(track.current, () => latest.current.measure());
    }, []);

    const [register] = useState(() => (element: Element, info: PanelInfo | HandleInfo) => {
      parts.current.set(element, info);
      // The group itself isn't drawn again when a part comes, goes or changes.
      redraw((n) => n + 1);
      return () => {
        parts.current.delete(element);
        redraw((n) => n + 1);
      };
    });

    /** What `onSizesChange` hears: the panels that are there, and those that may come back. */
    const report = (next: PanelSizes) => {
      const all: Record<string, PanelSize> = {};
      for (const info of parts.current.values()) {
        if (info.kind === "panel") all[info.id] = sizeOf(info, next);
      }
      latest.current.sizes = { ...next, ...all };
      onSizesChange?.(latest.current.sizes);
    };

    const setOpen = (info: PanelInfo, open: boolean) => {
      if (info.open === open) return;
      save((last) => ({ ...last, closed: { ...last.closed, [info.id]: !open } }));
      info.onOpenChange?.(open);
    };
    const find = (id: string) => {
      for (const info of parts.current.values()) {
        if (info.kind === "panel" && info.id === id) return info;
      }
    };

    /** Forgets what people have made of these panels, or of all. */
    const forget = (infos: readonly PanelInfo[]) => {
      const without = <T,>(record: Readonly<Record<string, T>>) =>
        Object.fromEntries(
          Object.entries(record).filter(([id]) => !infos.some((info) => info.id === id)),
        );
      for (const info of infos) {
        if (info.open !== info.defaultOpen) info.onOpenChange?.(info.defaultOpen);
      }
      save((last) => ({ sizes: without(last.sizes), closed: without(last.closed) }));
      report({ ...defaultSizes, ...without(sizes) });
      onSizesCommitted?.(latest.current.sizes);
    };

    const group: Group = {
      orientation,
      stackBelow: stack,
      disabled,
      sizes,
      closed,
      view,
      register,
      hold(handle) {
        const { total, panels, handles } = read();
        const line = handles.find(({ id }) => id === handle)?.line;
        return line === undefined || total === 0
          ? null
          : { line, total, panels, sizes, saved: saved.sizes };
      },
      move(held, by, fold) {
        const moves = movePanels(
          held.panels.map(({ box }) => box),
          held.line,
          by,
          { fold },
        );
        const changed = changedSizes(held.panels, moves, held.total);
        // From where it was taken up each time, so a border that comes back leaves nothing behind.
        if (sizesProp === undefined)
          save((last) => ({ ...last, sizes: { ...held.saved, ...changed } }));
        held.panels.forEach(({ id }, i) => {
          const info = find(id);
          const open = moves[i]?.open;
          if (info && open !== undefined) setOpen(info, open);
        });
        report({ ...held.sizes, ...changed });
      },
      commit: () => onSizesCommitted?.(latest.current.sizes),
      resetBeside(handle) {
        const { panels, handles } = read();
        const line = handles.find(({ id }) => id === handle)?.line;
        if (line === undefined) return;
        forget(panels.slice(line, line + 2).map(({ info }) => info));
      },
      toggle(id, open) {
        const info = find(id);
        if (info?.collapsible) setOpen(info, open ?? !info.open);
      },
      reset: () => forget(read().panels.map(({ info }) => info)),
    };

    return (
      <GroupContext.Provider value={group}>
        {usePart(
          "div",
          "resizable-panels",
          cn("h-full min-h-0 w-full min-w-0", stack && "@container overflow-y-auto"),
          {
            ...props,
            children: (
              <div
                ref={track}
                data-slot="resizable-panels-track"
                className={cn(
                  "flex size-full",
                  orientation === "vertical" && "flex-col",
                  stack && trackStack[stack],
                )}
              >
                {children}
              </div>
            ),
          },
          ref,
          { "data-orientation": orientation, "data-disabled": disabled ? "" : undefined },
        )}
      </GroupContext.Provider>
    );
  },
);

export interface ResizablePanelOwnProps {
  /** Its name in `sizes`, for `saveAs` and for `useResizablePanels`. */
  id?: string | undefined;
  /** What it is called when it scrolls, and so can take the focus. Default its `id`. */
  label?: string | undefined;
  /**
   * How large it is at first: px, a share of the group such as `"30%"`, or `"fill"` for what the others
   * leave. Default `"fill"`.
   */
  defaultSize?: PanelSize | undefined;
  /** Default `48`, or the `defaultSize` if that is less. */
  minSize?: number | `${number}%` | undefined;
  /** Default: none. */
  maxSize?: number | `${number}%` | undefined;
  /** Whether it closes: with Enter on its handle, and when it is dragged below half its `minSize`. */
  collapsible?: boolean | undefined;
  /** How much of it stays when it is closed, in px, such as a strip of icons. Default `0`. */
  collapsedSize?: number | undefined;
  /** Whether it is open, when you hold that yourself. For a panel that is `collapsible`. */
  open?: boolean | undefined;
  /** Default `true`. */
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
}
export type ResizablePanelProps = ResizablePanelOwnProps & Omit<PartProps<"div">, "id">;

// They have to win over the size in `style`.
const panelStack: Record<Width, string> = {
  sm: "@max-[36rem]:visible! @max-[36rem]:min-w-0! @max-[36rem]:max-w-none! @max-[36rem]:flex-none!",
  md: "@max-[44rem]:visible! @max-[44rem]:min-w-0! @max-[44rem]:max-w-none! @max-[44rem]:flex-none!",
  lg: "@max-[56rem]:visible! @max-[56rem]:min-w-0! @max-[56rem]:max-w-none! @max-[56rem]:flex-none!",
};

const css = (size: number | string | undefined) => (typeof size === "number" ? `${size}px` : size);

/** One of the panels, a child of ResizablePanels. What is larger than it scrolls inside. */
export const ResizablePanel = forwardRef<HTMLElement, ResizablePanelProps>(function ResizablePanel(
  {
    id: idProp,
    label,
    defaultSize = "fill",
    minSize = typeof defaultSize === "number" ? Math.min(48, defaultSize) : 48,
    maxSize,
    collapsible = false,
    collapsedSize = 0,
    open: openProp,
    defaultOpen = true,
    onOpenChange,
    style,
    ...props
  },
  ref,
) {
  const { orientation, stackBelow, sizes, closed, view, register } = useGroup("A ResizablePanel");
  const element = useRef<HTMLElement | null>(null);
  const ownId = useId();
  const id = idProp ?? ownId;
  const domId = `${ownId}-panel`;
  const open = openProp ?? !(closed[id] ?? !defaultOpen);
  const [scrolls, setScrolls] = useState(false);

  useBrowserLayoutEffect(() => {
    if (element.current)
      return register(element.current, {
        kind: "panel",
        id,
        domId,
        defaultSize,
        minSize,
        maxSize,
        collapsible,
        collapsedSize,
        open,
        defaultOpen,
        onOpenChange: (next) => latest.current?.(next),
      });
  }, [
    register,
    id,
    domId,
    defaultSize,
    minSize,
    maxSize,
    collapsible,
    collapsedSize,
    open,
    defaultOpen,
  ]);
  const latest = useRef(onOpenChange);
  useEffect(() => {
    // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
    latest.current = onOpenChange;
  });

  const hidden = !open && collapsedSize === 0;
  useBrowserLayoutEffect(() => {
    const panel = element.current;
    const focused = (panel?.getRootNode() as Document | ShadowRoot | undefined)?.activeElement;
    if (!hidden || !panel || !focused || !panel.contains(focused)) return;
    // The browser would drop the focus at the top of the page.
    for (const side of [panel.nextElementSibling, panel.previousElementSibling]) {
      if (side instanceof HTMLElement && side.dataset.slot === "resizable-handle") {
        side.focus();
        return;
      }
    }
  }, [hidden]);

  useEffect(() => {
    const panel = element.current;
    if (!panel) return;
    const look = () =>
      setScrolls(
        panel.scrollHeight > panel.clientHeight + 1 || panel.scrollWidth > panel.clientWidth + 1,
      );
    let stops: (() => void)[] = [];
    const stop = () => {
      for (const end of stops) end();
    };
    const watch = () => {
      stop();
      stops = [panel, ...panel.children].map((part) => observeSize(part, look));
    };
    watch();
    // What comes later, such as after a spinner, may be larger than the panel.
    const changes = new MutationObserver(() => {
      watch();
      look();
    });
    changes.observe(panel, { childList: true });
    return () => {
      changes.disconnect();
      stop();
    };
  }, []);

  const flex = open
    ? flexOf(sizes[id] ?? defaultSize, view.grows === id)
    : `0 0 ${collapsedSize}px`;
  const min = css(view.mins?.[id] ?? (open ? minSize : undefined));
  const max = css(open ? maxSize : undefined);
  const own: CSSProperties =
    orientation === "horizontal"
      ? { flex, minWidth: min, maxWidth: max }
      : { flex, minHeight: min, maxHeight: max };
  const name = label ?? idProp;
  return usePart(
    "div",
    "resizable-panel",
    cn(
      "relative min-h-0 min-w-0 overflow-auto focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset",
      // Its links and buttons go out of the Tab order with it.
      hidden && "invisible overflow-hidden",
      stackBelow && panelStack[stackBelow],
    ),
    { ...props, style: { ...own, ...style } },
    useBoth(element, ref),
    {
      id: domId,
      "data-open": open ? "" : undefined,
      "data-closed": open ? undefined : "",
      ...(scrolls && name ? { tabIndex: 0, role: "group", "aria-label": name } : undefined),
    },
  );
});

/** The words in the menu of a handle. */
export interface ResizableHandleLabels {
  smaller: string;
  larger: string;
  close: string;
  open: string;
  reset: string;
}
const defaultLabels: ResizableHandleLabels = {
  smaller: "Make smaller",
  larger: "Make larger",
  close: "Close panel",
  open: "Open panel",
  reset: "Reset size",
};

export interface ResizableHandleOwnProps {
  /** What moving it does, such as "Resize the list of files". */
  label: string;
  /**
   * `"line"` is a thin line, `"grip"` has something to take hold of in the middle of it, and `"gap"`
   * leaves room between panels that are cards. Default `"line"`.
   */
  variant?: "line" | "grip" | "gap" | undefined;
  /** Keeps this border where it is. Default `false`. */
  disabled?: boolean | undefined;
  /** The words of its menu, for another language. */
  labels?: Partial<ResizableHandleLabels> | undefined;
}
export type ResizableHandleProps = ResizableHandleOwnProps & Omit<PartProps<"div">, "children">;

// The line is what one sees. The box is wider, to be taken hold of, and lies over the panels' edges:
// by no more than 4px for a mouse, as a scrollbar may be there.
const handleClasses: Record<Orientation, Record<"line" | "gap", string>> = {
  horizontal: {
    line: "-mx-1 w-[9px] before:inset-x-1 before:inset-y-0 pointer-coarse:-mx-3 pointer-coarse:w-[25px] pointer-coarse:before:inset-x-3",
    gap: "w-(--glowyx-resizable-panels-gap,--spacing(2)) before:inset-0 before:m-auto before:h-8 before:w-1 before:rounded-full pointer-coarse:after:absolute pointer-coarse:after:inset-y-0 pointer-coarse:after:-inset-x-2",
  },
  vertical: {
    line: "-my-1 h-[9px] before:inset-x-0 before:inset-y-1 pointer-coarse:-my-3 pointer-coarse:h-[25px] pointer-coarse:before:inset-y-3",
    gap: "h-(--glowyx-resizable-panels-gap,--spacing(2)) before:inset-0 before:m-auto before:h-1 before:w-8 before:rounded-full pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-2",
  },
};
const activeLine: Record<Orientation, string> = {
  horizontal:
    "hover:before:inset-x-[3px] focus-visible:before:inset-x-[3px] data-dragging:before:inset-x-[3px] pointer-coarse:hover:before:inset-x-3 pointer-coarse:focus-visible:before:inset-x-[11px] pointer-coarse:data-dragging:before:inset-x-[11px]",
  vertical:
    "hover:before:inset-y-[3px] focus-visible:before:inset-y-[3px] data-dragging:before:inset-y-[3px] pointer-coarse:hover:before:inset-y-3 pointer-coarse:focus-visible:before:inset-y-[11px] pointer-coarse:data-dragging:before:inset-y-[11px]",
};
const activeClasses = [
  "hover:before:bg-(--glowyx-resizable-panels-fill,--theme(--color-primary)) focus-visible:before:bg-ring data-dragging:before:bg-(--glowyx-resizable-panels-fill,--theme(--color-primary))",
  "hover:before:shadow-[0_0_10px_color-mix(in_oklch,var(--primary)_45%,transparent)] focus-visible:before:shadow-[0_0_10px_color-mix(in_oklch,var(--ring)_60%,transparent)] data-dragging:before:shadow-[0_0_10px_color-mix(in_oklch,var(--primary)_60%,transparent)]",
  "forced-colors:hover:before:bg-[Highlight] forced-colors:focus-visible:before:bg-[Highlight] forced-colors:data-dragging:before:bg-[Highlight]",
].join(" ");

// Out of the Tab order, but the line still parts what stands above and below it.
const handleStack: Record<Width, string> = {
  sm: "@max-[36rem]:invisible @max-[36rem]:m-0 @max-[36rem]:h-px @max-[36rem]:w-full @max-[36rem]:before:visible @max-[36rem]:before:inset-0 @max-[36rem]:data-[variant=gap]:h-(--glowyx-resizable-panels-gap,--spacing(2)) @max-[36rem]:data-[variant=gap]:before:invisible",
  md: "@max-[44rem]:invisible @max-[44rem]:m-0 @max-[44rem]:h-px @max-[44rem]:w-full @max-[44rem]:before:visible @max-[44rem]:before:inset-0 @max-[44rem]:data-[variant=gap]:h-(--glowyx-resizable-panels-gap,--spacing(2)) @max-[44rem]:data-[variant=gap]:before:invisible",
  lg: "@max-[56rem]:invisible @max-[56rem]:m-0 @max-[56rem]:h-px @max-[56rem]:w-full @max-[56rem]:before:visible @max-[56rem]:before:inset-0 @max-[56rem]:data-[variant=gap]:h-(--glowyx-resizable-panels-gap,--spacing(2)) @max-[56rem]:data-[variant=gap]:before:invisible",
};

const STEP = 10;
const FAR = 50;

/**
 * The border between two panels. It is dragged, or moved with the arrow keys. A click opens a menu
 * that does the same, for those who can point but not drag, and a double click resets it.
 */
export const ResizableHandle = forwardRef<HTMLElement, ResizableHandleProps>(
  function ResizableHandle(
    { label, variant = "line", disabled: disabledProp = false, labels, ...props },
    ref,
  ) {
    const group = useGroup("A ResizableHandle");
    const { orientation, stackBelow, view, register } = group;
    const element = useRef<HTMLElement | null>(null);
    const id = useId();
    const held = useRef<Held | null>(null);
    const [point, setPoint] = useState({ x: 0, y: 0 });
    const [menu, setMenu] = useState(false);
    const disabled = group.disabled || disabledProp;
    const now = view.handles[id];
    const room = variant === "gap" ? 8 : 1;
    const across = orientation === "horizontal";

    useBrowserLayoutEffect(() => {
      if (element.current) return register(element.current, { kind: "handle", id, room });
    }, [register, id, room]);

    /** Moves the border by itself, without a pointer. */
    const nudge = (by: number) => {
      const start = group.hold(id);
      const before = start?.panels[start.line]?.box;
      const after = start?.panels[start.line + 1]?.box;
      if (!start || !before || !after || by === 0) return;
      // A closed one opens at once, and not after half a dozen presses that show nothing.
      const opens = [by > 0 && before, by < 0 && after].find((box) => box && !box.open);
      const least = opens ? opens.min - opens.collapsedSize : 0;
      group.move(start, Math.sign(by) * Math.max(Math.abs(by), least), false);
      group.commit();
    };

    const { handleProps, dragging } = useResizeHandle({
      orientation: across ? "vertical" : "horizontal",
      size: now?.now ?? 0,
      // How far it can really go, over the next panels too, is up to the group.
      min: Number.NEGATIVE_INFINITY,
      max: Number.POSITIVE_INFINITY,
      disabled,
      onResize: (size) => {
        if (held.current) group.move(held.current, size - from.current, true);
      },
      onResizeEnd: () => group.commit(),
      onReset: () => group.resetBeside(id),
      onPress: () => setMenu(true),
    });
    const from = useRef(0);

    const onPointerDown = (event: PointerEvent<HTMLElement>) => {
      held.current = group.hold(id);
      from.current = now?.now ?? 0;
      setPoint({ x: event.clientX, y: event.clientY });
      handleProps.onPointerDown?.(event);
    };
    const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
      // The one key of a drag.
      if (event.key === "Escape" || dragging) {
        handleProps.onKeyDown?.(event);
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey || !now) return;
      const rtl = across && getComputedStyle(event.currentTarget).direction === "rtl";
      const [less, more] = across ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"];
      const far = event.shiftKey ? FAR : STEP;
      if (event.key === less || event.key === more) {
        nudge((event.key === more) === rtl ? -far : far);
      } else if (event.key === "Home" || event.key === "End") {
        const start = group.hold(id);
        if (!start) return;
        const limits = lineLimits(
          start.panels.map(({ box }) => box),
          start.line,
        );
        const size = start.panels[start.line]?.box.size ?? 0;
        nudge((event.key === "Home" ? limits.min : limits.max) - size);
      } else if (event.key === "Enter" && now.folds !== undefined) {
        group.toggle(now.folds);
      } else return;
      event.preventDefault();
    };
    const onClick = (event: MouseEvent<HTMLElement>) => {
      // A screen reader's click comes without a pointer. Any other has been heard already.
      if (event.detail !== 0) return;
      const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
      setPoint({ x: left + width / 2, y: top + height / 2 });
      setMenu(true);
    };

    const words = { ...defaultLabels, ...labels };
    const Grip = across ? GripVerticalIcon : GripHorizontalIcon;
    const line = variant === "gap" ? "gap" : "line";
    const part = usePart(
      "div",
      "resizable-handle",
      cn(
        "relative z-10 flex shrink-0 items-center justify-center outline-none before:absolute before:bg-border before:transition-[background-color,box-shadow] before:duration-150 before:content-[''] after:content-[''] motion-reduce:before:transition-none forced-colors:before:bg-[CanvasText]",
        handleClasses[orientation][line],
        !disabled && activeClasses,
        !disabled && line === "line" && activeLine[orientation],
        stackBelow && handleStack[stackBelow],
      ),
      {
        ...props,
        children:
          variant === "grip" ? (
            <span
              aria-hidden="true"
              data-slot="resizable-handle-grip"
              className={cn(
                "relative flex shrink-0 items-center justify-center rounded-full border border-input bg-background text-muted-foreground [&>svg]:size-3 [&>svg]:shrink-0",
                across ? "h-7 w-4" : "h-4 w-7",
                disabled
                  ? "opacity-50"
                  : "[:is(:hover,:focus-visible,[data-dragging])>&]:border-ring [:is(:hover,:focus-visible,[data-dragging])>&]:text-foreground",
              )}
            >
              <Grip />
            </span>
          ) : undefined,
      },
      useBoth(element, ref),
      {
        ...handleProps,
        id,
        "aria-label": label,
        // Not known before the page is measured.
        "aria-valuenow": now?.now,
        "aria-valuemin": now?.min,
        "aria-valuemax": now?.max,
        "aria-controls": now?.controls,
        "data-variant": variant,
        "data-disabled": disabled ? "" : undefined,
        ...(disabled ? undefined : { onPointerDown, onKeyDown, onClick }),
      },
    );

    return (
      <>
        {part}
        <Menu open={menu && !disabled} onOpenChange={setMenu} modal={false}>
          <MenuContent
            aria-label={label}
            align="start"
            anchor={{ getBoundingClientRect: () => new DOMRect(point.x, point.y, 0, 0) }}
            finalFocus={element}
          >
            <MenuItem
              closeOnClick={false}
              disabled={!now || now.now <= now.least}
              onClick={() => nudge(-FAR)}
            >
              {words.smaller}
            </MenuItem>
            <MenuItem
              closeOnClick={false}
              disabled={!now || now.now >= now.max}
              onClick={() => nudge(FAR)}
            >
              {words.larger}
            </MenuItem>
            {now?.folds === undefined ? null : (
              <MenuItem onClick={() => group.toggle(now.folds as string)}>
                {now.foldsOpen ? words.close : words.open}
              </MenuItem>
            )}
            <MenuSeparator />
            <MenuItem onClick={() => group.resetBeside(id)}>{words.reset}</MenuItem>
          </MenuContent>
        </Menu>
      </>
    );
  },
);

export interface UseResizablePanelsReturn {
  /** Closes the panel with this `id`, if it is `collapsible`. */
  collapse: (id: string) => void;
  /** Opens it again, at the size it had. */
  expand: (id: string) => void;
  /** Gives all panels the sizes they had at first. */
  reset: () => void;
}

/** For a button inside ResizablePanels. One outside holds `open` or `sizes` instead. */
export function useResizablePanels(): UseResizablePanelsReturn {
  const { toggle, reset } = useGroup("useResizablePanels");
  return { collapse: (id) => toggle(id, false), expand: (id) => toggle(id, true), reset };
}
