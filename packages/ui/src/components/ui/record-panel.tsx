"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import { cn } from "cn";
import { ArrowDownIcon, ArrowUpIcon, InfoIcon, XIcon } from "lucide-react";
import {
  createContext,
  type FocusEvent,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useInsertionEffect,
  useRef,
  useState,
  version,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useElementSize } from "../../hooks/use-element-size.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useOverlayBody } from "../../hooks/use-overlay-body.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import type { RecordPanelChangeDetails, RecordPanelModel } from "../../hooks/use-record-panel.js";
import { useResizeHandle } from "../../hooks/use-resize-handle.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { Alert, AlertDescription } from "./alert.js";
import { AlertActions } from "./alert-actions.js";
import { Button } from "./button.js";
import { Drawer, DrawerContent, DrawerTitle } from "./drawer.js";
import { IconButton } from "./icon-button.js";
import { Skeleton } from "./skeleton.js";

/** The words of a RecordPanel. Numbers come as text, written for the reader's language. */
export interface RecordPanelLabels {
  /** Default "Previous record". */
  previous: string;
  /** Default "Next record". */
  next: string;
  /** Default "Close". */
  close: string;
  /** Its place in the list: "3 of 25". `count` is only there when it is known. */
  position: (position: string, count: string | undefined) => string;
  /** The title while nothing is known of the record. Default "Record". */
  untitled: string;
  /** Default "Loading". */
  loading: string;
  /** Default "This record couldn't be loaded.". */
  failed: string;
  /** Default "Try again". */
  retry: string;
  /** Default "This record can't be found. It may have been deleted.". */
  notFound: string;
  /** Stands there when a filter or another page hides its row. */
  notInList: string;
  /** The name of the edge that changes the width. Default "Change width". */
  resize: string;
}

const defaultLabels: RecordPanelLabels = {
  previous: "Previous record",
  next: "Next record",
  close: "Close",
  position: (position, count) => (count === undefined ? position : `${position} of ${count}`),
  untitled: "Record",
  loading: "Loading",
  failed: "This record couldn't be loaded.",
  retry: "Try again",
  notFound: "This record can't be found. It may have been deleted.",
  notInList: "This record isn't in the list as you see it now.",
  resize: "Change width",
};

interface Frame {
  panel: RecordPanelModel<unknown>;
  title: ReactNode;
  headingLevel: 1 | 2 | 3 | 4 | 5 | 6;
  heading: RefObject<HTMLElement | null>;
  headingId: string;
  labels: RecordPanelLabels;
  /** Its place in the list, in words. */
  place: string | undefined;
  /** Whether it is a dialog, which has a title of its own kind. */
  isOver: boolean;
}
const FrameContext = createContext<Frame | null>(null);
function useFrame(part: string): Frame {
  const frame = useContext(FrameContext);
  if (!frame) throw new Error(`${part} must be inside RecordPanel.`);
  return frame;
}

const pad = "px-(--glowyx-record-panel-pad,--spacing(5))";
/** With less height than this, as beside a phone's keyboard, all of it scrolls. */
const low =
  "[@container_overlay-room_(max-height:18rem)]:flex-none [@container_overlay-room_(max-height:18rem)]:overflow-visible";

export interface RecordPanelHeaderOwnProps {
  /** What stands between the title and the arrows, such as a menu. */
  children?: ReactNode | undefined;
  /** Leaves the arrows and the place in the list out with `false`. Default `true`. */
  nav?: boolean | undefined;
}
export type RecordPanelHeaderProps = RecordPanelHeaderOwnProps & Omit<PartProps<"div">, "children">;

