"use client";

import { Button } from "glowyx-ui";
import { useEffect, useState, useSyncExternalStore } from "react";
import { addressWords } from "./address-words";
import { pictureSizes, pictureSrc, type Width } from "./picture-src";
import { TextLink } from "./prose";
import type { ClosestPage } from "./search/closest";
import { openSearch } from "./search/open";
import { SiteLink } from "./site-link";

const never = () => () => {};

/** The address without the site's own path, as a person reads it. */
function address(): string {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const path = location.pathname.startsWith(base)
    ? location.pathname.slice(base.length)
    : location.pathname;
  try {
    return decodeURI(path);
  } catch {
    // Half an escape, such as "/%E0%A4%A".
    return path;
  }
}

/** So many characters of what was tried fit on a button at large text too. */
const FITS = 32;

/** The first words of many. */
function shortened(words: string): string {
  if (words.length <= FITS) return words;
  const start = words.slice(0, FITS);
  return `${start.replace(/ \S*$/, "")}…`;
}

/** What stands on the empty stage after all: the piece that was meant. Its name below it is the link for everybody. */
function InTheLight({
  page,
  picture,
}: {
  page: ClosestPage;
  picture: { id: string; width?: Width };
}) {
  return (
    <SiteLink href={page.href} tabIndex={-1} data-found="">
      {(["light", "dark"] as const).map((mode) => (
        // biome-ignore lint/performance/noImgElement: a static export has nothing that makes other sizes
        <img
          key={mode}
          src={pictureSrc(picture.id, mode, picture.width)}
          alt=""
          {...pictureSizes.piece}
          loading="lazy"
          decoding="async"
          className={mode === "light" ? "dark:hidden" : "hidden dark:block"}
        />
      ))}
    </SiteLink>
  );
}

/**
 * The address that has no page, and the page it may have meant. One file answers every such address, so
 * all of it waits for script. Its place is kept from the start: nothing moves when the answer comes.
 */
export function MissingAddress() {
  const path = useSyncExternalStore(never, address, () => "");
  const [closest, setClosest] = useState<ClosestPage>();
  useEffect(() => {
    if (!path) return;
    let left = false;
    // Every page brings this file, for the address that Next.js can't find. What compares the names
    // comes only where it is needed.
    import("./search/closest")
      .then(({ closestPage }) => closestPage(path))
      .then((page) => {
        if (!left) setClosest(page);
      })
      // It or the names couldn't be fetched. The links beside this are enough.
      .catch(() => {});
    return () => {
      left = true;
    };
  }, [path]);
  const words = addressWords(path);
  return (
    <div className="overflow-hidden rounded-xl border border-input border-dashed">
      <div data-empty-stage="" aria-hidden="true" className="aspect-2/1">
        {closest?.picture ? <InTheLight page={closest} picture={closest.picture} /> : null}
      </div>
      <div className="flex flex-col items-start gap-3 border-input border-t border-dashed p-5 sm:p-6">
        <h2 className="font-medium text-lg">Nothing here</h2>
        <div className="min-h-6 max-w-full">
          {path ? (
            <code
              dir="ltr"
              className="wrap-anywhere line-clamp-4 font-mono text-code text-muted-foreground"
            >
              {path}
            </code>
          ) : null}
        </div>
        <p role="status" className="min-h-6">
          {closest ? (
            <>
              Did you mean{" "}
              <TextLink href={closest.href} className="font-medium">
                {closest.title}
              </TextLink>
              ?
            </>
          ) : null}
        </p>
        <div className="min-h-8 max-w-full">
          {words ? (
            <Button
              size="sm"
              variant="outline"
              className="h-auto min-h-8 max-w-full shrink whitespace-normal py-1"
              onClick={() => openSearch(words)}
            >
              <span className="wrap-anywhere">Search for “{shortened(words)}”</span>
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
