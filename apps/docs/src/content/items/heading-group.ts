import type { HeadingEyebrowOwnProps, HeadingGroupOwnProps, HeadingLeadProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const groupProps: PropDocs<HeadingGroupOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "How large the heading and the lead look, with the space between them. One with a size of its own keeps that.",
  },
  align: {
    type: '"start" | "center"',
    default: '"start"',
    description: "Puts the lines at the start or in the middle.",
  },
  children: {
    type: "ReactNode",
    description:
      "A HeadingEyebrow, a Heading and a HeadingLead. The size reaches those that stand in it directly.",
  },
};

const eyebrowProps: PropDocs<HeadingEyebrowOwnProps> = {
  variant: {
    type: '"plain" | "line" | "pill"',
    default: '"plain"',
    description:
      "A short line before it, or a thin edge around it. In the middle it has two lines.",
  },
  tone: {
    type: '"primary" | "muted"',
    default: '"primary"',
    description: "The colour.",
  },
  icon: {
    type: "ReactNode",
    description: "Stands before the words. Screen readers leave it out.",
  },
};

const leadProps: PropDocs<Pick<HeadingLeadProps, "size" | "tone" | "measure">> = {
  size: {
    type: "TextProps['size']",
    default: '"lead"',
    description:
      "A text style. By default lead in a large group, body-lg in a middle one and body in a small one.",
  },
  tone: {
    type: "TextProps['tone']",
    default: '"muted"',
    description: "The colour.",
  },
  measure: {
    type: '"narrow" | "normal" | "wide" | number',
    default: "60",
    description: "How many characters a line may hold.",
  },
};

export default {
  kind: "component",
  id: "heading-group",
  title: "Heading Group",
  description: "A section's opening: a small line above, the heading and an introduction below.",
  category: "typography",
  keywords: ["eyebrow", "section header", "kicker", "overline", "lead", "subtitle", "hgroup"],
  imports: ["Heading", "HeadingEyebrow", "HeadingGroup", "HeadingLead"],
  usage:
    "export function Prices() {\n  return (\n    <HeadingGroup>\n      <HeadingEyebrow>Pricing</HeadingEyebrow>\n      <Heading level={2}>One price for the whole team</Heading>\n      <HeadingLead>No fee for a seat, and none for a guest.</HeadingLead>\n    </HeadingGroup>\n  );\n}",
  examples: ["heading-group-section", "heading-group-centred", "heading-group-small"],
  exampleTitles: {
    "heading-group-section": "All three parts",
    "heading-group-centred": "Over a row of cards",
    "heading-group-small": "In a panel",
  },
  notes: [
    {
      id: "outline",
      title: "The small line is no heading",
      text: "HeadingEyebrow is a paragraph. As an `h2` above an `h1` it would stand in the page's outline where nothing belongs to it. In the group, which is an `hgroup`, browsers know that the lines belong to the heading.",
    },
    {
      id: "size",
      title: "One size for all of it",
      text: "`size` gives the heading, the lead and the space between them sizes that go together. It reaches the parts that stand in the group directly. A component of yours that draws a Heading keeps the size it gives. `level` stays what it is: the place in the outline.",
    },
    {
      id: "left-out",
      title: "Parts that are left out",
      text: "Each part has its space only when something stands above it, so a group without an eyebrow or a lead has no gap. A margin class on a part goes before that space.",
    },
    {
      id: "which",
      title: "Heading Group or Page Header",
      text: "Heading Group is for the sections of a page that is read. With a way back, buttons or tabs beside the title take Page Header.",
    },
  ],
  props: [
    {
      component: "HeadingGroup",
      rows: groupProps,
      inherits: {
        text: "Also takes any hgroup attribute. More on render in",
        label: "Base UI's useRender",
        href: "https://base-ui.com/react/utils/use-render",
      },
    },
    {
      component: "HeadingEyebrow",
      rows: eyebrowProps,
      inherits: {
        text: "Also takes every prop, but for size, of",
        label: "Text",
        href: "/docs/components/text/",
      },
    },
    {
      component: "HeadingLead",
      rows: leadProps,
      inherits: {
        text: "Also takes every prop of",
        label: "Text",
        href: "/docs/components/text/",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      align: ["start", "center"],
      eyebrow: ["plain", "line", "pill"],
    },
  },
  accessibility:
    "An hgroup with one heading and paragraphs, read in the order in which they stand. The line, the edge and the icon are decoration.",
  variables: [
    {
      name: "--glowyx-heading-group-gap",
      default: "0.75rem",
      description: "The space between the heading and the introduction below it.",
      part: "heading-lead",
    },
    {
      name: "--glowyx-heading-group-eyebrow-gap",
      default: "0.5rem",
      description: "The space between the small line and the heading below it.",
      part: "heading",
    },
    {
      name: "--glowyx-heading-group-eyebrow-radius",
      type: "radius",
      default: "1rem",
      description: "The corner of a small line that is a `pill`.",
      part: "heading-eyebrow",
    },
  ],
} as const satisfies Item;
