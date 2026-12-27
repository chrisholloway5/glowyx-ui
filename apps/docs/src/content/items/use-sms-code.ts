import type { UseSmsCodeOptions, UseSmsCodeReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseSmsCodeOptions> = {
  enabled: {
    type: "boolean",
    default: "true",
    description:
      "Whether to wait for a message. Begin at the latest when you ask for it to be sent: one that came before may be missed.",
  },
  attempt: {
    type: "number",
    default: "1",
    description:
      "Which message it is. Count it up when you send another one: the wait then begins anew.",
  },
  timeout: {
    type: "number",
    default: "300_000",
    description: "How long to wait, in milliseconds.",
  },
};

const rows: PropDocs<UseSmsCodeReturn> = {
  supported: {
    type: "boolean",
    description:
      "Whether this browser can do it: Chrome on Android. false until the page is hydrated.",
  },
  waiting: {
    type: "boolean",
    description: "Whether it waits for a message now. false after a code, a refusal or the time.",
  },
};

export default {
  kind: "hook",
  id: "use-sms-code",
  title: "useSmsCode",
  description: "Takes the one-time code out of a text message, on Android in Chrome.",
  category: "hooks",
  keywords: [
    "web otp",
    "sms verification",
    "one-time code",
    "text message code",
    "auto fill code",
    "two-factor",
  ],
  imports: ["OTPField", "useSmsCode"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function CodeField({ onComplete }: { onComplete: (code: string) => void }) {
  const [code, setCode] = useState("");
  useSmsCode((code) => {
    setCode(code);
    onComplete(code);
  });

  return (
    <OTPField
      aria-label="Code from the text message"
      value={code}
      onValueChange={setCode}
      onValueComplete={onComplete}
    />
  );
}`,
  clientUsage: true,
  examples: ["use-sms-code-basic", "use-sms-code-again"],
  exampleTitles: {
    "use-sms-code-basic": "A code by text message",
    "use-sms-code-again": "Send another one",
  },
  notes: [
    {
      id: "message",
      title: "What the message has to say",
      text: "Its last line is an @ with your domain, a space, and # with the code. Without that line the browser doesn't show the message to the page. The domain is the one in the address bar, without `https://`.",
      code: "@example.com #123456",
    },
    {
      id: "elsewhere",
      title: "Everywhere else",
      text: 'Only Chrome and its relatives on Android have this. An iPhone offers the code above its keyboard instead, for a field with `autocomplete="one-time-code"`, which OTP Field has, and the same last line keeps it from offering the code to a false page. So keep the field, and use the hook on top of it.',
    },
    {
      id: "refused",
      title: "When it ends without a code",
      text: 'The browser shows the message and asks whether the page may have the code. When people say no, when five minutes have passed, or when another part of the page asks too, the wait ends and nothing is reported: people type the code. In a frame from another site it needs `allow="otp-credentials"`.',
    },
  ],
  signature:
    "useSmsCode(onCode: (code: string) => void, options?: UseSmsCodeOptions): UseSmsCodeReturn",
  parameters: {
    onCode: {
      type: "(code: string) => void",
      description: "Gets the code. Always the newest function you gave.",
    },
    "options.enabled": options.enabled,
    "options.attempt": options.attempt,
    "options.timeout": options.timeout,
  },
  returns: {
    type: "UseSmsCodeReturn",
    description: "Whether the browser can do it, and whether it waits.",
    rows,
  },
  accessibility:
    "Keep the field, as most people type the code or let their keyboard fill it. When a code arrives by itself, leave the focus where it is and say in a status region what happens next. Give people more time than the code lasts, or a button that sends another one.",
} as const satisfies Item;
