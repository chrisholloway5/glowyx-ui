import { cn } from "cn";
import type { ComponentType } from "react";
import type { FontItem } from "../../content/item.ts";
import { stackOf } from "./family";
import { passages, specimens } from "./specimens";
import { headingWeight } from "./weights";

/** What the small pages say, one after the other, so that two beside each other differ. */
const pages = [passages.serif, passages.sans, passages.display, passages.slab];
const lines = [
  "npm run dev",
  "GET /departures?from=quay-7",
  "git switch -c spring-hours",
  "total: 1,284",
];

const pageAt = (at: number) => pages[at % pages.length] as (typeof pages)[number];
/** The headline of a pairing, by its place in the list. */
export const headlineAt = (at: number): string => pageAt(at).title;

/** A pairing as a small page: a heading, a text and a line of code. */
export function PairingSpecimen({
  item: { pairing },
  byId,
  at,
  words: Words,
  large,
}: {
  item: FontItem;
  byId: ReadonlyMap<string, FontItem>;
  /** Its place in the list, which picks its text. */
  at: number;
  /** Draws the heading: the visitor's words, or `own`. */
  words?: ComponentType<{ own: string }>;
  /** For its own page, where it has the whole width. */
  large?: true;
}) {
  const page = pageAt(at);
  const heading = byId.get(pairing?.heading ?? "");
  const family = (id = "") => {
    const found = byId.get(id);
    return found ? stackOf(found.font) : undefined;
  };
  const arabic = pairing?.arabic ? specimens.Arabic : undefined;
  return (
    <div
      className={cn(
        "flex grow flex-col gap-4 rounded-lg border border-border bg-background p-6 sm:p-8",
        large && "sm:gap-6 sm:p-12",
      )}
    >
      <p
        style={{
          fontFamily: family(pairing?.heading),
          ...(heading && { fontWeight: headingWeight(heading) }),
        }}
        className={cn(
          "wrap-break-word text-balance leading-tight",
          large ? "text-4xl sm:text-6xl" : "text-3xl",
        )}
      >
        {Words ? <Words own={page.title} /> : page.title}
      </p>
      <p
        style={{ fontFamily: family(pairing?.body) }}
        className={cn("leading-7", large && "max-w-prose text-lg leading-8")}
      >
        {page.text}
      </p>
      {arabic ? (
        <p
          lang={arabic.lang}
          dir="rtl"
          style={{ fontFamily: family(pairing?.arabic) }}
          className="leading-8"
        >
          {arabic.text}
        </p>
      ) : null}
      <p
        style={{ fontFamily: family(pairing?.mono) }}
        className="mt-auto border-border border-t pt-4 text-muted-foreground text-sm"
      >
        {lines[at % lines.length]}
      </p>
    </div>
  );
}
