/*
 * What hangs and stands beside the doors. Each is a drawing of 160 by 240 whose foot is the top step, or whose
 * nail is in the wall. Nobody has to see them.
 */
import type { ReactNode } from "react";

const hangs = "absolute top-28 w-40";
const stands = "absolute bottom-7.5 w-40";

function Drawing({ className, children }: { className: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 160 240" className={className} aria-hidden="true">
      {children}
    </svg>
  );
}

const iron = "oklch(0.3 0.02 60)";

/** A lantern on an arm. It is on when it is night. */
export const Lamp = () => (
  <Drawing className={hangs}>
    <circle cx="80" cy="104" r="92" fill="var(--lamp)" className="hidden opacity-10 dark:block" />
    <circle cx="80" cy="104" r="58" fill="var(--lamp)" className="hidden opacity-15 dark:block" />
    <g fill={iron}>
      <path d="M74 20h12v22H74z" />
      <path d="M42 66 60 40h40l18 26z" />
      <path d="M46 142h68l-8 14H54z" />
      <path d="M72 156h16v10H72z" />
    </g>
    <path fill="var(--lamp)" d="M48 66h64l-6 76H54z" />
    <path fill="none" stroke={iron} strokeWidth="5" d="M48 66h64l-6 76H54zM80 66v76" />
  </Drawing>
);

/** A letterbox with a letter that somebody has just put in. */
export const Letterbox = () => (
  <Drawing className={hangs}>
    <g transform="rotate(-7 80 60)">
      <path fill="oklch(0.97 0.01 90)" d="M34 14h92v64H34z" />
      <path fill="none" stroke="oklch(0.72 0.03 80)" strokeWidth="3" d="m34 16 46 34 46-34" />
      <path fill="oklch(0.55 0.17 278)" d="M106 20h14v16h-14z" />
    </g>
    <path fill="oklch(0.42 0.13 278)" d="M20 60h120v118H20z" />
    <path fill="oklch(0.36 0.12 278)" d="M20 60h120v26H20z" />
    <path fill="oklch(0.22 0.05 278)" d="M34 68h92v9H34z" />
    <path fill="var(--brass)" d="M58 112h44v18H58z" />
    <circle cx="80" cy="154" r="6" fill="var(--brass)" />
    <path fill="oklch(0.42 0.13 278)" d="M34 36h92v30H34z" className="hidden" />
  </Drawing>
);

/** A pot with a plant, and the key that everybody would look for under it. */
export const Pot = () => (
  <Drawing className={stands}>
    <g fill="none" stroke="oklch(0.5 0.1 150)" strokeWidth="6" strokeLinecap="round">
      <path d="M80 164V70M80 130Q50 120 40 88M80 116q28-8 40-40" />
    </g>
    <g fill="oklch(0.56 0.11 150)">
      <ellipse cx="80" cy="54" rx="17" ry="26" />
      <ellipse cx="36" cy="76" rx="14" ry="23" transform="rotate(-28 36 76)" />
      <ellipse cx="124" cy="66" rx="14" ry="23" transform="rotate(28 124 66)" />
      <ellipse cx="54" cy="124" rx="10" ry="18" transform="rotate(-62 54 124)" />
      <ellipse cx="106" cy="138" rx="10" ry="18" transform="rotate(64 106 138)" />
    </g>
    <path fill="oklch(0.79 0.06 60)" d="M42 160h76v18H42z" />
    <path fill="oklch(0.73 0.07 55)" d="M48 178h64l-8 52H56z" />
    <path fill="oklch(0.79 0.06 60)" d="M36 230h88v10H36z" />
    <g fill="none" stroke="var(--brass)" strokeWidth="6">
      <circle cx="142" cy="230" r="8" />
      <path d="M134 232h-26" />
    </g>
  </Drawing>
);

/** The bells of all who live here. One name is still missing. */
export const Bells = () => (
  <Drawing className={hangs}>
    <path fill="var(--brass)" d="M28 24h104v172H28z" />
    <path fill="oklch(0.3 0.02 60)" d="M34 30h92v160H34z" opacity="0.14" />
    {[44, 80, 116, 152].map((y) => (
      <g key={y}>
        <path fill="oklch(0.97 0.01 90)" d={`M42 ${y}h52v24H42z`} />
        {y !== 116 && (
          <path stroke="oklch(0.45 0.02 80)" strokeWidth="3" d={`M48 ${y + 12}h${y % 40}`} />
        )}
        <circle cx="110" cy={y + 12} r="9" fill="oklch(0.97 0.01 90)" />
        <circle cx="110" cy={y + 12} r="5" fill={y === 116 ? "var(--primary)" : iron} />
      </g>
    ))}
  </Drawing>
);

/** A new key on a nail, with a tag that nothing stands on yet. */
export const NewKey = () => (
  <Drawing className={hangs}>
    <circle cx="80" cy="24" r="5" fill={iron} />
    <g fill="none" stroke="var(--brass)" strokeWidth="11">
      <circle cx="80" cy="56" r="25" />
      <path d="M80 81v98M80 172h24M80 148h18" />
    </g>
    <path stroke="oklch(0.97 0.01 90)" strokeWidth="3" d="M62 72 36 104" />
    <path fill="oklch(0.97 0.01 90)" d="m36 98 16 14-26 38-22-16z" />
    <circle cx="37" cy="107" r="3.5" fill="oklch(0.45 0.02 80)" />
  </Drawing>
);

/** A telephone on a hook that shows a number for half a minute. */
export const Phone = () => (
  <Drawing className={hangs}>
    <path fill="none" stroke={iron} strokeWidth="5" strokeLinecap="round" d="M80 14v22" />
    <circle cx="80" cy="12" r="5" fill={iron} />
    <rect x="34" y="34" width="92" height="172" rx="14" fill={iron} />
    <rect x="42" y="50" width="76" height="136" rx="5" fill="oklch(0.42 0.13 278)" />
    <circle cx="80" cy="98" r="25" fill="none" stroke="oklch(0.6 0.12 278)" strokeWidth="7" />
    <path fill="none" stroke="var(--lamp)" strokeWidth="7" d="M80 73a25 25 0 0 1 22 37" />
    <g fill="oklch(0.97 0.01 90)">
      {[50, 60, 70, 86, 96, 106].map((x) => (
        <circle key={x} cx={x + 2} cy="152" r="3.6" />
      ))}
    </g>
  </Drawing>
);
