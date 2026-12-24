"use client";

import { useBreakpoint, useBreakpointValue } from "glowyx-ui";

/** The same widths as --breakpoint-tablet and --breakpoint-desk in your theme. */
const breakpoints = { tablet: "37.5rem", desk: "75rem" };

export default function UseBreakpointCustom() {
  const layout = useBreakpoint({ breakpoints });
  const slides = useBreakpointValue({ base: 1, tablet: 2, desk: 3 }, { breakpoints });
  return (
    <dl className="grid w-full max-w-xs grid-cols-2 gap-x-4 gap-y-2 text-sm">
      <dt className="text-muted-foreground">Layout</dt>
      <dd className="font-medium">{layout === "base" ? "phone" : layout}</dd>
      <dt className="text-muted-foreground">Slides side by side</dt>
      <dd className="font-medium tabular-nums">{slides}</dd>
    </dl>
  );
}