/** The title, the way to the records before and after, and the button that closes the panel. */
export const RecordPanelHeader = forwardRef<HTMLElement, RecordPanelHeaderProps>(
  function RecordPanelHeader({ children, nav = true, ...props }, ref) {
    const { panel, title, headingLevel, heading, headingId, labels, isOver } =
      useFrame("RecordPanelHeader");
    const Heading = `h${headingLevel}` as "h2";
    const name = {
      id: headingId,
      tabIndex: -1,
      className:
        "min-w-0 flex-auto rounded-sm font-semibold text-base leading-snug wrap-anywhere focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
      children: title,
    };
    return usePart(
      "div",
      "record-panel-header",
      cn(
        "flex min-h-14 shrink-0 flex-wrap items-center justify-end gap-x-2 gap-y-1 py-2",
        pad,
        // The cross stands further out than the text, by the room around it.
        "pe-2.5",
      ),
      {
        ...props,
        children: (
          <>
            {/* It has the line for itself where the buttons would leave it no more than a word. */}
            <div data-slot="record-panel-name" className="min-w-24 flex-1 basis-24 py-1">
              {isOver ? (
                <DrawerTitle
                  {...name}
                  ref={heading as RefObject<HTMLHeadingElement>}
                  render={<Heading />}
                />
              ) : (
                <Heading
                  {...name}
                  ref={heading as RefObject<HTMLHeadingElement>}
                  data-slot="record-panel-title"
                />
              )}
            </div>
            <div data-slot="record-panel-buttons" className="flex shrink-0 items-center gap-1">
              {children}
              {nav && <RecordPanelNav />}
              <IconButton
                size="sm"
                label={labels.close}
                onClick={({ nativeEvent }) =>
                  panel.close({ reason: "close-press", event: nativeEvent })
                }
              >
                <XIcon />
              </IconButton>
            </div>
          </>
        ),
      },
      ref,
    );
  },
);

export type RecordPanelNavProps = Omit<PartProps<"div">, "children">;

/** Goes to the record before and after, and says which one this is: "3 of 25". */
export const RecordPanelNav = forwardRef<HTMLElement, RecordPanelNavProps>(
  function RecordPanelNav(props, ref) {
    const { panel, labels, place } = useFrame("RecordPanelNav");
    const { canPrevious, canNext } = panel;
    return usePart(
      "div",
      "record-panel-nav",
      "flex items-center gap-1",
      {
        ...props,
        children: (
          <>
            {place !== undefined && (
              <span
                data-slot="record-panel-position"
                // Words in another direction than the page's would come out as "of 25 3".
                dir="auto"
                className="whitespace-nowrap pe-1 text-muted-foreground text-sm tabular-nums"
                suppressHydrationWarning
              >
                {place}
              </span>
            )}
            <IconButton
              size="sm"
              label={labels.previous}
              // At the end of the list it keeps the focus.
              disabled={!canPrevious}
              focusableWhenDisabled
              onClick={({ nativeEvent }) => panel.previous(nativeEvent)}
            >
              <ArrowUpIcon />
            </IconButton>
            <IconButton
              size="sm"
              label={labels.next}
              disabled={!canNext}
              focusableWhenDisabled
              onClick={({ nativeEvent }) => panel.next(nativeEvent)}
            >
              <ArrowDownIcon />
            </IconButton>
          </>
        ),
      },
      ref,
    );
  },
);

export type RecordPanelBodyProps = PartProps<"div">;

/** What is known of the record. It scrolls by itself, between the title and the footer. */
export const RecordPanelBody = forwardRef<HTMLElement, RecordPanelBodyProps>(
  function RecordPanelBody(props, ref) {
    const { headingId } = useFrame("RecordPanelBody");
    const body = useOverlayBody<HTMLElement>({ labelledBy: headingId });
    return usePart(
      "div",
      "record-panel-body",
      cn(
        "min-h-0 flex-auto scroll-pt-10 scroll-pb-6 overflow-y-auto overscroll-contain pt-1 pb-5 wrap-anywhere",
        // Always there, so that nothing moves when they show.
        "border-transparent border-y transition-[border-color] duration-150 ease-out data-more-above:border-t-border data-more-below:border-b-border motion-reduce:transition-none",
        "focus-visible:outline-hidden focus-visible:inset-ring-(length:--glowyx-ring-width,3px) focus-visible:inset-ring-ring",
        low,
        pad,
      ),
      props,
      useMergedRefs(body.ref, ref),
      { ...body.bodyProps },
    );
  },
);

