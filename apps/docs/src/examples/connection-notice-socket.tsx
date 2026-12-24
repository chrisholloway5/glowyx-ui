"use client";

import { Button, ConnectionNotice, type ConnectionNoticeProps } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

export default function ConnectionNoticeSocket() {
  // Set these from the events of your WebSocket.
  const [status, setStatus] = useState<ConnectionNoticeProps["status"]>("online");
  const [retryAt, setRetryAt] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function onClose() {
    setStatus("unreachable");
    setRetryAt(Date.now() + 12_000);
    clearTimeout(timer.current);
    timer.current = setTimeout(connect, 12_000);
  }

  function connect() {
    setStatus("reconnecting");
    setRetryAt(null);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus("online"), 1500);
  }

  return (
    // Stands for a page: contain-layout keeps the notice in here instead of in the window.
    <div className="flex h-64 w-full flex-col items-center justify-center gap-4 overflow-hidden rounded-lg border border-border contain-layout">
      <Button
        variant="outline"
        onClick={onClose}
        disabled={status !== "online"}
        focusableWhenDisabled
      >
        Cut the socket
      </Button>
      <ConnectionNotice status={status} retryAt={retryAt} onRetry={connect} graceMs={500} />
    </div>
  );
}
