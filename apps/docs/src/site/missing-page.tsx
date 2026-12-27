"use client";

import { lazy } from "react";

/**
 * What stands on the page for a wrong address. Next.js puts that page into the data of every other one, and its
 * script beside it, so both hold only this: the rest comes where an address is wrong.
 */
export const MissingPage = lazy(() =>
  import("./missing-page-view").then((file) => ({ default: file.MissingPageView })),
);
