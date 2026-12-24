"use client";

import { cn } from "cn";
import { usePathname } from "next/navigation";
import { guides, nav } from "../generated/nav";
import { docsHref, type NavCategory, type NavPage, neighbours } from "./nav";
import { SiteLink } from "./site-link";

function Neighbour({ page, word, end }: { page: NavPage; word: string; end?: boolean }) {
  const [path, title] = page;
  return (
    <SiteLink
      href={docsHref(path)}
      rel={end ? "next" : "prev"}
      className={cn(
        "flex min-w-0 flex-col gap-0.5 rounded-lg border border-border px-4 py-3 focus-visible:outline-hidden hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring",
        // Alone in its row it still stands at its own side.
        end && "items-end text-end sm:col-start-2",
      )}
    >
      <span className="text-muted-foreground text-sm">{word}</span>
      <span className="wrap-break-word max-w-full font-medium">{title}</span>
    </SiteLink>
  );
}

/** Links to the pages before and after one, within its category. */
export function PageNavLinks({
  guides: first,
  categories,
  pathname,
}: {
  guides: readonly NavPage[];
  categories: readonly NavCategory[];
  pathname: string;
}) {
  const { previous, next } = neighbours(first, categories, pathname);
  if (!previous && !next) return null;
  return (
    <nav
      aria-label="Previous and next"
      // As wide as what stands above it.
      className="mt-16 grid max-w-3xl gap-3 sm:grid-cols-2 [[data-full-width]+&]:max-w-none print:hidden"
    >
      {previous ? <Neighbour page={previous} word="Previous" /> : null}
      {next ? <Neighbour page={next} word="Next" end /> : null}
    </nav>
  );
}

/** At the foot of every page of the docs. Its list is the sidebar's, which the browser has already. */
export function PageNav() {
  return <PageNavLinks guides={guides} categories={nav} pathname={usePathname()} />;
}
