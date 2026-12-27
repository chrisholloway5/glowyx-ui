import type {
  PlanPickerChangeOwnProps,
  PlanPickerCurrent,
  PlanPickerOwnProps,
  PlanPickerPlanOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<PlanPickerOwnProps> = {
  plans: {
    type: "readonly PlanPickerOption[]",
    required: true,
    description:
      "The plans, the smallest first: id, name, description, currency, prices, unit, limit, features and action, as the pricing sections take them.",
  },
  value: {
    type: "string | null",
    description: "The id of the plan that is chosen, null for none.",
  },
  defaultValue: {
    type: "string | null",
    description: "The plan at the start. Default: the one that the person has.",
  },
  onValueChange: {
    type: "(plan: string) => void",
    description: "Runs with the id of the plan that somebody chooses. Nothing is charged by it.",
  },
  period: { type: '"month" | "year"', description: "How often people pay, when you control it." },
  defaultPeriod: {
    type: '"month" | "year"',
    description: "How often people pay at first. Default: as the person does now, or “month”.",
  },
  onPeriodChange: {
    type: '(period: "month" | "year") => void',
    description: "Runs when somebody switches the period.",
  },
  quantity: {
    type: "number",
    default: "1",
    description: "How many of a plan's unit it is for, such as people.",
  },
  current: {
    type: "PlanPickerCurrent",
    description:
      "The plan that the person has now. It is marked, and can be chosen in the other period.",
  },
  recommended: {
    type: "{ plan: string; reason: ReactNode }",
    description:
      "The plan that you recommend to this person, and why. It is never chosen for them.",
  },
  disabledPlans: {
    type: "Record<string, ReactNode>",
    description:
      "The plans that can't be had now, by their ids, each with its reason. One whose limit is below the quantity is among them by itself, and isn't chosen any more until the quantity fits again.",
  },
  layout: {
    type: '"cards" | "rows"',
    description:
      "Cards beside each other, or rows in one frame. Cards become rows in less than 640px. Default: cards for up to four plans.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The room inside and the text." },
  name: { type: "string", description: "Sends the id of the plan with a form." },
  periodName: {
    type: "string",
    description: "Sends the period of the chosen plan with a form: month, year or once.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: "A plan has to be chosen before a form can be sent.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes all plans out of use." },
  renderPlan: {
    type: "(plan: PlanPickerOption) => ReactNode",
    description: "Draws a plan in your own way: a PlanPickerPlan with more in it.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of prices and dates. Default: that of the providers around it, or the visitor's.",
  },
  labels: {
    type: "Partial<PlanPickerLabels>",
    description:
      "The words, for another language: name, period, monthly, yearly, recommended, unchanged, credit, dueNow, next, losses, loading, failed, error and retry are text, and saving, shown, current, quantity, tooSmall, change, starts and nextPayment are functions.",
  },
  priceLabels: {
    type: "Partial<PlanPriceLabels>",
    description:
      "The words around the prices, for another language or other terms: free, freeCharge, custom, customCharge, monthly, monthlyOnly and once are text, and perMonth, perUnit, yearly and yearlyOnly are functions.",
  },
  children: {
    type: "ReactNode",
    description: "What stands below the plans: a PlanPickerChange, a button.",
  },
};

const current: PropDocs<PlanPickerCurrent> = {
  plan: { type: "string", required: true, description: "Its id." },
  period: {
    type: '"month" | "year" | "once"',
    description:
      "How often it is paid. Without it, any period of the plan counts as the present one.",
  },
  quantity: {
    type: "number",
    description: "How many they have, where another number is a change too.",
  },
};

const plan: PropDocs<PlanPickerPlanOwnProps> = {
  plan: {
    type: "PlanPickerOption",
    required: true,
    description: "The plan, one of those that the PlanPicker has.",
  },
  children: {
    type: "ReactNode",
    description:
      "Below its price, such as PlanFeatures. A press on it chooses the plan, and one on a link doesn't.",
  },
};

const change: PropDocs<PlanPickerChangeOwnProps> = {
  startsAt: {
    type: 'string | Date | number | "now"',
    description: "When the new plan begins: a day such as “2027-02-01”, a moment, or “now”.",
  },
  dueNow: {
    type: "number | string | null",
    description: "What is charged now, once your server has worked it out.",
  },
  credit: {
    type: "number | string | null",
    description: "What is left of the present plan and taken off.",
  },
  next: {
    type: "{ amount: number | string; date: string | Date | number } | null",
    description: "What is charged next, and when.",
  },
  losses: {
    type: "readonly string[]",
    description:
      "What goes with the change. Default: the features that a plan with a lower price lacks, by their texts. Give your own where a text stands for a whole plan, as “Everything in Studio” does. An empty list says nothing.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "Your server is still working it out. The last figures stay, faded.",
  },
  error: {
    type: "ReactNode",
    description: "Says that it couldn't be worked out: true, or a message of yours.",
  },
  onRetry: { type: "() => void", description: "Adds a button to the error." },
  timeZone: {
    type: "string",
    description:
      "The time zone that the days are in. Default: that of the provider around it, or the visitor's.",
  },
};

export default {
  kind: "component",
  id: "plan-picker",
  title: "Plan Picker",
  description: "Chooses or changes a subscription inside an app, and shows what the change costs.",
  category: "commerce",
  keywords: [
    "subscription",
    "upgrade",
    "downgrade",
    "billing",
    "pricing plans",
    "change plan",
    "seats",
    "proration",
  ],
  imports: ["PlanPicker"],
  usageImports: [{ from: "glowyx-ui", names: ["type PlanPickerOption"] }],
  clientUsage: true,
  usage:
    'export function MyPlan({ plans, choose }: { plans: PlanPickerOption[]; choose: (plan: string) => void }) {\n  return (\n    <PlanPicker\n      plans={plans}\n      current={{ plan: "studio", period: "month" }}\n      onValueChange={choose}\n    />\n  );\n}',
  examples: ["plan-picker-basic", "plan-picker-change", "plan-picker-per-seat", "plan-picker-rows"],
  exampleTitles: {
    "plan-picker-basic": "Three plans by month or year",
    "plan-picker-change": "What is due and what is lost",
    "plan-picker-per-seat": "A price that grows with the team",
    "plan-picker-rows": "Rows on a settings page",
  },
  notes: [
    {
      id: "which",
      title: "In an app, not on a price page",
      text: "It is a group of radio buttons for somebody who is signed in, and may stand in a form. A public price page has a button on each plan: take one of the pricing sections. Both read the same list of plans. `recommended` in that list is for a price page and isn't read here, since a recommendation in an app is for this person and needs a reason.",
    },
    {
      id: "charged",
      title: "What is charged is always written",
      text: "A year is shown by the month, with what is charged below it: “Billed €240 once a year”. Prices by person are multiplied by `quantity` without a rounding error, and the single price stands above the sum. Choosing charges nobody. A plan that lacks the period keeps its place and says so.",
      code: 'const plans: PlanPickerOption[] = [\n  {\n    id: "team",\n    name: "Team",\n    description: "Up to 10 people.",\n    currency: "EUR",\n    unit: "person",\n    limit: 10,\n    prices: { month: "7.90", year: "79.00" },\n    features: [{ text: "Shared folders" }],\n    action: { label: "Talk to us", href: "/contact" },\n  },\n];',
    },
    {
      id: "change",
      title: "What a change costs",
      text: "The figures in PlanPickerChange are yours, since only your server knows what has been paid. Set `loading` while it works them out: the last ones stay, faded, and nothing is read out until the new ones are there. What goes with a cheaper plan is worked out from the texts of the features: one that isn't in the new plan word for word is listed. So name each feature in every plan that has it: “Everything in Studio” would be listed as lost on the way to Studio. Or hand over `losses` of your own.",
    },
    {
      id: "custom",
      title: "Plans without a price",
      text: 'A plan with `price: "custom"` can\'t be chosen. Its `action` stands in place of the radio button, as a link. With one plan there is nothing to choose either: it is a card, and a form sends it.',
    },
  ],
  props: [
    { component: "PlanPicker", rows: root, inherits: renderNote("div") },
    { component: "PlanPickerCurrent", rows: current },
    {
      component: "PlanPickerPlan",
      rows: plan,
      inherits: {
        text: "className and style are for its frame. Also takes any other prop of",
        label: "Radio Group's item",
        href: "/docs/components/radio-group/",
      },
    },
    { component: "PlanPickerChange", rows: change, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      layout: ["cards", "rows"],
      size: ["sm", "md"],
      state: ["default", "chosen", "recommended", "current", "not in this period", "too small"],
    },
  },
  size: {
    limit: 5400,
    why: "It is a group of cards and rows with prices for any number of people, and a summary of what a change costs.",
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the switch of the period, then to the plans." },
    { keys: "Arrow keys", action: "Choose the next or the previous plan." },
    { keys: "Space", action: "Chooses the plan that has the focus." },
  ],
  accessibility:
    "A group of radio buttons. The name of each holds the plan, its price, what is charged and whether it is yours now, and a reason follows as its description. The switch of the period is a group of its own before it. A screen reader is told that the prices have changed, and what a change costs once the figures are there. Features that go are a list under a title, not red crosses.",
  motion:
    "The mark of the period slides to the other one, as in Segmented Control. Old figures fade over 150 ms. With reduced motion both are at once.",
} as const satisfies Item;
