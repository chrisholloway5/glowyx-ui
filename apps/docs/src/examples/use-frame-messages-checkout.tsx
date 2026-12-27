"use client";

import { useFrameMessages } from "glowyx-ui";
import { useRef, useState } from "react";

type Message = { type: "paid"; amount: string } | { type: "canceled" };

/** What comes from another page is looked at before it is believed. */
function isMessage(data: unknown): data is Message {
  if (typeof data !== "object" || data === null || !("type" in data)) return false;
  if (data.type === "paid") return "amount" in data && typeof data.amount === "string";
  return data.type === "canceled";
}

const page = `<!doctype html>
<style>
  body { margin: 0; padding: 16px; font: 14px system-ui; background: #fff; color: #111 }
  button { font: inherit; padding: 6px 12px; margin: 0 4px 4px 0 }
</style>
<p>The page of a payment service: two people, £12.80</p>
<button data-message='{"type":"paid","amount":"£12.80"}'>Pay</button>
<button data-message='{"type":"canceled"}'>Cancel</button>
<button data-message='{"type":"paid"}'>Say something wrong</button>
<script>
  document.addEventListener("click", ({ target }) => {
    const { message } = target.dataset;
    if (message) parent.postMessage(JSON.parse(message), "*");
  });
</script>`;

export default function UseFrameMessagesCheckout() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [word, setWord] = useState("");

  useFrameMessages<never, Message>({
    frame,
    // Yours is the address of the service, such as "https://pay.example.com".
    origin: "null",
    accepts: isMessage,
    onMessage: (data) =>
      setWord(data.type === "paid" ? `Thank you, ${data.amount} is paid.` : "Nothing was paid."),
  });

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <iframe
        ref={frame}
        title="Payment"
        srcDoc={page}
        sandbox="allow-scripts"
        className="h-48 w-full rounded-lg border border-border sm:h-32"
      />
      <p role="status" className="min-h-5 font-medium text-sm">
        {word}
      </p>
      <p className="text-muted-foreground text-sm">
        The third button sends a payment without an amount: nothing happens here.
      </p>
    </div>
  );
}
