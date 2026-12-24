"use client";

import { type ComponentType, useEffect, useLayoutEffect, useRef, useState } from "react";
import { LoadFailed } from "../load-failed";
import type * as Live from "./reorder-form";

// The build draws the form into the page's HTML. The browser's bundle leaves this branch out, so the
// form's code is a file of its own, which nothing on the page waits for.
const Drawn: ComponentType | undefined =
  typeof window === "undefined"
    ? (require("./reorder-form") as typeof Live).ReorderForm
    : undefined;

const canFocus = "a[href], button, input:not([type=hidden]), [tabindex='0']";

/** Without a drawing the box keeps the live form's height, so that nothing moves when it comes late. */
const room = "empty:min-h-92";

/**
 * The order form: the HTML that the build drew, until it can be seen. Then its script arrives and the
 * live form takes its place, so its components cost the first view nothing.
 */
export function OrderForm() {
  const place = useRef<HTMLDivElement>(null);
  const [form, setForm] = useState<{ Live: ComponentType }>();
  const [failed, setFailed] = useState(false);
  // Which control had the focus when the live form came, so that the same one has it afterwards.
  const focused = useRef(-1);

  useEffect(() => {
    const box = place.current;
    if (!box) return;
    let gone = false;
    const load = () =>
      import("./reorder-form").then(
        ({ ReorderForm }) => {
          if (gone) return;
          focused.current = [...box.querySelectorAll(canFocus)].indexOf(
            document.activeElement as Element,
          );
          setForm({ Live: ReorderForm });
        },
        // The drawn form stays. Offline, scrolling back to it may bring the script. If the site was
        // deployed since, only a reload does: the line under the form says so.
        () => setFailed(true),
      );
    const seen = new IntersectionObserver(([entry]) => entry?.isIntersecting && load(), {
      rootMargin: "200px 0px",
    });
    // Arrived by a link inside the site: there is no drawn form, so don't wait.
    if (box.childElementCount === 0) load();
    else seen.observe(box);
    return () => {
      gone = true;
      seen.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    if (!form || focused.current < 0) return;
    place.current?.querySelectorAll<HTMLElement>(canFocus)[focused.current]?.focus();
  }, [form]);

  if (form) {
    return (
      <div key="live" ref={place} data-live="">
        <form.Live />
      </div>
    );
  }
  return (
    <>
      {Drawn ? (
        <div key="drawn" ref={place} data-not-alive="" className={room}>
          <Drawn />
        </div>
      ) : (
        <div
          key="drawn"
          ref={place}
          data-not-alive=""
          className={room}
          suppressHydrationWarning
          // React leaves the HTML inside alone.
          // biome-ignore lint/security/noDangerouslySetInnerHtml: empty on purpose
          dangerouslySetInnerHTML={{ __html: "" }}
        />
      )}
      {failed ? (
        <div className="mt-4">
          <LoadFailed what="form" />
        </div>
      ) : null}
    </>
  );
}
