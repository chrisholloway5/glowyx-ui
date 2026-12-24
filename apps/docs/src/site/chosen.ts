/**
 * How the site's own settings show what is chosen: in neutral colours, because colour on these pages
 * belongs to the component or the theme being judged.
 */

/** For a Toggle: a dark edge on grey, over the library's own pressed look. */
export const chipClass =
  "border-border text-muted-foreground hover:text-foreground data-pressed:border-foreground data-pressed:bg-muted data-pressed:text-foreground data-pressed:hover:bg-muted data-pressed:active:bg-muted forced-colors:data-pressed:bg-[Highlight] forced-colors:data-pressed:text-[HighlightText] forced-colors:data-pressed:forced-color-adjust-none";

/** For a Toggle round a swatch: no fill of its own. The ring goes on the swatch. */
export const swatchToggleClass =
  "group/swatch border-transparent p-0 hover:bg-transparent data-pressed:border-transparent data-pressed:bg-transparent data-pressed:active:bg-transparent data-pressed:hover:bg-transparent";

/** For the swatch in it: a ring with a gap, so that no other colour touches it. */
export const swatchRingClass =
  "outline-offset-2 outline-foreground group-hover/swatch:outline-1 group-data-pressed/swatch:outline-2 forced-colors:outline-[CanvasText]";

/** For the colour itself: an edge inside it, for one close to the page's own. High contrast leaves it as it is. */
export const swatchClass =
  "forced-color-adjust-none shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_45%,transparent)]";
