import { cn } from "cn";

export interface PageLink {
  id: string;
  title: string;
}

/**
 * Links to a page's sections, without script: a row, or with `column` a list that stays beside the
 * text from 1280 px.
 */
export function OnThisPage({
  sections,
  column = false,
}: {
  sections: readonly PageLink[];
  column?: boolean;
}) {
  return (
    <nav
      aria-labelledby="on-this-page"
      className={cn(
        "text-sm print:hidden",
        // The words stand on the links' line where there is room, so that the piece on show stands higher.
        !column && "sm:flex sm:gap-x-5",
        column &&
          "xl:sticky xl:top-[calc(var(--head)+2.5rem)] xl:max-h-[calc(100dvh-var(--head)-4rem)] xl:overflow-y-auto xl:border-border xl:border-s xl:ps-4",
      )}
    >
      <p id="on-this-page" className={cn("pb-1 font-semibold", !column && "sm:shrink-0 sm:py-1")}>
        On this page
      </p>
      <ul
        className={cn(
          "flex gap-x-5",
          column
            ? "flex-wrap xl:flex-col"
            : // One line on a phone, to the window's edge and beyond, so that the piece on show is in the
              // first view. The padding keeps the focus rings whole.
              "max-sm:-mx-(--gutter) max-sm:overflow-x-auto max-sm:whitespace-nowrap max-sm:px-(--gutter) max-sm:pb-2 sm:flex-wrap",
        )}
      >
        {sections.map(({ id, title }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              className={cn(
                "block rounded-sm py-1 text-muted-foreground underline decoration-border underline-offset-4 focus-visible:outline-hidden hover:text-foreground hover:decoration-current focus-visible:ring-[3px] focus-visible:ring-ring",
                column && "xl:no-underline",
              )}
            >
              {title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
