"use client";

import { Button } from "glowyx-ui";
import { Undo2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SiteLink } from "./site-link";
import { clearVisit, renewKept, useVisitFonts, useVisitTheme } from "./theme/apply";

/** Where a theme of the visitor's comes from: the maker with their settings, or its own page. */
const themeHref = (id: string) =>
  id.startsWith("custom:") ? `/theme/?${id.slice("custom:".length)}` : `/docs/themes/${id}/`;

/** For what dresses the site: where the way back is. Below 640 px the menu has it. */
export const WAY_BACK = "Back to ours is in the header, or on a phone in the menu.";

/**
 * What the site wears for this visitor, and the way back to ours. It shows nothing while that is ours,
 * but stays in the page: whoever presses "Back to ours" keeps their place and hears that it worked.
 * The header hides `[data-words]` where they don't fit.
 */
export function YourTheme({ className = "" }: { className?: string }) {
  const theme = useVisitTheme();
  const fonts = useVisitFonts();
  const [said, setSaid] = useState("");
  const place = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void renewKept();
  }, []);

  const names = [theme?.title, fonts?.title].filter(Boolean).join(", ");
  const href = theme ? themeHref(theme.id) : `/docs/fonts/${fonts?.id}/`;

  return (
    <div
      ref={place}
      tabIndex={-1}
      className={`focus-visible:outline-hidden ${names ? `flex min-w-0 items-center rounded-lg border border-border ps-3 ${className}` : "absolute"}`}
    >
      <span role="status" className="sr-only">
        {names ? "" : said}
      </span>
      {names && (
        <>
          <SiteLink
            href={href}
            title={names}
            className="flex min-w-0 items-center gap-2 rounded-md text-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-full bg-primary forced-colors:bg-[LinkText]"
            />
            <span data-words="" className="max-w-32 truncate lg:max-w-44">
              <span className="sr-only">This site wears</span> {names}
            </span>
          </SiteLink>
          <Button
            variant="ghost"
            size="icon"
            className="w-auto min-w-10 px-2.5 lg:px-3"
            title="Back to the Glowyx theme"
            onClick={() => {
              setSaid("The site wears the Glowyx theme again.");
              place.current?.focus({ preventScroll: true });
              clearVisit();
            }}
          >
            <Undo2 aria-hidden="true" />
            <span data-words="" className="max-lg:sr-only">
              Back to ours
            </span>
          </Button>
        </>
      )}
    </div>
  );
}
