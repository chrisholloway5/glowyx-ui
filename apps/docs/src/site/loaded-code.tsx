"use client";

import { useInView } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";
import { withBasePath } from "./base-path";
import { CodeBox, CodeFrame } from "./code-box";
import { codeHref, codeIn } from "./code-page";

/** Fetches the code of a file once it is about to be seen. A tab that is closed is never seen. */
export function LoadedCode({
  path,
  title,
  lines,
}: {
  path: string;
  title: string;
  /** How many there are, so that nothing moves when they come. */
  lines: number;
}) {
  const href = withBasePath(codeHref(path));
  const figure = useRef<HTMLElement>(null);
  const near = useInView(figure, { rootMargin: "400px" });
  const [html, setHtml] = useState<string>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!near || html !== undefined) return;
    const leaving = new AbortController();
    async function load() {
      const response = await fetch(href, { signal: leaving.signal });
      if (!response.ok) throw new Error(`${href} answers ${response.status}`);
      setHtml(codeIn(await response.text()));
    }
    load().catch(() => {
      if (!leaving.signal.aborted) setFailed(true);
    });
    return () => leaving.abort();
  }, [near, html, href]);

  return (
    <figure ref={figure} className="flex min-w-0 flex-col gap-2">
      <figcaption className="font-medium font-mono text-code text-muted-foreground">
        <a
          href={href}
          className="wrap-break-word rounded-sm underline decoration-border underline-offset-4 hover:decoration-current focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          {title}
        </a>
      </figcaption>
      {html === undefined ? (
        <CodeFrame data-needs-script="">
          {failed ? (
            <p className="p-4 font-sans text-sm">
              The code didn&apos;t load. Reload the page, or open the file with the link above.
            </p>
          ) : (
            <pre style={{ height: `calc(${lines}lh + 1.5rem)` }} />
          )}
        </CodeFrame>
      ) : (
        <CodeBox html={html} />
      )}
    </figure>
  );
}
