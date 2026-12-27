import type {
  CheckoutOwnProps,
  CheckoutSectionContinueOwnProps,
  CheckoutSectionOwnProps,
  CheckoutSectionSummaryOwnProps,
  CheckoutSectionTitleOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<CheckoutOwnProps> = {
  value: {
    type: "string | null",
    description: "The step that is open, when you hold it. null is none.",
  },
  defaultValue: {
    type: "string | null",
    description: "The step that is open at the start. Default: the first that isn't done.",
  },
  onValueChange: {
    type: "(value: string | null) => void",
    description: "Called with the step that opens, and with null when the last one is done.",
  },
  completed: {
    type: "readonly string[]",
    description: "The steps that are done, when you hold them.",
  },
  defaultCompleted: {
    type: "readonly string[]",
    default: "[]",
    description: "The steps that are done at the start, such as those of somebody who comes back.",
  },
  onCompletedChange: {
    type: "(completed: string[]) => void",
    description: "Called with all steps that are done, when one more is.",
  },
  flow: {
    type: '"linear" | "free"',
    default: '"linear"',
    description:
      "One step after another, while later ones wait, or all of them open, for a checkout on a single page.",
  },
  numbered: {
    type: "boolean",
    default: "true",
    description: "Puts a round number before each title.",
  },
  labels: {
    type: "Partial<CheckoutLabels>",
    description: "The words: done, waiting and error.",
  },
};

const section: PropDocs<CheckoutSectionOwnProps> = {
  value: {
    type: "string",
    description: "The name of the step, the same in value and completed of the Checkout.",
  },
  status: {
    type: '"waiting" | "open" | "done" | "error"',
    description:
      "Where the step stands. It is worked out from the Checkout. Set error when a finished step has to be looked at again.",
  },
};

const title: PropDocs<CheckoutSectionTitleOwnProps> = {
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "2",
    description: "Which heading it is, for the outline of your page.",
  },
};

const summary: PropDocs<CheckoutSectionSummaryOwnProps> = {
  changeLabel: {
    type: "string",
    default: '"Change"',
    description:
      "The word on the button that opens the step again. Its name has the title after it.",
  },
};

const go: PropDocs<CheckoutSectionContinueOwnProps> = {
  onContinue: {
    type: "(data: FormData) => unknown",
    description:
      "Saves the step. Return a promise and the button waits for it. With false, or a rejection, the step stays open. It gets what stands in the form around the button.",
  },
  onContinueError: {
    type: "(error: unknown) => void",
    description:
      "Called with what onContinue threw. Without it the error is reported as one that nobody caught.",
  },
};

