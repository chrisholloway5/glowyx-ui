import type { UseResendOptions, UseResendReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseResendOptions> = {
  send: {
    type: "(signal: AbortSignal) => Promise<ResendResult | void>",
    description:
      "Required. Has the email or the code sent again. signal is aborted when the component is gone or the id changes, so pass it to fetch. Nothing in return counts as a success.",
  },
  wait: {
    type: "number",
    default: "30",
    description: "How long to wait after each email, in seconds.",
  },
  waits: {
    type: "readonly number[]",
    description:
      "Waits that grow, in seconds: one for each email, and the last for all that follow. Replaces wait.",
  },
  id: {
    type: "string",
    description:
      "Names what was sent, so that the wait goes on after a reload. Without it, a reload starts the wait again. Another id starts anew.",
  },
  startWaiting: {
    type: "boolean",
    default: "true",
    description:
      "Whether the first email has gone out already, so that the wait runs from the start.",
  },
  onError: {
    type: "(error: unknown) => void",
    description: "Called with what send threw. Without it, the error goes to the console.",
  },
  offlineMessage: {
    type: "string",
    default: '"That didn\'t work. Check your connection and try again."',
    description: "The message when no answer came, or a refusal without a reason.",
  },
};

const rows: PropDocs<UseResendReturn> = {
  resend: {
    type: "() => void",
    description:
      "Sends again. Does nothing while pending or waiting. The same function at every render.",
  },
  pending: { type: "boolean", description: "true until the reply is there. For Button's loading." },
  waiting: { type: "boolean", description: "true while it is too early to send again." },
  seconds: {
    type: "number",
    description: "What is left of the wait in seconds, rounded up. 0 when it is over.",
  },
  sent: {
    type: "number",
    description: "How often it was sent again since the component is on the page.",
  },
  message: {
    type: "string | null",
    description: "Why it wasn't sent. null while there is nothing to say, and during a request.",
  },
};

export default {
  kind: "hook",
  id: "use-resend",
  title: "useResend",
  description: "Lets people ask for an email or code again, with a wait that survives a reload.",
  category: "hooks",
  keywords: ["send again", "resend email", "verification code", "cooldown", "rate limit", "otp"],
  imports: ["Button", "useResend"],
  usage:
    'export function SendAgain({ mailId }: { mailId: string }) {\n  const { resend, pending, waiting, seconds, message } = useResend({\n    id: mailId,\n    send: async (signal) => {\n      const reply = await fetch("/api/mails/" + mailId, { method: "POST", signal });\n      if (!reply.ok) throw new Error("The server answered " + reply.status);\n    },\n  });\n\n  return (\n    <>\n      <Button loading={pending} disabled={waiting} focusableWhenDisabled onClick={resend}>\n        {waiting ? "Send again in " + seconds + " s" : "Send again"}\n      </Button>\n      <p role="alert">{message}</p>\n    </>\n  );\n}',
  clientUsage: true,
  examples: ["use-resend-mail", "use-resend-growing", "use-resend-server-limit"],
  exampleTitles: {
    "use-resend-mail": "Again after 30 seconds, also after a reload",
    "use-resend-growing": "Waits that grow",
    "use-resend-server-limit": "The server says how long",
  },
  notes: [
    {
      id: "id",
      title: "What to take as the id",
      text: "The `id` stands in the tab's session storage, so it shouldn't tell who somebody is: take the id your server gave the email, or a hash, and not the address. Under it only the moment when the wait ends is kept, and how many emails there were. Without storage, as in some private windows, the wait lasts as long as the page.",
    },
    {
      id: "server",
      title: "The server decides",
      text: "This wait is a courtesy. Anybody can open another tab, so your server needs a limit of its own. Let it say how long: `retryAfter`, in seconds, replaces the wait after a success and after a refusal. A send that failed without it starts no wait, so people can try again at once.",
      code: 'type ResendResult =\n  | { ok: true; retryAfter?: number }\n  | { ok: false; message?: string; retryAfter?: number };\n\nconst { resend } = useResend({\n  send: async (signal) => {\n    const reply = await fetch("/api/code", { method: "POST", signal });\n    if (reply.status !== 429) return { ok: reply.ok };\n    const retryAfter = Number(reply.headers.get("Retry-After"));\n    return { ok: false, message: "That was too often.", retryAfter };\n  },\n});',
    },
    {
      id: "first-render",
      title: "The first render",
      text: "A server can't see what the tab has stored. There, and until the page is hydrated, `seconds` is the whole first wait. Then the stored one takes its place.",
    },
  ],
  signature: "useResend(options: UseResendOptions): UseResendReturn",
  parameters: {
    "options.send": options.send,
    "options.wait": options.wait,
    "options.waits": options.waits,
    "options.id": options.id,
    "options.startWaiting": options.startWaiting,
    "options.onError": options.onError,
    "options.offlineMessage": options.offlineMessage,
  },
  returns: {
    type: "UseResendReturn",
    description: "What a button and the lines beside it need.",
    rows,
  },
  accessibility:
    'Keep the button focusable while it waits, or the focus is lost right after the press. The seconds may be seen, but don\'t put them into a live region, which would read each one aloud. Say in an element with `role="status"` that it was sent, and keep that element in the page from the start.',
} as const satisfies Item;
