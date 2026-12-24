"use client";

import { Button, InlineMessage, useAnnounce, useResend } from "glowyx-ui";

/** Stands in for your server. */
async function sendCode() {
  await new Promise((resolve) => setTimeout(resolve, 500));
}

/** 300 seconds are "5:00". */
const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export default function UseResendGrowing() {
  // No code has been sent yet, so the first press doesn't have to wait.
  const { resend, pending, waiting, seconds, sent, message } = useResend({
    send: sendCode,
    waits: [30, 60, 300],
    startWaiting: false,
  });
  const { announce, region } = useAnnounce();

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <Button
        loading={pending}
        aria-disabled={waiting || undefined}
        className="aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
        onClick={() =>
          waiting ? announce(`You can ask for another code in ${clock(seconds)}.`) : resend()
        }
      >
        {sent === 0 ? "Text me a code" : "Text me another code"}
      </Button>
      <InlineMessage live="polite" tone={message ? "error" : sent > 0 ? "success" : "default"}>
        {message ??
          (sent === 1
            ? "Your code is on its way."
            : sent > 1 && `We have sent ${sent} codes. Only the newest works.`)}
      </InlineMessage>
      {waiting && (
        <p className="text-muted-foreground text-sm tabular-nums">
          Another one in {clock(seconds)}
        </p>
      )}
      {region}
    </div>
  );
}
