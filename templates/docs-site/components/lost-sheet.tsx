"use client";

import { Link } from "glowyx-ui";
import { useEffect, useState } from "react";
import { NotFoundPage } from "@/components/not-found-page/not-found-page";
import { pages, text } from "@/components/not-found-page/not-found-page-data";
import { indexOf, newest, versions } from "@/content/product";
import { words } from "@/content/words";
import type { Entry } from "@/lib/search";

/** The page for a wrong address. It asks the search for all sheets that there are, to guess which one was meant. */
export default function LostSheet() {
  const [sheets, setSheets] = useState(pages);
  useEffect(() => {
    let isGone = false;
    Promise.all(
      versions.map(async ({ id, name }) => {
        const entries = (await (await fetch(indexOf(id))).json()) as Entry[];
        const older = id === newest.id ? "" : ` (${name})`;
        return entries
          .filter(({ heading }) => !heading)
          .map(({ title, href }) => ({ title: `${title}${older}`, href }));
      }),
    ).then(
      (all) => {
        if (!isGone) setSheets([...pages, ...all.flat()]);
      },
      // Without them the page still has its own links.
      () => {},
    );
    return () => {
      isGone = true;
    };
  }, []);

  // Somebody who cuts an address short, as "/docs/guides", stands at a folder and has made no mistake.
  const first =
    sheets !== pages &&
    sheets.find(({ href }) => href.startsWith(`${location.pathname.replace(/\/$/, "")}/`));
  return (
    <NotFoundPage
      width="xl"
      pages={sheets}
      description={
        first ? (
          <>
            {words.folder} <Link href={first.href}>{first.title}</Link>
          </>
        ) : (
          text.description
        )
      }
      className="[--glow-1:transparent]"
    />
  );
}
