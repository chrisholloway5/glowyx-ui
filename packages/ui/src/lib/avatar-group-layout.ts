/**
 * What an AvatarGroup works out for the avatars in it, and what it tells the AvatarGroupMore, which has a file
 * of its own so that an app without it doesn't load a popover. Kept free of "use client" so any module can
 * import it.
 */
import { createContext } from "react";

export interface AvatarGroupPerson {
  /** Read to people who listen. Its initials stand in for the picture. */
  name: string;
  /** The picture's address. */
  src?: string | undefined;
  /** Where a press on the avatar leads. Without it the avatar is no stop of the Tab key. */
  href?: string | undefined;
  /** A second line in the list of an AvatarGroupMore, such as a job or an address. */
  detail?: string | undefined;
}

/** What an AvatarGroup doesn't show. */
export interface AvatarGroupRest {
  /** How many aren't shown. */
  count: number;
  /** How many there are in all. */
  total: number;
  /** Everybody it was given, those that are shown with them. */
  people: readonly AvatarGroupPerson[];
}

export interface AvatarGroupValue extends AvatarGroupRest {
  /** For every avatar that has none of its own. */
  size: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | undefined;
  shape: "circle" | "square" | undefined;
  label: string | undefined;
  moreLabel: (count: number) => string;
}

export const AvatarGroupContext = createContext<AvatarGroupValue | null>(null);

export const defaultMoreLabel = (count: number) =>
  count === 1 ? "1 more person" : `${count} more people`;

/** What stands on the round number. For one that nobody knows it draws a person: "+1" would take as much room. */
export const moreText = (count: number) => (count === 1 ? "" : `+${count}`);

/** With more than two digits it is wider than high. */
export const moreClasses = (isWide: boolean) => ({
  avatar: isWide ? "w-auto min-w-(--glowyx-avatar-across)" : "",
  fallback: isWide
    ? "[--glowyx-avatar-side:0.6em] px-(--glowyx-avatar-side) tabular-nums"
    : "tabular-nums",
});

/** A key for each. Two may have the same name, and one more at the front must not load all pictures anew. */
export function keysOf(people: readonly AvatarGroupPerson[]): string[] {
  const seen = new Map<string, number>();
  return people.map(({ name }) => {
    const times = seen.get(name) ?? 0;
    seen.set(name, times + 1);
    return `${times} ${name}`;
  });
}

const whole = (value: number | undefined, otherwise: number) =>
  value === undefined || Number.isNaN(value) ? otherwise : Math.max(0, Math.floor(value));

/**
 * How many of `known` people are shown, and how many a number stands for. The number takes the place of one
 * avatar, so that it never stands for one person who could have that place.
 */
export function shareOut(known: number, max: number | undefined, total: number | undefined) {
  const all = Math.max(known, whole(total, known));
  const shown = Math.min(known, whole(max, known));
  return shown < known && all - shown === 1
    ? { shown: known, rest: 0, all }
    : { shown, rest: all - shown, all };
}

/**
 * The classes of a group with a limit, sizes or an order. The gap between two avatars is cut out of the one
 * below, so whatever lies behind the group shows in it.
 *
 * --…-across is the size of an avatar, --…-lap how far the next lies over it and --…-gap what parts them.
 * --…-under-start and --…-under-end are how far this one is under a neighbour, from its start and from its
 * end: less than nothing while it is on top. --…-corner-start and --…-corner-end are that neighbour's corners.
 */
