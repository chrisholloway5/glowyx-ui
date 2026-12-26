"use client";

import { Prose, ScrollProgress } from "glowyx-ui";
import { useRef } from "react";

export default function ScrollProgressBasic() {
  const area = useRef<HTMLElement>(null);
  return (
    // Stands for the page. In an app, leave out target.
    <section
      ref={area}
      aria-label="The night ferry"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
      tabIndex={0}
      className="h-80 w-full max-w-md overflow-y-auto rounded-xl border border-border focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <header className="sticky top-0 z-10 border-border border-b bg-background">
        <p className="px-6 py-3 font-medium text-sm">Harbour Stories</p>
        <ScrollProgress target={area} />
      </header>
      <Prose className="p-6">
        <h2>The night ferry</h2>
        <p>
          It leaves at ten past eleven, when the last trains have come in, and it is never full.
          Most of those on board know each other by sight and none by name.
        </p>
        <p>
          There is a woman who bakes on the other side and sleeps the whole way, sitting up, with
          her bag on her knees. There are two students who study the menu and always take the soup.
        </p>
        <p>
          The lights of the town go out one after the other. For an hour there is nothing to see but
          the ship itself in the dark windows, and then a lamp, very small, that doesn't seem to
          come any nearer.
        </p>
        <p>
          Everybody stands up too early. They wait on the stairs with their coats on, as if it
          helped, until the ramp comes down and the cold comes in, and each of them walks off
          without a word.
        </p>
      </Prose>
    </section>
  );
}
