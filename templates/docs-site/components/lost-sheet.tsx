"use client";

import { useEffect, useState } from "react";
import { NotFoundPage } from "@/components/not-found-page/not-found-page";
import { pages } from "@/components/not-found-page/not-found-page-data";
import { indexOf, versions } from "@/content/product";
import type { Entry } from "@/lib/search";

/** The page for a wrong address. It asks the search for all sheets that there are, to guess which one was meant. */
export default function LostSheet() {
  const [sheets, setSheets] = useState(pages);
  useEffect(() => {
    let isGone = false;
    Promise.all(
      versions.map(async ({ id }) => (await (await fetch(indexOf(id))).json()) as Entry[]),
    ).then(
      (all) => {
        const found = all.flat().filter(({ heading }) => !heading);
        if (!isGone) setSheets([...pages, ...found.map(({ title, href }) => ({ title, href }))]);
      },
      // Without them the page still has its own links.
      () => {},
    );
    return () => {
      isGone = true;
    };
  }, []);
  return <NotFoundPage width="xl" pages={sheets} className="[--glow-1:transparent]" />;
}
