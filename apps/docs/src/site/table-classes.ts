/** What the docs' own tables look like. */

// relative holds the hidden "None" of a prop with no default, or it would widen a phone's page.
export const scroller =
  "relative overflow-x-auto rounded-lg border border-border focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring";
// text-start on the cells themselves: browsers centre a th whatever its table says.
export const headCell =
  "border-border border-b px-4 py-2.5 text-start font-medium text-muted-foreground";
export const cell = "border-border border-t px-4 py-3 text-start align-top";
export const codeText = "font-mono text-code";