export type RecordPanelFooterProps = PartProps<"div">;

/** The buttons for the record. They stay in view while the body scrolls. */
export const RecordPanelFooter = forwardRef<HTMLElement, RecordPanelFooterProps>(
  function RecordPanelFooter(props, ref) {
    useFrame("RecordPanelFooter");
    return usePart(
      "div",
      "record-panel-footer",
      cn(
        "-mt-px flex shrink-0 flex-wrap items-center justify-end gap-2 border-border border-t py-3 pb-[max(--spacing(3),env(safe-area-inset-bottom))]",
        pad,
      ),
      props,
      ref,
    );
  },
);

export interface RecordPanelOwnProps<Row> {
  /** What `useRecordPanel` gives. */
  panel: RecordPanelModel<Row>;
  /** Names the record. While the whole of it loads, it gets the row. */
  title: (record: Row) => ReactNode;
  /** Draws the record: a RecordPanelBody, and a RecordPanelFooter for its buttons. */
  children: (record: Row) => ReactNode;
  /** In place of the RecordPanelHeader, or one with more in it. */
  header?: ReactNode | undefined;
  /**
   * `"beside"` takes room next to the table, `"over"` is a drawer. `"auto"` is beside while the element
   * around it is as wide as `besideFrom`. Default `"auto"`.
   */
  mode?: "auto" | "beside" | "over" | undefined;
  /** In rem, how wide the element around it has to be for the two to stand side by side. Default `60`. */
  besideFrom?: number | undefined;
  /** The side it stands on, in the reading direction. Default `"end"`. */
  side?: "start" | "end" | undefined;
  /** 20, 26 or 34rem wide. As a drawer it takes all of a phone. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Lets people move its inner edge, by dragging or with the arrow keys. Default `false`. */
  resizable?: boolean | undefined;
  /** The width of a resizable one, in px. Use with `onWidthChange` to control it. */
  width?: number | undefined;
  /** The width it begins with, in px. Default: that of `size`. */
  defaultWidth?: number | undefined;
  /** How narrow it gets, in px. Default `280`. */
  minWidth?: number | undefined;
  /** How wide it gets, in px. 20rem are always left to the table. Default `960`. */
  maxWidth?: number | undefined;
  /** Called with the width that a drag ends with, and with that of every key. */
  onWidthChange?: ((width: number) => void) | undefined;
  /** The level of its title. Default `2`. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  /** The words, for another language. */
  labels?: Partial<RecordPanelLabels> | undefined;
  /** For the numbers. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
}

export type RecordPanelProps<Row = unknown> = RecordPanelOwnProps<Row> &
  Omit<PartProps<"section">, keyof RecordPanelOwnProps<Row> | "render">;

/** In rem, what is always left to the table while people drag. */
const LEFT = 20;
const rem = () => Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

const widths = {
  sm: "w-(--glowyx-record-panel-width,--spacing(80))",
  md: "w-(--glowyx-record-panel-width,--spacing(104))",
  lg: "w-(--glowyx-record-panel-width,--spacing(136))",
};
const overClasses = {
  sm: "sm:data-[swipe-direction=left]:w-80 sm:data-[swipe-direction=right]:w-80",
  md: "sm:data-[swipe-direction=left]:w-104 sm:data-[swipe-direction=right]:w-104",
  lg: "sm:data-[swipe-direction=left]:w-136 sm:data-[swipe-direction=right]:w-136",
  // A strip of the page would only take room away.
  phone:
    "bg-card text-card-foreground max-sm:data-[swipe-direction=left]:w-screen max-sm:data-[swipe-direction=left]:rounded-none max-sm:data-[swipe-direction=right]:w-screen max-sm:data-[swipe-direction=right]:rounded-none",
};
const besideClasses = {
  root: "flex shrink-0 flex-col border-border bg-card text-card-foreground",
  start: "order-first border-e",
  end: "border-s",
  // It was opened with room beside the table, and has none left, as after a tablet was turned. In a
  // drawer it would begin anew, and what people have typed into it would be gone.
  cramped: "fixed inset-y-0 z-50 w-104 max-w-[calc(100vw-3rem)] shadow-xl forced-colors:border",
  inner:
    "sticky top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] flex max-h-[calc(100dvh-var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-inset-bottom,0px))] min-h-0 flex-col",
};

/** The edge that people drag. */
function Edge({
  section,
  side,
  size,
  min,
  max,
  label,
  onDraft,
  onSize,
}: {
  section: RefObject<HTMLElement | null>;
  side: "start" | "end";
  size: number | undefined;
  min: number;
  max: number;
  label: string;
  onDraft: (width: number | undefined) => void;
  onSize: (width: number) => void;
}) {
  const now = useElementSize(section)?.width ?? 0;
  const { handleProps, dragging } = useResizeHandle({
    size: Math.min(max, Math.max(min, size ?? now)),
    min,
    max,
    side,
    onResize: onDraft,
    onResizeEnd: onSize,
  });
  // Also after a drag that Escape took back.
  useEffect(() => {
    if (!dragging) onDraft(undefined);
  }, [dragging, onDraft]);
  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: its role, separator, is among the handle's props
    <div
      {...handleProps}
      data-slot="record-panel-edge"
      aria-label={label}
      className={cn(
        "absolute inset-y-0 z-10 flex w-4 items-center justify-center focus-visible:outline-hidden",
        "after:h-10 after:w-1 after:rounded-full after:bg-input after:transition-[background-color,box-shadow] after:duration-150 after:content-[''] motion-reduce:after:transition-none forced-colors:after:bg-[CanvasText]",
        "hover:after:bg-ring focus-visible:after:bg-ring focus-visible:after:ring-(length:--glowyx-ring-width,3px) focus-visible:after:ring-ring data-dragging:after:bg-ring forced-colors:data-dragging:after:bg-[Highlight] forced-colors:focus-visible:after:bg-[Highlight] forced-colors:hover:after:bg-[Highlight]",
        side === "end" ? "-start-2" : "-end-2",
      )}
    />
  );
}

