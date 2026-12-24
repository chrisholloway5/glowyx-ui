"use client";

import { useChanged, useHasOwn } from "./home-theme";

/** Once the page has another colour: why the pictures haven't. */
export function WallNote() {
  const other = useChanged();
  const own = useHasOwn();
  if (!other && !own) return null;
  return (
    <p className="home-small">Pictures show our own cobalt. What is live wears your colour.</p>
  );
}
