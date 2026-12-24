import { cva } from "class-variance-authority";

/**
 * The short 2px mark at the start of the current row. In dark mode it shines a little: --glow-dark is 1
 * there and 0 in light mode.
 */
const mark =
  "before:absolute before:inset-y-[30%] before:start-0 before:w-0.5 before:rounded-full before:bg-primary before:opacity-0 before:shadow-[0_0_8px_color-mix(in_oklab,var(--glow-1,transparent)_calc(var(--glow-dark,0)*80%),transparent)] [&[aria-current]:not([aria-current=false])]:before:opacity-100";

/**
 * The classes of a row of a navigation, for a link or a button. The row finds its state by itself:
 * `aria-current` with any value but "false" makes it the current one, and `data-disabled` or
 * `disabled` puts it out of use. The current row is told by weight and by a fill or a mark, never by
 * colour alone.
 *
 * Its height is a smallest one, 32, 36 or 40px and 44px under a finger, so that a long name or
 * larger text makes the row grow. `collapsed` makes it a square for an icon: keep the name in the
 * page, in an `sr-only` span.
 *
 * Kept free of "use client" so server components can call it.
 */
export const navItemClasses = cva(
  [
    // Marks a row of the caller's own, which has no data-slot, for styles.css, as in Button.
    "glowyx",
    "relative box-border flex min-w-0 cursor-(--glowyx-cursor-action,pointer) items-center text-start text-muted-foreground no-underline wrap-anywhere",
    "focus-visible:outline-hidden transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
    // Inside the row: the next one is too near for a ring outside it, and a list that scrolls cuts it off.
    "focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-inset focus-visible:ring-ring",
    // No specificity of its own, so that the caller's hover: wins, as in Button.
    "[:where(&:not(:disabled,[data-disabled]))]:hover:text-foreground",
    "[&[aria-current]:not([aria-current=false])]:text-foreground",
    // disabled: is for a disabled fieldset, which sets no data-disabled on the buttons in it.
    "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
    // Forced colours drop the fill and the ring, so the current row is drawn as a selection, and
    // what is in it takes its colours.
    "forced-colors:[&[aria-current]:not([aria-current=false])]:bg-[Highlight] forced-colors:[&[aria-current]:not([aria-current=false])]:text-[HighlightText] forced-colors:[&[aria-current]:not([aria-current=false])]:forced-color-adjust-none",
    "forced-colors:[&[aria-current]:not([aria-current=false])]:[box-shadow:none] forced-colors:[&[aria-current]:not([aria-current=false])]:before:opacity-0 forced-colors:[&[aria-current]:not([aria-current=false])]:focus-visible:outline-[CanvasText]",
    "forced-colors:[&[aria-current]:not([aria-current=false])]:**:border-current! forced-colors:[&[aria-current]:not([aria-current=false])]:**:bg-transparent! forced-colors:[&[aria-current]:not([aria-current=false])]:**:text-inherit!",
    "forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100 forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        soft: [
          "rounded-sm [:where(&:not(:disabled,[data-disabled]))]:hover:bg-muted",
          "[&[aria-current]:not([aria-current=false])]:bg-primary/10 [&[aria-current]:not([aria-current=false])]:font-medium",
          mark,
        ],
        // Each row draws its piece of the line, so rows without a gap between them make one line.
        line: [
          "rounded-e-sm border-border border-s",
          "before:absolute before:inset-y-0 before:-start-px before:w-0.5 before:bg-primary before:opacity-0 [&[aria-current]:not([aria-current=false])]:before:opacity-100",
          "[&[aria-current]:not([aria-current=false])]:font-medium",
        ],
        plain: "rounded-sm [&[aria-current]:not([aria-current=false])]:font-semibold",
      },
      // One line of text fills the smallest height, so that an icon at the top of a long name is on its first line.
      size: {
        sm: "min-h-8 py-1.5 text-[0.8125rem]/5 pointer-coarse:min-h-11 pointer-coarse:py-3 [&_svg:not([class*='size-'])]:size-4",
        md: "min-h-9 py-2 text-sm/5 pointer-coarse:min-h-11 pointer-coarse:py-3 [&_svg:not([class*='size-'])]:size-4.5",
        lg: "min-h-10 py-2 text-base/6 pointer-coarse:min-h-11 pointer-coarse:py-2.5 [&_svg:not([class*='size-'])]:size-5",
      },
      collapsed: {
        false: "w-full",
        true: "shrink-0 justify-center px-0 pointer-coarse:w-11",
      },
    },
    compoundVariants: [
      { collapsed: false, size: "sm", class: "gap-2 px-2.5" },
      { collapsed: false, size: "md", class: "gap-2.5 px-3" },
      { collapsed: false, size: "lg", class: "gap-3 px-3.5" },
      { collapsed: true, size: "sm", class: "w-8" },
      { collapsed: true, size: "md", class: "w-9" },
      { collapsed: true, size: "lg", class: "w-10" },
      // An icon has no weight to tell the current one by.
      { collapsed: true, variant: "plain", class: mark },
    ],
    defaultVariants: { variant: "soft", size: "md", collapsed: false },
  },
);

/** An address without its query, its hash and the slashes at its end, read as people read it. */
function pageOf(address: string): string | undefined {
  const [page = ""] = address.split(/[?#]/, 1);
  // Only "?tab=2" or "#top": a place on whatever page this is, not a page.
  if (!page) return undefined;
  let end = page.length;
  while (end > 1 && page[end - 1] === "/") end--;
  const plain = page.slice(0, end);
  try {
    // A router gives "/caf%C3%A9" for a link that was written as "/café".
    return decodeURI(plain);
  } catch {
    return plain;
  }
}

/**
 * Whether a link to `href` is current on the page at `path`. With "prefix" it is on the pages under
 * it too: /team on /team/3, but not on /teams. "/" is current only on itself, or it always would be.
 */
export function isCurrentPath(
  href: string,
  path: string | null | undefined,
  match: "exact" | "prefix" = "prefix",
): boolean {
  const link = pageOf(href);
  const page = path ? pageOf(path) : undefined;
  if (link === undefined || page === undefined) return false;
  return link === page || (match === "prefix" && link !== "/" && page.startsWith(`${link}/`));
}