/** What stands in the panel, whether beside the table or over it. */
function Content({ header, children }: { header: ReactNode; children: ReactNode }) {
  const { panel, labels, heading, place } = useFrame("RecordPanel");
  const { value, shown, status, isInList, arrival } = panel;
  const { announce, region } = useAnnounce();
  const isStale = status === "loading" && shown !== undefined;
  const isKnown = status !== "not-found" && value !== null;
  const isHidden = isKnown && !isInList;

  // The focus stays on the arrow that was pressed, so what came is said aloud, once.
  const met = useRef(arrival);
  const say = useStableCallback(() =>
    announce([heading.current?.textContent, place].filter(Boolean).join(", ")),
  );
  useEffect(() => {
    if (met.current === arrival) return;
    met.current = arrival;
    if (arrival?.reason === "next-press" || arrival?.reason === "previous-press") say();
  }, [arrival, say]);
  const { notInList } = labels;
  useEffect(() => {
    if (isHidden) announce(notInList);
  }, [isHidden, notInList, announce]);

  const alert = status === "error" && (
    <div data-slot="record-panel-error" className={cn("shrink-0 py-3", pad)}>
      <Alert variant="error" size="sm">
        <AlertDescription>{labels.failed}</AlertDescription>
        <AlertActions>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              // The button goes with its message.
              heading.current?.focus();
              panel.reload();
            }}
          >
            {labels.retry}
          </Button>
        </AlertActions>
      </Alert>
    </div>
  );
  return (
    <>
      {header}
      {isHidden && (
        <p
          data-slot="record-panel-note"
          className={cn(
            "flex shrink-0 items-start gap-2 bg-muted py-2 text-muted-foreground text-sm",
            pad,
          )}
        >
          <InfoIcon
            aria-hidden="true"
            data-slot="record-panel-note-icon"
            className="mt-0.5 size-4 shrink-0"
          />
          <span data-slot="record-panel-note-text">{notInList}</span>
        </p>
      )}
      {alert}
      {shown && (
        <div
          data-slot="record-panel-content"
          data-stale={isStale ? "" : undefined}
          aria-busy={isStale || undefined}
          // A button in it would still work on the record before. React 18 writes the attribute only
          // for a text, React 19 only for a boolean.
          {...(isStale && {
            inert: (Number.parseInt(version, 10) < 19 ? "" : true) as boolean,
          })}
          className={cn(
            "flex min-h-0 flex-auto flex-col transition-opacity duration-150 motion-reduce:transition-none",
            // A quick answer comes before anything is dimmed.
            "data-stale:opacity-50 data-stale:delay-150",
            low,
          )}
        >
          {/* Each record begins anew: what was typed into a field belongs to the one before. */}
          <Fragment key={shown.id}>{children}</Fragment>
        </div>
      )}
      {!shown && status === "loading" && (
        <div
          data-slot="record-panel-loading"
          className={cn("relative flex flex-col gap-3 pt-2 pb-6", pad)}
        >
          <span role="status" data-slot="record-panel-loading-text" className="sr-only">
            {labels.loading}
          </span>
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="mt-3 h-24 w-full" />
        </div>
      )}
      {status === "not-found" && (
        <p
          data-slot="record-panel-missing"
          className={cn("pt-1 pb-6 text-muted-foreground text-sm", pad)}
        >
          {labels.notFound}
        </p>
      )}
      {region}
    </>
  );
}

