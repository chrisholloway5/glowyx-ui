"use client";

import dynamic from "next/dynamic";

/**
 * The page for a wrong address. Next sends it along with every other page, for a link that leads nowhere. So they
 * only get to know where it is, and it loads when somebody needs it.
 */
export const NotFound = dynamic(async () => {
  const { NotFoundPage } = await import("@/components/not-found-page/not-found-page");
  return NotFoundPage;
});
