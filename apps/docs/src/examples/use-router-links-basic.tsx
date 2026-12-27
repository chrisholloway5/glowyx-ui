"use client";

import { useRouterLinks } from "glowyx-ui";
import { useMemo, useRef, useState } from "react";

/** What a server or a file might send: plain links, and nothing that knows of a router. */
const pages: Record<string, { title: string; text: string }> = {
  "/boats": { title: "Boats", text: "Eleven rowing boats and one with a sail." },
  "/prices": { title: "Prices", text: "Nine euros an hour, and the first quarter is free." },
  "/harbour": { title: "The harbour", text: "Behind the mill. Ring the bell if nobody is there." },
};

/** Stands in for your router. */
function useTinyRouter() {
  const [path, setPath] = useState("/boats");
  const router = useMemo(() => ({ push: setPath }), []);
  return { path, router };
}

export default function UseRouterLinksBasic() {
  const site = useRef<HTMLDivElement>(null);
  const { path, router } = useTinyRouter();
  // `within` keeps it to this box. In an app leave it out, and it takes every link of the page.
  useRouterLinks(router, { within: site });

  return (
    <div ref={site} className="grid w-full max-w-sm gap-4">
      <nav aria-label="Boat hire" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {Object.entries(pages).map(([to, { title }]) => (
          <a
            key={to}
            href={to}
            aria-current={to === path ? "page" : undefined}
            className="rounded-sm underline-offset-4 focus-visible:outline-hidden hover:underline focus-visible:ring-[3px] focus-visible:ring-ring aria-[current=page]:font-semibold"
          >
            {title}
          </a>
        ))}
      </nav>
      <div className="rounded-xl border border-border p-5" aria-live="polite">
        <p className="font-semibold">{pages[path]?.title}</p>
        <p className="mt-1 text-muted-foreground text-sm">{pages[path]?.text}</p>
      </div>
      <p className="text-muted-foreground text-sm">
        The address in the app: <code className="font-mono text-foreground">{path}</code>
      </p>
    </div>
  );
}