/** Whether Escape means something else there: a list that is open, or a search that it empties. */
const keepsEscape = (target: Element) =>
  target.closest(
    "[aria-haspopup][aria-expanded=true], [role=combobox][aria-expanded=true], input[type=search]:not(:placeholder-shown)",
  ) !== null;

const activeIn = (element: Element) =>
  (element.getRootNode() as Document | ShadowRoot).activeElement ?? null;

/** A dialog with the focus that lies over the panel, such as the question whether to leave it. */
function dialogOver(place: Element, active: Element | null): Element | null {
  const dialog = active?.closest("[role=dialog],[role=alertdialog]") ?? null;
  return dialog?.contains(place) ? null : dialog;
}

/**
 * Does it at once, or when the question has gone, which moves the focus itself as it goes: to something
 * that had it long ago, when what had it last is no longer there.
 */
function afterQuestion(place: Element, move: (wasAsked: boolean) => void) {
  const most = 90;
  let frames = 0;
  const look = () => {
    if (frames < most && dialogOver(place, activeIn(place))) {
      frames += 1;
      requestAnimationFrame(look);
    } else move(frames > 0);
  };
  look();
}

/** Holds a value from one render to the next, which a render may read. */
function memory<T>(value: T) {
  let held = value;
  return {
    read: () => held,
    hold(next: T) {
      held = next;
    },
  };
}

/** The panel as it last was, for the time in which it goes away. */
function useWhileOpen<T>(value: T, isOpen: boolean): T {
  const [last] = useState(() => memory(value));
  useInsertionEffect(() => {
    if (isOpen) last.hold(value);
  });
  return isOpen ? value : last.read();
}

