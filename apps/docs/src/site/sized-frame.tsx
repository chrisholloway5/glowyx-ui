"use client";

import { cn } from "cn";
import { Toggle, ToggleGroup, useResizeHandle } from "glowyx-ui";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import {
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { isScreen, screenNames, screens } from "./block-screens";
import { chipClass } from "./chosen";
import { isForeign } from "./live-talk";
import { useWidth } from "./use-width";

// Physical sides: left-0. The page in it shrinks towards its top left corner, whichever way this one reads.

const icons = { desktop: Monitor, tablet: Tablet, phone: Smartphone };

/** The narrowest and the widest window that the frame can be. */
const LEAST = 320;
const MOST = 1280;
/** The room at each side of the frame, where the handle stands. */
const SIDE = 24;
/** A frame gets no lower than this for something low, such as a header, whose menus need room too. */
const LOWEST = 384;
/** A column narrower than this shows the page at its own width, with nothing to choose. */
const CHOOSE_FROM = 448;

/**
 * The frame is drawn smaller once its window is wider than the room for it, so from there on its edge
 * no longer moves. The hand goes on, over the space beside the frame, and there each pixel counts for
 * more: at its end the window is as wide as a desktop's.
 */
const beyond = (room: number) => (MOST - room) / (2 * SIDE);

/** How far apart the hand holds the edges of the frame, for a window of this width. */
export const spreadOf = (width: number, room: number): number =>
  width <= room ? width : room + (width - room) / beyond(room);

/** The width of the window for edges that far apart. */
export function widthOf(spread: number, room: number): number {
  const width = spread <= room ? spread : room + (spread - room) * beyond(room);
  return Math.round(Math.min(MOST, Math.max(LEAST, width)));
}

/** The width that an address asks for: "phone", or a number that somebody dragged to. */
export function widthFrom(size = ""): number {
  if (isScreen(size)) return screens[size].width;
  const width = /^\d+$/.test(size) ? Number(size) : MOST;
  return Math.min(MOST, Math.max(LEAST, width));
}

/** And back. A desktop is what the page opens with, so the address says nothing of it. */
export function sizeOf(width: number): string {
  if (width === MOST) return "";
  return screenNames.find((name) => screens[name].width === width) ?? String(width);
}

/** The handle at the frame's edge. The frame stays in the middle, so it grows at both sides. */
function Handle({
  width,
  room,
  frame,
  onChange,
  onDrag,
}: {
  width: number;
  room: number;
  /** The frame's id. */
  frame: string;
  onChange: (width: number) => void;
  onDrag: (dragging: boolean) => void;
}) {
  const { handleProps, dragging } = useResizeHandle({
    size: spreadOf(width, room) / 2,
    min: LEAST / 2,
    max: spreadOf(MOST, room) / 2,
    controls: frame,
    onResize: (half) => onChange(widthOf(half * 2, room)),
  });
  useLayoutEffect(() => onDrag(dragging), [dragging, onDrag]);

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const { key, shiftKey, altKey, ctrlKey, metaKey, currentTarget } = event;
    if (dragging || altKey || ctrlKey || metaKey) return handleProps.onKeyDown?.(event);
    const forwards = getComputedStyle(currentTarget).direction === "rtl" ? -1 : 1;
    const step = shiftKey ? 100 : 10;
    const next = {
      ArrowRight: width + step * forwards,
      ArrowLeft: width - step * forwards,
      Home: LEAST,
      End: MOST,
    }[key];
    if (next === undefined) return;
    event.preventDefault();
    onChange(widthOf(spreadOf(next, room), room));
  }

  const props = {
    ...handleProps,
    onKeyDown,
    "aria-label": "Width of the preview",
    "aria-valuenow": width,
    "aria-valuemin": LEAST,
    "aria-valuemax": MOST,
    "aria-valuetext": `${width} pixels`,
    "data-needs-script": "",
  };
  return (
    <div
      {...props}
      className="group/handle absolute inset-y-0 -end-6 flex w-6 items-center justify-center focus-visible:outline-hidden"
    >
      <span className="h-12 w-1.5 rounded-full bg-input group-hover/handle:bg-foreground group-focus-visible/handle:bg-foreground group-focus-visible/handle:ring-[3px] group-focus-visible/handle:ring-ring group-focus-visible/handle:ring-offset-2 group-focus-visible/handle:ring-offset-muted group-data-dragging/handle:bg-foreground motion-safe:transition-colors forced-colors:bg-[CanvasText]" />
    </div>
  );
}

/**
 * A page of this site in a window whose width you choose: with a press for a desktop, a tablet and a
 * phone, or by dragging the edge. So what follows the window's width does so here too, and the page
 * around it carries nothing of the code in it.
 */
