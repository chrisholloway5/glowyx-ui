"use client";

import { useEffect, useState } from "react";
import { goOnTo } from "@/content/site";
import type { Me } from "@/lib/acts";
import { ask } from "@/lib/ask";

/**
 * For whoever comes to the door and is in already: whose door it is, and the way on. It hangs on the wall, so that
 * nothing moves when it comes, and somebody else can sign in all the same.
 */
export function StillIn() {
  const [way, setWay] = useState<{ me: Me; href: string }>();
  useEffect(() => {
    ask("me", null, { isReading: true }).then(
      (answer) => {
        const next = new URLSearchParams(window.location.search).get("next");
        if (answer.ok) setWay({ me: answer.data, href: goOnTo(next) });
      },
      // The form below works without it.
      () => {},
    );
  }, []);
  if (!way) return null;
  return (
    <p className="absolute inset-x-2 top-1.5 z-10 mx-auto flex w-fit max-w-full gap-1.5 border border-stone-edge bg-stone px-3 py-1 text-sm">
      {/* A long name gives way, and never the link. */}
      <span className="truncate">Signed in as {way.me.name}.</span>
      <a href={way.href} className="flex-none font-medium underline underline-offset-4">
        Go on
      </a>
    </p>
  );
}
