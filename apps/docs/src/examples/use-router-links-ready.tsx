"use client";

import { type LinkRouter, Spinner, useRouterLinks } from "glowyx-ui";
import { useMemo, useRef, useState } from "react";

const days = ["Monday", "Tuesday", "Wednesday"];
const pathOf = (day: string) => `/timetable/${day.toLowerCase()}`;

/** Stands in for a router whose pages come from a server that takes its time. */
function useSlowRouter() {
  const [shown, setShown] = useState<{ path: string; waited: number }>();
  const [isLoading, setLoading] = useState(false);
  const pages = useRef(new Map<string, Promise<void>>());
  const router = useMemo<LinkRouter>(() => {
    const load = (path: string) => {
      const page = pages.current.get(path) ?? new Promise<void>((done) => setTimeout(done, 700));
      pages.current.set(path, page);
      return page;
    };
    return {
      prefetch: (to) => void load(to),
      push: async (to) => {
        const since = performance.now();
        setLoading(true);
        await load(to);
        setLoading(false);
        setShown({ path: to, waited: Math.round(performance.now() - since) });
        // Forgotten again, so that you can compare.
        pages.current.delete(to);
      },
    };
  }, []);
  return { shown, isLoading, router };
}

export default function UseRouterLinksReady() {
  const list = useRef<HTMLUListElement>(null);
  const { shown, isLoading, router } = useSlowRouter();
  useRouterLinks(router, { within: list });

  return (
    <div className="grid w-full max-w-sm gap-4">
      <ul ref={list} className="m-0 grid list-none divide-y divide-border p-0">
        {days.map((day) => (
          <li key={day}>
            <a
              href={pathOf(day)}
              className="block rounded-md py-3 underline-offset-4 focus-visible:outline-hidden hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              {day}
            </a>
          </li>
        ))}
      </ul>
      <p role="status" className="flex min-h-6 items-center gap-2 text-muted-foreground text-sm">
        {isLoading ? (
          <Spinner size="sm" />
        ) : shown ? (
          `${shown.path} was there after ${shown.waited} ms.`
        ) : (
          "The server needs 700 ms. Rest on a link before you press it."
        )}
      </p>
    </div>
  );
}
