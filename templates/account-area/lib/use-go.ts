"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { pathOf } from "@/content/site";

/** Opens an address of content/site.ts without a new load. Next adds what the product stands below by itself. */
export function useGo(): (href: string, options?: { replace?: boolean }) => void {
  const router = useRouter();
  return useCallback(
    (href, { replace = false } = {}) => {
      if (replace) router.replace(pathOf(href));
      else router.push(pathOf(href));
    },
    [router],
  );
}
