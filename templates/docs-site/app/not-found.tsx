import type { Metadata } from "next";
import { NotFound } from "@/components/not-found";
import { popular, removed, text } from "@/components/not-found-page/not-found-page-data";
import { allPages } from "@/content/site";

export const metadata: Metadata = { title: text.title };

// The build stops at a link here that leads nowhere, as it does at one in a sheet.
const there = new Set(allPages().map(({ href }) => href));
for (const { href } of [...popular, ...removed.flatMap(({ instead }) => instead ?? [])]) {
  if (there.has(href) || /^https?:/.test(href)) continue;
  throw new Error(`components/not-found-page/not-found-page-data.tsx: there is no page at ${href}`);
}

export default function WrongAddress() {
  return (
    <main id="main" className="flex-1">
      <NotFound />
    </main>
  );
}
