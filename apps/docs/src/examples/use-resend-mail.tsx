"use client";

import { Button, InlineMessage, useAnnounce, useResend } from "glowyx-ui";

/** Stands in for your server. */
async function sendMail() {
  await new Promise((resolve) => setTimeout(resolve, 700));
}

export default function UseResendMail() {
  // The id comes from your server, together with the page. It isn't the address.
  const { resend, pending, waiting, seconds, sent, message } = useResend({
    send: sendMail,
    id: "example-mail",
  });
  const { announce, region } = useAnnounce();

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <p className="text-sm">
        We have sent a link to <strong>ada@example.com</strong>. Nothing there? Look into the junk
        folder first.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        {/* It keeps the focus while it waits, and a press says how long. */}
        <Button
          variant="outline"
          loading={pending}
          aria-disabled={waiting || undefined}
          className="aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
          onClick={() =>
            waiting ? announce(`You can send it again in ${seconds} seconds.`) : resend()
          }
        >
          Send again
        </Button>
        {waiting && (
          <span className="text-muted-foreground text-sm tabular-nums">in {seconds} s</span>
        )}
      </div>
      <InlineMessage live="polite" tone={message ? "error" : sent > 0 ? "success" : "default"}>
        {message ??
          (sent > 0 && `Sent again to ada@example.com${sent > 1 ? `, ${sent} times so far` : ""}.`)}
      </InlineMessage>
      {region}
    </div>
  );
}