export function SizedFrame({
  frame,
  src,
  label,
  size,
  onSize,
  contentHeight,
  onThere,
  tools,
  under,
  children,
}: {
  frame: RefObject<HTMLIFrameElement | null>;
  src: string;
  label: string;
  /** What the address says of the width: "phone", "600", or nothing for a desktop. */
  size: string | undefined;
  onSize: (size: string) => void;
  /** How high its page is, for a frame that is no higher than that. */
  contentHeight?: number | undefined;
  /** Called with the frame each time a page has loaded in it. */
  onThere: (frame: HTMLIFrameElement) => void;
  /** What stands beside the choice of a width. */
  tools: ReactNode;
  /** A second line of choices. */
  under?: ReactNode;
  /** Its picture, which stands there until the frame has loaded. */
  children?: ReactNode;
}) {
  const frameId = useId();
  const [column, columnWidth] = useWidth<HTMLDivElement>();
  const chosen = widthFrom(size);
  const setWidth = (next: number) => onSize(sizeOf(next));
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const there = useRef(onThere);
  there.current = onThere;

  // It may have loaded before this page woke up. Without script nothing hides it.
  useLayoutEffect(() => {
    const box = frame.current;
    if (!box) return;
    // One at another address doesn't say whether it has loaded, but it is on its way at least.
    const page = isForeign(box) ? undefined : box.contentDocument;
    const isThere = !page || (page.readyState === "complete" && page.URL !== "about:blank");
    setLoading(!isThere);
    if (isThere) there.current(box);
  }, [frame]);

  const choosing = columnWidth !== undefined && columnWidth >= CHOOSE_FROM;
  // The border of the stage is 1 px at each side.
  const room = (columnWidth ?? MOST) - (choosing ? 2 * SIDE + 2 : 2);
  const measured = columnWidth !== undefined;
  const width = choosing || !measured ? chosen : Math.max(LEAST, room);
  const scale = Math.min(1, room / width);

  return (
    <div className="@container flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <ToggleGroup
          aria-label="Preview width"
          size="sm"
          data-needs-script=""
          className="gap-1 @max-md:hidden"
          value={screenNames.filter((name) => screens[name].width === width)}
          // Pressing the chosen screen again sends no value, and changes nothing.
          onValueChange={([next]) => isScreen(next) && setWidth(screens[next].width)}
        >
          {screenNames.map((name) => {
            const Icon = icons[name];
            return (
              <Toggle key={name} value={name} className={`px-2.5 ${chipClass}`}>
                <Icon aria-hidden="true" />
                {screens[name].title}
              </Toggle>
            );
          })}
        </ToggleGroup>
        <span
          aria-hidden="true"
          data-needs-script=""
          className="text-muted-foreground text-sm tabular-nums @max-md:hidden"
        >
          {width} px
        </span>
        <div className="ms-auto flex flex-wrap items-center gap-2 @max-md:ms-0">{tools}</div>
      </div>
      {under}
      <div
        ref={column}
        className="overflow-hidden rounded-xl border border-border bg-muted @md:px-6 @md:py-5"
      >
        {/* As high at every width of the window, so nothing below moves. */}
        <div
          className="relative mx-auto h-[min(46rem,72svh)] max-w-full @md:h-[min(46rem,72svh,115cqw)]"
          style={
            measured
              ? {
                  width: width * scale,
                  // With the border of 1 px above and below.
                  ...(contentHeight !== undefined && {
                    maxHeight: Math.max(LOWEST, Math.ceil(contentHeight * scale) + 2),
                  }),
                }
              : undefined
          }
        >
          <div className="absolute inset-0 overflow-hidden bg-background @md:rounded-lg @md:border @md:border-border @md:shadow-sm">
            {loading && width === MOST ? children : null}
            <iframe
              ref={frame}
              id={frameId}
              src={src}
              title={label}
              loading="lazy"
              onLoad={({ currentTarget }) => {
                onThere(currentTarget);
                setLoading(false);
              }}
              className={cn(
                "absolute top-0 left-0 size-full max-w-none origin-top-left",
                loading && "opacity-0",
                dragging && "pointer-events-none",
              )}
              style={
                measured
                  ? ({
                      width,
                      height: `${100 / scale}%`,
                      transform: scale < 1 ? `scale(${scale})` : undefined,
                    } as CSSProperties)
                  : undefined
              }
            />
          </div>
          {choosing ? (
            <Handle
              width={width}
              room={room}
              frame={frameId}
              onChange={setWidth}
              onDrag={setDragging}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
