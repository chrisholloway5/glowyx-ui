import type { ComponentType } from "react";
import type { FontItem } from "../../content/item.ts";
import { stackOf } from "./family";
import { passages, specimens } from "./specimens";

/** What the small pages say, one after the other, so that two beside each other differ. */
const pages = [passages.serif, passages.sans, passages.display, passages.slab];
const lines = [
  "npm run dev",
  "GET /departures?from=quay-7",
  "git switch -c spring-hours",
  "total: 1,284",
];

/** A pairing as a small page: a heading, a text and a line of code. */
export function PairingSpecimen({
  item: { pairing },
  byId,
  at,
  words: Words,
}: {
  item: FontItem;
  byId: ReadonlyMap<string, FontItem>;
  /** Its place in the list, which picks its text. */
  at: number;
  /** Draws the heading: the visitor's words, or `own`. */
  words: ComponentType<{ own: string }>;
}) {
  const page = pages[at % pages.length] as (typeof pages)[number];
  const family = (id = "") => {
    const found = byId.get(id);
    return found ? stackOf(found.font) : undefined;
  };
  const arabic = pairing?.arabic ? specimens.Arabic : undefined;
  return (
    <div className="flex grow flex-col gap-4 rounded-lg border border-border bg-background p-6 sm:p-8">
      <p
        style={{ fontFamily: family(pairing?.heading) }}
        className="wrap-break-word text-balance font-bold text-3xl leading-tight"
      >
        <Words own={page.title} />
      </p>
      <p style={{ fontFamily: family(pairing?.body) }} className="leading-7">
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
