"use client";

import { useWindowSize } from "glowyx-ui";

/** Tailwind's own widths, the largest first. */
const widths = [
  ["2xl", 1536],
  ["xl", 1280],
  ["lg", 1024],
  ["md", 768],
  ["sm", 640],
] as const;

export default function UseWindowSizeBasic() {
  const size = useWindowSize();
  // A server doesn't know the window, so the drawing begins with a common shape.
  const { width, height } = size ?? { width: 1280, height: 800 };
  const name = widths.find(([, from]) => width >= from)?.[0];
  const scale = 176 / Math.max(width, height);

  return (
    <figure className="flex w-60 flex-col items-center gap-3">
      <div className="flex size-[176px] items-center justify-center">
        <div
          aria-hidden="true"
          className="flex flex-col overflow-hidden rounded-md border border-input bg-card shadow-sm"
          style={{ width: width * scale, height: height * scale }}
        >
          <div className="flex h-3 shrink-0 items-center gap-1 border-border border-b bg-muted px-1.5">
            <span className="size-1 rounded-full bg-muted-foreground" />
            <span className="size-1 rounded-full bg-muted-foreground" />
            <span className="size-1 rounded-full bg-muted-foreground" />
          </div>
        </div>
      </div>
      <figcaption className="text-center text-sm">
        <span dir="ltr" className="block font-medium font-mono tabular-nums">
          {size ? `${width} × ${height}` : "Measuring"}
        </span>
        <span className="text-muted-foreground">
          {name ? `Tailwind calls this ${name}` : "Narrower than any of Tailwind's names"}
        </span>
      </figcaption>
    </figure>
  );
}
