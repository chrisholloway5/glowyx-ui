import type { ErrorDetailsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<ErrorDetailsOwnProps> = {
  error: {
    type: "unknown",
    description:
      "What was thrown, which needn't be an Error. Its message, its trace and up to five causes go into the report.",
  },
  code: {
    type: "string",
    description: "The number to name to support. It stands outside the folded part.",
  },
  at: { type: "string | number | Date", description: "When it happened." },
  facts: {
    type: "{ label: string; value: string }[]",
    description: "More that helps, such as the page and the version.",
  },
  hide: {
    type: "(text: string) => string",
    default: "hideSecrets",
    description:
      "Leaves out what is private from the message, the trace and the facts. The number and the time stay.",
  },
  onSend: {
    type: "(report: string) => void | Promise<unknown>",
    description:
      "Adds a button that hands over the report. With a promise it loads, and a rejection is said.",
  },
  open: { type: "boolean", description: "Whether the details are open, when you control it." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether they are open at first.",
  },
  onOpenChange: {
    type: "(open: boolean, details: object) => void",
    description: "Runs when they open or close. `details.cancel()` leaves them as they were.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The height of the buttons." },
  locale: { type: "Intl.LocalesArgument", description: "The language of the time." },
  timeZone: {
    type: "string",
    description: 'The zone of the time, such as "UTC". Default: the reader\'s.',
  },
  labels: {
    type: "Partial<ErrorDetailsLabels>",
    description: "Its words, in the page and in the report, for another language.",
  },
};

export default {
  kind: "component",
  id: "error-details",
  title: "Error Details",
  description: "The technical side of a fault, folded away, to copy for support with a number.",
  category: "feedback",
  keywords: [
    "stack trace",
    "error report",
    "support code",
    "technical details",
    "diagnostics",
    "copy error",
  ],
  imports: ["ErrorDetails"],
  usage: '<ErrorDetails code="4F2A-91" error={new Error("No totals for December")} />',
  examples: ["error-details-basic", "error-details-with-send", "error-details-in-a-boundary"],
  exampleTitles: {
    "error-details-with-send": "Sent to support",
    "error-details-in-a-boundary": "In an error boundary",
  },
  notes: [
    {
      id: "what-is-covered",
      title: "What is covered, and what isn't",
      text: 'Mail addresses, passwords and tokens with their name before them, as in `?token=`, `password:` and `"password":`, cookies, private keys, JSON Web Tokens, the password in an address, long opaque strings and numbers of eight digits or more become [hidden]. Names, folder names and words of your own aren\'t known to it: pass `hide`, and call `hideSecrets` in it to keep the rest. Read a report of your own app once before you rely on it.',
      code: '<ErrorDetails\n  error={error}\n  hide={(text) => hideSecrets(text).replaceAll(user.name, "[name]")}\n/>',
    },
    {
      id: "no-catching",
      title: "It catches nothing",
      text: "Take the error from an error boundary, a failed request or your framework's error page. The report is made when it is shown, copied or sent, and nothing is sent by itself. `errorReport` writes the same text on a server, for your log.",
    },
  ],
  props: [
    {
      component: "ErrorDetails",
      rows: { ...ownProps, render: renderRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: { size: ["sm", "md"], actions: ["copy", "send"], open: ["no", "yes"] },
  },
  keyboard: [
    {
      keys: "Tab",
      action: "To the details, the box of the report when it is open, and the buttons.",
    },
    { keys: "Enter or Space", action: "Opens the details, copies or sends." },
    { keys: "Arrow keys", action: "Scroll the box of the report." },
  ],
  accessibility:
    "The details are a disclosure, closed at first. The number stands outside it. The report is a box with a name that takes focus when it has to scroll. Copied, Sent and Not sent are said once, and the result stays in words with an icon.",
} as const satisfies Item;
