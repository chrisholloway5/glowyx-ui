"use client";

import { usePointerDrag } from "glowyx-ui";
import { useRef, useState } from "react";

function Street({ sky, houses, lights }: { sky: string; houses: string; lights: string }) {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="none" aria-hidden="true" className="size-full">
      <rect width="320" height="180" className={sky} />
      <path
        d="M0 180V90l35-30 35 30v-20h60v30l30-26 30 26V60h70v50l30-24 30 24v70Z"
        className={houses}
      />
      <path
        d="M24 105h20v24H24ZM86 88h12v18H86ZM108 88h12v18h-12ZM150 122h20v24h-20ZM206 78h14v20h-14ZM238 78h14v20h-14ZM206 114h14v20h-14ZM282 124h20v24h-20Z"
        className={lights}
      />
    </svg>
  );
}

export default function UsePointerDragCompare() {
  const [share, setShare] = useState(0.5);
  const before = useRef(share);
  const range = useRef<HTMLInputElement>(null);

  // Along x only, so that a finger still scrolls the page up and down.
  const dragProps = usePointerDrag({
    axis: "x",
    onStart: () => {
      before.current = share;
      range.current?.focus({ preventScroll: true });
    },
    onMove: ({ x }) => setShare(x),
    onEnd: ({ canceled }) => {
      if (canceled) setShare(before.current);
    },
  });

  return (
    <div
      {...dragProps}
      className="@container relative aspect-video w-full max-w-md cursor-ew-resize overflow-hidden rounded-lg has-focus-visible:outline-hidden has-focus-visible:ring-[3px] has-focus-visible:ring-ring"
    >
      <Street sky="fill-slate-900" houses="fill-slate-700" lights="fill-amber-300" />
      <div
        className="absolute inset-y-0 start-0 overflow-hidden"
        style={{ width: `${share * 100}%` }}
      >
        <div className="absolute inset-y-0 start-0 w-[100cqw]">
          <Street sky="fill-sky-200" houses="fill-stone-400" lights="fill-stone-600" />
        </div>
      </div>
      <span
        aria-hidden="true"
        className="-ms-px absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_black]"
        style={{ insetInlineStart: `${share * 100}%` }}
      />
      <input
        ref={range}
        type="range"
        aria-label="How much of the street is shown by day, the rest by night"
        className="sr-only"
        value={Math.round(share * 100)}
        onChange={(event) => setShare(event.target.valueAsNumber / 100)}
      />
    </div>
  );
}
