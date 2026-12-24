"use client";

import { Button, Checkbox, Label, useFocusTrap, useHotkey } from "glowyx-ui";
import { Bike, SlidersHorizontal } from "lucide-react";
import { useId, useRef, useState } from "react";

const stations = [
  { name: "Mill Bridge", bikes: 4, electric: true, x: 24, y: 62 },
  { name: "Market Square", bikes: 0, electric: true, x: 46, y: 30 },
  { name: "Botanic Garden", bikes: 7, electric: false, x: 74, y: 70 },
];

export default function UseFocusTrapBasic() {
  const [open, setOpen] = useState(false);
  const [free, setFree] = useState(false);
  const [electric, setElectric] = useState(false);
  const [focused, setFocused] = useState("nothing");
  const panel = useRef<HTMLDivElement>(null);
  const title = useId();

  useFocusTrap(panel, { enabled: open });
  useHotkey("escape", () => setOpen(false), { target: panel, enabled: open });

  const shown = stations.filter(
    (station) => (!free || station.bikes > 0) && (!electric || station.electric),
  );

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only hears of the focus of what is inside.
    <div
      className="flex w-full max-w-lg flex-col gap-3"
      onFocus={({ target }) =>
        setFocused(
          target === panel.current
            ? "the panel"
            : (target.ariaLabel ?? (target.closest("label") ?? target).textContent ?? ""),
        )
      }
      onBlur={() => setFocused("nothing")}
    >
      <div className="relative isolate h-80 overflow-hidden rounded-xl border border-border">
        {/* Everything beside the panel is inert while it is open, and shows it. */}
        <div className="absolute inset-0 transition-opacity after:absolute after:inset-0 after:hidden after:bg-[repeating-linear-gradient(135deg,var(--foreground)_0_1px,transparent_1px_9px)] after:opacity-25 inert:opacity-50 inert:after:block motion-reduce:transition-none">
          <Town />
          {shown.map(({ name, bikes, x, y }) => (
            <Button
              key={name}
              size="sm"
              variant="secondary"
              aria-label={`${name}, ${bikes} bikes`}
              className="-translate-x-1/2 -translate-y-1/2 absolute border border-border shadow-sm"
              style={{ left: `${x}%`, top: `${y}%` }}
            >
              <Bike aria-hidden="true" />
              {bikes}
            </Button>
          ))}
          <Button className="absolute start-3 top-3" onClick={() => setOpen(true)}>
            <SlidersHorizontal aria-hidden="true" />
            Filter
          </Button>
        </div>
        {open && (
          <div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title}
            className="absolute inset-y-3 end-3 flex w-60 max-w-[calc(100%-1.5rem)] flex-col gap-4 overflow-y-auto rounded-lg border border-border bg-card p-4 text-card-foreground shadow-lg focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <h3 id={title} className="font-semibold">
              Filter the stations
            </h3>
            <Label>
              <Checkbox checked={free} onCheckedChange={setFree} /> With a bike free
            </Label>
            <Label>
              <Checkbox checked={electric} onCheckedChange={setElectric} /> With electric bikes
            </Label>
            <Button className="mt-auto" onClick={() => setOpen(false)}>
              Show {shown.length} of {stations.length}
            </Button>
          </div>
        )}
      </div>
      <p className="text-muted-foreground text-sm">
        The focus is on: <span className="font-medium text-foreground">{focused}</span>
      </p>
    </div>
  );
}

/** A town in a few lines: a river, a park and the streets between. */
function Town() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 512 320"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 size-full bg-muted"
    >
      <rect x="318" y="182" width="150" height="104" rx="20" className="fill-success/20" />
      <path
        d="M-10 250C70 232 96 178 160 188s120 74 190 40 90-150 180-160"
        className="fill-none stroke-info/30"
        strokeWidth="30"
      />
      <path
        d="M-10 96H522M232-10V330M96-10 146 330M392-10 360 330M-10 296 232 96 522 34"
        className="fill-none stroke-background"
        strokeWidth="10"
      />
    </svg>
  );
}
