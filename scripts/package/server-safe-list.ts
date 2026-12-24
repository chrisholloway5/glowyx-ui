// Written by `npm run sync` from the pieces' own files. Don't edit it.

/**
 * The components and hooks with no state, no effects and no handlers: they have no "use client", so
 * a server component renders them and the page ships none of their code.
 */
export const serverSafe: readonly string[] = [
  "dist/components/ui/alert.js",
  "dist/components/ui/badge.js",
  "dist/components/ui/breadcrumbs.js",
  "dist/components/ui/card.js",
  "dist/components/ui/kbd.js",
  "dist/components/ui/label.js",
  "dist/components/ui/pagination.js",
  "dist/components/ui/skeleton.js",
  "dist/components/ui/spinner.js",
  "dist/hooks/use-part.js",
];
