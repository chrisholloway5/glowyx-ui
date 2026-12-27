"use client";

import { Button, DotsLoader } from "glowyx-ui";
import { useEffect, useState } from "react";

export default function DotsLoaderInAButton() {
  const [sending, setSending] = useState(false);
  useEffect(() => {
    if (!sending) return;
    // Your request goes here.
    const timer = setTimeout(() => setSending(false), 3000);
    return () => clearTimeout(timer);
  }, [sending]);
  return (
    <Button
      className="relative"
      aria-busy={sending}
      // It keeps the focus while it is out of use.
      disabled={sending}
      focusableWhenDisabled
      onClick={() => setSending(true)}
    >
      {/* Out of sight but not gone: the button keeps its width and its name. */}
      <span className={sending ? "opacity-0" : undefined}>Send invitation</span>
      {sending && (
        <span className="absolute inset-0 flex items-center justify-center">
          <DotsLoader size="sm" decorative />
        </span>
      )}
    </Button>
  );
}
