"use client";

import { useEffect, useRef } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";

/**
 * Reads the title and the description of the EmptyState around it to screen readers: once when it
 * appears, and once for each change, after a pause in typing. The words are taken from the page, so it
 * doesn't matter what they are made of. In a file of its own, so that EmptyState works on a server.
 */
export function EmptyStateAnnouncer() {
  const { announce, region } = useAnnounce();
  const holder = useRef<HTMLSpanElement>(null);
  const said = useRef("");

  // No dependencies on purpose: the words aren't ours, and may be others after any render.
  useEffect(() => {
    const root = holder.current?.closest("[data-slot=empty-state]");
    const text = [
      ...(root?.querySelectorAll(
        "[data-slot=empty-state-title],[data-slot=empty-state-description]",
      ) ?? []),
    ]
      .map((part) => part.textContent?.trim())
      .filter(Boolean)
      // A screen reader pauses at a full stop. After a question mark or the like there is one already.
      .map((words) => (/[\p{L}\p{N})"'”’»]$/u.test(words ?? "") ? `${words}.` : words))
      .join(" ");
    if (text === said.current) return;
    said.current = text;
    announce(text);
  });

  useEffect(
    () => () => {
      said.current = "";
    },
    [],
  );

  return (
    // Out of the flow, so that it is no part of the layout: the first part stays the first.
    <span
      ref={holder}
      data-slot="empty-state-announcer"
      className="absolute size-0 overflow-hidden"
    >
      {region}
    </span>
  );
}
