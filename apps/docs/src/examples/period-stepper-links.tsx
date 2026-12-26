"use client";

import { List, ListItem, PeriodStepper, useHash } from "glowyx-ui";

const articles: Record<string, readonly string[]> = {
  "2026-10": ["Glazes that survive a dishwasher", "Our second kiln"],
  "2026-11": ["How we pack four thousand cups", "A lid for every pot", "Notes from the fair"],
  "2026-12": ["What we learned from a year of repairs"],
};

export default function PeriodStepperLinks() {
  // In an app each month is a page of its own, which knows its month from its address.
  const [hash] = useHash();
  const month = hash.startsWith("journal-") ? hash.slice(8) : "2026-11";
  return (
    <section aria-label="Journal" className="flex min-h-36 w-full max-w-sm flex-col gap-3">
      <PeriodStepper
        locale="en-GB"
        size="sm"
        min="2026-10"
        max="2026-12"
        value={month}
        hrefFor={(month) => `#journal-${month}`}
      />
      <List>
        {(articles[month] ?? []).map((title) => (
          <ListItem key={title}>{title}</ListItem>
        ))}
      </List>
    </section>
  );
}
