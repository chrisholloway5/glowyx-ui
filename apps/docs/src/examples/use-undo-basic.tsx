"use client";

import { IconButton, useHotkey, usePointerDrag, useUndo } from "glowyx-ui";
import { Redo2, Undo2 } from "lucide-react";
import { type KeyboardEvent, useId, useRef } from "react";

const shapes = [
  { id: "circle", name: "Circle", className: "rounded-full bg-chart-1" },
  { id: "square", name: "Square", className: "rounded-md bg-chart-2" },
  { id: "drop", name: "Drop", className: "rounded-full rounded-ss-none bg-chart-3" },
];

/** Where the middle of each shape is, in percent of the board. */
type Places = Record<string, { x: number; y: number }>;

const start: Places = {
  circle: { x: 20, y: 35 },
  square: { x: 50, y: 65 },
  drop: { x: 80, y: 35 },
};

const keep = (value: number) => Math.min(90, Math.max(10, value));

export default function UseUndoBasic() {
  const { value, set, undo, redo, canUndo, canRedo, undoSteps, redoSteps } = useUndo(start, {
    limit: 20,
  });
  const held = useRef({ id: "", before: start, dx: 0, dy: 0 });
  const hint = useId();
  useHotkey("mod+z", undo, { repeat: true });
  useHotkey("mod+shift+z", redo, { repeat: true });

  const dragProps = usePointerDrag({
    onStart: ({ x, y, event }) => {
      const id = (event.target as Element).closest("[data-shape]")?.getAttribute("data-shape");
      const at = value[id ?? ""];
      held.current = {
        id: at && id ? id : "",
        before: value,
        dx: at ? at.x - x * 100 : 0,
        dy: at ? at.y - y * 100 : 0,
      };
    },
    // On the way it is only shown. One step is made when the shape is let go.
    onMove: ({ x, y }) => {
      const { id, before, dx, dy } = held.current;
      const next = { x: keep(x * 100 + dx), y: keep(y * 100 + dy) };
      const from = before[id];
      if (!from) return;
      const moved = next.x !== from.x || next.y !== from.y;
      set(moved ? { ...before, [id]: next } : before, { skip: true });
    },
    onEnd: ({ canceled }) => {
      if (canceled) set(held.current.before, { skip: true });
      else set((now) => now);
    },
  });

  function move(event: KeyboardEvent, id: string) {
    const step = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[
      event.key
    ];
    if (!step || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    const [dx = 0, dy = 0] = step;
    set(
      (now) => {
        const { x, y } = now[id] ?? { x: 50, y: 50 };
        return { ...now, [id]: { x: keep(x + dx), y: keep(y + dy) } };
      },
      { group: id },
    );
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="flex items-center gap-1">
        <IconButton label="Undo" focusableWhenDisabled disabled={!canUndo} onClick={undo}>
          <Undo2 />
        </IconButton>
        <IconButton label="Redo" focusableWhenDisabled disabled={!canRedo} onClick={redo}>
          <Redo2 />
        </IconButton>
        <div aria-hidden="true" className="ms-2 flex h-4 items-center gap-1">
          {Array.from({ length: undoSteps + 1 + redoSteps }, (_, index) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: a mark is nothing but its place.
              key={index}
              className={
                index === undoSteps
                  ? "h-4 w-1 rounded-full bg-primary forced-colors:bg-[Highlight]"
                  : "h-2 w-1 rounded-full bg-input forced-colors:bg-[CanvasText]"
              }
            />
          ))}
        </div>
      </div>
      {/* A drawing isn't mirrored from right to left. */}
      <div
        {...dragProps}
        dir="ltr"
        className="relative aspect-3/2 rounded-lg border border-border bg-muted/40"
      >
        {shapes.map(({ id, name, className }) => (
          <button
            key={id}
            type="button"
            data-shape={id}
            aria-label={name}
            aria-describedby={hint}
            onKeyDown={(event) => move(event, id)}
            className={`-translate-x-1/2 -translate-y-1/2 absolute size-12 cursor-grab ring-offset-2 ring-offset-background focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring forced-colors:border ${className}`}
            style={{ left: `${value[id]?.x}%`, top: `${value[id]?.y}%` }}
          />
        ))}
      </div>
      <p id={hint} className="text-muted-foreground text-sm">
        Drag a shape, or move it with the arrow keys. Ctrl or ⌘ and Z takes the last step back.
      </p>
    </div>
  );
}
