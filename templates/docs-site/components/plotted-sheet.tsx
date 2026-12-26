import { line, paper } from "@/content/figure";
import { smoothPathOf } from "@/lib/geometry";

/** A mark for every centimetre along an edge, and a longer one for every fifth. */
const ruler = (length: number, mark: (at: number, long: boolean) => string) =>
  Array.from({ length: Math.floor(length / 10) + 1 }, (_, i) => mark(i * 10, i % 5 === 0)).join("");

/**
 * The sheet on the first page. A pen plots the drawing once when the page opens, in under five seconds. Without
 * motion, on paper and without a script it is there from the start.
 */
export function PlottedSheet({ label }: { label: string }) {
  const { width, height } = paper;
  const d = smoothPathOf(line);
  return (
    // The rulers stand at the left in every language, as on the machine.
    <div role="img" aria-label={label} className="relative pt-5 pl-5">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden="true"
        className="drawing h-auto w-full overflow-visible"
      >
        <path
          d={
            ruler(width, (x, long) => `M${x} -2v${long ? -4 : -2}`) +
            ruler(height, (y, long) => `M-2 ${y}h${long ? -4 : -2}`)
          }
        />
        <rect
          width={width}
          height={height}
          className="fill-card stroke-foreground/45 [vector-effect:non-scaling-stroke]"
        />
        <path d={d} pathLength={1} className="ink plotted" />
        <path d={d} pathLength={1} className="ink plotted-tip" />
      </svg>
    </div>
  );
}
