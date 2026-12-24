import type { SpamTrapOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const spamTrapProps: PropDocs<SpamTrapOwnProps> = {
  name: {
    type: "string",
    default: '"more_details_2"',
    description:
      "The name of the field that only robots fill in. Give readSpamTrap the same one. Take none that a browser knows how to fill in, such as company, url or phone.",
  },
  label: {
    type: "string",
    default: '"Leave this field empty"',
    description: "What the field says to somebody who does come across it. Translate it.",
  },
};

const optionRows = {
  formData: {
    type: "FormData | URLSearchParams | Record<string, unknown>",
    description: "What the form sent, or the fields of a parsed body.",
  },
  "options.name": {
    type: "string",
    default: '"more_details_2"',
    description: "The name of the Spam Trap.",
  },
  "options.minSeconds": {
    type: "number",
    default: "3",
    description:
      "How many seconds people need at least, from their first key or press to sending. 0 leaves the time out.",
  },
};

export default {
  kind: "component",
  id: "spam-trap",
  title: "Spam Trap",
  description: "Keeps simple robots out of a form without a puzzle for people.",
  category: "forms",
  keywords: ["honeypot", "spam", "captcha", "bot protection", "contact form", "robots"],
  imports: ["Button", "Form", "Input", "SpamTrap"],
  usage:
    'export function NewsletterForm() {\n  return (\n    <Form action="/api/newsletter" method="post">\n      <SpamTrap />\n      <Input name="email" type="email" autoComplete="email" aria-label="Email" required />\n      <Button type="submit">Subscribe</Button>\n    </Form>\n  );\n}',
  examples: ["spam-trap-in-a-form", "spam-trap-asking-back"],
  exampleTitles: {
    "spam-trap-in-a-form": "In a form",
    "spam-trap-asking-back": "Ask instead of refusing",
  },
  notes: [
    {
      id: "server",
      title: "On the server",
      text: "The trap only collects. Your server judges with `readSpamTrap`, which needs no React and never throws. The answer has a `verdict`, `human` or `suspect`, and the `reasons`: `filled`, `too-fast` or `no-script`. The last one alone stays `human`, since a person without JavaScript sends exactly that.",
      code: 'import { readSpamTrap } from "glowyx-ui";\n\nexport async function POST(request: Request) {\n  const data = await request.formData();\n  const { verdict, reasons } = readSpamTrap(data);\n  if (verdict === "suspect") await holdForReview(data, reasons);\n  else await deliver(data);\n  return Response.redirect(new URL("/thanks", request.url), 303);\n}',
    },
    {
      id: "limits",
      title: "What it doesn't stop",
      text: "A robot that was made for your site gets through, and so does one that never loads your page. Limit the number of requests on your server as well.",
    },
    {
      id: "real-people",
      title: "Real people",
      text: "Now and then a person is suspect: somebody with autofill can be done in two seconds. So don't refuse a message, and don't say it was sent when it wasn't. Hold it, or ask for a confirmation as in the example. Where one press sends the form, with nothing to type, pass `minSeconds: 0`.",
    },
    {
      id: "place",
      title: "Where it stands",
      text: "Put it first inside the form. It takes no space there, nor a gap in a grid or a flex column. As the last child it would give the button above it a margin in a form with `space-y-*`.",
    },
    {
      id: "own-requests",
      title: "When you send it yourself",
      text: "Send the FormData of the form, not values from your state or from the Form's `onFormSubmit`: neither has the trap's two fields, and the server would take every robot for a person.",
      code: 'onSubmit={(event) => {\n  event.preventDefault();\n  fetch("/api/message", { method: "POST", body: new FormData(event.currentTarget) });\n}}',
    },
  ],
  props: [
    {
      component: "SpamTrap",
      rows: spamTrapProps,
      inherits: {
        text: "Also takes any attribute of its element, a",
        label: "span",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/span",
      },
    },
    { component: "readSpamTrap(formData, options)", rows: optionRows },
  ],
  variants: null,
  accessibility:
    "Nobody has to solve anything. The field can't be reached with Tab and is hidden from screen readers. Its label says to leave it empty, for the few who come across it all the same.",
} as const satisfies Item;
