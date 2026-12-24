"use client";

import { RefreshCwIcon } from "lucide-react";
import { useEffect, useRef } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { Button } from "./button.js";

export interface QrCodeRefreshProps {
  expired: boolean;
  onRefresh: () => unknown;
  /** What a screen reader hears when the code expires. */
  expiredLabel: string;
  /** The button's words. */
  refreshLabel: string;
}

/**
 * The button over an expired QrCode. In a file of its own, so that a code without one needs no script.
 * It is there in every state: it says when the code expires, and hands the focus to the new code.
 */
export function QrCodeRefresh({
  expired,
  onRefresh,
  expiredLabel,
  refreshLabel,
}: QrCodeRefreshProps) {
  const root = useRef<HTMLSpanElement>(null);
  const { run, pending } = useAsyncAction(() => onRefresh());
  const { announce, region } = useAnnounce();
  useFocusHandover(root, expired, () =>
    root.current
      ?.closest("[data-slot=qr-code-plate]")
      ?.querySelector<HTMLElement>("[data-slot=qr-code-image]"),
  );

  const before = useRef(expired);
  useEffect(() => {
    if (before.current === expired) return;
    before.current = expired;
    // An empty one takes back what waits, when a new code comes at once.
    announce(expired ? expiredLabel : "");
  }, [expired, expiredLabel, announce]);

  async function refresh() {
    const result = await run();
    // The app hears of it as it does of any promise that nobody caught.
    if (!result.ok && result.reason === "failed") throw result.error;
  }

  return (
    <span ref={root} data-slot="qr-code-refresh" className="relative max-w-full">
      {expired && (
        <Button
          size="sm"
          loading={pending}
          onClick={() => void refresh()}
          // Long words in another language go on in a second line.
          className="h-auto min-h-8 max-w-full whitespace-normal wrap-anywhere py-1"
        >
          {/* On a small code the words need its room. */}
          <RefreshCwIcon
            aria-hidden="true"
            data-slot="qr-code-refresh-icon"
            className="@max-[6.5rem]:hidden"
          />
          {refreshLabel}
        </Button>
      )}
      {region}
    </span>
  );
}
