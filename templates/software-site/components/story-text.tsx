import type { ReactNode } from "react";

/**
 * Sets the text of a story: paragraphs, `h2` and `h3`, lists, and a `figure` with its caption. For tables, quotes
 * and code take `Prose` from glowyx-ui, which knows them all and weighs more.
 */
export function StoryText({ children }: { children: ReactNode }) {
  return (
    <div className="text-pretty text-lg leading-8 [&_figcaption]:mt-3 [&_figcaption]:text-base [&_figcaption]:text-muted-foreground [&_figure]:my-10 [&_h2]:mt-12 [&_h2]:text-balance [&_h2]:font-semibold [&_h2]:text-2xl [&_h3]:mt-8 [&_h3]:font-semibold [&_h3]:text-lg [&_li]:mt-2 [&_p]:mt-5 [&_p:first-child]:mt-0 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:ps-6 [&_ul]:marker:text-muted-foreground">
      {children}
    </div>
  );
}
