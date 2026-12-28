"use client";

import { lazy } from "react";

const View = lazy(() =>
  import("./missing-page-view").then((file) => ({ default: file.MissingPageView })),
);

/**
 * What stands on the page for a wrong address. Next.js puts that page into the data of every other one, and its
 * script beside it, so both hold only this: the rest comes where an address is wrong.
 *
 * A component of its own round the lazy one, because Next.js may load this file lazily itself, and React takes
 * no lazy component out of another.
 */
export function MissingPage() {
  return <View />;
}
