import type { ResultOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const resultRows: PropDocs<ResultOwnProps> = {
  status: {
    type: '"success" | "info" | "warning" | "error" | "pending" | "not-found" | "forbidden" | "server-error" | "maintenance"',
    default: '"success"',
    description: "How it ended, which sets the mark and the word before the title.",
  },
  size: {
    type: '"md" | "lg"',
    default: '"lg"',
    description: "lg for a page of its own, md in a dialog or a card.",
  },
  focusOnMount: {
    type: "boolean",
    default: "false",
    description:
      "Moves the focus to the title once it is there, so that it is read out. For a result that takes the place of a form.",
  },
  statusLabel: {
    type: "string | null",
    description:
      'The word a screen reader reads before the title: "Success:", "Information:", "Warning:", "Error:", "Pending:", "Not found:", "No access:", "Server error:" or "Maintenance:", unless you pass your own. null reads none.',
  },
};

export default {
  kind: "component",
  id: "result",
  title: "Result",
  description: "Says how something ended: paid, sent, failed, not found, no access.",
  category: "feedback",
  keywords: [
    "success page",
    "thank you page",
    "404",
    "error page",
    "403",
    "500",
    "payment failed",
    "maintenance",
  ],
  imports: ["Button", "Result", "ResultActions", "ResultDescription", "ResultIcon", "ResultTitle"],
  usage:
    'export function PaymentReceived() {\n  return (\n    <Result status="success">\n      <ResultIcon />\n      <ResultTitle>Payment received</ResultTitle>\n      <ResultDescription>The receipt is in your inbox.</ResultDescription>\n      <ResultActions>\n        <Button>See your orders</Button>\n      </ResultActions>\n    </Result>\n  );\n}',
  examples: [
    "result-success",
    "result-error",
    "result-not-found",
    "result-in-a-dialog",
    "result-forbidden",
  ],
  exampleTitles: { "result-error": "In a card", "result-forbidden": "No access" },
  notes: [
    {
      id: "focus",
      title: "After a form",
      text: "When a result takes the place of a form, the button that was pressed is gone, and the focus with it. Set `focusOnMount`: the title takes the focus, is read out, and Tab goes on to the actions. Leave it off on a page that was loaded, where people start at the top.",
      code: "return sent ? <Result focusOnMount>…</Result> : <Form onFormSubmit={send}>…</Form>;",
    },
    {
      id: "heading",
      title: "The heading",
      text: "The title is an `h1` at the size `lg` and an `h2` at `md`. In a dialog render it as the dialog's title, which names the dialog.",
      code: "<ResultTitle render={<h3 />}>Sent</ResultTitle>\n\n<ResultTitle render={<DialogTitle />}>Sent</ResultTitle>",
    },
    {
      id: "words",
      title: "Words that help",
      text: 'Say what happened, what it means and what to do next, without blame and without a number. For a page that is missing: "We can\'t find this page. It may have moved." For a fault of yours: "Something broke on our side. Nothing you typed is lost." For a payment that failed: "Your card was declined. Nothing was charged." A code such as 404 or the id of a request helps your support, so it belongs in `ResultDetails`.',
    },
    {
      id: "details",
      title: "Numbers to copy",
      text: "In `ResultDetails` a `dl` with a `div` around each pair becomes rows of name and value. One click marks the whole of a `code`, and a long one wraps.",
    },
    {
      id: "picture",
      title: "A picture instead",
      text: "What you put into `ResultIcon` takes the place of the mark, such as an Illustration.",
    },
  ],
  props: [{ component: "Result", rows: resultRows, inherits: partsNote }],
  variants: {
    axes: {
      size: ["lg", "md"],
      status: [
        "success",
        "info",
        "warning",
        "error",
        "pending",
        "not-found",
        "forbidden",
        "server-error",
        "maintenance",
      ],
    },
  },
  accessibility:
    'The mark is hidden, and the status is a word before the title that only screen readers get, so nobody depends on a colour. If the title says it already, as "We can\'t find this page" does, pass statusLabel={null}. It is no live region: with focusOnMount the title is read because it has the focus. The focus ring shows only for people who use the keyboard.',
  motion:
    "The mark of a success draws itself once, in 650 ms, and its halo spreads once. Nothing else moves, and with reduced motion the mark is simply there.",
} as const satisfies Item;
