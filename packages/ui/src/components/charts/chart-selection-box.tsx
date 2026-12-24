"use client";

import {
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { type ChartActiveView, useChartActive, useChartFrame } from "../../hooks/chart-context.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  areaOf,
  areasOf,
  boxOf,
  type ChartSelectionArea,
  type ChartSelectionBoxValue,
  dragged,
  gripAt,
  hasZoom,
  keyOf,
  maskOf,
  nextStop,
  placeIn,
  placesOf,
  pointerFor,
  rectBetween,
  rectOf,
  rowsWithin,
  type SelectionGrip,
  type SelectionPointer,
  type SelectionRect,
} from "../../lib/chart-selection.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { SelectionLayer, SelectionToolbar } from "./chart-selection-layer.js";

export type { ChartSelectionArea, ChartSelectionBoxValue };

export interface ChartSelectionBoxProps {
  /**
   * What the box limits: both axes, or only one, for which it goes from edge to edge. Bars and lines take "index".
   * Default "both".
   */
  axis?: "both" | "index" | "value" | undefined;
  /** The box when you hold it, in the units of the axes. Null is none. */
  boxed?: ChartSelectionBoxValue | null | undefined;
  /** The box to begin with. Default none. */
  defaultBoxed?: ChartSelectionBoxValue | null | undefined;
  /**
   * Called with the box and the numbers of the rows in it: while it is drawn, moved or cleared, when other data has other
   * rows in it, and once at the start for a box that is already there. A box that is drawn around nothing is null.
   */
  onBoxedChange?: ((box: ChartSelectionBoxValue | null, rows: number[]) => void) | undefined;
  /** "add" keeps the earlier boxes when Shift is held or the plus is pressed. Default "replace". */
  mode?: "replace" | "add" | undefined;
  /** The Select button above the plot. Fingers and zoomed charts need it. Default true. */
  toolbar?: boolean | undefined;
  /** Default "Select". */
  selectLabel?: string | undefined;
  /** Default "Add to selection". */
  addLabel?: string | undefined;
  /** Default "Clear selection". */
  clearLabel?: string | undefined;
  /** Default "{count} of {total} selected". */
  countText?: string | undefined;
  /** What the slider says on a row that is in the box. Default "in the selection". */
  rowText?: string | undefined;
}

interface Corner {
  x: number;
  y: number;
}

/** What is being done to a box, by a pointer or by keys. */
interface Gesture {
  by: "pointer" | "clicks" | "keys";
  /** Where it began, in pixels of the window and in percent of the plot. */
  from: { clientX: number; clientY: number };
  start: Corner;
  /** For keys: the corner that moves. */
  end: Corner;
  /** The box that is changed. Null for a new one. */
  held: { rect: SelectionRect; grip: SelectionGrip } | null;
  /** The boxes that stay as they are. */
  others: readonly ChartSelectionArea[];
  /** What Escape brings back. */
  before: ChartSelectionBoxValue | null;
  moving: boolean;
}

/** How far a pointer goes before it draws. Up to there it is a click. */
const SLIP = 4;

/** What was selected in a chart whose plot is away, because it has no rows for a while, by its `contribute`, which stays the same. */
const waiting = new WeakMap<object, ChartSelectionBoxValue | null>();

/** Hands on where the reader is, so that a moving pointer renders this and not the box. */
function Reader({ onMove }: { onMove: (active: ChartActiveView) => void }): ReactNode {
  const active = useChartActive("ChartSelectionBox");
  useEffect(() => onMove(active));
  return null;
}

