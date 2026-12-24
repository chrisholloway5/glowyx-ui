"use client";

import { Button } from "glowyx-ui";
import { useEffect, useState, useSyncExternalStore } from "react";
import { addressWords } from "./address-words";
import { TextLink } from "./prose";
import { type ClosestPage, closestPage } from "./search/closest";
import { openSearch } from "./search/open";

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
    closestPage(path)
      .then((page) => {
        if (!left) setClosest(page);
      })
      // The names couldn't be fetched. The links beside this are enough.
      .catch(() => {});
    return () => {
      left = true;
    };
  }, [path]);
  const words = addressWords(path);
  return (
    <>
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
      <div className="min-h-8 max-w-full">
        {words ? (
          <Button
            size="sm"
            variant="outline"
            className="h-auto min-h-8 max-w-full shrink whitespace-normal py-1"
            onClick={() => openSearch(words)}
          >
            <span className="wrap-anywhere line-clamp-2">Search for “{words}”</span>
          </Button>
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
    </>
  );
}