export default {
  kind: "component",
  id: "checkout-section",
  title: "Checkout Section",
  description: "One step of a checkout: open to fill in, then folded to what was entered.",
  category: "commerce",
  keywords: ["checkout steps", "checkout form", "multi-step form", "order steps", "accordion form"],
  imports: [
    "Checkout",
    "CheckoutSection",
    "CheckoutSectionContent",
    "CheckoutSectionContinue",
    "CheckoutSectionSummary",
    "CheckoutSectionTitle",
  ],
  usage:
    '<Checkout>\n  <CheckoutSection value="contact">\n    <CheckoutSectionTitle>Contact</CheckoutSectionTitle>\n    <CheckoutSectionSummary>ada@example.com</CheckoutSectionSummary>\n    <CheckoutSectionContent>\n      <input type="email" aria-label="Email" />\n      <CheckoutSectionContinue />\n    </CheckoutSectionContent>\n  </CheckoutSection>\n  <CheckoutSection value="payment">\n    <CheckoutSectionTitle>Payment</CheckoutSectionTitle>\n  </CheckoutSection>\n</Checkout>',
  examples: [
    "checkout-section-basic",
    "checkout-section-single-page",
    "checkout-section-went-wrong",
    "checkout-section-back-button",
  ],
  exampleTitles: {
    "checkout-section-single-page": "All steps open",
    "checkout-section-went-wrong": "A step to look at again",
    "checkout-section-back-button": "Steps in the address",
  },
  notes: [
    {
      id: "form",
      title: "Give each step a form of its own",
      text: "Put a `Form` in `CheckoutSectionContent`, around the fields and the button. Continue, or Enter in a field, then checks the fields, moves the focus to the first wrong one, and calls `onContinue` with the data only when all are right. One form around the whole checkout works too: Continue checks the fields of its step and doesn't send that form. What is wrong then stands in the browser's own message, and in your `FieldError` once the form itself is sent.",
    },
    {
      id: "summary",
      title: "Always write a summary",
      text: "A finished step shows what was entered, so that mistakes are seen before paying. The summary also holds the Change button: without it nobody can go back to the step.",
    },
    {
      id: "changes",
      title: "When a change makes another step wrong",
      text: 'Somebody changes the address, and the delivery they chose isn\'t possible there. Set `status="error"` on that step. It says so while it is folded, and Continue leads there before anything else. Hold back your own button to pay until it is mended.',
    },
    {
      id: "back",
      title: "The browser's Back button",
      text: "People press it to go one step back and leave the shop. Keep the step in the address, as the last example does with its hash: with a router, `value` comes from the path, and `onValueChange` goes to another one. The focus follows.",
    },
    {
      id: "mounted",
      title: "Folded fields stay in the page",
      text: "What was typed is kept, and so is a payment provider's frame. They can't be reached while the step is folded. If a single form is sent while a folded field in it is wrong, that step opens.",
    },
    {
      id: "steps",
      title: "Steps in components of your own",
      text: "A `CheckoutSection` may stand in a component of yours. A server can't see its number then: it comes when the page wakes up. Pass `defaultValue`, so that the right step is open from the start.",
    },
  ],
  props: [
    {
      component: "Checkout",
      rows: { ...root, render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "CheckoutSection",
      rows: section,
      inherits: {
        text: "Renders a section, and also takes the other props of Collapsible but those that open it. See",
        label: "Collapsible",
        href: "/docs/components/collapsible/",
      },
    },
    { component: "CheckoutSectionTitle", rows: title },
    {
      component: "CheckoutSectionSummary",
      rows: { ...summary, render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "CheckoutSectionContent",
      rows: {
        children: { type: "ReactNode", description: "The fields, and the Continue button." },
      },
      inherits: {
        text: "Also takes every prop of CollapsibleContent but keepMounted and hiddenUntilFound. See",
        label: "Collapsible",
        href: "/docs/components/collapsible/",
      },
    },
    {
      component: "CheckoutSectionContinue",
      rows: go,
      inherits: {
        text: 'Its word is "Continue" unless you give it children. Also takes every prop of',
        label: "Button",
        href: "/docs/components/button/",
      },
    },
  ],
  variants: {
    axes: {
      flow: ["linear", "free"],
      numbered: ["numbered", "plain"],
      state: ["waiting", "open", "done", "error"],
    },
    except: [
      {
        when: { flow: ["free"], state: ["waiting"] },
        why: "Nothing waits when all steps are open.",
      },
    ],
  },
  size: {
    limit: 3800,
    why: "Seven parts, and the way from one step to the next: which comes, what is checked, and where the focus goes.",
  },
  keyboard: [
    {
      keys: "Enter in a field",
      action: "Checks the step and goes on, when the step has a form of its own.",
    },
    {
      keys: "Enter or Space on Continue",
      action:
        "Checks the step and goes to the first one that isn't done. Its title takes the focus.",
    },
    { keys: "Enter or Space on Change", action: "Opens that step. Its title takes the focus." },
    { keys: "Tab", action: "Skips steps that wait, and the fields of those that are folded." },
  ],
  accessibility:
    'Each step is a section with a heading, which says its number and where it stands: "2, Delivery, done". The open one has aria-current="step". Change is named with the title of its step. Steps that wait are plain headings and not disabled buttons. After Continue and Change the focus goes to the title of the step that opens, and only then: a page that changes the step by itself doesn\'t take the focus from where somebody is. The title stops below a sticky header that sets --glowyx-sticky-top.',
  motion:
    "A step folds and opens in 150 ms, and the page scrolls only as far as needed to show the next title. With reduced motion it opens at once.",
  variables: [
    {
      name: "--glowyx-checkout-section-pad",
      default: "1.25rem",
      description: "The space over and under each section.",
    },
    {
      name: "--glowyx-checkout-section-fill",
      type: "color",
      default: "var(--primary)",
      description: "The number of the open section: its circle and its edge.",
      part: "checkout-section-mark",
    },
  ],
} as const satisfies Item;