/** A box to draw over a chart, which picks all the rows in it. It is a child of the chart, after its marks. */
export function ChartSelectionBox({
  axis = "both",
  boxed,
  defaultBoxed = null,
  onBoxedChange,
  mode = "replace",
  toolbar = true,
  selectLabel = "Select",
  addLabel = "Add to selection",
  clearLabel = "Clear selection",
  countText = "{count} of {total} selected",
  rowText = "in the selection",
}: ChartSelectionBoxProps) {
  const frame = useChartFrame("ChartSelectionBox");
  const { slot, plotRef, addPlotHandlers, contribute, locale } = frame;
  const id = useId();
  const active = useRef<ChartActiveView | null>(null);
  const follow = useCallback((view: ChartActiveView) => {
    active.current = view;
  }, []);
  const selectRef = useRef<HTMLButtonElement>(null);
  const [own, setOwn] = useState(() => {
    const before = waiting.get(contribute);
    return before === undefined ? defaultBoxed : before;
  });
  const [selecting, setSelecting] = useState(false);
  const [adding, setAdding] = useState(false);
  /** The box while it is drawn, which may hold nothing yet. */
  const [draft, setDraft] = useState<readonly ChartSelectionArea[] | null>(null);
  /** Where the box and the toolbar go once the chart is there: under its tooltip, and before its slider for Tab. */
  const [host, setHost] = useState<Element | null>(null);
  const [above, setAbove] = useState<Element | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const dragEnded = useRef(false);
  /** What the owner has been told since the last gesture began. */
  const told = useRef(new Set([keyOf(null, [])]));
  const lastTold = useRef(keyOf(null, []));
  const { announce, region } = useAnnounce();

  const value = boxed === undefined ? own : boxed;
  const places = useMemo(() => placesOf(frame), [frame]);
  const total = useMemo(() => new Set(places.map(({ row }) => row)).size, [places]);
  const rowsOf = (areas: readonly ChartSelectionArea[]) =>
    rowsWithin(
      places,
      areas.map((area) => rectOf(frame, area)),
    );
  const areas = draft ?? areasOf(value);
  const rows = rowsOf(areas);
  const write = (count: number) =>
    fillTemplate(countText, {
      count: count.toLocaleString(locale),
      total: total.toLocaleString(locale),
    });
  const sentence = areas.length > 0 ? write(rows.length) : null;

  const tell = (next: ChartSelectionBoxValue | null, found: number[]) => {
    const key = keyOf(next, found);
    // Both, since two moves can come between two paints, and an owner can hold on to another box.
    if (key === lastTold.current && key === keyOf(value, rowsOf(areasOf(value)))) return;
    told.current.add(key);
    lastTold.current = key;
    if (boxed === undefined) setOwn(next);
    onBoxedChange?.(next, found);
    announce(write(found.length));
  };

  // Other data, or another box from the owner, has other rows in it.
  const key = draft ? null : keyOf(value, rows);
  const settle = useStableCallback(() => {
    if (key === null || key === lastTold.current) return;
    // An owner that takes a moment, such as an address, still brings the boxes from the middle of the drag.
    if (value && told.current.has(key)) return;
    told.current = new Set([key]);
    lastTold.current = key;
    onBoxedChange?.(value, rows);
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: the key stands for the box and its rows
  useEffect(() => settle(), [key, settle]);

  const say = useStableCallback(() => {
    const inside = new Set(rows);
    contribute(
      id,
      sentence === null
        ? null
        : { summary: `${sentence}.`, textAt: (row) => (inside.has(row) ? rowText : null) },
    );
  });
  // Once it rests: the whole chart renders with it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the texts and the key stand for what is said
  useEffect(() => {
    if (key !== null) say();
  }, [key, sentence, rowText, say]);
  useEffect(() => () => contribute(id, null), [contribute, id]);

  // Without rows the chart takes its plot out of the page, and this with it.
  const rest = useStableCallback(() => {
    if (!plotRef.current) waiting.set(contribute, own);
  });
  useEffect(() => {
    waiting.delete(contribute);
    return rest;
  }, [contribute, rest]);

  useEffect(() => {
    const plot = plotRef.current;
    setHost(plot?.querySelector(`[data-slot="${slot}-plot"]`) ?? null);
    setAbove(plot?.parentElement?.querySelector(`[data-slot="${slot}-above"]`) ?? null);
  }, [plotRef, slot]);

  const inside = (at: number) => Math.min(100, Math.max(0, at));

  const begin = (next: Omit<Gesture, "before" | "moving">) => {
    gesture.current = { ...next, before: value, moving: false };
    told.current = new Set([keyOf(value, rowsOf(areasOf(value)))]);
  };
  /** Draws the box up to a place, and tells what is in it. */
  const goTo = (at: Corner) => {
    const now = gesture.current;
    if (!now) return;
    now.moving = true;
    const { held, start } = now;
    const end = { x: inside(at.x), y: inside(at.y) };
    const rect = held
      ? dragged(held.rect, held.grip, { x: at.x - start.x, y: at.y - start.y })
      : rectBetween(start, end);
    const moved = held !== null && held.grip.x === 0 && held.grip.y === 0;
    const next = [...now.others, areaOf(frame, rect, axis, moved)];
    setDraft(next);
    // One that holds nothing is no filter that hides everything.
    const full = next.filter((area) => rowsOf([area]).length > 0);
    tell(boxOf(full), rowsOf(full));
    active.current?.hide();
  };
  const finish = useStableCallback(() => {
    gesture.current = null;
    setDraft(null);
  });
  const drop = useStableCallback(() => {
    const { before = null } = gesture.current ?? {};
    finish();
    tell(before, rowsOf(areasOf(before)));
  });
  const clear = () => {
    finish();
    tell(null, []);
  };
  const clearByButton = () => {
    clear();
    // The button goes, and the focus with it.
    (
      selectRef.current ??
      plotRef.current?.querySelector<HTMLElement>(`[data-slot="${slot}-cursor"]`)
    )?.focus({ preventScroll: true });
  };
  const othersFor = (event: { shiftKey: boolean }, byKeys = false) =>
    mode === "add" && (adding || (event.shiftKey && !byKeys)) ? areasOf(value) : [];

  /** The box under a pointer, the newest first. */
  const met = (at: SelectionPointer) => {
    const all = areasOf(value);
    for (let i = all.length - 1; i >= 0; i--) {
      const rect = rectOf(frame, all[i] as ChartSelectionArea);
      const grip = gripAt(rect, at, at.size);
      if (grip) return { held: { rect, grip }, others: all.filter((_, other) => other !== i) };
    }
    return null;
  };

  const onPointerDown = useStableCallback((event: PointerEvent) => {
    dragEnded.current = false;
    const { target, clientX, clientY } = event;
    if (event.button !== 0 || event.isPrimary === false) return;
    if (gesture.current?.by === "clicks") return;
    if (gesture.current) finish();
    // What can be pressed keeps its press.
    if (target instanceof Element && target.closest(`button, a, [data-slot="${slot}-tooltip-box"]`))
      return;
    if (!selecting && (event.pointerType === "touch" || hasZoom(frame))) return;
    const at = placeIn(frame, event);
    if (!at || at.x < -2 || at.x > 102 || at.y < -2 || at.y > 100) return;
    const found = mode === "add" && event.shiftKey ? null : met(at);
    const { held, others } = found ?? { held: null, others: othersFor(event) };
    const start = held ? { x: at.x, y: at.y } : { x: inside(at.x), y: inside(at.y) };
    begin({ by: "pointer", from: { clientX, clientY }, start, end: start, held, others });
  });

  const onPointerMove = useStableCallback((event: PointerEvent) => {
    const now = gesture.current;
    const at = placeIn(frame, event);
    const plot = plotRef.current;
    if (!at || !plot) return;
    if (!now || now.by === "keys") {
      const grip = !selecting && hasZoom(frame) ? null : met(at)?.held.grip;
      plot.style.cursor = grip ? pointerFor(grip) : selecting ? "crosshair" : "";
      return;
    }
    const { clientX, clientY } = now.from;
    if (!now.moving && Math.hypot(event.clientX - clientX, event.clientY - clientY) < SLIP) return;
    if (!now.moving && now.by === "pointer") plot.setPointerCapture?.(event.pointerId);
    // The tooltip would lie over the box.
    event.stopPropagation();
    goTo(at);
  });

  const onPointerUp = useStableCallback((event: PointerEvent) => {
    const now = gesture.current;
    if (!now || now.by === "keys" || event.button !== 0) return;
    if (now.moving) {
      const at = placeIn(frame, event);
      if (at && now.by === "clicks") goTo(at);
      finish();
    } else if (selecting) {
      // Two presses do what a drag does, for those who can't drag. This was the first.
      begin({ ...now, by: "clicks", held: null, others: othersFor(event) });
      goTo(now.start);
    } else {
      gesture.current = null;
      return;
    }
    // The click that comes now picks no point.
    dragEnded.current = true;
  });

  const onClick = useStableCallback((event: MouseEvent) => {
    if (!dragEnded.current) return;
    event.stopPropagation();
    event.preventDefault();
    dragEnded.current = false;
  });

  const onPointerCancel = useStableCallback(() => {
    if (gesture.current?.by === "pointer") drop();
  });

  const onKeyDown = useStableCallback((event: KeyboardEvent) => {
    const { key: pressed } = event;
    const now = gesture.current;
    const keep = () => {
      event.preventDefault();
      event.stopPropagation();
    };
    if (pressed === "Shift" || event.altKey || event.ctrlKey || event.metaKey) return;
    if (pressed === "Enter" && now) {
      keep();
      finish();
      return;
    }
    if (pressed === "Escape" && value && !now) {
      keep();
      clear();
      return;
    }
    if (!event.shiftKey || !pressed.startsWith("Arrow")) {
      // Another key goes on in the chart, and the box is as it was left.
      if (now?.by === "keys") finish();
      return;
    }
    if (!selecting && hasZoom(frame)) return;
    keep();
    if (now?.by !== "keys") {
      const { current, cursor } = active.current ?? {};
      const at =
        frame.marks?.[cursor?.index ?? -1] ??
        places.find(({ row }) => row === current) ??
        places[0];
      if (!at) return;
      const start = { x: inside(at.x), y: inside(at.y) };
      begin({
        by: "keys",
        from: { clientX: 0, clientY: 0 },
        start,
        end: start,
        held: null,
        others: othersFor(event, true),
      });
    }
    const keys = gesture.current;
    if (!keys) return;
    const along = pressed === "ArrowLeft" || pressed === "ArrowRight" ? "x" : "y";
    const way = pressed === "ArrowRight" || pressed === "ArrowDown" ? 1 : -1;
    keys.end = { ...keys.end, [along]: nextStop(frame, along, keys.end[along], way) };
    goTo(keys.end);
  });

  useEffect(
    () =>
      addPlotHandlers({
        pointerdown: onPointerDown,
        pointermove: onPointerMove,
        pointerup: onPointerUp,
        pointercancel: onPointerCancel,
        click: onClick,
        keydown: onKeyDown,
        // Dragging over the texts of the axes would mark them.
        selectstart: (event) => {
          if (gesture.current) event.preventDefault();
        },
        focusout: () => {
          if (gesture.current?.by === "keys") finish();
        },
      }),
    [
      addPlotHandlers,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onClick,
      onKeyDown,
      finish,
    ],
  );

  // One finger scrolls the page until Select is pressed, and then draws.
  useEffect(() => {
    const plot = plotRef.current;
    if (!plot || !selecting) return;
    plot.style.touchAction = "none";
    return () => {
      plot.style.touchAction = "";
      plot.style.cursor = "";
    };
  }, [selecting, plotRef]);

  const drawing = draft !== null;
  const has = drawing || value !== null;
  const onEscape = useStableCallback((event: KeyboardEvent) => {
    if (event.key !== "Escape" || (event.defaultPrevented && !drawing)) return;
    const plot = plotRef.current;
    // A mouse draws while the focus is anywhere. It stands for the focus as long as it is on the plot.
    const near = document.activeElement === document.body && plot?.matches(":hover");
    if (!drawing && !near) return;
    // A dialog around the chart stays open.
    event.preventDefault();
    event.stopPropagation();
    if (drawing) drop();
    else clear();
  });
  useEffect(() => {
    if (!has) return;
    window.addEventListener("keydown", onEscape, true);
    return () => window.removeEventListener("keydown", onEscape, true);
  }, [has, onEscape]);

  const onToolbarKey = (event: ReactKeyboardEvent) => {
    if (event.key !== "Escape" || !value) return;
    event.preventDefault();
    event.stopPropagation();
    clear();
  };

  const rects = areas.map((area) => rectOf(frame, area));
  // The marks themselves pale. A veil over them would show on every surface that isn't a card's.
  const mask = rects.length > 0 ? maskOf(rects) : "";
  useEffect(() => {
    const marks = host?.querySelector<HTMLElement>(`[data-slot="${slot}-marks"]`);
    if (!marks) return;
    marks.style.setProperty("mask", mask);
    return () => {
      marks.style.removeProperty("mask");
    };
  }, [host, mask, slot]);

  const layer = (
    <SelectionLayer
      slot={slot}
      rects={rects}
      count={rows.length.toLocaleString(locale)}
      drawing={drawing}
      clearLabel={clearLabel}
      onClear={clearByButton}
    />
  );
  const bar = toolbar ? (
    <SelectionToolbar
      slot={slot}
      buttonRef={selectRef}
      selecting={selecting}
      onSelectingChange={(next) => {
        if (gesture.current) finish();
        setSelecting(next);
      }}
      selectLabel={selectLabel}
      adds={mode === "add"}
      adding={adding}
      onAddingChange={setAdding}
      addLabel={addLabel}
      text={sentence}
      onKeyDown={onToolbarKey}
    />
  ) : null;
  return (
    <>
      <Reader onMove={follow} />
      {region}
      {above && bar ? createPortal(bar, above) : bar}
      {host ? (
        createPortal(layer, host)
      ) : (
        <div
          data-slot={`${slot}-selection-first`}
          className="pointer-events-none relative mt-2 [grid-area:plot]"
        >
          <div
            data-slot={`${slot}-selection-plot`}
            className="absolute inset-x-0 top-0 bottom-(--chart-foot)"
          >
            {layer}
          </div>
        </div>
      )}
    </>
  );
}