const Root = forwardRef<HTMLElement, RecordPanelProps>(function RecordPanel(
  {
    panel: model,
    title,
    children,
    header = <RecordPanelHeader />,
    mode = "auto",
    besideFrom = 60,
    side = "end",
    size = "md",
    resizable = false,
    width: widthProp,
    defaultWidth,
    minWidth = 280,
    maxWidth = 960,
    onWidthChange,
    headingLevel = 2,
    labels,
    locale,
    className,
    style,
    onKeyDown,
    onFocus,
    onBlur,
    ...props
  },
  ref,
) {
  const isOpen = model.value !== null;
  const panel = useWhileOpen(model, isOpen);
  const words = { ...defaultLabels, ...labels };
  const headingId = useId();
  const heading = useRef<HTMLElement>(null);
  const section = useRef<HTMLElement>(null);
  const isRtl = useDirection() === "rtl";

  // ---- Beside the table or over it.

  const box = useRef<Element | null>(null);
  const room = useElementSize(box)?.width;
  const isMeasured = room !== undefined;
  const isNarrow = isMeasured && room < besideFrom * rem();
  const form = mode === "auto" ? (isNarrow ? "over" : "beside") : mode;
  // An open one keeps its form, or what stands in its fields would be lost.
  const [held, setHeld] = useState({ isOpen, form, mode, isSure: false });
  const isNew = isOpen && (!held.isOpen || !held.isSure || held.mode !== mode);
  // A closed drawer waits for the next record, and has the time to slide away.
  const isKept = isOpen ? !isNew : held.form === "over";
  const next = { isOpen, form: isKept ? held.form : form, mode, isSure: isMeasured || !isOpen };
  if (
    next.isOpen !== held.isOpen ||
    next.form !== held.form ||
    next.mode !== held.mode ||
    next.isSure !== held.isSure
  ) {
    setHeld(next);
  }
  const isOver = next.form === "over";
  const isCramped = mode === "auto" && isNarrow;

  const [ownWidth, setOwnWidth] = useState(defaultWidth);
  const [draft, setDraft] = useState<number>();
  const width = resizable ? (draft ?? widthProp ?? ownWidth) : undefined;
  const keepWidth = (next: number) => {
    setDraft(undefined);
    setOwnWidth(next);
    onWidthChange?.(next);
  };
  const most = isMeasured ? Math.max(minWidth, Math.min(maxWidth, room - LEFT * rem())) : maxWidth;

  // ---- The focus of the one beside. A drawer sees to its own.

  /** Whether the focus is in it. A browser takes it away before we hear that the panel has gone. */
  const isHere = useRef(false);
  const isBeside = isOpen && !isOver;
  const { arrival } = model;
  const met = useRef<RecordPanelChangeDetails | null>(null);
  useEffect(() => {
    if (!isBeside || !arrival || met.current === arrival) return;
    met.current = arrival;
    if (!/^(row-press|imperative-action)$/.test(arrival.reason) || !heading.current) return;
    afterQuestion(heading.current, () => heading.current?.focus());
  }, [isBeside, arrival]);
  /** Where it goes afterwards: to the row, or to what else there is when the last one has gone. */
  const findWay = () =>
    model.findRow() ?? (box.current ? tabbableIn(box.current)[0] : undefined) ?? null;
  const giveBack = useStableCallback(() => {
    if (!isHere.current) return;
    isHere.current = false;
    // Who else takes the focus in this moment is known only after it.
    queueMicrotask(() => {
      const place = box.current;
      if (!place) return;
      afterQuestion(place, (wasAsked) => {
        const way = findWay();
        const active = way && activeIn(way);
        if (way && (wasAsked || !active || active === way.ownerDocument.body)) way.focus();
      });
    });
  });
  useIsomorphicLayoutEffect(() => {
    if (!isBeside) giveBack();
  }, [isBeside, giveBack]);

  const { record, shown, position, count } = panel;
  const language = useFormatLocale(locale);
  const write = (value: number) => value.toLocaleString(language);
  const frame: Frame = {
    panel,
    title: record === undefined ? words.untitled : title(record),
    headingLevel,
    heading,
    headingId,
    labels: words,
    place:
      position === undefined
        ? undefined
        : words.position(write(position), count === undefined ? undefined : write(count)),
    isOver,
  };
  const content = (
    <FrameContext.Provider value={frame}>
      <Content header={header}>{shown && children(shown.record)}</Content>
    </FrameContext.Provider>
  );
  const own = {
    "data-size": size,
    "data-state": panel.status === "closed" ? undefined : panel.status,
  };
  const besideRef = useMergedRefs(section, ref);

  return (
    <>
      <span
        hidden
        data-slot="record-panel-place"
        ref={(place) => {
          box.current = place?.parentElement ?? null;
        }}
      />
      {isBeside && (
        <section
          ref={besideRef}
          data-slot="record-panel"
          data-mode="beside"
          aria-labelledby={headingId}
          {...own}
          {...props}
          className={cn(
            besideClasses.root,
            besideClasses[side],
            isCramped
              ? cn(besideClasses.cramped, side === "end" ? "end-0" : "start-0")
              : cn(widths[size], "max-w-[max(70%,100%-20rem)]"),
            // Not measured yet, on a server: CSS hides it on a narrow screen.
            mode === "auto" && !isMeasured && "max-[60rem]:hidden",
            className,
          )}
          style={width === undefined || isCramped ? style : { width, ...style }}
          onFocus={(event: FocusEvent<HTMLElement>) => {
            isHere.current = event.currentTarget.contains(event.target);
            onFocus?.(event);
          }}
          onBlur={(event: FocusEvent<HTMLElement>) => {
            // A window that is left keeps its focus for later, and a question only borrows it.
            const isLent = dialogOver(event.currentTarget, event.relatedTarget as Element | null);
            if (activeIn(event.target) !== event.target && !isLent) isHere.current = false;
            onBlur?.(event);
          }}
          onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
            onKeyDown?.(event);
            const target = event.target as Element;
            // An arrow at the end of the list, which is switched off, prevents every key but Tab.
            const isTaken = event.defaultPrevented && !target.closest("[aria-disabled=true]");
            if (event.key !== "Escape" || isTaken) return;
            // What was opened from here reports its keys here too, though it is elsewhere on the page.
            if (event.nativeEvent.isComposing || !event.currentTarget.contains(target)) return;
            if (keepsEscape(target)) return;
            event.preventDefault();
            // It closes the panel, not the dialog around the table.
            event.stopPropagation();
            model.close({ reason: "escape-key", event: event.nativeEvent });
          }}
        >
          <div data-slot="record-panel-inner" className={besideClasses.inner}>
            {content}
            {resizable && !isCramped && (
              <Edge
                section={section}
                side={side}
                size={width}
                min={minWidth}
                max={most}
                label={words.resize}
                onDraft={setDraft}
                onSize={keepWidth}
              />
            )}
          </div>
        </section>
      )}
      {isOver && (
        <Drawer
          open={isOpen}
          onOpenChange={(open, { reason, event }) => {
            if (open) return;
            model.close({ reason: reason as RecordPanelChangeDetails["reason"], event });
          }}
          side={(side === "end") !== isRtl ? "right" : "left"}
        >
          <DrawerContent
            ref={ref as ForwardedRef<HTMLDivElement>}
            scroll="body"
            showCloseButton={false}
            initialFocus={heading}
            finalFocus={() => findWay() ?? true}
            resizable={resizable}
            width={width}
            minWidth={minWidth}
            maxWidth={maxWidth}
            onWidthChange={keepWidth}
            resizeLabel={words.resize}
            data-mode="over"
            {...own}
            {...(props as object)}
            style={style}
            onKeyDown={onKeyDown as never}
            onFocus={onFocus as never}
            onBlur={onBlur as never}
            className={cn(overClasses.phone, width === undefined && overClasses[size], className)}
          >
            {content}
          </DrawerContent>
        </Drawer>
      )}
    </>
  );
});

/**
 * Shows one record of a DataTable beside it, or over it where there is no room, while the list stays as
 * it is. Put it after the table in a row, `<div className="flex">`, where it takes its room from. It
 * draws nothing while no record is open. `className`, `ref` and the other props go to the panel.
 */
export const RecordPanel = Root as unknown as <Row>(
  props: RecordPanelProps<Row> & RefAttributes<HTMLElement>,
) => ReactElement;
