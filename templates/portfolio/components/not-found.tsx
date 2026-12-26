"use client";

import dynamic from "next/dynamic";

/** Next puts this page into every other one, so its code waits until somebody needs it. */
export const NotFound = dynamic(async () => {
  const { NotFoundPage } = await import("@/components/not-found-page/not-found-page");
  return NotFoundPage;
});
