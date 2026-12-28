"use client";

import { Button, InlineMessage, type ResendResult, useResend } from "glowyx-ui";

/** Stands in for a server that has sent enough for now. */
async function sendMail(): Promise<ResendResult> {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return { ok: false, message: "We have sent five emails already.", retryAfter: 90 };
}

export default function UseResendServerLimit() {
  const { resend, pending, waiting, seconds, message } = useResend({
    send: sendMail,
    startWaiting: false,
  });

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <Button
        variant="outline"
        loading={pending}
        disabled={waiting}
        focusableWhenDisabled
        className="tabular-nums"
        onClick={resend}
      >
        {waiting ? `Send again in ${seconds} s` : "Send again"}
      </Button>
      <InlineMessage live="polite" tone={message ? "error" : "default"}>
        {message}
      </InlineMessage>
    </div>
  );
}
