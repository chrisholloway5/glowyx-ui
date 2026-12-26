"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { addressOf } from "@/content/site";

/** Opens an address of content/site.ts without a new load. Next adds what the panel stands below itself. */
export function useGo(): (href: string, options?: { replace?: boolean }) => void {
  const router = useRouter();
  return useCallback(
    (href, { replace = false } = {}) => {
      const path = href.slice(addressOf("").length) || "/";
      if (replace) router.replace(path);
      else router.push(path);
    },
    [router],
  );
}
