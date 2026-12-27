import { cn } from "cn";
import type { ReactNode } from "react";

/** The wall. Each eighth brick was fired a little longer, or the wall would look printed. `isNew` was laid later. */
export function Bricks({ isNew = false }: { isNew?: boolean }) {
  const name = isNew ? "new-bricks" : "bricks";
  const [w, h] = [64, 22];
  const at = (row: number, column: number) => ({
    x: column * w + (row % 2 ? w / 2 : 0),
    y: row * h,
    width: w,
    height: h,
  });
  const [wide, high] = [w * 4, h * 8];
  return (
    <svg
      aria-hidden="true"
      className={cn(
        "absolute inset-0 -z-10 size-full print:hidden forced-colors:hidden",
        isNew ? "bg-brick-light" : "bg-brick",
      )}
    >
      <defs>
        <pattern id={name} width={wide} height={high} patternUnits="userSpaceOnUse">
          <g fill="var(--brick-dark)">
            <rect {...at(0, 1)} />
            <rect {...at(3, 2)} />
            <rect {...at(6, 0)} />
          </g>
          <g fill="var(--brick-light)">
            <rect {...at(1, 0)} />
            <rect {...at(4, 3)} />
            <rect {...at(5, 1)} />
          </g>
          <path
            fill="none"
            stroke="var(--mortar)"
            strokeWidth="1.5"
            d={Array.from({ length: 8 }, (_, row) =>
              [
                `M0 ${row * h + 0.75}H${wide}`,
                ...Array.from(
                  { length: 4 },
                  (_, column) => `M${column * w + (row % 2 ? w / 2 : 0) + 0.75} ${row * h}v${h}`,
                ),
              ].join(""),
            ).join("")}
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${name})`} />
    </svg>
  );
}

/** The window over a door. By day the sky is in it, and at night the light of the house. */
function Fanlight() {
  const rays = [-60, -36, -12, 12, 36, 60];
  return (
    <svg viewBox="0 0 400 84" aria-hidden="true" className="block w-full print:hidden">
      <defs>
        <clipPath id="fan">
          <path d="M0 84V60Q200-34 400 60V84Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#fan)">
        <path fill="var(--glass)" d="M0 0h400v84H0z" />
        <g stroke="var(--stone)" strokeWidth="6">
          {rays.map((angle) => (
            <path key={angle} d="M200 88V-160" transform={`rotate(${angle} 200 88)`} />
          ))}
        </g>
        <circle cx="200" cy="88" r="32" fill="var(--stone)" />
        <circle cx="200" cy="88" r="20" fill="var(--glass)" />
      </g>
    </svg>
  );
}

/** Two steps of stone, each wider than the one above it. */
const Steps = () => (
  <div aria-hidden="true" className="flex flex-col items-center print:hidden">
    <div className="h-3.5 w-[calc(100%+1.5rem)] border-stone-edge border-b-4 bg-step max-sm:w-full" />
    <div className="h-4 w-[calc(100%+4.5rem)] border-stone-edge border-b-4 bg-step max-sm:w-full" />
  </div>
);

interface DoorwayProps {
  /** What hangs or stands beside the door: one thing of things.tsx. */
  beside?: ReactNode;
  /** What hangs on the wall above it. */
  above?: ReactNode;
  /** For what needs more room than a form. */
  isWide?: boolean;
  /** For a page with more to say, so that its door is as high while it is still on its way. */
  isTall?: boolean;
  children: ReactNode;
}

/** An open door, with what somebody has to do in it. The section inside loses its own card: the door is one. */
export function Doorway({ beside, above, isWide, isTall, children }: DoorwayProps) {
  return (
    <div className="relative isolate flex flex-1 flex-col overflow-x-clip pt-6 sm:pt-10 [@media(min-height:60rem)]:sm:pt-24">
      <Bricks />
      {above}
      <div
        className={cn(
          "relative mx-auto flex w-full min-w-0 flex-col",
          isWide ? "sm:max-w-152" : "sm:max-w-112",
        )}
      >
        <div className="flex flex-col border-stone border-x-[0.625rem] border-t-[0.625rem] bg-stone sm:border-x-[1rem]">
          <Fanlight />
          <div
            className={cn(
              isTall ? "min-h-136" : "min-h-108",
              "border-stone border-t-8 bg-card *:min-h-0 *:bg-transparent *:py-6 sm:*:py-8",
              "[&_[data-slot=auth-page-content]]:px-5 sm:[&_[data-slot=auth-page-content]]:px-8",
              "[&_[data-slot=auth-panel]]:max-w-none [&_[data-slot=auth-panel]]:rounded-none [&_[data-slot=auth-panel]]:border-0 [&_[data-slot=auth-panel]]:bg-transparent [&_[data-slot=auth-panel]]:p-0 [&_[data-slot=auth-panel]]:shadow-none",
            )}
          >
            {children}
          </div>
        </div>
        <Steps />
        {beside && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 start-full ms-14 w-40 max-lg:hidden print:hidden"
          >
            {beside}
          </div>
        )}
      </div>
      {/* The street. It takes what is left, so that a door that grows by a line moves nothing above it. */}
      <div
        aria-hidden="true"
        className="min-h-4 flex-1 bg-[linear-gradient(90deg,var(--stone-edge)_2px,transparent_2px),linear-gradient(var(--stone-edge)_2px,transparent_2px)] bg-size-[10rem_5rem] bg-step print:hidden"
      />
    </div>
  );
}