export const avatarGroupClasses = {
  root: [
    "isolate flex items-center",
    "[--glowyx-avatar-across:var(--glowyx-avatar-size-md,--spacing(10))] has-data-[size=2xl]:[--glowyx-avatar-across:--spacing(24)] has-data-[size=lg]:[--glowyx-avatar-across:var(--glowyx-avatar-size-lg,--spacing(12))] has-data-[size=sm]:[--glowyx-avatar-across:var(--glowyx-avatar-size-sm,--spacing(8))] has-data-[size=xl]:[--glowyx-avatar-across:--spacing(16)] has-data-[size=xs]:[--glowyx-avatar-across:--spacing(6)]",
    "[--glowyx-avatar-gap:var(--glowyx-avatar-ring,2px)]",
    // A gradient knows no start and end.
    "[--glowyx-avatar-from:0%] [--glowyx-avatar-turn:1] rtl:[--glowyx-avatar-from:100%] rtl:[--glowyx-avatar-turn:-1]",
  ].join(" "),
  overlap: {
    none: "gap-[calc(var(--glowyx-avatar-cover)/2)]",
    small: "[--glowyx-avatar-lap:var(--glowyx-avatar-cover)]",
    // Less is left of each for its initials.
    large:
      "[--glowyx-avatar-lap:calc(var(--glowyx-avatar-cover)*2)] [&_[data-slot=avatar-fallback]]:text-[0.85em]",
  },
  /** A link or a trigger around an avatar has its corners, for its focus ring. */
  item: "relative flex shrink-0 [:where(&>*):not(br)]:rounded-(--glowyx-avatar-radius,calc(infinity*1px)) [:where(&>*):not(br)]:no-underline",
  /** For every item of a group that overlaps. */
  cut: [
    "[--glowyx-avatar-corner-end:min(var(--glowyx-avatar-radius,calc(infinity*1px)),var(--glowyx-avatar-across)/2)] [--glowyx-avatar-corner-start:min(var(--glowyx-avatar-radius,calc(infinity*1px)),var(--glowyx-avatar-across)/2)]",
    "[&:has(+*_[data-shape=square])]:[--glowyx-avatar-corner-end:calc(var(--glowyx-avatar-across)/4)] [:has([data-shape=square])+&]:[--glowyx-avatar-corner-start:calc(var(--glowyx-avatar-across)/4)]",
    // By its shape, not by its data-slot: a trigger that renders an avatar gives it its own. One in the corner
    // of another stays whole. Each half is what is left of a straight edge, and of the corners beside it.
    // They lie over each other by a pixel, or a line would show between them where a size is no whole number.
    "[&_[data-shape]:not([data-slot=avatar-mark-badge]_*)]:[mask:linear-gradient(calc(90deg*var(--glowyx-avatar-turn)),#0000_calc(var(--glowyx-avatar-under-start,-99rem)+var(--glowyx-avatar-gap)),#000_0)_var(--glowyx-avatar-from)_0/calc(50%+1px)_100%_no-repeat,linear-gradient(calc(-90deg*var(--glowyx-avatar-turn)),#0000_calc(var(--glowyx-avatar-under-end,-99rem)+var(--glowyx-avatar-gap)),#000_0)_calc(100%-var(--glowyx-avatar-from))_0/calc(50%+1px)_100%_no-repeat,radial-gradient(circle_at_var(--glowyx-avatar-from)_100%,#0000_calc(var(--glowyx-avatar-corner-start)+var(--glowyx-avatar-gap)-0.5px),#000_calc(var(--glowyx-avatar-corner-start)+var(--glowyx-avatar-gap)))_calc(var(--glowyx-avatar-from)+var(--glowyx-avatar-turn)*(var(--glowyx-avatar-under-start,-99rem)-var(--glowyx-avatar-corner-start)))_0/calc(var(--glowyx-avatar-corner-start)+var(--glowyx-avatar-gap)+1px)_var(--glowyx-avatar-corner-start)_no-repeat,radial-gradient(circle_at_var(--glowyx-avatar-from)_0%,#0000_calc(var(--glowyx-avatar-corner-start)+var(--glowyx-avatar-gap)-0.5px),#000_calc(var(--glowyx-avatar-corner-start)+var(--glowyx-avatar-gap)))_calc(var(--glowyx-avatar-from)+var(--glowyx-avatar-turn)*(var(--glowyx-avatar-under-start,-99rem)-var(--glowyx-avatar-corner-start)))_100%/calc(var(--glowyx-avatar-corner-start)+var(--glowyx-avatar-gap)+1px)_var(--glowyx-avatar-corner-start)_no-repeat,radial-gradient(circle_at_calc(100%-var(--glowyx-avatar-from))_100%,#0000_calc(var(--glowyx-avatar-corner-end)+var(--glowyx-avatar-gap)-0.5px),#000_calc(var(--glowyx-avatar-corner-end)+var(--glowyx-avatar-gap)))_calc(100%-var(--glowyx-avatar-from)-var(--glowyx-avatar-turn)*(var(--glowyx-avatar-under-end,-99rem)-var(--glowyx-avatar-corner-end)))_0/calc(var(--glowyx-avatar-corner-end)+var(--glowyx-avatar-gap)+1px)_var(--glowyx-avatar-corner-end)_no-repeat,radial-gradient(circle_at_calc(100%-var(--glowyx-avatar-from))_0%,#0000_calc(var(--glowyx-avatar-corner-end)+var(--glowyx-avatar-gap)-0.5px),#000_calc(var(--glowyx-avatar-corner-end)+var(--glowyx-avatar-gap)))_calc(100%-var(--glowyx-avatar-from)-var(--glowyx-avatar-turn)*(var(--glowyx-avatar-under-end,-99rem)-var(--glowyx-avatar-corner-end)))_100%/calc(var(--glowyx-avatar-corner-end)+var(--glowyx-avatar-gap)+1px)_var(--glowyx-avatar-corner-end)_no-repeat]",
    "[&:has(:focus-visible,a:hover,button:hover,[data-popup-open])]:z-99 [&:has(:focus-visible,a:hover,button:hover,[data-popup-open])_[data-shape]]:[mask:none]",
  ].join(" "),
  lap: "-ms-(--glowyx-avatar-lap)",
  /** The next one lies over it. The initials keep to what is left. */
  belowNext:
    "[--glowyx-avatar-under-end:var(--glowyx-avatar-lap)] [&:not(:has(:focus-visible,a:hover,button:hover,[data-popup-open]))_[data-slot=avatar-fallback]]:pe-[calc(var(--glowyx-avatar-lap)+var(--glowyx-avatar-gap))]",
  /** The one before lies over it. */
  belowPrevious:
    "[--glowyx-avatar-under-start:var(--glowyx-avatar-lap)] [&:not(:has(:focus-visible,a:hover,button:hover,[data-popup-open]))_[data-slot=avatar-fallback]]:ps-[calc(var(--glowyx-avatar-lap)+var(--glowyx-avatar-gap)+var(--glowyx-avatar-side,0px))]",
  /** Makes room for the one before while that is at the front. */
  yieldToPrevious:
    "[:has(:focus-visible,a:hover,button:hover,[data-popup-open])+&]:[--glowyx-avatar-under-start:var(--glowyx-avatar-lap)]",
  /** Makes room for the next one while that is at the front. */
  yieldToNext:
    "[&:has(+*_:focus-visible,+*_a:hover,+*_button:hover,+*_[data-popup-open])]:[--glowyx-avatar-under-end:var(--glowyx-avatar-lap)]",
} as const;
