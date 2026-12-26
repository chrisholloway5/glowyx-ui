// The classes of an arc diagram for each way round. "auto" is a row from 28rem of the chart's own width on.
// Physical sides: left-0 right-0 border-l border-l-0 border-r-0 text-right left-(--arc-at) left-(--arc-from). The row runs from left to right, and the arcs stand on the right of names below each other, on every page.

/** The room for the arcs on each side, and the height of a row in the vertical form, in rem. */
export const arcHeights = {
  sm: { one: 6, two: 4, row: 1.25 },
  md: { one: 10, two: 7, row: 1.5 },
  lg: { one: 16, two: 11, row: 1.75 },
} as const;

/**
 * Both ways round out of one set of elements: "auto" is the one or the other by the width of the chart, which only CSS
 * knows. The arcs are borders and no SVG, so they stay round at every width and no line is stretched.
 */
export const arcLooks = {
  horizontal: {
    body: "h-full flex-col",
    arcs: "w-full min-h-0 flex-[1_1_var(--arc-room)]",
    arc: "left-(--arc-from) w-(--arc-span) h-[min(var(--arc-half)*1cqi,var(--arc-most)*1cqb)]",
    ahead: "bottom-0 rounded-[50%_50%_0_0/100%_100%_0_0] border-b-0",
    back: "top-0 rounded-[0_0_50%_50%/0_0_100%_100%] border-t-0",
    loop: "bottom-0 left-(--arc-at) -translate-x-1/2",
    line: "h-0 w-full border-t",
    dot: "top-0 left-(--arc-at) size-[min(var(--arc-dot),var(--arc-band))]",
    names: "my-2.5 h-(--arc-names) w-full",
    name: "top-0 left-(--arc-at) max-w-28 translate-x-(--arc-in) text-center",
  },
  vertical: {
    body: "h-(--arc-rows) flex-row-reverse",
    arcs: "h-full min-w-0 flex-1",
    arc: "top-(--arc-from) h-(--arc-span) w-[min(var(--arc-half)*1cqb,var(--arc-most)*1cqi)]",
    ahead: "left-0 rounded-[0_100%_100%_0/0_50%_50%_0] border-l-0",
    back: "right-0 rounded-[100%_0_0_100%/50%_0_0_50%] border-r-0",
    loop: "top-(--arc-at) left-0 -translate-y-1/2",
    line: "h-full w-0 border-l",
    dot: "top-(--arc-at) left-0 size-(--arc-dot)",
    names: "mx-2.5 h-full w-(--arc-column)",
    name: "top-(--arc-at) right-0 max-w-full -translate-y-1/2 text-right",
  },
  auto: {
    body: "@md:h-full @md:flex-col @max-md:h-(--arc-rows) @max-md:flex-row-reverse",
    arcs: "min-h-0 min-w-0 @md:w-full @md:flex-[1_1_var(--arc-room)] @max-md:h-full @max-md:flex-1",
    arc: "@md:left-(--arc-from) @md:w-(--arc-span) @md:h-[min(var(--arc-half)*1cqi,var(--arc-most)*1cqb)] @max-md:top-(--arc-from) @max-md:h-(--arc-span) @max-md:w-[min(var(--arc-half)*1cqb,var(--arc-most)*1cqi)]",
    ahead:
      "@md:bottom-0 @md:rounded-[50%_50%_0_0/100%_100%_0_0] @md:border-b-0 @max-md:left-0 @max-md:rounded-[0_100%_100%_0/0_50%_50%_0] @max-md:border-l-0",
    back: "@md:top-0 @md:rounded-[0_0_50%_50%/0_0_100%_100%] @md:border-t-0 @max-md:right-0 @max-md:rounded-[100%_0_0_100%/50%_0_0_50%] @max-md:border-r-0",
    loop: "@md:bottom-0 @md:left-(--arc-at) @md:-translate-x-1/2 @max-md:top-(--arc-at) @max-md:left-0 @max-md:-translate-y-1/2",
    line: "@md:h-0 @md:w-full @md:border-t @max-md:h-full @max-md:w-0 @max-md:border-l",
    dot: "@md:top-0 @md:left-(--arc-at) @md:size-[min(var(--arc-dot),var(--arc-band))] @max-md:top-(--arc-at) @max-md:left-0 @max-md:size-(--arc-dot)",
    names:
      "@md:my-2.5 @md:h-(--arc-names) @md:w-full @max-md:mx-2.5 @max-md:h-full @max-md:w-(--arc-column)",
    name: "@md:top-0 @md:left-(--arc-at) @md:max-w-28 @md:translate-x-(--arc-in) @md:text-center @max-md:top-(--arc-at) @max-md:right-0 @max-md:max-w-full @max-md:-translate-y-1/2 @max-md:text-right",
  },
} as const;

/** Names without room up to each of `nameSteps`. They can be read by a screen reader all the same. */
const thin = [
  "",
  "@max-[20rem]:opacity-0",
  "@max-[28rem]:opacity-0",
  "@max-[36rem]:opacity-0",
  "@max-[48rem]:opacity-0",
  "@max-[64rem]:opacity-0",
  "@max-[80rem]:opacity-0",
] as const;
/** The same for "auto", which is a row from 28rem on only. */
const thinAuto = [
  "",
  "",
  "",
  "@md:@max-[36rem]:opacity-0",
  "@md:@max-[48rem]:opacity-0",
  "@md:@max-[64rem]:opacity-0",
  "@md:@max-[80rem]:opacity-0",
] as const;

/** What hides a name in a row where it has no room. `step` is the first of the layout's `nameSteps` with room, or null. */
export function unnamed(orientation: keyof typeof arcLooks, step: number | null): string {
  if (orientation === "vertical") return "";
  const auto = orientation === "auto";
  if (step === null) return auto ? "@md:opacity-0" : "opacity-0";
  return (auto ? thinAuto : thin)[step] ?? "";
}
